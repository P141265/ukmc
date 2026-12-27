import {ensureModules,moduleBootstrap,moduleRoute,caseStatement,guardedPut,guardedGet,deleteObject,storageStatus} from "../../lib/modules.js";
/** UKMC — Cloudflare Pages Function. All writes and moderation are authorized server-side. */
const enc=new TextEncoder(), DAY=86400000;
const cats=new Set(["campus","crush","academic","food","college","events","lost","other"]);
const reasons=new Set(["Buli atau gangguan","Maklumat peribadi","Fitnah atau maklumat tidak disahkan","Spam atau penipuan","Kandungan tidak sesuai","Lain-lain"]);
const visitorCookie="__Host-ukmc-visitor",adminCookie="__Host-ukmc-admin";
const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
class HTTPError extends Error{constructor(message,status=400){super(message);this.status=status}}
const assert=(ok,message,status=400)=>{if(!ok)throw new HTTPError(message,status)};
const str=(x,max)=>{assert(typeof x==="string","Data tidak sah.");const s=x.trim();assert(s.length<=max,"Teks terlalu panjang.");return s};
const privateText=s=>/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(s)||/\b(?:\+?60|0)1[0-9][\s-]?[0-9]{3,4}[\s-]?[0-9]{4}\b/.test(s)||/\b\d{6}-\d{2}-\d{4}\b/.test(s);
const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");
const uid=()=>crypto.randomUUID();
const validID=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/.test(x);
const by=(db,s,...a)=>db.prepare(s).bind(...a);
const rows=async(stmt)=>(await stmt.all()).results||[];
const parse=(s,fallback)=>{try{return JSON.parse(s)||fallback}catch{return fallback}};
function config(env){return !!env.DB&&typeof env.SESSION_SECRET==="string"&&env.SESSION_SECRET.length>=32}
function gateReady(env){return config(env)&&!!env.TURNSTILE_SECRET&&!!env.TURNSTILE_SITE_KEY}
async function hmac(secret,text){
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,enc.encode(text)))
}
function constantEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function token(env,scope,id,ttl){const exp=Date.now()+ttl;return id+"."+exp+"."+await hmac(env.SESSION_SECRET,scope+":"+id+":"+exp)}
async function verify(env,scope,value){
 if(!value||value.length>180)return null;const [id,exp,sig,...rest]=value.split(".");
 if(rest.length||!validID(id)||!/^\d{13}$/.test(exp||"")||Number(exp)<=Date.now()||!sig)return null;
 return constantEqual(sig,await hmac(env.SESSION_SECRET,scope+":"+id+":"+exp))?id:null
}
function cookie(req,name){return req.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1)}
function setCookie(name,value,maxAge){return name+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+maxAge}
async function session(req,env){
 let id=await verify(env,"visitor",cookie(req,visitorCookie)),newCookie=null;
 if(!id){id=uid();newCookie=setCookie(visitorCookie,await token(env,"visitor",id,30*DAY),30*86400)}
 const admin=(await verify(env,"admin",cookie(req,adminCookie)))===id;
 return {id,admin,newCookie}
}
function sameOrigin(req){const origin=req.headers.get("Origin"),site=req.headers.get("Sec-Fetch-Site");assert(origin===new URL(req.url).origin&&(!site||site==="same-origin"),"Permintaan luar tidak dibenarkan.",403)}
async function limitedBody(req,max){
 const length=Number(req.headers.get("Content-Length")||0);assert(length<=max,"Fail atau permintaan terlalu besar.",413);
 assert(req.body,"Permintaan kosong.");const reader=req.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new HTTPError("Permintaan terlalu besar.",413)}chunks.push(value)}}finally{reader.releaseLock()}
 return new Blob(chunks)
}
async function body(req,max=16000){
 assert(req.headers.get("Content-Type")?.startsWith("application/json"),"Format permintaan tidak sah.",415);
 let value;try{value=JSON.parse(await (await limitedBody(req,max)).text())}catch(e){if(e instanceof HTTPError)throw e;throw new HTTPError("JSON tidak sah.")}assert(value&&typeof value==="object"&&!Array.isArray(value),"Data tidak sah.");return value
}
async function rate(env,req,sess,action,max,windowMs,perIP=max*3){
 const now=Date.now(),slot=Math.floor(now/windowMs),ip=req.headers.get("CF-Connecting-IP")||"unknown";
 const ipHash=await hmac(env.SESSION_SECRET,"rate:"+action+":"+slot+":"+ip);
 // Store rotating hashes, never raw IP addresses, and trim expired counters.
 await by(env.DB,"DELETE FROM limits WHERE expires<?",now).run();
 for(const [key,n] of [[action+":v:"+slot+":"+sess.id,max],[action+":i:"+slot+":"+ipHash,perIP]]){
  const row=await by(env.DB,"INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",key,(slot+1)*windowMs).first();
  assert(row.count<=n,"Terlalu banyak permintaan. Cuba lagi kemudian.",429)
 }
}
async function challenge(env,req,proof,action){
 assert(gateReady(env),"Perlindungan spam belum dikonfigurasi.",503);
 assert(typeof proof==="string"&&proof.length>0&&proof.length<=2048,"Sahkan Turnstile dahulu.",400);
 const form=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:proof});
 const ip=req.headers.get("CF-Connecting-IP");if(ip)form.set("remoteip",ip);
 const result=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:form});
 assert(result.ok,"Pengesahan keselamatan tidak tersedia.",503);
 const checked=await result.json();assert(checked.success&&checked.hostname===new URL(req.url).hostname&&checked.action===action,"Pengesahan gagal. Cuba lagi.",403);
}
function validatePost(v,hasPhotos){
 let title=str(v.title||"",120),bodyText=str(v.body||"",1500),cat=v.cat;assert(cats.has(cat),"Pilih topik yang sah.");assert(bodyText.length>=10||hasPhotos,"Confession minimum 10 aksara, atau tambah gambar.");assert(v.agree===true,"Persetujuan garis panduan diperlukan.");
 let poll=null;if(v.poll!==null&&v.poll!==undefined){assert(Array.isArray(v.poll)&&v.poll.length>=2&&v.poll.length<=3,"Undian mesti ada 2–3 pilihan.");poll=v.poll.map(x=>str(x,70));assert(poll.every(Boolean)&&new Set(poll.map(x=>x.toLowerCase())).size===poll.length,"Pilihan undian mesti berbeza.")}
 assert(!privateText([title,bodyText,...(poll||[])].join(" ")),"Jangan sertakan nombor telefon, e-mel atau nombor pengenalan.");
 return {title,bodyText,cat,poll,sensitive:v.sensitive===true?1:0}
}
// Only baseline JPEGs created by the site's canvas encoder. Strip all APP/COM segments and reject extra scans/trailing data.
export function sanitizeJPEG(input){
 const a=new Uint8Array(input);assert(a.length<=800000&&a.length>=32,"Gambar diproses mesti di bawah 800 KB.",413);
 assert(a[0]===255&&a[1]===216,"Hanya JPEG diproses diterima.");let i=2,dimensions=false,segments=[a.slice(0,2)];
 while(i<a.length){
  const start=i;assert(a[i++]===255,"JPEG tidak sah.");while(a[i]===255)i++;const marker=a[i++];
  assert(marker!==0&&marker!==216&&marker!==217&&i+2<=a.length,"JPEG tidak sah.");
  const len=(a[i]<<8)+a[i+1],end=i+len;assert(len>=2&&end<=a.length,"JPEG tidak sah.");
  if(marker===192){assert(len>=8,"Dimensi JPEG tidak sah.");const h=(a[i+3]<<8)+a[i+4],w=(a[i+5]<<8)+a[i+6];assert(w>0&&h>0&&w<=1080&&h<=1080,"Dimensi gambar melebihi 1080 piksel.");assert(!dimensions,"JPEG tidak sah.");dimensions=true}
  else if(marker>=193&&marker<=207&&![196,200,204].includes(marker))throw new HTTPError("Format JPEG progresif tidak disokong. Pilih semula gambar.");
  if(marker===218){
   assert(dimensions,"Dimensi JPEG tidak sah.");let j=end;while(j<a.length-1){if(a[j++]!==255)continue;const m=a[j++];if(m===0||m>=208&&m<=215)continue;if(m===217){assert(j===a.length,"Data tambahan gambar tidak diterima.");segments.push(a.slice(start,j));const total=segments.reduce((n,p)=>n+p.length,0),out=new Uint8Array(total);let o=0;for(const p of segments){out.set(p,o);o+=p.length}return out}throw new HTTPError("Struktur JPEG tidak disokong.")}throw new HTTPError("JPEG tidak lengkap.")
  }
  if(!((marker>=224&&marker<=239)||marker===254))segments.push(a.slice(start,end));i=end
 }
 throw new HTTPError("JPEG tidak lengkap.")
}
const postColumns=`p.id,p.cat,p.title,p.body,p.poll,p.sensitive,p.status,p.created, CASE WHEN p.author=? THEN 1 ELSE 0 END mine,
 (SELECT count(*) FROM reactions r WHERE r.post_id=p.id) likes_total,
 (SELECT count(*) FROM comments c WHERE c.post_id=p.id AND c.status='approved') comments_total,
 EXISTS(SELECT 1 FROM reactions r WHERE r.post_id=p.id AND r.author=?) liked,
 EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.author=?) saved,
 (SELECT choice FROM votes v WHERE v.post_id=p.id AND v.author=?) vote,
 (SELECT json_group_array(id) FROM (SELECT id FROM media m WHERE m.post_id=p.id ORDER BY position)) photos, EXISTS(SELECT 1 FROM media_expired me WHERE me.post_id=p.id) photos_expired,
 (SELECT json_group_array(json_object('choice',choice,'n',n)) FROM (SELECT choice,count(*) n FROM votes v WHERE v.post_id=p.id GROUP BY choice)) vote_counts`;
async function postList(db,id,where,args=[],limit=60){
 return rows(by(db,"SELECT "+postColumns+" FROM posts p WHERE "+where+" ORDER BY p.created DESC LIMIT ?",id,id,id,id,...args,limit))
}
function postPayload(r,likes,bookmarks,votes){
 const flagged=r.liked?1:0;if(flagged)likes[r.id]=true;if(r.saved)bookmarks[r.id]=true;if(r.vote!==null&&r.vote!==undefined)votes[r.id]=r.vote;
 const poll=parse(r.poll,null),vcounts=parse(r.vote_counts,[]),counts=poll?.map((_,i)=>Math.max(0,(vcounts.find(v=>v.choice===i)?.n||0)-(r.vote===i?1:0)));
 return {id:r.id,cat:r.cat,title:r.title,body:r.body,status:r.status,created:r.created,mine:!!r.mine,sensitive:!!r.sensitive,likes:Math.max(0,r.likes_total-flagged),commentsBase:r.comments_total,comments:[],photos:parse(r.photos,[]),photosExpired:!!r.photos_expired,...(poll?{poll:{options:poll,votes:counts}}:{})}
}
async function bootstrap(env,sess){
 const db=env.DB,id=sess.id;
 const lists=await Promise.all([postList(db,id,"p.status='approved'",[],60),postList(db,id,"p.author=? AND p.status IN ('pending','approved')",[id],25),postList(db,id,"p.status='approved' AND EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.author=?)",[id],25)]);
 const likes={},bookmarks={},votes={},map=new Map();
 let reports=[],pendingComments=[];
 if(sess.admin){
  const [pending,reported,commented,reportRows,commentRows]=await Promise.all([
   postList(db,id,"p.status='pending'",[],40),
   postList(db,id,"EXISTS(SELECT 1 FROM reports r WHERE r.post_id=p.id AND r.status='pending')",[],40),
   postList(db,id,"EXISTS(SELECT 1 FROM comments c WHERE c.post_id=p.id AND c.status='pending')",[],40),
   rows(by(db,"SELECT id,post_id post,reason,detail,status,created FROM reports WHERE status='pending' ORDER BY created LIMIT 40")),
   rows(by(db,"SELECT id,post_id post,text,status,created FROM comments WHERE status='pending' ORDER BY created LIMIT 60"))
  ]);lists.push(pending,reported,commented);reports=reportRows;pendingComments=commentRows
 }
 for(const list of lists)for(const r of list)if(!map.has(r.id))map.set(r.id,postPayload(r,likes,bookmarks,votes));
 for(const c of pendingComments){const p=map.get(c.post);if(p)p.comments.push({id:c.id,text:c.text,status:c.status,created:c.created})}
 const mineComments=await rows(by(db,"SELECT c.post_id,c.status,c.created FROM comments c JOIN posts p ON p.id=c.post_id WHERE c.author=? AND c.status IN ('pending','approved') AND p.status='approved' ORDER BY c.created DESC LIMIT 25",id));
 const mineReports=await rows(by(db,"SELECT post_id,status,created FROM reports WHERE author=? ORDER BY created DESC LIMIT 25",id));
 const activities=[...Array.from(map.values()).filter(p=>p.mine&&(p.status==="pending"||p.status==="approved")).map(p=>({text:"Confession #"+p.id.slice(0,8)+" · "+p.status,created:p.created})),...mineComments.map(c=>({text:"Komen #"+c.post_id.slice(0,8)+" · "+c.status,created:c.created})),...mineReports.map(r=>({text:"Laporan #"+r.post_id.slice(0,8)+" · "+r.status,created:r.created}))].sort((a,b)=>b.created-a.created);
 const modules=await moduleBootstrap(env,sess);const storage=await storageStatus(env);
 return {...modules,posts:[...map.values()],likes,bookmarks,votes,activities,reports,admin:sess.admin,siteKey:env.TURNSTILE_SITE_KEY||"",canPost:gateReady(env)&&(env.BETA_OPEN==="true"||sess.admin),adminConfigured:gateReady(env)&&typeof env.ADMIN_PASSWORD==="string"&&env.ADMIN_PASSWORD.length>=20,canPhoto:!!env.PHOTOS&&!storage.locked&&!storage.cleaning&&storage.bytes<storage.cap}
}
async function readable(env,id,sess){assert(validID(id),"Confession tidak sah.");const p=await by(env.DB,"SELECT * FROM posts WHERE id=?",id).first();assert(p&&(p.status==="approved"||(p.status==="pending"&&p.author===sess.id)||sess.admin),"Confession tidak tersedia.",404);return p}
async function publicPost(env,id,sess){const p=await readable(env,id,sess);assert(p.status==="approved","Confession belum diluluskan.",403);return p}
async function createPost(req,env,sess){
 await rate(env,req,sess,"post",6,DAY,20);
 assert(req.headers.get("Content-Type")?.startsWith("multipart/form-data;"),"Format penghantaran tidak sah.",415);
 const b=await limitedBody(req,3500000);let f;try{f=await new Response(b,{headers:{"Content-Type":req.headers.get("Content-Type")}}).formData()}catch{throw new HTTPError("Fail tidak dapat dibaca.")}
 let v;try{v=JSON.parse(f.get("data"))}catch{throw new HTTPError("Data tidak sah.")}
 assert(v&&typeof v==="object","Data tidak sah.");await challenge(env,req,v.proof,"post");
 const files=f.getAll("photos");assert(files.length<=4,"Maksimum empat gambar.");assert(!files.length||env.PHOTOS,"Penyimpanan gambar belum diaktifkan.",503);
 const content=validatePost(v,files.length>0),images=[];
 for(const file of files){assert(file instanceof Blob&&file.type==="image/jpeg"&&file.size<=800000,"Fail JPEG tidak sah atau terlalu besar.");images.push({id:uid(),bytes:sanitizeJPEG(await file.arrayBuffer())})}
 const id=uid(),now=Date.now(),keys=[];
 try{
  for(const img of images){await guardedPut(env,img.id,img.bytes,assert);keys.push(img.id)}
  await env.DB.batch([by(env.DB,"INSERT INTO posts(id,author,cat,title,body,poll,sensitive,status,created,updated) VALUES(?,?,?,?,?,?,?,'pending',?,?)",id,sess.id,content.cat,content.title,content.bodyText,content.poll?JSON.stringify(content.poll):null,content.sensitive,now,now),...images.map((img,i)=>by(env.DB,"INSERT INTO media(id,post_id,position,bytes) VALUES(?,?,?,?)",img.id,id,i,img.bytes.length)),...caseStatement(env.DB,sess.id,id,content.title+" "+content.bodyText)])
 }catch(e){await Promise.allSettled(keys.map(k=>deleteObject(env,k)));throw e}
 return json({id,status:"pending"},201)
}
async function route(req,env,sess,parts){
 const [action,id]=parts,db=env.DB,method=req.method;
 if(/^(ads-|safety-|storage-|asset$)/.test(action)){const r=await moduleRoute(req,env,sess,parts,{assert,str,json,body,sameOrigin,rate,challenge,hmac,limitedBody,sanitizeJPEG});if(r)return r;return json({error:"Laluan tidak tersedia."},404)}
 if(method==="GET"&&action==="bootstrap")return json(await bootstrap(env,sess));
 if(method==="GET"&&action==="media"){
  assert(validID(id),"Gambar tidak tersedia.",404);const media=await by(db,"SELECT post_id FROM media WHERE id=?",id).first();assert(media&&env.PHOTOS,"Gambar tidak tersedia.",404);await readable(env,media.post_id,sess);const object=await guardedGet(env,id,assert);assert(object,"Gambar tidak tersedia.",404);
  return new Response(object.body,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}})
 }
 if(method==="GET"&&action==="comments"){
  await publicPost(env,id,sess);return json({comments:await rows(by(db,"SELECT id,text,status,created FROM comments WHERE post_id=? AND (status='approved' OR (author=? AND status='pending')) ORDER BY created DESC LIMIT 60",id,sess.id))})
 }
 assert(method==="POST","Laluan tidak tersedia.",404);sameOrigin(req);
 if(action==="posts"){assert(env.BETA_OPEN==="true"||sess.admin,"Penghantaran beta belum dibuka.",503);return createPost(req,env,sess)}
 const v=await body(req);
 if(action==="admin-login"){
  await rate(env,req,sess,"login",5,15*60000,12);
  await challenge(env,req,v.proof,"login");
  assert(typeof env.ADMIN_PASSWORD==="string"&&env.ADMIN_PASSWORD.length>=20,"Admin belum dikonfigurasi.",503);
  const candidate=str(v.password||"",256);
  const [a,b]=await Promise.all([hmac(env.SESSION_SECRET,"password:"+candidate),hmac(env.SESSION_SECRET,"password:"+env.ADMIN_PASSWORD)]);
  assert(constantEqual(a,b),"Kata laluan tidak tepat.",401);
  const res=json({ok:true});res.headers.append("Set-Cookie",setCookie(adminCookie,await token(env,"admin",sess.id,6*3600000),21600));return res
 }
 if(action==="admin-logout"){const res=json({ok:true});res.headers.append("Set-Cookie",setCookie(adminCookie,"",0));return res}
 if(action==="moderate"){
  assert(sess.admin,"Akses moderator diperlukan.",403);assert(["approve","reject","approve-comment","reject-comment","remove-comment","sensitive","remove","dismiss"].includes(v.action),"Tindakan tidak sah.");
  assert(validID(v.id),"ID tidak sah.");
  if(v.action==="approve"||v.action==="reject")await by(db,"UPDATE posts SET status=?,updated=? WHERE id=? AND status='pending'",v.action==="approve"?"approved":"rejected",Date.now(),v.id).run();
  if(v.action==="sensitive")await by(db,"UPDATE posts SET sensitive=? WHERE id=? AND status='pending'",v.sensitive===true?1:0,v.id).run();
  if(v.action==="remove-comment"){assert(validID(v.comment),"Komen tidak sah.");await by(db,"UPDATE comments SET status='rejected' WHERE id=? AND post_id=? AND status='approved'",v.comment,v.id).run()}
  if(v.action==="approve-comment"||v.action==="reject-comment"){
   assert(validID(v.comment),"Komen tidak sah.");await by(db,"UPDATE comments SET status=? WHERE id=? AND post_id=? AND status='pending'",v.action==="approve-comment"?"approved":"rejected",v.comment,v.id).run()
  }
  if(v.action==="remove"||v.action==="dismiss"){
   const report=await by(db,"SELECT post_id FROM reports WHERE id=? AND status='pending'",v.id).first();assert(report,"Laporan tidak tersedia.",404);
   await db.batch([by(db,"UPDATE reports SET status='closed' WHERE id=?",v.id),...(v.action==="remove"?[by(db,"UPDATE posts SET status='removed',updated=? WHERE id=?",Date.now(),report.post_id)]:[])])
  }
  return json({ok:true})
 }
 assert(env.BETA_OPEN==="true"||sess.admin,"Interaksi beta belum dibuka.",503);
 assert(["like","bookmark","vote","comment","report"].includes(action),"Laluan tidak tersedia.",404);
 const p=await publicPost(env,v.id,sess);
 if(action==="like"||action==="bookmark"){
  await rate(env,req,sess,"reaction",100,3600000,300);const table=action==="like"?"reactions":"bookmarks";assert(typeof v.enabled==="boolean","Pilihan tidak sah.");
  await (v.enabled?by(db,"INSERT OR IGNORE INTO "+table+"(post_id,author) VALUES(?,?)",p.id,sess.id):by(db,"DELETE FROM "+table+" WHERE post_id=? AND author=?",p.id,sess.id)).run()
 }else if(action==="vote"){
  await rate(env,req,sess,"vote",30,3600000,90);const opts=parse(p.poll,[]);assert(Number.isInteger(v.choice)&&v.choice>=0&&v.choice<opts.length,"Pilihan undian tidak sah.");await by(db,"INSERT OR IGNORE INTO votes(post_id,author,choice) VALUES(?,?,?)",p.id,sess.id,v.choice).run()
 }else if(action==="comment"){
  await rate(env,req,sess,"comment",15,3600000,40);await challenge(env,req,v.proof,"comment");const text=str(v.text||"",600);assert(text&&!privateText(text),"Tulis komen tanpa maklumat peribadi.");await db.batch([by(db,"INSERT INTO comments(id,post_id,author,text,status,created) VALUES(?,?,?,?,'pending',?)",uid(),p.id,sess.id,text,Date.now()),...caseStatement(db,sess.id,p.id,text)])
 }else{
  await rate(env,req,sess,"report",10,3600000,30);await challenge(env,req,v.proof,"report");const detail=str(v.detail||"",500);assert(reasons.has(v.reason)&&!privateText(detail),"Laporan tidak sah.");await by(db,"INSERT OR IGNORE INTO reports(id,post_id,author,reason,detail,status,created) VALUES(?,?,?,?,?,'pending',?)",uid(),p.id,sess.id,v.reason,detail,Date.now()).run()
 }
 return json({ok:true})
}
export async function onRequest(context){
 const {request:req,env}=context;try{
  assert(config(env),"Konfigurasi pangkalan data atau sesi belum lengkap.",503);
  await ensureModules(env.DB);
  const sess=await session(req,env);
  let res;try{res=await route(req,env,sess,Array.isArray(context.params.path)?context.params.path:String(context.params.path||"").split("/").filter(Boolean))}catch(e){if(!(e instanceof HTTPError))console.error("UKMC API failure",e?.name||"Error");res=json({error:e instanceof HTTPError?e.message:"Perkhidmatan tidak tersedia. Cuba lagi."},e instanceof HTTPError?e.status:500)}
  if(sess.newCookie)res.headers.append("Set-Cookie",sess.newCookie);return res
 }catch(e){return json({error:e instanceof HTTPError?e.message:"Perkhidmatan tidak tersedia."},e instanceof HTTPError?e.status:500)}
}
