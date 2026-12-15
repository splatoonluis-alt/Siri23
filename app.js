const articlesEl=document.querySelector("#articles");
const emptyEl=document.querySelector("#empty");
const statusEl=document.querySelector("#status");
const articleDialog=document.querySelector("#articleDialog");
const publishDialog=document.querySelector("#publishDialog");
let articles=[];
let activeCategory="Toate";
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function excerpt(text){return String(text||"").replace(/\s+/g," ").slice(0,150)+(String(text||"").length>150?"…":"")}
function render(){
 const shown=articles.filter(a=>activeCategory==="Toate"||a.category===activeCategory);
 articlesEl.innerHTML=shown.map((a,i)=>`<article class="card" tabindex="0" role="button" data-index="${articles.indexOf(a)}" aria-label="Citește ${escapeHTML(a.title)}">
 ${a.images?.[0]?`<img src="${a.images[0]}" alt="">`:`<div style="height:190px;background:linear-gradient(135deg,#dce5f0,#f3dfe1)"></div>`}
 <div class="card-content"><span class="tag">${escapeHTML(a.category)}</span><h2>${escapeHTML(a.title)}</h2><p class="excerpt">${escapeHTML(excerpt(a.body))}</p><p class="meta">De ${escapeHTML(a.author||"Redacția")} · ${escapeHTML(a.date||"")}</p></div></article>`).join("");
 emptyEl.hidden=shown.length!==0;
}
function openArticle(index){
 const a=articles[index];if(!a)return;
 document.querySelector("#articleDetail").innerHTML=`<span class="tag">${escapeHTML(a.category)}</span><h2>${escapeHTML(a.title)}</h2><p class="meta">De ${escapeHTML(a.author||"Redacția")} · ${escapeHTML(a.date||"")}</p>${a.images?.length?`<div class="detail-gallery">${a.images.map(src=>`<img src="${src}" alt="Imagine din articol">`).join("")}</div>`:""}<p class="detail-body">${escapeHTML(a.body)}</p>`;
 articleDialog.showModal();
}
articlesEl.addEventListener("click",e=>{const card=e.target.closest("[data-index]");if(card)openArticle(Number(card.dataset.index))});
articlesEl.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-index]")){e.preventDefault();openArticle(Number(e.target.dataset.index))}});
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{activeCategory=btn.dataset.category;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===btn));render()}));
document.querySelector("#openPublish").addEventListener("click",()=>publishDialog.showModal());
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>document.getElementById(b.dataset.close).close()));
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));
document.querySelector("#year").textContent=new Date().getFullYear();
document.querySelector("#publishForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,fd=new FormData(form),files=[...document.querySelector("#images").files],err=document.querySelector("#formError");err.textContent="";
 if(files.length>3){err.textContent="Poți atașa maximum 3 imagini.";return}
 const allowed=["image/jpeg","image/png","image/webp"];
 if(files.some(f=>!allowed.includes(f.type))){err.textContent="Folosește imagini JPG, PNG sau WebP.";return}
 if(files.some(f=>f.size>2*1024*1024)){err.textContent="Fiecare imagine trebuie să aibă maximum 2 MB.";return}
 try{
  const images=await Promise.all(files.map(f=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})));
  const submission={author:fd.get("author").trim(),title:fd.get("title").trim(),category:fd.get("category"),body:fd.get("body").trim(),images,submittedAt:new Date().toISOString(),status:"pending"};
  const blob=new Blob([JSON.stringify(submission,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="stiri24-propunere-"+Date.now()+".json";a.click();URL.revokeObjectURL(url);
  statusEl.textContent="Propunerea a fost descărcată. Trimite fișierul administratorului Stiri24 pentru verificare și publicare.";
  form.reset();publishDialog.close();
 }catch{err.textContent="Nu am putut pregăti fișierul. Încearcă din nou."}
});
fetch("data/articles.json").then(r=>{if(!r.ok)throw Error("Nu s-a putut încărca lista de știri.");return r.json()}).then(data=>{articles=Array.isArray(data)?data:[];render()}).catch(()=>{statusEl.textContent="Nu s-au putut încărca știrile. Verifică fișierul data/articles.json.";render()});
