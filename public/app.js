"use strict";
const paths={
home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z"/>',
flame:'<path d="M12 22c5 0 8-3.6 8-8 0-3-2-6-5-8 .3 3-1.5 4-2.5 4C12.5 6.5 11 4 9 2 9 8 4 9.5 4 14c0 4.4 3 8 8 8Z"/><path d="M12 22c-2.3 0-4-1.4-4-3.5 0-2 1.8-3.7 4-5.5 2.2 1.8 4 3.5 4 5.5 0 2.1-1.7 3.5-4 3.5Z"/>',
compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-9 12a3 3 0 0 0 6 0"/>',
ghost:'<path d="M4 11a8 8 0 0 1 16 0v9l-4-2-4 2-4-2-4 2z"/><circle cx="9" cy="11" r=".8" fill="currentColor"/><circle cx="15" cy="11" r=".8" fill="currentColor"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
x:'<path d="m6 6 12 12M18 6 6 18"/>',
heart:'<path d="M20.8 8.6c0 4.6-8.8 10.2-8.8 10.2S3.2 13.2 3.2 8.6a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
message:'<path d="M21 11.5a9 9 0 0 1-9 9 9.7 9.7 0 0 1-4-.9L3 21l1.4-4.6A9 9 0 1 1 21 11.5Z"/>',
share:'<path d="m12 3 5 5m-5-5-5 5m5-5v13M5 12H3v9h18v-9h-2"/>',
more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
chevron:'<path d="m9 18 6-6-6-6"/>',
activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
flag:'<path d="M5 22V3m0 1c4-3 8 3 14 0v12c-6 3-10-3-14 0"/>',
check:'<path d="m5 12 4 4L19 6"/>',
send:'<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
poll:'<path d="M5 20V10m7 10V4m7 16V7"/>',
lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
expand:'<path d="M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5"/>',
"eye-off":'<path d="m3 3 18 18M10.5 10.5a2 2 0 0 0 3 3M9 5a11 11 0 0 1 3-.5c5 0 9 4.5 10 7.5a16 16 0 0 1-3 4M6 6a16 16 0 0 0-4 6c1 3 5 7.5 10 7.5a10 10 0 0 0 3-.5"/>',
prev:'<path d="m15 18-6-6 6-6"/>',
settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 3 2 2-1 4 3 2 3-1 2 3 3-2 2 1 3-3-1-4 1-3-3-3-3 1-2-3z"/>'
};
const icon=(n)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||paths.info)+'</svg>';
const $=(s,root=document)=>root.querySelector(s);
const safe=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const topics=[
{id:"campus",label:"Campus Life",emoji:"🎓",color:"#b29bfa",desc:"Kehidupan & pengalaman kampus"},
{id:"crush",label:"Secret Crush",emoji:"💌",color:"#f49fbd",desc:"Luahan hati & hubungan"},
{id:"academic",label:"Akademik",emoji:"📚",color:"#9cbcff",desc:"Kelas, assignment & peperiksaan"},
{id:"food",label:"Makan & Lifestyle",emoji:"🍜",color:"#f2bb7e",desc:"Makanan, aktiviti & gaya hidup"},
{id:"college",label:"Kolej Kediaman",emoji:"🏠",color:"#87d4c0",desc:"Cerita kehidupan kolej"},
{id:"events",label:"Campus Events",emoji:"🎉",color:"#a8c6f8",desc:"Festival, kelab & program"},
{id:"lost",label:"Lost & Found",emoji:"🔎",color:"#f0d18b",desc:"Barangan hilang & dijumpai"},
{id:"other",label:"Lain-lain",emoji:"💬",color:"#acacd0",desc:"Apa sahaja yang sesuai dikongsi"}
];
const topic=(id)=>topics.find(t=>t.id===id)||topics[7];
const key="ukmc-beta-settings";
function fresh(){return {posts:[],likes:{},bookmarks:{},votes:{},reports:[],activities:[],theme:"dark",hidden:{},admin:false,siteKey:"",canPost:false,canPhoto:false}}
let state=fresh(),loading=true,loadError="",widget=null,turnstilePromise=null,networkBusy=false;
try{const settings=JSON.parse(localStorage.getItem(key));if(settings){state.theme=settings.theme==="light"?"light":"dark";state.hidden=settings.hidden||{}}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({theme:state.theme,hidden:state.hidden}));return true}catch{return false}}
async function api(path,data,method){
 const opts={method:method||(data!==undefined?"POST":"GET"),credentials:"same-origin",headers:{"Accept":"application/json"}};
 if(data instanceof FormData)opts.body=data;else if(data!==undefined){opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(data)}
 const response=await fetch("/api/"+path,opts),payload=await response.json().catch(()=>({error:"Respons pelayan tidak sah."}));if(!response.ok)throw new Error(payload.error||"Perkhidmatan tidak tersedia.");return payload
}
async function sync(silent=false){
 try{const data=await api("bootstrap");state={...state,...data};loading=false;loadError="";if(!silent)render();return true}catch(e){loading=false;loadError=e.message;if(!silent)render();return false}
}
async function mutate(path,data,message){
 if(networkBusy)return false;networkBusy=true;
 try{await api(path,data);await sync();if(message)toast(message);return true}catch(e){toast(e.message);return false}finally{networkBusy=false}
}
function ensureTurnstile(){
 if(window.turnstile)return Promise.resolve(window.turnstile);
 if(!turnstilePromise)turnstilePromise=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;script.defer=true;script.onload=()=>{const start=Date.now();const timer=setInterval(()=>{if(window.turnstile){clearInterval(timer);resolve(window.turnstile)}else if(Date.now()-start>10000){clearInterval(timer);reject(new Error("Turnstile tidak tersedia."))}},100)};script.onerror=()=>reject(new Error("Turnstile tidak dapat dimuatkan."));document.head.appendChild(script)}).catch(e=>{turnstilePromise=null;throw e});
 return turnstilePromise
}
function clearChallenge(){if(widget!==null&&window.turnstile){try{window.turnstile.remove(widget)}catch{}widget=null}}
async function mountChallenge(form,action){
 if(!form)return;const container=document.createElement("div");container.className="challenge";container.innerHTML='<p class="form-hint">Sahkan anda manusia sebelum menghantar.</p><div class="challenge-widget"></div><p class="error challenge-error" role="status"></p>';const submit=form.querySelector('button[type="submit"]');form.insertBefore(container,submit?.parentElement===form?submit:null);if((action==="login"?!state.adminConfigured:!state.canPost)||!state.siteKey){container.querySelector(".challenge-error").textContent="Pengesahan keselamatan belum dikonfigurasi.";return}
 try{const ts=await ensureTurnstile();if(!container.isConnected)return;widget=ts.render(container.querySelector(".challenge-widget"),{sitekey:state.siteKey,action,theme:"auto",size:"flexible","error-callback":()=>{container.querySelector(".challenge-error").textContent="Pengesahan gagal. Buka semula borang untuk cuba lagi."}})}catch(e){if(container.isConnected)container.querySelector(".challenge-error").textContent=e.message}
}
function proof(form){const value=form.querySelector('[name="cf-turnstile-response"]')?.value||"";if(!value)throw new Error("Sahkan Turnstile dahulu.");return value}
function restartProof(){if(widget!==null&&window.turnstile)try{window.turnstile.reset(widget)}catch{}}
function shortID(p){return String(p?.id||p||"").slice(0,8)}
const nav=[["home","home","Home"],["trending","flame","Trending"],["explore","compass","Explore"],["saved","bookmark","Disimpan"],["inbox","bell","Aktiviti saya"],["profile","user","Profil anonim"]];
let view="home",tab="for-you",category="all",query="",modal=null,toastTimer;
// Local image storage. Only canvas-reencoded JPEGs are stored; originals never leave the file picker.
const MAX_PHOTOS=4,MAX_FILE_SIZE=10*1024*1024;
let revealedPhotos=new Set(),draftPhotos=[],draftBusy=false,draftSaving=false;
function hydratePhotoThumbs(root=document){
 root.querySelectorAll("img[data-photo]").forEach(img=>{
  img.onload=()=>img.closest(".photo-tile,.viewer-stage")?.classList.add("loaded");
  img.onerror=()=>img.closest(".photo-tile,.viewer-stage")?.classList.add("photo-missing");
  img.src="/api/media/"+encodeURIComponent(img.dataset.photo);
 });
}
function attachmentGallery(p){
 if(!p?.photos?.length)return "";
 const hidden=p.sensitive&&!revealedPhotos.has(p.id),num=p.photos.length;
 return '<div class="post-photos"><div class="photo-grid photo-grid-'+num+(hidden?' blurred':'')+'">'+p.photos.map((id,i)=>'<button type="button" class="photo-tile" data-action="view-photo" data-id="'+safe(p.id)+'" data-index="'+i+'" aria-label="'+(hidden?'Lihat amaran gambar sensitif':'Lihat gambar '+(i+1)+' daripada '+num)+'"><span class="photo-placeholder">'+icon("image")+'<small>Gambar</small></span><img data-photo="'+safe(id)+'" alt="Gambar confession '+(i+1)+'" loading="lazy"><span class="photo-expand">'+icon("expand")+'</span></button>').join("")+'</div>'+(hidden?'<div class="sensitive-cover">'+icon("eye-off")+'<strong>Kandungan sensitif</strong><small>Gambar disembunyikan sehingga anda memilih untuk melihatnya.</small><button class="secondary" data-action="reveal-photo" data-id="'+safe(p.id)+'">Lihat gambar</button></div>':'')+'</div>';
}
function photoViewer(p,index=0){
 if(!p?.photos?.length)return;
 index=Math.max(0,Math.min(p.photos.length-1,index));
 if(p.sensitive&&!revealedPhotos.has(p.id)){
  showModal("Kandungan sensitif",'<p>Gambar ini ditandakan sensitif. Anda boleh memilih untuk melihatnya atau menutup paparan.</p><button class="primary" data-action="reveal-viewer" data-id="'+safe(p.id)+'" data-index="'+index+'">Lihat gambar</button><button class="secondary" data-action="close">Kembali</button>');return;
 }
 showModal("Gambar "+(index+1)+" / "+p.photos.length,'<div class="viewer-stage"><span class="photo-placeholder">'+icon("image")+'<small>Gambar tidak tersedia</small></span><img data-photo="'+safe(p.photos[index])+'" alt="Gambar '+(index+1)+' daripada '+p.photos.length+'"></div><div class="viewer-controls"><button class="secondary" data-action="view-photo" data-id="'+safe(p.id)+'" data-index="'+(index-1)+'" '+(index===0?'disabled':'')+'>'+icon("prev")+' Sebelum</button><span>'+ (index+1)+' / '+p.photos.length+'</span><button class="secondary" data-action="view-photo" data-id="'+safe(p.id)+'" data-index="'+(index+1)+'" '+(index===p.photos.length-1?'disabled':'')+'>Seterusnya '+icon("chevron")+'</button></div>');hydratePhotoThumbs($("#modal-root"));
}
function clearDraft(){
 draftPhotos.forEach(x=>URL.revokeObjectURL(x.url));draftPhotos=[];draftBusy=false;
}
function updateDraft(form){
 if(!form?.isConnected)return;
 const remaining=MAX_PHOTOS-draftPhotos.length;
 $("#photoPreview",form).innerHTML=draftPhotos.map((p,i)=>'<div class="draft-thumb"><img src="'+safe(p.url)+'" alt="Pratonton gambar '+(i+1)+'"><button type="button" data-action="remove-photo" data-index="'+i+'" aria-label="Buang gambar '+(i+1)+'">'+icon("x")+'</button></div>').join("");
 $("#photoCounter",form).textContent=draftPhotos.length+" / "+MAX_PHOTOS+" gambar";
 $("#photoPick",form).disabled=draftBusy||!remaining||draftSaving||!state.canPhoto;$("#photoPreview",form).querySelectorAll("button").forEach(b=>b.disabled=draftBusy||draftSaving);
 $("#photoPickText",form).textContent=draftBusy?"Memproses gambar…":!state.canPhoto?"Penyimpanan gambar belum aktif":remaining?"Tambah gambar":"Had gambar dicapai";
 $("#sensitiveRow",form).hidden=!draftPhotos.length;if(!draftPhotos.length)$("#sensitiveCheck",form).checked=false;
 $("#bodyHint",form).textContent=draftPhotos.length?"Kapsyen (pilihan)":"Minimum 10 aksara";
 $("#postBody",form).required=!draftPhotos.length;
 $("#submitConfession",form).disabled=draftBusy||draftSaving;
}
async function reencodePhoto(file){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Format tidak disokong. Pilih JPG, PNG atau WebP.");
 if(file.size>MAX_FILE_SIZE)throw new Error("Saiz gambar asal maksimum 10 MB.");
 const source=URL.createObjectURL(file),image=new Image();
 try{
  image.src=source;await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;if(!w||!h)throw new Error("Gambar tidak sah.");
  const scale=Math.min(1,1400/Math.max(w,h)),canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  let blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error("Gambar gagal diproses.")),"image/jpeg",.82));if(blob.size>800000)blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error("Gambar gagal diproses.")),"image/jpeg",.62));if(blob.size>800000)throw new Error("Gambar terlalu besar selepas pemprosesan.")
  return {id:crypto.randomUUID(),blob,url:URL.createObjectURL(blob)};
 }finally{URL.revokeObjectURL(source)}
}
async function addDraftPhotos(files,form){
 if(draftBusy||draftSaving||!form?.isConnected)return;
 const room=MAX_PHOTOS-draftPhotos.length,selected=Array.from(files),messages=[];
 if(selected.length>room)messages.push("Maksimum 4 gambar. Lebihan gambar tidak ditambah.");
 draftBusy=true;updateDraft(form);
 for(const file of selected.slice(0,room)){
  try{const item=await reencodePhoto(file);if(!form.isConnected){URL.revokeObjectURL(item.url);return}draftPhotos.push(item)}
  catch(e){messages.push(e.message||"Gambar gagal dibaca.")}
 }
 if(!form.isConnected)return;
 draftBusy=false;$("#photoError",form).textContent=messages.join(" ");updateDraft(form);
}

function approved(){return state.posts.filter(p=>p.status==="approved")}
function available(){return approved().filter(p=>!state.hidden[p.id])}
function count(p){return p.commentsBase||0}
function likes(p){return (p.likes||0)+(state.likes[p.id]?1:0)}
function score(p){return likes(p)+count(p)*3}
function time(t){let m=Math.max(0,Math.floor((Date.now()-t)/60000));return m<1?"Baru sahaja":m<60?m+" min lepas":m<1440?Math.floor(m/60)+" jam lepas":Math.floor(m/1440)+" hari lepas"}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800)}
function note(text){state.activities.unshift({text,created:Date.now()})}
function hydrate(){document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon))}
function updateTheme(){document.body.classList.toggle("light",state.theme==="light");$("#themeLabel").textContent=state.theme==="light"?"Mod gelap":"Mod cerah"}
function navRender(){
 $("#desktop-nav").innerHTML=nav.map(([id,i,l])=>'<button class="nav-btn '+(view===id?'active':'')+'" data-view="'+id+'">'+icon(i)+'<span>'+l+'</span></button>').join("");
 $("#mobile-nav").innerHTML=[["home","home","Home"],["trending","flame","Trending"],["compose","plus",""],["explore","compass","Explore"],["profile","user","Profil"]].map(([id,i,l])=>id==="compose"?'<button type="button" class="mobile-compose" data-action="compose" aria-label="Tulis confession">'+icon(i)+'</button>':'<button data-view="'+id+'" class="'+(view===id?'active':'')+'">'+icon(i)+l+'</button>').join("");
 document.querySelectorAll(".sidebar [data-view=admin]").forEach(b=>b.classList.toggle("active",view==="admin"));
 $("#page-title").textContent=view==="admin"?"Moderasi":view==="search"?"Carian":nav.find(n=>n[0]===view)?.[2]||"Home";
}
function rightRender(){
 const all=approved(),hot=topics.map(t=>({...t,n:all.filter(p=>p.cat===t.id).length,points:all.filter(p=>p.cat===t.id).reduce((a,p)=>a+score(p),0)})).filter(t=>t.n).sort((a,b)=>b.points-a.points).slice(0,4);
 $("#rightbar").innerHTML='<div class="right-sticky"><section class="section-card pulse"><div class="pulse-head"><span class="pulse-label">'+icon("activity")+' CAMPUS PULSE</span><span class="demo-label" style="margin:0;font-size:11px"><span class="tiny-dot"></span> Beta</span></div><h2>Suara kampus, bersama.</h2><p>Aktiviti komuniti UKMC.</p><div class="pulse-stats"><div class="stat"><strong>'+all.length+'</strong><small>Confession</small></div><div class="stat"><strong>'+all.reduce((n,p)=>n+(state.likes[p.id]?1:0),0)+'</strong><small>Like anda</small></div></div></section><section class="section-card"><div class="section-head"><h2>Topik popular</h2><button class="text-button" data-view="explore">Lihat semua</button></div>'+hot.map(t=>'<button class="topic" data-topic="'+t.id+'"><span class="topic-emoji">'+t.emoji+'</span><span class="topic-info"><strong>'+t.label+'</strong><small>'+t.n+' confession</small></span>'+icon("chevron")+'</button>').join("")+'</section><section class="section-card"><div class="safety"><span class="safe-icon">'+icon("shield")+'</span><div><h3>Anonim, bukan tanpa batas.</h3><p>Hormati privasi, elakkan buli dan jangan dedahkan identiti orang lain.</p><button class="text-button" data-action="guidelines">Garis panduan komuniti</button></div></div></section><div class="legal">UKMC ialah konsep komuniti bebas, bukan platform rasmi Universiti Kebangsaan Malaysia. Perkhidmatan komuniti bebas.</div></div>';
}
function header(h,sub){return '<div class="page-header"><h1>'+h+'</h1><p>'+sub+'</p></div>'}
function empty(title,body,i="message"){return '<div class="empty">'+icon(i)+'<strong>'+title+'</strong>'+body+'</div>'}
function postCard(p){
 const t=topic(p.cat),poll=p.poll,chosen=state.votes[p.id],voted=chosen!==undefined,options=poll?.options||[],votes=poll?.votes||[],total=votes.reduce((a,b)=>a+b,0)+(voted?1:0);
 return '<article class="post" id="post-'+safe(p.id)+'"><div class="post-head"><span class="avatar" style="background:var(--accentsoft);color:'+t.color+'">'+icon("ghost")+'</span><div class="post-meta"><div class="post-name">Anonymous #'+safe(shortID(p))+'</div><div class="post-sub"><span>'+time(p.created)+'</span> · <span class="cat" style="--category:'+t.color+'">'+t.emoji+' '+t.label+'</span></div></div><button class="more" data-action="more" data-id="'+safe(p.id)+'" aria-label="Pilihan confession">'+icon("more")+'</button></div>'+(p.title?'<h2 class="post-title">'+safe(p.title)+'</h2>':'')+(p.body?'<div class="post-body">'+safe(p.body)+'</div>':'')+attachmentGallery(p)+(poll?'<div class="poll-list">'+options.map((o,i)=>{const pct=total?Math.round((votes[i]+(chosen===i?1:0))/total*100):0;return '<button class="poll-option '+(chosen===i?'selected':'')+'" data-action="vote" data-id="'+safe(p.id)+'" data-index="'+i+'" '+(voted?'aria-disabled="true"':'')+'>'+(voted?'<span class="bar" style="width:'+pct+'%"></span>':'')+'<span>'+safe(o)+'</span>'+(voted?'<strong>'+pct+'%</strong>':'')+'</button>'}).join("")+'</div><p class="poll-total">'+total+' undian '+(voted?'· Undian diterima':'· Pilih satu jawapan')+'</p>':'')+'<div class="post-foot"><button class="action '+(state.likes[p.id]?'is-liked':'')+'" data-action="like" data-id="'+safe(p.id)+'" aria-label="Suka confession" aria-pressed="'+!!state.likes[p.id]+'">'+icon("heart")+likes(p)+'</button><button class="action" data-action="comments" data-id="'+safe(p.id)+'" aria-label="Baca komen">'+icon("message")+count(p)+'</button><button class="action" data-action="share" data-id="'+safe(p.id)+'" aria-label="Kongsi confession">'+icon("share")+'<span>Kongsi</span></button><span class="spacer"></span><button class="action '+(state.bookmarks[p.id]?'is-saved':'')+'" data-action="bookmark" data-id="'+safe(p.id)+'" aria-label="Simpan confession" aria-pressed="'+!!state.bookmarks[p.id]+'">'+icon("bookmark")+'</button></div></article>';
}
function feed(list){return '<div class="feed">'+(list.length?list.map(postCard).join(""):empty("Tiada confession lagi","Cuba topik lain atau tulis confession baharu."))+'</div>'}
function categories(){return '<div class="chips"><button class="chip '+(category==="all"?'active':'')+'" data-category="all">Semua</button>'+topics.map(t=>'<button class="chip '+(category===t.id?'active':'')+'" data-category="'+t.id+'">'+t.emoji+' '+t.label+'</button>').join("")+'</div>'}
function filtered(list){return list.filter(p=>category==="all"||p.cat===category)}
function render(){
 navRender();rightRender();updateTheme();$(".notification i").style.display=state.activities.length?"block":"none";
 let html="";
 if(view==="home"){
 const sorted=available().slice().sort((a,b)=>tab==="trending"?score(b)-score(a):tab==="for-you"?(score(b)*0.04-(Date.now()-b.created)/60000)-(score(a)*0.04-(Date.now()-a.created)/60000):b.created-a.created);
 html='<section class="hero"><div class="hero-tag">'+icon("message")+' SUARA KAMPUS UKM</div><h1>Luahkan.<br>Tanpa nama.</h1><p>Cerita, luahan, dan realiti kehidupan kampus. This is your space.</p><div class="hero-art" aria-hidden="true"><span class="orbit"></span><span class="orbit"></span><span class="orbit"></span><span class="mini-bubble"></span><div class="bubble-art"><i></i><i></i><i></i></div></div></section><section class="composer"><span class="avatar">'+icon("ghost")+'</span><button class="composer-prompt" data-action="compose">Apa yang ada dalam fikiran?</button><button class="primary" data-action="compose">'+icon("plus")+' Confess</button><button class="composer-image" data-action="compose-photo" aria-label="Tulis confession dengan gambar" title="Tambah gambar">'+icon("image")+'</button></section><div class="feed-toolbar"><div class="tabs">'+[["for-you","For You"],["latest","Terkini"],["trending","Trending"]].map(([id,l])=>'<button class="tab '+(tab===id?'active':'')+'" data-tab="'+id+'">'+l+'</button>').join("")+'</div><span style="color:var(--dim);font-size:11px;white-space:nowrap">Public beta</span></div>'+categories()+feed(filtered(sorted));
 }else if(view==="trending"){html=header("Trending 🔥","Perbualan dengan interaksi tertinggi dalam komuniti ini.")+categories()+feed(filtered(available().slice().sort((a,b)=>score(b)-score(a))))}
 else if(view==="explore"){html=header("Explore","Cari ruang yang sesuai dengan cerita anda.")+'<div class="topic-grid">'+topics.map(t=>'<button class="topic-card" data-topic="'+t.id+'"><span>'+t.emoji+'</span><strong>'+t.label+'</strong><small>'+t.desc+'</small><small>'+approved().filter(p=>p.cat===t.id).length+' confession</small></button>').join("")+'</div>'}
 else if(view==="saved"){html=header("Disimpan","Confession yang anda tandakan untuk dibaca semula.")+feed(available().filter(p=>state.bookmarks[p.id]))}
 else if(view==="search"){let n=query.trim().toLowerCase();html=header("Carian",n?'Hasil bagi “'+safe(query)+'”':"Cari mengikut tajuk, kandungan atau topik.")+feed(n?available().filter(p=>(p.title+" "+p.body+" "+topic(p.cat).label).toLowerCase().includes(n)):[])}
 else if(view==="inbox"){html=header("Aktiviti saya","Semak penghantaran dan laporan anda.")+(state.activities.length?'<section class="section-card">'+state.activities.map(a=>'<div class="activity-item"><span class="avatar">'+icon("bell")+'</span><div><strong>'+safe(a.text)+'</strong><p>'+time(a.created)+'</p></div></div>').join("")+'</section>':empty("Belum ada aktiviti","Aktiviti confession anda akan muncul di sini.","bell"))}
 else if(view==="profile"){let mine=state.posts.filter(p=>p.mine&&(p.status==="pending"||p.status==="approved"));html=header("Profil anonim","Aktiviti yang dikaitkan dengan sesi anonim anda.")+'<section class="section-card profile-card"><span class="avatar">'+icon("ghost")+'</span><div><h2>Anonymous</h2><p>Tiada nama atau akaun diminta.</p></div></section><div class="admin-stats"><div class="section-card"><strong>'+mine.length+'</strong><small>Dihantar</small></div><div class="section-card"><strong>'+mine.filter(p=>p.status==="approved").length+'</strong><small>Diluluskan</small></div><div class="section-card"><strong>'+Object.values(state.bookmarks).filter(Boolean).length+'</strong><small>Disimpan</small></div></div><div class="settings-list"><button data-view="saved">'+icon("bookmark")+'<span>Confession disimpan</span>'+icon("chevron")+'</button><button data-view="inbox">'+icon("bell")+'<span>Aktiviti saya</span>'+icon("chevron")+'</button><button data-action="theme">'+icon(state.theme==="light"?"moon":"sun")+'<span>'+(state.theme==="light"?"Mod gelap":"Mod cerah")+'</span></button><button data-action="guidelines">'+icon("shield")+'<span>Garis panduan komuniti</span>'+icon("chevron")+'</button><button data-view="admin">'+icon("shield")+'<span>Moderasi</span>'+icon("chevron")+'</button></div><h2 style="font-size:19px;margin:0 0 12px">Penghantaran saya</h2><div class="queue">'+(mine.length?mine.map(p=>'<section class="post"><span class="status '+p.status+'">'+statusText(p.status)+'</span><h3 class="post-title">'+safe(p.title||"Confession #"+shortID(p))+'</h3><p class="post-body">'+safe(p.body)+'</p>'+attachmentGallery(p)+'</section>').join(""):empty("Belum ada penghantaran","Tulis confession pertama anda."))+'</div>'}
 else if(view==="admin"){html=adminRender()}
 if(loading)html='<div class="empty">'+icon("activity")+'<strong>Memuatkan UKMC…</strong></div>';else if(loadError)html='<div class="empty">'+icon("info")+'<strong>'+safe(loadError)+'</strong><button class="secondary" data-action="retry" style="margin:14px auto">Cuba lagi</button></div>';
 $("#content").innerHTML=html;hydratePhotoThumbs($("#content"));
}
function statusText(s){return ({pending:"Menunggu semakan",approved:"Diluluskan",rejected:"Ditolak",removed:"Dikeluarkan"})[s]||s}
function adminRender(){
 if(!state.admin)return header("Pusat moderasi","Akses terhad kepada moderator yang diberi kuasa.")+'<section class="section-card"><div class="safety"><span class="safe-icon">'+icon("lock")+'</span><div><h3>Log masuk moderator</h3><p>Gunakan kata laluan admin yang dikonfigurasi oleh pemilik UKMC.</p><button class="primary" data-action="admin-login" style="margin-top:14px">Log masuk</button></div></div></section>';
 const pending=state.posts.filter(p=>p.status==="pending"),reports=state.reports.filter(r=>r.status==="pending"),comments=state.posts.flatMap(p=>(p.comments||[]).filter(c=>c.status==="pending").map(c=>({p,c})));
 return header("Pusat moderasi","Semak kandungan sebelum ia diterbitkan dalam feed.")+'<button class="secondary" data-action="admin-logout">Log keluar moderator</button>'+'<div class="notice">'+icon("lock")+'<span>Sesi moderator disahkan oleh pelayan. Semak semua kandungan dan lindungi privasi komuniti.</span></div><div class="admin-stats"><div class="section-card"><strong>'+pending.length+'</strong><small>Confession menunggu</small></div><div class="section-card"><strong>'+comments.length+'</strong><small>Komen menunggu</small></div><div class="section-card"><strong>'+reports.length+'</strong><small>Laporan terbuka</small></div></div><h2 style="font-size:19px;margin:18px 0 12px">Confession menunggu</h2><div class="queue">'+(pending.length?pending.map(p=>'<article class="post"><div class="post-sub"><span class="status pending">Menunggu semakan</span> · '+topic(p.cat).label+' · #'+safe(shortID(p))+'</div><h3 class="post-title" style="margin-top:12px">'+safe(p.title||"Confession")+'</h3><p class="post-body">'+safe(p.body)+'</p>'+attachmentGallery(p)+(p.photos?.length?'<label class="moderator-sensitive"><input type="checkbox" data-sensitive-post="'+safe(p.id)+'" '+(p.sensitive?'checked':'')+'> Tandakan gambar sensitif</label>':'')+(p.poll?'<p class="form-hint">Undian: '+p.poll.options.map(safe).join(' · ')+'</p>':'')+'<div class="admin-actions"><button class="primary" data-action="approve" data-id="'+safe(p.id)+'">'+icon("check")+' Luluskan</button><button class="secondary danger" data-action="reject" data-id="'+safe(p.id)+'">'+icon("x")+' Tolak</button></div></article>').join(""):empty("Barisan kosong","Tiada confession yang memerlukan semakan.","check"))+'</div><h2 style="font-size:19px;margin:18px 0 12px">Komen menunggu</h2><div class="queue">'+(comments.length?comments.map(({p,c})=>'<article class="post"><div class="post-sub">Confession #'+safe(shortID(p))+'</div><p class="post-body">'+safe(c.text)+'</p><div class="admin-actions"><button class="primary" data-action="approve-comment" data-id="'+safe(p.id)+'" data-comment="'+safe(c.id)+'">Luluskan</button><button class="secondary danger" data-action="reject-comment" data-id="'+safe(p.id)+'" data-comment="'+safe(c.id)+'">Tolak</button></div></article>').join(""):empty("Tiada komen menunggu","Komen baharu disemak di sini.","check"))+'</div><h2 style="font-size:19px;margin:18px 0 12px">Laporan komuniti</h2><div class="queue">'+(reports.length?reports.map(r=>{let p=state.posts.find(p=>p.id===r.post);return '<article class="post"><div class="post-sub">#'+safe(r.post)+' · '+safe(r.reason)+'</div><h3 class="post-title">'+safe(p?.title||"Confession")+'</h3><p class="post-body">'+safe(p?.body||"")+'</p>'+attachmentGallery(p)+'<p class="form-hint">'+safe(r.detail||"Tiada butiran tambahan.")+'</p><div class="admin-actions"><button class="secondary danger" data-action="remove" data-id="'+safe(r.id)+'">Keluarkan post</button><button class="secondary" data-action="dismiss" data-id="'+safe(r.id)+'">Tutup laporan</button></div></article>'}).join(""):empty("Tiada laporan terbuka","Laporan komuniti akan dipaparkan di sini.","flag"))+'</div>';
}
function setView(v,opts={}){if(!["home","trending","explore","saved","inbox","profile","admin","search"].includes(v))v="home";view=v;if(!opts.keepCategory)category="all";if(v!=="search"){$("#searchbar").hidden=true;query="";$("#searchInput").value=""}if(v!=="home")tab="for-you";if(v==="inbox"||v==="profile"){loading=true;render();sync()}else render();if(!opts.keepScroll)window.scrollTo({top:0,behavior:"instant"});}
function showModal(title,body){clearChallenge();modal=title;$("#modal-root").innerHTML='<div class="modal-overlay" data-action="overlay"><section class="modal" role="dialog" aria-modal="true" aria-label="'+safe(title)+'"><div class="modal-head"><h2>'+safe(title)+'</h2><button class="icon-btn" data-action="close" aria-label="Tutup">'+icon("x")+'</button></div>'+body+'</section></div>';document.body.style.overflow="hidden"}
function closeModal(){if(draftSaving)return;clearChallenge();clearDraft();modal=null;$("#modal-root").innerHTML="";document.body.style.overflow=""}
function guidelines(){showModal("Garis panduan komuniti",'<p>UKMC ialah ruang perkongsian pengalaman kampus secara anonim.</p><div class="notice">'+icon("shield")+' Jangan kongsi nama, nombor telefon, maklumat akademik, lokasi peribadi atau data yang boleh mengenal pasti individu.</div><ul style="padding-left:20px;line-height:1.9;color:var(--muted)"><li>Hormati setiap warga kampus. Tiada buli, ugutan atau gangguan. Jangan kongsi gambar orang lain tanpa izin.</li><li>Jangan menyebarkan fitnah, kebencian atau dakwaan tidak disahkan.</li><li>Gunakan fungsi laporan untuk kandungan yang melanggar peraturan.</li><li>Confession dan komen baharu memerlukan semakan moderator.</li><li>Confession, komen, laporan, undian dan gambar disimpan pada pelayan. Sesi rawak menggunakan kuki selama 30 hari; identiti sebenar tidak diminta. Alamat IP boleh diproses oleh Cloudflare dan untuk had spam (hash berputar). Jangan kongsi maklumat yang mengenal pasti seseorang.</li></ul><button class="primary" data-action="close">Faham</button>')}
function composer(withPhoto=false){if(!state.canPost){toast("Penghantaran belum tersedia. Hubungi pentadbir.");return}clearDraft();showModal("Tulis confession",'<form id="composeForm"><div class="notice">'+icon("ghost")+'<span>Nama anda tidak diminta. Jangan dedahkan maklumat peribadi sendiri atau orang lain.</span></div><label for="categorySelect">Topik</label><select id="categorySelect" required>'+topics.map(t=>'<option value="'+t.id+'" '+(category===t.id?'selected':'')+'>'+t.emoji+' '+t.label+'</option>').join("")+'</select><label for="postTitle">Tajuk (pilihan)</label><input id="postTitle" maxlength="120" placeholder="Ringkaskan cerita anda"><label for="postBody">Confession anda</label><textarea id="postBody" maxlength="1500" required placeholder="Luahkan apa yang anda ingin kongsikan..."></textarea><div class="form-meta"><span id="bodyHint">Minimum 10 aksara</span><span id="charCount">0 / 1500</span></div><div class="photo-section"><div class="photo-heading"><strong>Gambar</strong><span id="photoCounter">0 / 4 gambar</span></div><input type="file" id="photoFiles" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Pilih gambar"><button class="photo-upload" id="photoPick" type="button" data-action="pick-photo">'+icon("image")+'<span id="photoPickText">Tambah gambar</span>'+icon("plus")+'</button><div class="photo-preview" id="photoPreview"></div><p class="form-hint">JPG, PNG atau WebP · 10 MB setiap fail. Gambar diproses semula untuk mengurangkan saiz dan membuang metadata asal.</p><p class="form-hint">Elakkan wajah, nombor matrik, lokasi atau butiran yang mengenal pasti seseorang tanpa izin.</p><p id="photoError" class="error" role="status"></p><div id="sensitiveRow" hidden><label class="sensitive-check"><input type="checkbox" id="sensitiveCheck">'+icon("eye-off")+' Tandakan sebagai kandungan sensitif</label></div></div><label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="pollCheck"> Tambah undian</label><div id="pollFields" hidden><label for="opt1">Pilihan pertama</label><input id="opt1" maxlength="70" placeholder="Pilihan A"><label for="opt2">Pilihan kedua</label><input id="opt2" maxlength="70" placeholder="Pilihan B"><label for="opt3">Pilihan ketiga (pilihan)</label><input id="opt3" maxlength="70" placeholder="Pilihan C"></div><label style="display:flex;align-items:flex-start;gap:8px;"><input type="checkbox" id="agree" required> Saya bersetuju dengan garis panduan komuniti dan memahami kandungan akan disemak.</label><div class="error" id="formError"></div><button type="submit" class="primary" id="submitConfession">'+icon("send")+' Hantar untuk semakan</button><p class="form-hint">Confession tidak dipaparkan kepada umum sehingga diluluskan moderator.</p></form>');$("#postBody").addEventListener("input",e=>$("#charCount").textContent=e.target.value.length+" / 1500");$("#pollCheck").addEventListener("change",e=>$("#pollFields").hidden=!e.target.checked);const form=$("#composeForm");$("#photoFiles").addEventListener("change",e=>{const files=Array.from(e.target.files);e.target.value="";addDraftPhotos(files,form)});updateDraft(form);mountChallenge(form,"post");if(withPhoto&&state.canPhoto){$("#photoPick").focus();$("#photoFiles").click()}}
async function commentsModal(p){if(!p)return;let cs;try{cs=(await api("comments/"+encodeURIComponent(p.id))).comments}catch(e){toast(e.message);return}showModal("Komen · #"+shortID(p),'<h3 class="post-title">'+safe(p.title||"Confession")+'</h3><p class="form-hint">'+safe(p.body)+'</p><div class="divider"></div><div id="commentList">'+(cs.length?cs.map(c=>'<div class="comment"><span class="avatar">'+icon("ghost")+'</span><div><strong>Anonymous</strong><p>'+safe(c.text)+'</p><small>'+time(c.created)+(c.status==="pending"?' · Menunggu moderator':'')+'</small>'+(state.admin&&c.status==="approved"?'<button class="text-button danger" data-action="remove-comment" data-id="'+safe(p.id)+'" data-comment="'+safe(c.id)+'">Keluarkan komen</button>':'')+'</div></div>').join(""):empty("Mulakan perbualan","Berikan komen yang membina."))+'</div><form id="commentForm" data-id="'+safe(p.id)+'"><label for="commentText">Komen anonim</label><div class="comment-form"><input id="commentText" maxlength="600" required placeholder="Tulis komen..."><button class="primary" aria-label="Hantar komen" type="submit">'+icon("send")+'</button></div><p class="form-hint">Komen baharu akan disemak moderator dahulu.</p><p class="error" id="commentError"></p></form>');mountChallenge($("#commentForm"),"comment")}
function reportModal(p){showModal("Lapor confession",'<form id="reportForm" data-id="'+safe(p.id)+'"><p class="form-hint">Pilih sebab laporan. Moderator akan menyemak kandungan ini.</p><label for="reason">Sebab laporan</label><select id="reason" required><option>Buli atau gangguan</option><option>Maklumat peribadi</option><option>Fitnah atau maklumat tidak disahkan</option><option>Spam atau penipuan</option><option>Kandungan tidak sesuai</option><option>Lain-lain</option></select><label for="detail">Butiran tambahan (pilihan)</label><textarea id="detail" maxlength="500" placeholder="Terangkan isu tanpa mendedahkan maklumat peribadi."></textarea><button type="submit" class="primary">'+icon("flag")+' Hantar laporan</button></form>');mountChallenge($("#reportForm"),"report")}
function getPost(id){return state.posts.find(p=>p.id===id)}
function sensitive(s){return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(s)||/\b(?:\+?60|0)1[0-9][\s-]?[0-9]{3,4}[\s-]?[0-9]{4}\b/.test(s)||/\b\d{6}-\d{2}-\d{4}\b/.test(s)}
document.addEventListener("submit",async e=>{
 e.preventDefault();const form=e.target;if(networkBusy||draftSaving||draftBusy)return;
 if(!["composeForm","commentForm","reportForm","loginForm"].includes(form.id))return;
 const error=$("#formError",form)||$("#commentError",form)||$(".challenge-error",form);
 const showError=msg=>{if(error)error.textContent=msg;else toast(msg)};
 let captcha;
 try{captcha=proof(form)}catch(e){showError(e.message);return}
 networkBusy=true;
 try{
  if(form.id==="composeForm"){
   const body=$("#postBody").value.trim(),title=$("#postTitle").value.trim(),cat=$("#categorySelect").value;
   if(body.length<10&&!draftPhotos.length)throw new Error("Confession mesti mempunyai sekurang-kurangnya 10 aksara, atau tambah gambar.");
   let poll=null;if($("#pollCheck").checked){poll=[$("#opt1").value.trim(),$("#opt2").value.trim(),$("#opt3").value.trim()].filter(Boolean);if(poll.length<2||new Set(poll.map(x=>x.toLowerCase())).size!==poll.length)throw new Error("Sediakan sekurang-kurangnya dua pilihan berbeza.")}
   if(sensitive([title,body,...(poll||[])].join(" ")))throw new Error("Jangan sertakan maklumat peribadi.");
   const fd=new FormData();fd.append("data",JSON.stringify({title,body,cat,poll,sensitive:$("#sensitiveCheck").checked,agree:$("#agree").checked,proof:captcha}));draftPhotos.forEach(x=>fd.append("photos",x.blob,"photo.jpg"));
   draftSaving=true;updateDraft(form);await api("posts",fd);draftSaving=false;closeModal();await sync();toast("Confession dihantar untuk semakan.")
  }else if(form.id==="commentForm"){
   const id=form.dataset.id,text=$("#commentText").value.trim();await api("comment",{id,text,proof:captcha});closeModal();await sync();await commentsModal(getPost(id));toast("Komen dihantar untuk semakan.")
  }else if(form.id==="reportForm"){
   await api("report",{id:form.dataset.id,reason:$("#reason").value,detail:$("#detail").value.trim(),proof:captcha});closeModal();await sync();toast("Laporan diterima.")
  }else{
   await api("admin-login",{password:$("#adminPassword").value,proof:captcha});closeModal();await sync();setView("admin");toast("Sesi moderator aktif.")
  }
 }catch(e){draftSaving=false;showError(e.message);restartProof();if(form.id==="composeForm")updateDraft(form)}
 finally{networkBusy=false}
});
document.addEventListener("click",async e=>{
 const btn=e.target.closest("button,a[data-view]");if(!btn){if(e.target.classList.contains("modal-overlay"))closeModal();return}
 if(btn.dataset.view){e.preventDefault();closeModal();setView(btn.dataset.view);return}
 if(btn.dataset.topic){category=btn.dataset.topic;tab="for-you";setView("home",{keepCategory:true});return}
 if(btn.dataset.category){category=btn.dataset.category;render();return}
 if(btn.dataset.tab){tab=btn.dataset.tab;render();return}
 const a=btn.dataset.action,id=btn.dataset.id,p=getPost(id);if(!a)return;
 switch(a){
 case"retry":await sync();break;
 case"admin-login":showModal("Log masuk moderator",'<form id="loginForm"><label for="adminPassword">Kata laluan</label><input id="adminPassword" type="password" required maxlength="256" autocomplete="current-password"><p class="error" id="formError"></p><button class="primary" type="submit">Log masuk</button></form>');mountChallenge($("#loginForm"),"login");break;
 case"admin-logout":await mutate("admin-logout",{},"Sesi moderator ditamatkan.");break;
 case"compose":composer();break;
 case"compose-photo":composer(true);break;
 case"pick-photo":if(!draftBusy&&!draftSaving)$("#photoFiles")?.click();break;
 case"remove-photo":if(!draftSaving&&!draftBusy){const index=Number(btn.dataset.index);const removed=draftPhotos.splice(index,1)[0];if(removed)URL.revokeObjectURL(removed.url);$("#photoError").textContent="";updateDraft($("#composeForm"))}break;
 case"reveal-photo":if(p){revealedPhotos.add(id);render()}break;
 case"reveal-viewer":if(p){revealedPhotos.add(id);render();photoViewer(p,Number(btn.dataset.index))}break;
 case"view-photo":if(p)photoViewer(p,Number(btn.dataset.index));break;
 case"close":closeModal();break;
 case"theme":state.theme=state.theme==="dark"?"light":"dark";save();render();break;
 case"guidelines":guidelines();break;
 case"inbox":setView("inbox");break;
 case"search":$("#searchbar").hidden=false;setView("search",{keepScroll:true});$("#searchInput").focus();break;
 case"close-search":setView("home");break;
 case"like":if(p)await mutate("like",{id,enabled:!state.likes[id]});break;
 case"bookmark":if(p)await mutate("bookmark",{id,enabled:!state.bookmarks[id]},state.bookmarks[id]?"Confession dikeluarkan daripada simpanan.":"Confession disimpan.");break;
 case"comments":commentsModal(p);break;
 case"vote":if(p?.poll&&state.votes[id]===undefined)await mutate("vote",{id,choice:Number(btn.dataset.index)},"Undian diterima.");break;
 case"share":if(p){showModal("Kongsi confession",'<p class="form-hint">Salin teks sahaja untuk dikongsi (gambar tidak disertakan). Kongsi teks bersama alamat UKMC.</p><textarea readonly id="shareText">'+safe("UKMC #"+p.id+"\n"+(p.title||"")+"\n"+p.body)+'</textarea><button class="primary" data-action="copy-share">'+icon("share")+' Salin teks</button>')}break;
 case"copy-share":try{await navigator.clipboard.writeText($("#shareText").value);toast("Teks disalin.")}catch{$("#shareText").select();toast("Pilih dan salin teks secara manual.")}break;
 case"more":if(p)showModal("Pilihan confession",'<div class="menu"><button data-action="report" data-id="'+safe(id)+'">'+icon("flag")+' Lapor kandungan</button><button data-action="hide" data-id="'+safe(id)+'">'+icon("x")+' Sembunyikan dari feed saya</button><button data-action="share" data-id="'+safe(id)+'">'+icon("share")+' Kongsi confession</button></div>');break;
 case"report":if(p)reportModal(p);break;
 case"hide":if(p){state.hidden[id]=true;save();closeModal();render();toast("Confession disembunyikan.")}break;
 case"remove-comment":if(state.admin&&p){if(await mutate("moderate",{action:a,id,comment:btn.dataset.comment},"Komen dikeluarkan."))await commentsModal(getPost(id))}break;
 case"approve":case"reject":case"approve-comment":case"reject-comment":case"remove":case"dismiss":if(state.admin&&view==="admin")await mutate("moderate",{action:a,id,comment:btn.dataset.comment},"Keputusan moderasi disimpan.");break;

 }
});
$("#searchInput").addEventListener("input",e=>{query=e.target.value;render()});
document.addEventListener("change",async e=>{if(e.target.matches("[data-sensitive-post]")&&state.admin&&view==="admin"){const id=e.target.dataset.sensitivePost;revealedPhotos.delete(id);await mutate("moderate",{action:"sensitive",id,sensitive:e.target.checked})}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal)closeModal()});
hydrate();updateTheme();render();sync();setInterval(()=>{if(!modal&&!networkBusy&&!document.hidden)sync()},45000);
