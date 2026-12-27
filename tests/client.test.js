import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
test("frontend smoke: bootstrap, approved feed, restricted moderator entry and photo composer",async()=>{
 const elements=new Map(),timers=[];
 const el=k=>{if(!elements.has(k))elements.set(k,{innerHTML:"",textContent:"",value:"",style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},querySelector:el,querySelectorAll(){return[]},addEventListener(){},focus(){},click(){},isConnected:true});return elements.get(k)};
 const context=vm.createContext({console,Date,Math,JSON,Map,Set,Promise,crypto,localStorage:{getItem(){return null},setItem(){}},document:{querySelector:el,querySelectorAll(){return[]},addEventListener(){},body:el("body")},window:{scrollTo(){},turnstile:null},fetch:async()=>Response.json({posts:[{id:"12345678-abcd-1234-abcd-123456789012",status:"approved",cat:"campus",title:"Shared post",body:"Example",created:Date.now(),likes:1,commentsBase:0,photos:[]}],activities:[],likes:{},votes:{},bookmarks:{},reports:[],admin:false,canPost:false,canPhoto:false,siteKey:""}),setTimeout,clearTimeout,setInterval(fn){timers.push(fn);return 1},clearInterval,URL,FormData,Response});
 vm.runInContext(fs.readFileSync(new URL("../public/app.js",import.meta.url),"utf8"),context);
 await vm.runInContext("sync()",context);
 assert.match(el("#content").innerHTML,/Shared post/);assert.doesNotMatch(el("#content").innerHTML,/Bila sedar UKM/);
 vm.runInContext('setView("admin")',context);assert.match(el("#content").innerHTML,/Log masuk moderator/);assert.doesNotMatch(el("#content").innerHTML,/Confession menunggu/);
 vm.runInContext('state.posts.push({id:"reject-id",status:"rejected",mine:true,body:"KANDUNGAN-TERTOLAK"},{id:"remove-id",status:"removed",mine:true,body:"KANDUNGAN-DIKELUARKAN"});view="profile";render()',context);assert.doesNotMatch(el("#content").innerHTML,/KANDUNGAN-TERTOLAK|KANDUNGAN-DIKELUARKAN|Ditolak|Dikeluarkan/);
 const gallery=vm.runInContext('attachmentGallery({id:"xyz",photos:["test"],sensitive:true})',context);assert.match(gallery,/Kandungan sensitif/);
});
