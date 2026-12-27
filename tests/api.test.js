import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {onRequest,sanitizeJPEG} from "../functions/api/[[path]].js";
const root=new URL("../",import.meta.url),origin="https://ukmc.pages.dev";
class D1 {
 constructor(){this.db=new DatabaseSync(":memory:");this.db.exec(fs.readFileSync(new URL("schema.sql",root),"utf8"))}
 prepare(sql){const db=this.db;return{bind(...values){const st=db.prepare(sql);return {all:async()=>({results:st.all(...values)}),first:async()=>st.get(...values)||null,run:async()=>st.run(...values),_run:()=>st.run(...values)}}}}
 async batch(stmts){this.db.exec("BEGIN");try{const r=stmts.map(x=>x._run());this.db.exec("COMMIT");return r}catch(e){this.db.exec("ROLLBACK");throw e}}
}
const fixture=Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/4QBIRXhpZgAATU0AKgAAAAgAAQEOAAIAAAAlAAAAGgAAAABUZXN0IG1ldGFkYXRhIHNob3VsZCBuZXZlciBiZSBzdG9yZWQAAP/bAEMABQMEBAQDBQQEBAUFBQYHDAgHBwcHDwsLCQwRDxISEQ8RERMWHBcTFBoVEREYIRgaHR0fHx8TFyIkIh4kHB4fHv/bAEMBBQUFBwYHDggIDh4UERQeHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHv/AABEIABAAEAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AMGiiiv1s9U//9k=", "base64");
function environment(open="true"){
 const storage=new Map();
 return {DB:new D1(),SESSION_SECRET:"test-session-key-never-production-use-123456789",ADMIN_PASSWORD:"test-only-password-12345678910",TURNSTILE_SITE_KEY:"test-key",TURNSTILE_SECRET:"test-secret",BETA_OPEN:open,PHOTOS:{async put(k,b){storage.set(k,new Uint8Array(b))},async get(k){return storage.has(k)?{body:storage.get(k)}:null},async delete(k){storage.delete(k)}},storage}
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
test("closed beta, moderation, private image, comments, vote and report lifecycle",async()=>{
 const env=environment("false"),a=new Client(env,"192.0.2.1"),b=new Client(env,"192.0.2.2"),admin=new Client(env,"192.0.2.3");
 let result=await a.json("bootstrap");assert.equal(result.code,200);assert.equal(result.body.canPost,false);assert.equal(result.body.posts.length,0);
 assert.equal((await a.json("posts",confession())).code,503);
 assert.equal((await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"})).code,200);
 assert.equal((await admin.json("bootstrap")).body.canPost,true);
 env.BETA_OPEN="true";
 assert.equal((await a.json("posts",confession("bad"))).code,403);
 assert.equal((await a.json("posts",confession(),{origin:"https://external.example",site:"cross-site"})).code,403);
 const created=await a.json("posts",confession("post",true));assert.equal(created.code,201,JSON.stringify(created.body));const id=created.body.id;
 const own=(await a.json("bootstrap")).body.posts.find(x=>x.id===id);assert.equal(own.status,"pending");assert.equal(own.mine,true);assert.equal(own.photos.length,1);
 const media=own.photos[0];assert.equal((await b.json("bootstrap")).body.posts.length,0);assert.equal((await b.req("media/"+media)).status,404);assert.equal((await a.req("media/"+media)).status,200);
 assert.equal((await b.json("moderate",{action:"approve",id})).code,403);
 assert.equal((await admin.json("moderate",{action:"approve",id})).code,200);
 const shared=(await b.json("bootstrap")).body.posts.find(x=>x.id===id);assert.ok(shared);assert.equal(shared.mine,false);assert.equal(shared.status,"approved");assert.equal("author" in shared,false);
 assert.equal((await b.req("media/"+media)).status,200);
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
 assert.equal((await b.req("media/"+media)).status,404);
 assert.equal((await b.json("bootstrap")).body.posts.length,0);
 assert.equal((await admin.json("admin-logout",{})).code,200);
 assert.equal((await admin.json("moderate",{id,action:"approve"})).code,403);
 env.DB.db.close();
});

test("rejected and removed content disappears from author profile, activities and media without deleting the moderation record",async()=>{
 const env=environment("true"),a=new Client(env,"192.0.2.10"),b=new Client(env,"192.0.2.11"),admin=new Client(env,"192.0.2.12");
 assert.equal((await admin.json("admin-login",{password:env.ADMIN_PASSWORD,proof:"login"})).code,200);
 const rejected=(await a.json("posts",confession("post",true))).body.id;
 const waiting=(await a.json("posts",confession())).body.id;
 let mine=(await a.json("bootstrap")).body;
 const media=mine.posts.find(p=>p.id===rejected).photos[0];
 assert.ok(mine.activities.some(x=>x.text.includes(rejected.slice(0,8))));
 assert.equal((await admin.json("moderate",{action:"reject",id:rejected})).code,200);
 mine=(await a.json("bootstrap")).body;
 assert.ok(!mine.posts.some(p=>p.id===rejected));assert.ok(!mine.activities.some(x=>x.text.includes(rejected.slice(0,8))));
 assert.ok(mine.posts.some(p=>p.id===waiting&&p.status==="pending"));
 assert.ok(mine.activities.some(x=>x.text.includes(waiting.slice(0,8))));
 assert.equal((await a.req("media/"+media)).status,404);
 assert.equal((await admin.req("media/"+media)).status,200);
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
