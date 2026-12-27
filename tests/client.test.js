import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../public/app.js",import.meta.url),"utf8");
const markup=fs.readFileSync(new URL("../public/index.html",import.meta.url),"utf8");
function boot(hash=""){
 const elements=new Map(),timers=[],events=new Map();
 const el=k=>{if(!elements.has(k))elements.set(k,{innerHTML:"",textContent:"",value:"",style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},querySelector:el,querySelectorAll(){return[]},addEventListener(){},focus(){},click(){},isConnected:true});return elements.get(k)};
 const location={hash,pathname:"/",search:""};
 const window={scrollTo(){},turnstile:null,location,history:{state:null,replaceState(_state,_title,url){assert.equal(url,"/");location.hash=""}},addEventListener(name,fn){events.set(name,fn)}};
 const context=vm.createContext({console,Date,Math,JSON,Map,Set,Promise,crypto,localStorage:{getItem(){return null},setItem(){}},document:{querySelector:el,querySelectorAll(){return[]},addEventListener(){},body:el("body")},window,fetch:async()=>Response.json({posts:[{id:"12345678-abcd-1234-abcd-123456789012",status:"approved",cat:"campus",title:"Shared post",body:"Example",created:Date.now(),likes:1,commentsBase:0,photos:[]}],activities:[],likes:{},votes:{},bookmarks:{},reports:[],admin:false,canPost:false,canPhoto:false,siteKey:""}),setTimeout,clearTimeout,setInterval(fn){timers.push(fn);return 1},clearInterval,URL,FormData,Response});
 vm.runInContext(source,context);
 return {el,context,window,events};
}
test("frontend smoke: bootstrap, simple profile, hidden protected moderator access and text-only composer",async()=>{
 const {el,context,window,events}=boot();
 await vm.runInContext("sync()",context);
 assert.match(el("#content").innerHTML,/Shared post/);assert.doesNotMatch(el("#content").innerHTML,/Bila sedar UKM/);
 assert.doesNotMatch(markup,/data-view="admin"/);assert.doesNotMatch(el("#desktop-nav").innerHTML,/data-view="admin"|Moderasi/);
 vm.runInContext('state.posts.push({id:"reject-id",status:"rejected",mine:true,body:"KANDUNGAN-TERTOLAK"},{id:"remove-id",status:"removed",mine:true,body:"KANDUNGAN-DIKELUARKAN"},{id:"pending-id",status:"pending",mine:true,body:"KANDUNGAN-MENUNGGU"});setView("profile")',context);
 const profile=el("#content").innerHTML;assert.match(profile,/Anonymous/);
 assert.match(profile,/Confession disimpan/);assert.match(profile,/Mod cerah/);assert.match(profile,/Garis panduan komuniti/);
 assert.equal((profile.match(/<button /g)||[]).length,3);
 assert.doesNotMatch(profile,/KANDUNGAN-TERTOLAK|KANDUNGAN-DIKELUARKAN|KANDUNGAN-MENUNGGU|Ditolak|Dikeluarkan|Dihantar|Diluluskan|Penghantaran saya|Tiada nama atau akaun diminta|Moderasi|Aktiviti saya/);
 window.location.hash="#moderasi";events.get("hashchange")();
 assert.match(el("#content").innerHTML,/Log masuk moderator/);assert.doesNotMatch(el("#content").innerHTML,/Confession menunggu/);
 vm.runInContext('setView("home")',context);assert.equal(window.location.hash,"");assert.match(el("#content").innerHTML,/Shared post/);
 assert.doesNotMatch(el("#content").innerHTML,/compose-photo|Tulis confession dengan gambar/);
 vm.runInContext('state.canPost=true;mountChallenge=()=>{};composer()',context);assert.doesNotMatch(el("#modal-root").innerHTML,/type="file"|Tambah gambar|photoFiles/);assert.match(el("#modal-root").innerHTML,/Confession anda/);
});
test("direct moderator bookmark opens protected login, not a public moderator queue",async()=>{
 const {el,context}=boot("#moderasi");await vm.runInContext("sync()",context);
 assert.match(el("#content").innerHTML,/Log masuk moderator/);assert.doesNotMatch(el("#content").innerHTML,/Confession menunggu/);
});
test("home shows UKMC Ads and support without exposing moderation",async()=>{
 const {el,context}=boot();
 await vm.runInContext("sync()",context);
 assert.match(el("#content").innerHTML,/Advertise with UKMC/);
 assert.match(el("#content").innerHTML,/Ruang sokongan/);
 assert.doesNotMatch(el("#content").innerHTML,/Storage Manager|Safety Centre|Ads Manager|compose-photo/);
 const upload=vm.runInContext('state.canAdPhoto=true;uploadForm("poster","test")',context);assert.match(upload,/type="file"/);assert.doesNotMatch(upload,/disabled/);
 vm.runInContext('state.ads=[{id:"test",title:"Advertiser test",brand:"Example brand",description:"Sponsored content",placement:"feed"}];render()',context);
 assert.match(el("#content").innerHTML,/SPONSORED/);
});
test("initial ad application contains optional poster input, while confession composer remains text-only",async()=>{
 const {el,context}=boot();await vm.runInContext("sync()",context);
 vm.runInContext('state.canAdPhoto=true;state.packages=[{id:"featured",name:"Featured Banner",price:3000,days:7}];mountChallenge=()=>{};adApply("featured")',context);
 const form=el("#modal-root").innerHTML;assert.match(form,/Poster iklan \(pilihan\)/);assert.match(form,/name="poster" type="file"/);assert.match(form,/Hantar permohonan/);
 vm.runInContext('state.canPost=true;composer()',context);assert.doesNotMatch(el("#modal-root").innerHTML,/type="file"/)
});
test("community guidelines disclose sender responsibility and preserve statutory obligations",async()=>{
 const {el,context}=boot();await vm.runInContext("sync()",context);
 vm.runInContext("guidelines()",context);
 const dialog=el("#modal-root").innerHTML;assert.match(dialog,/tanggungjawab serta risiko pengirim sendiri/);assert.match(dialog,/Setakat yang dibenarkan oleh undang-undang/);assert.match(dialog,/Penafian ini tidak mengecualikan/);
 vm.runInContext('state.canPost=true;mountChallenge=()=>{};composer()',context);
 assert.match(el("#modal-root").innerHTML,/bertanggungjawab atas confession yang saya hantar/);
});
