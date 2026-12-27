import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {onRequest,sanitizeJPEG} from "../functions/api/[[path]].js";
const root=new URL("../",import.meta.url),origin="https://ukmc.pages.dev";
class D1 {
 constructor(){this.db=new DatabaseSync(":memory:");this.db.exec(fs.readFileSync(new URL("schema.sql",root),"utf8"))}
 prepare(sql){const db=this.db;return{bind(...values){return {all:async()=>({results:db.prepare(sql).all(...values)}),first:async()=>db.prepare(sql).get(...values)||null,run:async()=>db.prepare(sql).run(...values),_run:()=>db.prepare(sql).run(...values)}}}}
 async batch(stmts){this.db.exec("BEGIN");try{const r=stmts.map(x=>x._run());this.db.exec("COMMIT");return r}catch(e){this.db.exec("ROLLBACK");throw e}}
}
const fixture=Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/4QBIRXhpZgAATU0AKgAAAAgAAQEOAAIAAAAlAAAAGgAAAABUZXN0IG1ldGFkYXRhIHNob3VsZCBuZXZlciBiZSBzdG9yZWQAAP/bAEMABQMEBAQDBQQEBAUFBQYHDAgHBwcHDwsLCQwRDxISEQ8RERMWHBcTFBoVEREYIRgaHR0fHx8TFyIkIh4kHB4fHv/bAEMBBQUFBwYHDggIDh4UERQeHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHv/AABEIABAAEAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AMGiiiv1s9U//9k=", "base64");
function environment(open="true"){
 return {DB:new D1(),SESSION_SECRET:"test-session-key-never-production-use-123456789",ADMIN_PASSWORD:"test-only-password-12345678910",TURNSTILE_SITE_KEY:"test-key",TURNSTILE_SECRET:"test-secret",BETA_OPEN:open}

}
class Client{
 constructor(env,ip){this.env=env;this.ip=ip;this.cookies=new Map()}
 async req(path,data,opts={}){
  const headers=new Headers({"CF-Connecting-IP":this.ip,"Cookie":[...this.cookies].map(([k,v])=>k+"="+v).join("; ")});
  let method=data!==undefined?"POST":"GET",body=null;
  if(data!==undefined){headers.set("Origin",opts.origin||origin);headers.set("Sec-Fetch-Site",opts.site||"same-origin");if(data instanceof FormData)body=data;else{headers.set("Content-Type","application/json");body=JSON.stringify(data)}}
  const res=await onRequest({request:new Request(origin+"/api/"+path,{method,headers,body}),env:this.env,params:{path:path.split("/")}});
  for(const cookie of res.headers.getSetCookie()){const [name,...rest]=cookie.split(";")[0].split("=");const value=rest.join("=");if(value)this.cookies.set(name,value);else this.cookies.delete(name)}
  return res
 }
 async json(path,data,opts){const res=await this.req(path,data,opts);return{code:res.status,body:await res.json()}}
}
function confession(token="post",image=false){
 const fd=new FormData();fd.append("data",JSON.stringify({cat:"campus",title:"Ujian",body:"Ini confession ujian dengan data sintetik.",poll:["A","B"],sensitive:true,agree:true,proof:token}));
 if(image)fd.append("photos",new Blob([fixture],{type:"image/jpeg"}),"test.jpg");return fd
}
const previousFetch=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{
 if(String(url).includes("/turnstile/v0/siteverify")){
  const action=opts.body.get("response");
  return Response.json({success:action!=="bad",hostname:"ukmc.pages.dev",action})
 }
 return previousFetch(url,opts)
};
test("JPEG sanitizer removes EXIF and refuses appended content",()=>{
 const clean=sanitizeJPEG(fixture);assert.equal(clean[0],255);assert.equal(clean.at(-1),217);
 assert.ok(fixture.includes(Buffer.from("Test metadata")));
 assert.ok(!Buffer.from(clean).includes(Buffer.from("Test metadata")));
 assert.throws(()=>sanitizeJPEG(Buffer.concat([fixture,Buffer.from("extra")])),/tambahan/);
 assert.throws(()=>sanitizeJPEG(new Uint8Array(100)),/JPEG/);
});
test("closed beta, text-only moderation, comments, vote and report lifecycle",async()=>{
 const env=environment("false"),a=new Client(env,"192.0.2.1"),b=new Client(env,"192.0.2.2"),admin=new Client(env,"192.0.2.3");
 let result=await a.json("bootstrap");assert.equal(result.code,200);assert.equal(result.body.canPost,false);assert.equal(result.body.posts.length,0);
 assert.equal((await a.json("posts",confession())).code,503);
 assert.equal((await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"})).code,200);
 assert.equal((await admin.json("bootstrap")).body.canPost,true);
 env.BETA_OPEN="true";
 assert.equal((await a.json("posts",confession("bad"))).code,403);
 assert.equal((await a.json("posts",confession(),{origin:"https://external.example",site:"cross-site"})).code,403);
 assert.equal((await a.json("posts",confession("post",true))).code,415);
 const created=await a.json("posts",confession("post"));assert.equal(created.code,201,JSON.stringify(created.body));const id=created.body.id;
 const own=(await a.json("bootstrap")).body.posts.find(x=>x.id===id);assert.equal(own.status,"pending");assert.equal(own.mine,true);assert.equal(own.photos.length,0);
 assert.equal((await b.json("bootstrap")).body.posts.length,0);assert.equal((await a.req("media/"+crypto.randomUUID())).status,404);
 assert.equal((await b.json("moderate",{action:"approve",id})).code,403);
 assert.equal((await admin.json("moderate",{action:"approve",id})).code,200);
 const shared=(await b.json("bootstrap")).body.posts.find(x=>x.id===id);assert.ok(shared);assert.equal(shared.mine,false);assert.equal(shared.status,"approved");assert.equal("author" in shared,false);

 assert.equal((await b.json("comment",{id,text:"Komen ujian",proof:"comment"})).code,200);
 assert.equal((await a.json("comments/"+id)).body.comments.length,0);
 const bcomment=(await b.json("comments/"+id)).body.comments[0];assert.equal(bcomment.status,"pending");
 assert.equal((await admin.json("moderate",{action:"approve-comment",id,comment:bcomment.id})).code,200);
 assert.equal((await a.json("comments/"+id)).body.comments[0].status,"approved");
 assert.equal((await b.json("like",{id,enabled:true})).code,200);
 assert.equal((await b.json("bookmark",{id,enabled:true})).code,200);
 assert.equal((await b.json("vote",{id,choice:1})).code,200);
 assert.equal((await b.json("vote",{id,choice:0})).code,200);
 let bstate=(await b.json("bootstrap")).body;assert.equal(bstate.votes[id],1);assert.equal(bstate.likes[id],true);assert.equal(bstate.bookmarks[id],true);
 assert.equal((await b.json("report",{id,reason:"Kandungan tidak sesuai",detail:"Semak gambar",proof:"report"})).code,200);
 let queue=(await admin.json("bootstrap")).body;assert.equal(queue.reports.length,1);
 assert.equal((await admin.json("moderate",{id:queue.reports[0].id,action:"remove"})).code,200);

 assert.equal((await b.json("bootstrap")).body.posts.length,0);
 assert.equal((await admin.json("admin-logout",{})).code,200);
 assert.equal((await admin.json("moderate",{id,action:"approve"})).code,403);
 env.DB.db.close();
});

test("rejected and removed content disappears from author profile and activities without deleting the moderation record",async()=>{
 const env=environment("true"),a=new Client(env,"192.0.2.10"),b=new Client(env,"192.0.2.11"),admin=new Client(env,"192.0.2.12");
 assert.equal((await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"})).code,200);
 const rejected=(await a.json("posts",confession("post"))).body.id;
 const waiting=(await a.json("posts",confession())).body.id;
 let mine=(await a.json("bootstrap")).body;

 assert.ok(mine.activities.some(x=>x.text.includes(rejected.slice(0,8))));
 assert.equal((await admin.json("moderate",{action:"reject",id:rejected})).code,200);
 mine=(await a.json("bootstrap")).body;
 assert.ok(!mine.posts.some(p=>p.id===rejected));assert.ok(!mine.activities.some(x=>x.text.includes(rejected.slice(0,8))));
 assert.ok(mine.posts.some(p=>p.id===waiting&&p.status==="pending"));
 assert.ok(mine.activities.some(x=>x.text.includes(waiting.slice(0,8))));

 assert.equal(env.DB.db.prepare("SELECT status FROM posts WHERE id=?").get(rejected).status,"rejected");
 assert.equal((await admin.json("moderate",{action:"approve",id:waiting})).code,200);
 assert.equal((await b.json("comment",{id:waiting,text:"Komen ujian ditolak",proof:"comment"})).code,200);
 const c=(await b.json("comments/"+waiting)).body.comments[0];
 assert.equal(c.status,"pending");
 assert.ok((await b.json("bootstrap")).body.activities.some(x=>x.text.includes("Komen #"+waiting.slice(0,8))));
 assert.equal((await admin.json("moderate",{action:"reject-comment",id:waiting,comment:c.id})).code,200);
 assert.equal((await b.json("comments/"+waiting)).body.comments.length,0);
 assert.ok(!(await b.json("bootstrap")).body.activities.some(x=>x.text.includes("Komen #"+waiting.slice(0,8))));
 assert.equal(env.DB.db.prepare("SELECT status FROM comments WHERE id=?").get(c.id).status,"rejected");
 assert.equal((await b.json("comment",{id:waiting,text:"Komen ujian diluluskan",proof:"comment"})).code,200);
 const approved=(await b.json("comments/"+waiting)).body.comments[0];
 assert.equal((await admin.json("moderate",{action:"approve-comment",id:waiting,comment:approved.id})).code,200);
 assert.ok((await b.json("bootstrap")).body.activities.some(x=>x.text.includes("Komen #"+waiting.slice(0,8))));
 assert.equal((await b.json("report",{id:waiting,reason:"Kandungan tidak sesuai",detail:"Ujian",proof:"report"})).code,200);
 const report=(await admin.json("bootstrap")).body.reports[0];
 assert.equal((await admin.json("moderate",{action:"remove",id:report.id})).code,200);
 mine=(await a.json("bootstrap")).body;assert.equal(mine.posts.length,0);assert.equal(mine.activities.length,0);
 const visitor=(await b.json("bootstrap")).body;assert.ok(!visitor.activities.some(x=>x.text.startsWith("Komen #")));assert.ok(visitor.activities.some(x=>x.text.startsWith("Laporan #")));
 assert.equal(env.DB.db.prepare("SELECT status FROM posts WHERE id=?").get(waiting).status,"removed");
 env.DB.db.close();
});

test("configuration missing fails closed",async()=>{
 const client=new Client({},"192.0.2.4");assert.equal((await client.json("bootstrap")).code,503);
});

async function upload(client,kind,id=""){
 const headers=new Headers({"CF-Connecting-IP":client.ip,"Cookie":[...client.cookies].map(([k,v])=>k+"="+v).join("; "),"Origin":origin,"Sec-Fetch-Site":"same-origin","Content-Type":"image/jpeg","X-Asset-Type":kind,"X-Thread-ID":id});
 const res=await onRequest({request:new Request(origin+"/api/ads-upload",{method:"POST",headers,body:fixture}),env:client.env,params:{path:["ads-upload"]}});return {code:res.status,body:await res.json()}
}
test("ad request, access code, private QR and receipt, manual bank confirmation and scheduled publication",async()=>{
 const env=environment(),visitor=new Client(env,"192.0.2.20"),other=new Client(env,"192.0.2.21"),admin=new Client(env,"192.0.2.22");
 await visitor.json("bootstrap");await other.json("bootstrap");await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"});
 const request=await visitor.json("ads-create",{package:"featured",brand:"Example Campus Shop",title:"Synthetic ad",description:"Synthetic poster for test",destination:"https://example.com/",agree:true,proof:"ads"});
 assert.equal(request.code,201,JSON.stringify(request.body));const {id,code}=request.body;assert.equal(code.length,64);
 assert.equal((await other.json("ads-chat/"+id)).code,404);
 assert.equal((await other.json("ads-access",{id,code:"a".repeat(64)})).code,404);
 assert.equal((await visitor.json("ads-action/"+id,{action:"approve"})).code,403);
 assert.equal((await admin.json("ads-action/"+id,{action:"approve"})).code,503);
 assert.equal((await upload(admin,"qr")).code,200);
 const qr=(await admin.json("bootstrap")).body.companyQR;
 assert.equal((await other.req("asset/"+qr)).status,404);assert.equal((await visitor.req("asset/"+qr)).status,404);
 assert.equal((await upload(visitor,"poster",id)).code,200);
 let a=(await visitor.json("ads-chat/"+id)).body.ad;
 const poster=a.poster;
 assert.equal((await other.req("asset/"+poster)).status,404);
 assert.equal((await admin.json("ads-action/"+id,{action:"approve"})).code,200);
 assert.equal((await visitor.req("asset/"+qr)).status,200);assert.equal((await other.req("asset/"+qr)).status,404);
 assert.equal((await upload(visitor,"receipt",id)).code,200);
 a=(await visitor.json("ads-chat/"+id)).body.ad;
 assert.equal((await other.req("asset/"+a.receipt)).status,404);assert.equal((await admin.req("asset/"+a.receipt)).status,200);
 assert.equal((await visitor.json("ads-action/"+id,{action:"reference",reference:"SYNTHETIC-TRANSACTION"})).code,200);
 assert.equal((await admin.json("ads-action/"+id,{action:"schedule",starts:Date.now(),verified:false})).code,409);
 assert.equal((await admin.json("ads-action/"+id,{action:"schedule",starts:Date.now(),verified:true})).code,200);
 const publicState=(await other.json("bootstrap")).body;
 assert.equal(publicState.ads[0].id,id);assert.equal(publicState.ads[0].receipt,undefined);assert.equal(publicState.ads[0].qr,undefined);assert.equal(publicState.ads[0].owner,undefined);assert.equal((await other.req("asset/"+poster)).status,200);
 assert.equal((await other.json("ads-metric",{id,kind:"impressions"})).code,200);
 assert.equal((await other.json("ads-metric",{id,kind:"impressions"})).code,200);
 assert.equal((await admin.json("ads-chat/"+id)).body.ad.impressions,1);
 assert.equal((await other.json("ads-access",{id,code})).code,200);
 assert.equal((await visitor.json("ads-chat/"+id)).code,404);assert.equal((await other.json("ads-chat/"+id)).code,200);
 env.DB.db.prepare("UPDATE ads SET ends=? WHERE id=?").run(Date.now()-1,id);
 assert.equal((await visitor.json("bootstrap")).body.ads.length,0);
 assert.equal((await visitor.req("asset/"+poster)).status,404);
 env.DB.db.close()
});
test("Safety cases detected, inaccessible to strangers, voluntary sharing and audited admin access",async()=>{
 const env=environment(),visitor=new Client(env,"192.0.2.30"),other=new Client(env,"192.0.2.31"),admin=new Client(env,"192.0.2.32");
 await visitor.json("bootstrap");await other.json("bootstrap");await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"});
 const form=new FormData();form.append("data",JSON.stringify({cat:"campus",title:"Synthetic safety test",body:"This is a synthetic test containing the phrase nak mati.",agree:true,proof:"post"}));
 const post=await visitor.json("posts",form);assert.equal(post.code,201);
 let c=(await visitor.json("bootstrap")).body.mySafety[0];assert.ok(c);assert.equal((await other.json("safety-chat/"+c.id)).code,404);
 assert.equal((await other.json("bootstrap")).body.safetyCases,undefined);
 assert.equal((await visitor.json("safety-chat/"+c.id,{text:"Synthetic test",location:"Example location",consent:false})).code,400);
 assert.equal((await visitor.json("safety-chat/"+c.id,{text:"Synthetic test",location:"Example location",consent:true})).code,200);
 const cs=(await admin.json("safety-chat/"+c.id)).body;
 assert.match(cs.case.excerpt,/Synthetic safety test/);assert.match(cs.messages[0].text,/Example location/);
 assert.ok((await admin.json("bootstrap")).body.audit.some(x=>x.action==="safety_read"));
 assert.equal((await other.json("safety-action/"+c.id,{status:"closed"})).code,403);
 assert.equal((await admin.json("safety-action/"+c.id,{status:"review"})).code,200);
 assert.equal((await admin.json("safety-action/"+c.id,{status:"closed"})).code,200);
 assert.equal((await visitor.json("bootstrap")).body.mySafety.length,0);
 env.DB.db.close()
});
test("D1 ad-quota cap, lock, private image authorization, and text-only confession without R2",async()=>{
 const env=environment(),visitor=new Client(env,"192.0.2.40"),admin=new Client(env,"192.0.2.41");
 await visitor.json("bootstrap");await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"});
 assert.equal(env.PHOTOS,undefined);
 assert.equal((await visitor.json("bootstrap")).body.canAdPhoto,true);
 assert.equal((await visitor.json("bootstrap")).body.canPhoto,false);
 assert.equal((await visitor.json("posts",confession("post",true))).code,415);
 assert.equal((await upload(visitor,"qr")).code,403);
 assert.equal((await upload(admin,"qr")).code,200);
 let data=(await admin.json("bootstrap")).body;const qr=data.companyQR;
 assert.ok(data.storage.bytes>0);assert.equal(data.storage.provider,"D1");
 assert.equal((await visitor.req("asset/"+qr)).status,404);
 const image=await admin.req("asset/"+qr);assert.equal(image.status,200);assert.equal(image.headers.get("Content-Type"),"image/jpeg");
 assert.deepEqual(new Uint8Array(await image.arrayBuffer()),sanitizeJPEG(fixture));
 assert.equal((await admin.json("storage-action",{action:"lock"})).code,200);assert.equal((await upload(admin,"qr")).code,503);
 assert.equal((await admin.json("storage-action",{action:"unlock"})).code,200);
 // Simulate cap without allocating 25MB. Trigger guards the serialized data length atomically.
 env.DB.db.prepare("UPDATE ad_image_quota SET bytes=25000000 WHERE id=1").run();
 assert.equal((await upload(admin,"qr")).code,503);
 assert.equal((await admin.req("asset/"+qr)).status,200);
 assert.equal((await visitor.json("bootstrap")).body.canAdPhoto,false);
 assert.equal((await visitor.json("posts",confession())).code,201);
 assert.equal(env.DB.db.prepare("SELECT COUNT(*) n FROM ad_image_data").get().n,1);
 env.DB.db.close()
});

test("advertiser submits poster with initial application; private, atomic, and capped",async()=>{
 const env=environment(),visitor=new Client(env,"192.0.2.50"),other=new Client(env,"192.0.2.51"),admin=new Client(env,"192.0.2.52");
 await visitor.json("bootstrap");await other.json("bootstrap");await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"});
 const make=(bytes)=>{let fd=new FormData();fd.append("data",JSON.stringify({package:"featured",title:"Synthetic initial request",brand:"Example Brand",description:"Sample description",agree:true,proof:"ads"}));fd.append("poster",new Blob([bytes],{type:"image/jpeg"}),"poster.jpg");return fd};
 const result=await visitor.json("ads-create",make(fixture));assert.equal(result.code,201,JSON.stringify(result.body));
 assert.equal(result.body.posterAttached,true);
 const {id}=result.body,ad=(await visitor.json("ads-chat/"+id)).body;
 assert.ok(ad.ad.poster);assert.ok(ad.messages.some(x=>x.asset===ad.ad.poster));
 assert.equal((await visitor.req("asset/"+ad.ad.poster)).status,200);
 assert.equal((await admin.req("asset/"+ad.ad.poster)).status,200);
 assert.equal((await other.req("asset/"+ad.ad.poster)).status,404);
 assert.equal((await other.json("bootstrap")).body.ads.length,0);
 assert.equal((await upload(visitor,"poster",id)).code,409);
 const bad=await visitor.json("ads-create",make(new Uint8Array(50)));assert.equal(bad.code,400);
 assert.equal(env.DB.db.prepare("SELECT count(*) n FROM ads").get().n,1);
 assert.equal(env.DB.db.prepare("SELECT count(*) n FROM ad_image_data").get().n,1);
 env.DB.db.prepare("UPDATE ad_image_quota SET bytes=25000000 WHERE id=1").run();
 const full=await visitor.json("ads-create",make(fixture));assert.equal(full.code,503);
 assert.equal(env.DB.db.prepare("SELECT count(*) n FROM ads").get().n,1);
 assert.equal(env.DB.db.prepare("SELECT count(*) n FROM ad_image_data").get().n,1);
 env.DB.db.close()
});
