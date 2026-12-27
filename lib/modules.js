/* Private support, advertising and guarded R2 storage. No raw identity tracking. */
const DAY=86400000, CAP=9500000000, TARGET=7000000000;
const migrations=[
"CREATE TABLE IF NOT EXISTS safety_cases(id TEXT PRIMARY KEY, owner TEXT NOT NULL, post_id TEXT, reason TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','review','closed')), created INTEGER NOT NULL, updated INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS safety_owner ON safety_cases(owner,updated DESC)",
"CREATE INDEX IF NOT EXISTS safety_post ON safety_cases(post_id,status)",
"CREATE TABLE IF NOT EXISTS private_messages(id TEXT PRIMARY KEY, thread TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('safety','ads')), sender TEXT NOT NULL CHECK(sender IN ('admin','visitor')), text TEXT NOT NULL, asset TEXT, created INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS private_messages_thread ON private_messages(kind,thread,created)",
"CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY, action TEXT NOT NULL, target TEXT NOT NULL, created INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS packages(id TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL, days INTEGER NOT NULL, placement TEXT NOT NULL)",
"INSERT OR IGNORE INTO packages VALUES ('featured','Featured Banner',3000,7,'banner'),('sponsored','Sponsored Post',1500,3,'feed'),('campaign','Campus Campaign',6000,14,'both')",
"CREATE TABLE IF NOT EXISTS ads(id TEXT PRIMARY KEY, owner TEXT NOT NULL, code_hash TEXT NOT NULL, title TEXT NOT NULL, brand TEXT NOT NULL, description TEXT NOT NULL, destination TEXT NOT NULL, package_name TEXT NOT NULL, price INTEGER NOT NULL, days INTEGER NOT NULL, placement TEXT NOT NULL, poster TEXT, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','payment','scheduled','rejected','ended')), qr TEXT, receipt TEXT, payment_reference TEXT NOT NULL DEFAULT '', starts INTEGER, ends INTEGER, created INTEGER NOT NULL, updated INTEGER NOT NULL, impressions INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0)",
"CREATE INDEX IF NOT EXISTS ads_owner ON ads(owner,updated DESC)",
"CREATE INDEX IF NOT EXISTS ads_active ON ads(status,starts,ends)",
"CREATE TRIGGER IF NOT EXISTS ads_no_overlap BEFORE UPDATE OF status,starts,ends ON ads WHEN NEW.status='scheduled' BEGIN SELECT CASE WHEN EXISTS(SELECT 1 FROM ads a WHERE a.id!=NEW.id AND a.status='scheduled' AND a.starts<NEW.ends AND a.ends>NEW.starts AND (a.placement=NEW.placement OR a.placement='both' OR NEW.placement='both')) THEN RAISE(ABORT,'ADS_SLOT_OCCUPIED') END; END",
"CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, type TEXT NOT NULL, thread TEXT, created INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS app_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)",
"CREATE TABLE IF NOT EXISTS storage_objects(id TEXT PRIMARY KEY, bytes INTEGER NOT NULL, created INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS storage_control(id INTEGER PRIMARY KEY CHECK(id=1), bytes INTEGER NOT NULL DEFAULT 0, cleaning INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0)",
"INSERT OR IGNORE INTO storage_control(id) VALUES(1)",
"CREATE TRIGGER IF NOT EXISTS object_reserve BEFORE INSERT ON storage_objects BEGIN SELECT CASE WHEN (SELECT locked FROM storage_control WHERE id=1)=1 OR (SELECT bytes FROM storage_control WHERE id=1)+NEW.bytes>9500000000 THEN RAISE(ABORT,'STORAGE_LIMIT') END; END",
"CREATE TRIGGER IF NOT EXISTS object_add AFTER INSERT ON storage_objects BEGIN UPDATE storage_control SET bytes=bytes+NEW.bytes WHERE id=1; END",
"CREATE TRIGGER IF NOT EXISTS object_remove AFTER DELETE ON storage_objects BEGIN UPDATE storage_control SET bytes=MAX(0,bytes-OLD.bytes) WHERE id=1; END",
"CREATE TABLE IF NOT EXISTS storage_ops(period TEXT NOT NULL, class TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(period,class))",
"CREATE TABLE IF NOT EXISTS media_expired(post_id TEXT PRIMARY KEY)",
"CREATE TABLE IF NOT EXISTS ad_metrics(ad TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY(ad,day,kind,visitor))"
];
const init=new WeakMap();
export async function ensureModules(db){
 if(!init.has(db))init.set(db,(async()=>{
  // Additive migration only; do not touch existing posts/comments.
  try{const v=await q(db,"SELECT value FROM app_settings WHERE key='schema_v3'").first();if(v?.value==="1")return}catch{}
  await db.batch(migrations.map(s=>db.prepare(s).bind()));
  await db.prepare("INSERT OR IGNORE INTO storage_objects(id,bytes,created) SELECT m.id,m.bytes,p.created FROM media m JOIN posts p ON p.id=m.post_id WHERE NOT EXISTS(SELECT 1 FROM storage_objects o WHERE o.id=m.id)").bind().run();
  await q(db,"INSERT OR IGNORE INTO app_settings(key,value) VALUES('schema_v3','1')").run();
 })().catch(e=>{init.delete(db);throw e}));
 return init.get(db)
}
const q=(db,s,...a)=>db.prepare(s).bind(...a);
const all=async(st)=>(await st.all()).results||[];
const random=()=>crypto.randomUUID();
const now=()=>Date.now();
export const crisisRisk=text=>/\b(?:bunuh diri|nak mati|mahu mati|ingin mati|akhiri hidup|tamatkan hidup|cederakan diri|suicide|kill myself|end my life|self[- ]harm|tak mahu hidup|tak nak hidup)\b/i.test(text);
export function caseStatement(db,owner,post,text){
 if(!crisisRisk(text))return [];
 return [q(db,"INSERT INTO safety_cases(id,owner,post_id,reason,excerpt,created,updated) VALUES(?,?,?,?,?,?,?)",random(),owner,post,"Tanda risiko dalam kandungan; perlu semakan manusia",text.slice(0,1500),now(),now())]
}
const audit=(db,action,target)=>q(db,"INSERT INTO audit(id,action,target,created) VALUES(?,?,?,?)",random(),action,target,now());
function limits(env){return {cap:CAP,target:TARGET,aDay:3000,bDay:15000,aMonth:800000,bMonth:8000000}}
async function ops(env,kind,assert){
 const date=new Date().toISOString().slice(0,10),month=date.slice(0,7),lim=limits(env),maxDay=kind==="A"?lim.aDay:lim.bDay,maxMonth=kind==="A"?lim.aMonth:lim.bMonth;
 // Count attempts before R2 operations, including failures. Daily gate is deliberately conservative.
 for(const [period,max] of [[date,maxDay],[month,maxMonth]]){
  const r=await q(env.DB,"INSERT INTO storage_ops(period,class,n) VALUES(?,?,1) ON CONFLICT(period,class) DO UPDATE SET n=n+1 WHERE n<? RETURNING n",period,kind,max).first();
  assert(r,"Kuota operasi gambar sementara dicapai. Cuba kemudian.",429)
 }
}
export async function storageStatus(env){
 const c=await q(env.DB,"SELECT bytes,cleaning,locked FROM storage_control WHERE id=1").first(),date=new Date().toISOString().slice(0,10);
 const counters=await all(q(env.DB,"SELECT period,class,n FROM storage_ops WHERE period IN (?,?)",date,date.slice(0,7)));
 return {...c,...limits(env),available:!!env.PHOTOS,counters,date}
}
export async function guardedGet(env,id,assert){await ops(env,"B",assert);return env.PHOTOS.get(id)}
export async function deleteObject(env,id){
 if(!env.PHOTOS)return false;
 try{await env.PHOTOS.delete(id);await q(env.DB,"DELETE FROM storage_objects WHERE id=?",id).run();return true}catch{return false}
}
async function cleanup(env){
 if(!env.PHOTOS)return 0;
 const db=env.DB,c=await q(db,"SELECT bytes,cleaning FROM storage_control WHERE id=1").first();
 if(c.bytes<=TARGET){await q(db,"UPDATE storage_control SET cleaning=0 WHERE id=1").run();return 0}
 if(!c.cleaning)return 0;
 // Never touch pending posts or any active safety case. Prefer rejected/removed, then old approved.
 const candidates=await all(q(db,"SELECT m.id,m.post_id,m.bytes FROM media m JOIN posts p ON p.id=m.post_id WHERE NOT EXISTS(SELECT 1 FROM safety_cases s WHERE s.post_id=p.id AND s.status!='closed') AND ((p.status IN ('rejected','removed') AND p.updated<?) OR (p.status='approved' AND p.created<?)) ORDER BY CASE WHEN p.status='approved' THEN 1 ELSE 0 END,p.created LIMIT 12",now()-7*DAY,now()-30*DAY));
 let removed=0,bytes=c.bytes;
 for(const m of candidates){
  if(bytes<=TARGET)break;
  // Re-check protection and delete row first: a failed R2 delete still occupies the reservation.
  const eligible=await q(db,"DELETE FROM media WHERE id=? AND NOT EXISTS(SELECT 1 FROM safety_cases WHERE post_id=? AND status!='closed') RETURNING id",m.id,m.post_id).first();
  if(!eligible)continue;
  await q(db,"INSERT OR IGNORE INTO media_expired(post_id) VALUES(?)",m.post_id).run();
  if(await deleteObject(env,m.id)){removed++;bytes-=m.bytes}
 }
 // Retry orphaned reservations (failed/interrupted uploads or deletes) after a day. Never remove ad or QR assets.
 const orphans=await all(q(db,"SELECT o.id,o.bytes FROM storage_objects o WHERE o.created<? AND NOT EXISTS(SELECT 1 FROM media WHERE id=o.id) AND NOT EXISTS(SELECT 1 FROM assets WHERE id=o.id) LIMIT 12",now()-DAY));
 for(const o of orphans){if(bytes<=TARGET)break;if(await deleteObject(env,o.id)){removed++;bytes-=o.bytes}}
 if(removed)await audit(db,"storage_auto_cleanup",String(removed)).run();
 await q(db,"UPDATE storage_control SET cleaning=CASE WHEN bytes<=? THEN 0 ELSE 1 END WHERE id=1",TARGET).run();
 return removed
}
export async function guardedPut(env,id,bytes,assert){
 const db=env.DB;assert(env.PHOTOS,"Penyimpanan gambar belum diaktifkan.",503);
 const status=await q(db,"SELECT bytes,locked,cleaning FROM storage_control WHERE id=1").first();
 assert(!status.locked,"Muat naik gambar dihentikan oleh admin.",503);
 if(status.cleaning||status.bytes+bytes.length>=CAP){await q(db,"UPDATE storage_control SET cleaning=1 WHERE id=1").run();await cleanup(env);assert((await q(db,"SELECT cleaning FROM storage_control WHERE id=1").first()).cleaning===0,"Storage hampir penuh. Muat naik dihentikan sementara.",503)}
 await ops(env,"A",assert);
 // Trigger and conditional insert enforce a global atomic cap even with concurrent requests.
 const reserved=await q(db,"INSERT INTO storage_objects(id,bytes,created) SELECT ?,?,? WHERE (SELECT bytes FROM storage_control WHERE id=1)+?< ? AND (SELECT locked FROM storage_control WHERE id=1)=0 AND (SELECT cleaning FROM storage_control WHERE id=1)=0 RETURNING id",id,bytes.length,now(),bytes.length,CAP).first();
 if(!reserved){await q(db,"UPDATE storage_control SET cleaning=1 WHERE id=1").run();assert(false,"Storage hampir penuh. Muat naik dihentikan sementara.",503)}
 try{await env.PHOTOS.put(id,bytes,{httpMetadata:{contentType:"image/jpeg"}})}catch(e){await deleteObject(env,id);throw e}
}
const valid=x=>typeof x==="string"&&/^[0-9a-f-]{36}$/.test(x);
const adCols="id,title,brand,description,destination,poster,package_name,price,days,placement,status,qr,receipt,payment_reference,starts,ends,created,updated,impressions,clicks";
export async function moduleBootstrap(env,sess){
 const db=env.DB,t=now();
 const ads=await all(q(db,"SELECT id,title,brand,description,destination,poster,placement FROM ads WHERE status='scheduled' AND starts<=? AND ends>? ORDER BY starts DESC LIMIT 6",t,t));
 const packages=await all(q(db,"SELECT * FROM packages ORDER BY price"));
 const mineAds=await all(q(db,"SELECT id,title,status,starts,ends,updated"+" FROM ads WHERE owner=? ORDER BY updated DESC LIMIT 25",sess.id));
 const mySafety=await all(q(db,"SELECT id,status,created,updated FROM safety_cases WHERE owner=? AND status!='closed' ORDER BY updated DESC LIMIT 15",sess.id));
 const response={ads,packages,mineAds,mySafety};
 if(env.PHOTOS&&(await q(db,"SELECT cleaning FROM storage_control WHERE id=1").first())?.cleaning){const leased=await q(db,"INSERT INTO app_settings(key,value) VALUES('cleanup_lease',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(app_settings.value AS INTEGER)<? RETURNING value",String(t),t-60000).first();if(leased)await cleanup(env)}
 if(sess.admin){
  response.adminAds=await all(q(db,"SELECT id,title,brand,price,status,starts,ends,updated,impressions,clicks"+" FROM ads ORDER BY updated DESC LIMIT 60"));
  response.safetyCases=await all(q(db,"SELECT id,post_id,reason,status,created,updated FROM safety_cases ORDER BY CASE WHEN status='closed' THEN 1 ELSE 0 END,updated DESC LIMIT 60"));
  response.storage=await storageStatus(env);
  response.audit=await all(q(db,"SELECT action,target,created FROM audit ORDER BY created DESC LIMIT 30"));
  response.companyQR=(await q(db,"SELECT value FROM app_settings WHERE key='companyQR'").first())?.value||"";
 }
 return response
}
export async function moduleRoute(req,env,sess,parts,h){
 const [action,id]=parts,db=env.DB,{assert,str,json,body,sameOrigin,rate,challenge,hmac,limitedBody,sanitizeJPEG}=h;
 const owner=(row)=>{assert(row&&(sess.admin||row.owner===sess.id),"Permohonan tidak tersedia.",404);return row};
 const getAd=async(id)=>{assert(valid(id),"ID tidak sah.");return owner(await q(db,"SELECT * FROM ads WHERE id=?",id).first())};
 const getCase=async(id)=>{assert(valid(id),"ID tidak sah.");return owner(await q(db,"SELECT * FROM safety_cases WHERE id=?",id).first())};
 const admin=()=>assert(sess.admin,"Akses admin diperlukan.",403);
 const open=()=>assert(env.BETA_OPEN==="true"||sess.admin,"Perkhidmatan belum dibuka.",503);
 const messages=async(kind,id)=>all(q(db,"SELECT id,sender,text,asset,created FROM (SELECT id,sender,text,asset,created FROM private_messages WHERE kind=? AND thread=? ORDER BY created DESC LIMIT 100) ORDER BY created",kind,id));
 const addMessage=(kind,id,text,asset=null)=>q(db,"INSERT INTO private_messages(id,thread,kind,sender,text,asset,created) VALUES(?,?,?,?,?,?,?)",random(),id,kind,sess.admin?"admin":"visitor",text,asset,now());
 if(req.method==="GET"){
  if(action==="ads-chat"){const a=await getAd(id);if(sess.admin)await audit(db,"ads_read",id).run();return json({ad:Object.fromEntries(adCols.split(",").map(k=>[k,a[k]])),messages:await messages("ads",id)})}
  if(action==="safety-chat"){const c=await getCase(id);if(sess.admin)await audit(db,"safety_read",id).run();return json({case:{id:c.id,status:c.status,excerpt:sess.admin?c.excerpt:undefined},messages:await messages("safety",id)})}
  if(action==="asset"){
   assert(valid(id)&&env.PHOTOS,"Gambar tidak tersedia.",404);const a=await q(db,"SELECT * FROM assets WHERE id=?",id).first();assert(a,"Gambar tidak tersedia.",404);
   if(!sess.admin){
    if(a.type==="qr")assert(await q(db,"SELECT id FROM ads WHERE owner=? AND qr=? AND status IN ('payment','scheduled','ended') LIMIT 1",sess.id,id).first(),"Gambar tidak tersedia.",404);
    else if(a.type==="poster"){const ad=await q(db,"SELECT owner,status,starts,ends FROM ads WHERE id=? AND poster=?",a.thread,id).first();assert(ad&&(ad.owner===sess.id||(ad.status==="scheduled"&&ad.starts<=now()&&ad.ends>now())),"Gambar tidak tersedia.",404)}
    else {assert(a.type==="receipt","Gambar tidak tersedia.",404);await getAd(a.thread)}
   }else if(a.type!=="poster")await audit(db,"private_asset_read",id).run();
   const obj=await guardedGet(env,id,assert);assert(obj,"Gambar tidak tersedia.",404);return new Response(obj.body,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}})
  }
  return null
 }
 if(!["ads-create","ads-access","ads-chat","ads-action","ads-upload","ads-package","ads-metric","safety-create","safety-chat","safety-action","safety-flag","storage-action"].includes(action))return null;
 assert(req.method==="POST","Laluan tidak tersedia.",404);sameOrigin(req);open();
 if(action==="ads-upload"){
  await rate(env,req,sess,"asset-upload",8,DAY,25);
  const blob=await limitedBody(req,810000);assert(req.headers.get("Content-Type")==="image/jpeg","JPEG diperlukan.",415);
  const type=req.headers.get("X-Asset-Type"),thread=req.headers.get("X-Thread-ID")||null;
  assert(["poster","receipt","qr"].includes(type),"Jenis lampiran tidak sah.");
  if(type==="qr"){admin();assert(!thread,"QR tidak sah.")}
  else{const ad=await getAd(thread);assert(type==="poster"?ad.status==="pending":ad.status==="payment","Status permohonan tidak membenarkan lampiran.",403);assert(!sess.admin,"Lampiran ini dihantar oleh pengiklan.",403);assert(!ad[type],"Lampiran sudah tersedia; hubungi admin melalui chat.",409)}
  const bytes=sanitizeJPEG(await blob.arrayBuffer()),asset=random();
  await guardedPut(env,asset,bytes,assert);
  try{
   await db.batch([q(db,"INSERT INTO assets(id,type,thread,created) VALUES(?,?,?,?)",asset,type,thread,now()),type==="qr"?q(db,"INSERT INTO app_settings(key,value) VALUES('companyQR',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",asset):q(db,"UPDATE ads SET "+type+"=?,updated=? WHERE id=?",asset,now(),thread),...(thread?[addMessage("ads",thread,type==="receipt"?"Bukti pembayaran dilampirkan.":"Poster dilampirkan.",asset)]:[]),audit(db,"asset_"+type,asset)])
  }catch(e){await deleteObject(env,asset);throw e}
  return json({ok:true})
 }
 const v=await body(req);
 if(action==="safety-create"){
  await rate(env,req,sess,"safety-create",3,DAY,10);await challenge(env,req,v.proof,"safety");
  const message=str(v.text||"",1500);assert(message&&v.agree===true,"Sahkan persetujuan dan tulis mesej.");
  const cid=random();await db.batch([q(db,"INSERT INTO safety_cases(id,owner,reason,excerpt,created,updated) VALUES(?,?,?,?,?,?)",cid,sess.id,"Permintaan bantuan sukarela",message,now(),now()),addMessage("safety",cid,message)]);
  return json({id:cid},201)
 }
 if(action==="safety-chat"){
  const c=await getCase(id);assert(c.status!=="closed","Kes telah ditutup.",409);await rate(env,req,sess,"safety-msg",30,3600000,70);const text=str(v.text||"",1500);assert(text,"Mesej kosong.");
  // Location/contact is voluntary and explicitly consented to; never captured automatically.
  let content=text;
  if(v.location!==undefined){assert(v.consent===true,"Persetujuan lokasi diperlukan.");assert(typeof v.location==="string","Lokasi tidak sah.");content+="\nLokasi dikongsi secara sukarela: "+str(v.location,250)}
  await db.batch([addMessage("safety",id,content),q(db,"UPDATE safety_cases SET updated=? WHERE id=?",now(),id),...(sess.admin?[audit(db,"safety_reply",id)]:[])]);
  return json({ok:true})
 }
 if(action==="safety-flag"){admin();assert(valid(id),"ID tidak sah.");const p=await q(db,"SELECT id,author,title,body FROM posts WHERE id=?",id).first();assert(p,"Confession tidak tersedia.",404);let caseId=(await q(db,"SELECT id FROM safety_cases WHERE post_id=? AND owner=? AND status!='closed' LIMIT 1",id,p.author).first())?.id;if(!caseId){caseId=random();await db.batch([q(db,"INSERT INTO safety_cases(id,owner,post_id,reason,excerpt,created,updated) VALUES(?,?,?,?,?,?,?)",caseId,p.author,id,"Ditanda oleh admin",(p.title+" "+p.body).slice(0,1500),now(),now()),audit(db,"safety_flag",caseId)])}return json({id:caseId})}
 if(action==="safety-action"){admin();const c=await getCase(id);assert(["open","review","closed"].includes(v.status),"Status tidak sah.");await db.batch([q(db,"UPDATE safety_cases SET status=?,updated=? WHERE id=?",v.status,now(),c.id),audit(db,"safety_"+v.status,c.id)]);return json({ok:true})}
 if(action==="ads-create"){
  await rate(env,req,sess,"ads-create",3,DAY,10);await challenge(env,req,v.proof,"ads");
  const pkg=await q(db,"SELECT * FROM packages WHERE id=?",v.package||"").first(),title=str(v.title||"",100),brand=str(v.brand||"",80),description=str(v.description||"",600);
  assert(pkg&&title&&brand&&description&&v.agree===true,"Lengkapkan permohonan dan persetujuan.");
  let destination=str(v.destination||"",300);if(destination){let u;try{u=new URL(destination)}catch{}assert(u?.protocol==="https:"&&!u.username&&!u.password,"Pautan mesti HTTPS.");destination=u.href}
  const aid=random(),code=crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-",""),hash=await hmac(env.SESSION_SECRET,"ads:"+aid+":"+code);
  await db.batch([q(db,"INSERT INTO ads(id,owner,code_hash,title,brand,description,destination,package_name,price,days,placement,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",aid,sess.id,hash,title,brand,description,destination,pkg.name,pkg.price,pkg.days,pkg.placement,now(),now()),q(db,"INSERT INTO private_messages(id,thread,kind,sender,text,created) VALUES(?,?,'ads','admin',?,?)",random(),aid,"Permohonan diterima. Tunggu semakan admin sebelum membuat bayaran.",now())]);
  return json({id:aid,code},201)
 }
 if(action==="ads-access"){
  await rate(env,req,sess,"ads-access",5,3600000,15);assert(valid(v.id)&&typeof v.code==="string"&&/^[a-f0-9]{64}$/.test(v.code),"ID atau kod tidak sah.");
  const hash=await hmac(env.SESSION_SECRET,"ads:"+v.id+":"+v.code);
  const a=await q(db,"UPDATE ads SET owner=? WHERE id=? AND code_hash=? RETURNING id",sess.id,v.id,hash).first();assert(a,"ID atau kod tidak tepat.",404);return json({ok:true,id:a.id})
 }
 if(action==="ads-chat"){
  const a=await getAd(id);await rate(env,req,sess,"ads-msg",30,3600000,80);let text=str(v.text||"",1200);assert(text,"Mesej kosong.");
  await db.batch([addMessage("ads",a.id,text),q(db,"UPDATE ads SET updated=? WHERE id=?",now(),a.id),...(sess.admin?[audit(db,"ads_reply",a.id)]:[])]);return json({ok:true})
 }
 if(action==="ads-action"){
  const a=await getAd(id);
  if(v.action==="reference"){assert(!sess.admin&&a.status==="payment","Bayaran belum dibuka.",403);const reference=str(v.reference||"",120);assert(reference,"Rujukan diperlukan.");await db.batch([q(db,"UPDATE ads SET payment_reference=?,updated=? WHERE id=?",reference,now(),id),addMessage("ads",id,"Rujukan bayaran: "+reference)]);return json({ok:true})}
  admin();let statements=[],message="",messageAsset=null;
  if(v.action==="approve"){
   assert(a.status==="pending","Permohonan telah diproses.",409);const qr=(await q(db,"SELECT value FROM app_settings WHERE key='companyQR'").first())?.value;assert(qr&&env.PHOTOS,"Muat naik QR bank syarikat dalam Settings dahulu.",503);
   statements=[q(db,"UPDATE ads SET status='payment',qr=?,updated=? WHERE id=? AND status='pending'",qr,now(),id)];messageAsset=qr;message="Permohonan diluluskan. Bayar RM"+(a.price/100).toFixed(2)+" melalui QR syarikat dan hantar bukti atau rujukan dalam chat."
  }else if(v.action==="schedule"){
   assert(a.status==="payment"&&(a.receipt||a.payment_reference)&&v.verified===true,"Semak bayaran sebenar dan sahkan dahulu.",409);
   const starts=Number(v.starts);assert(Number.isFinite(starts)&&starts>=now()-600000&&starts<=now()+180*DAY,"Tarikh mula tidak sah.");
   const occupied=await q(db,"SELECT id FROM ads WHERE id!=? AND status='scheduled' AND starts<? AND ends>? AND (placement=? OR placement='both' OR ?='both') LIMIT 1",id,starts+a.days*DAY,starts,a.placement,a.placement).first();assert(!occupied,"Slot iklan bertindih dengan tempahan lain. Pilih tarikh lain dan maklumkan pengiklan.",409);
   statements=[q(db,"UPDATE ads SET status='scheduled',starts=?,ends=?,updated=? WHERE id=? AND status='payment'",starts,starts+a.days*DAY,now(),id)];message="Bayaran disahkan oleh admin. Iklan dijadualkan sehingga "+new Date(starts+a.days*DAY).toISOString().slice(0,10)+"."
  }else if(v.action==="reject"){assert(a.status==="pending","Hanya permohonan menunggu boleh ditolak.",409);statements=[q(db,"UPDATE ads SET status='rejected',updated=? WHERE id=? AND status='pending'",now(),id)];message="Permohonan tidak diluluskan."}
  else if(v.action==="end"){assert(a.status==="scheduled","Iklan tidak aktif.",409);statements=[q(db,"UPDATE ads SET status='ended',updated=? WHERE id=? AND status='scheduled'",now(),id)];message="Iklan ditamatkan oleh admin."}
  else assert(false,"Tindakan tidak sah.");
  await db.batch([...statements,addMessage("ads",id,message,messageAsset),audit(db,"ads_"+v.action,id)]);return json({ok:true})
 }
 if(action==="ads-package"){
  admin();const price=Number(v.price),days=Number(v.days);assert(["featured","sponsored","campaign"].includes(v.id)&&Number.isInteger(price)&&price>=100&&price<=1000000&&Number.isInteger(days)&&days>=1&&days<=90,"Harga atau tempoh tidak sah.");await db.batch([q(db,"UPDATE packages SET price=?,days=? WHERE id=?",price,days,v.id),audit(db,"package_update",v.id)]);return json({ok:true})
 }
 if(action==="ads-metric"){
  assert(valid(v.id)&&["impressions","clicks"].includes(v.kind),"Data tidak sah.");
  const ad=await q(db,"SELECT id FROM ads WHERE id=? AND status='scheduled' AND starts<=? AND ends>?",v.id,now(),now()).first();if(ad){
   const day=new Date().toISOString().slice(0,10),visitor=await hmac(env.SESSION_SECRET,"ad-metric:"+day+":"+sess.id);
   // Dedupe by rotating daily hash; no IP or device tracking.
   await rate(env,req,sess,"ads-metric",30,3600000,150);
   const count=await q(db,"INSERT OR IGNORE INTO ad_metrics(ad,day,kind,visitor) VALUES(?,?,?,?) RETURNING ad",v.id,day,v.kind,visitor).first();
   if(count)await q(db,"UPDATE ads SET "+v.kind+"="+v.kind+"+1 WHERE id=?",v.id).run();
  }return json({ok:true})
 }
 if(action==="storage-action"){admin();if(v.action==="cleanup"){const removed=await cleanup(env);return json({ok:true,removed})}assert(["lock","unlock"].includes(v.action),"Tindakan tidak sah.");await db.batch([q(db,"UPDATE storage_control SET locked=? WHERE id=1",v.action==="lock"?1:0),audit(db,"storage_"+v.action,"R2")]);return json({ok:true})}
 return null
}
