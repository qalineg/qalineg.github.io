(function(){
'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const store={get(k,d){try{const v=localStorage.getItem('qs_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('qs_'+k,JSON.stringify(v))}catch(e){}}};
let cart=store.get('cart',{shop:null,items:{}});
let orders=store.get('orders',[]);
let state={cat:'all',q:''};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const money=n=>num(n)+' ج';
const shopOf=id=>SHOPS.find(s=>s.id===id);
const prodOf=(s,id)=>s.p.find(p=>p.id===id);
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2200)}
function save(){store.set('cart',cart);updateCart()}
function count(){return Object.values(cart.items).reduce((a,b)=>a+b,0)}
function subtotal(){const s=shopOf(cart.shop);if(!s)return 0;return Object.entries(cart.items).reduce((a,[id,q])=>a+prodOf(s,id).pr*q,0)}
function change(shopId,pid,d){
  if(cart.shop&&cart.shop!==shopId&&count()>0){
    if(!confirm('السلة فيها طلبات من محل تاني. نفضّيها ونبدأ من المحل ده؟'))return false;
    cart={shop:null,items:{}};
  }
  cart.shop=shopId;const q=(cart.items[pid]||0)+d;
  if(q<=0)delete cart.items[pid];else cart.items[pid]=q;
  if(!count())cart.shop=null;
  save();return true;
}
function updateCart(){
  const c=count(),b=$('#cartCount');b.hidden=!c;b.textContent=num(c);
  const bar=$('#cartbar'),route=location.hash||'#/';
  if(c&&(route.startsWith('#/shop/'))){bar.hidden=false;bar.innerHTML=`<a href="#/cart"><span>🛒 عرض السلة (${num(c)})</span><span>${money(subtotal())}</span></a>`}else bar.hidden=true;
}
function tab(t){document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===t))}

function home(){
  tab('home');
  const list=SHOPS.filter(s=>(state.cat==='all'||s.c===state.cat)&&(!state.q||(s.n+' '+s.p.map(p=>p.n).join(' ')).includes(state.q)));
  app.innerHTML=`
  <section class="hero"><h1>اطلب أي حاجة من محلات قلين</h1><p>من المحل لحد باب البيت.</p>
  <input class="search" id="q" type="search" placeholder="دوّر على محل أو منتج" value="${esc(state.q)}"></section>
  <div class="note">نسخة تجريبية: المحلات والأسعار أمثلة لتجربة التطبيق، والطلبات لسه مش بتوصل لمحلات حقيقية.</div>
  <div class="chips"><button class="chip ${state.cat==='all'?'on':''}" data-c="all">الكل</button>${CATS.map(c=>`<button class="chip ${state.cat===c.id?'on':''}" data-c="${c.id}"><i>${c.e}</i>${c.n}</button>`).join('')}</div>
  <div class="grid" id="list">${listHtml(list)}</div>`;
  app.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{state.cat=b.dataset.c;home()});
  const q=$('#q');q.oninput=()=>{state.q=q.value.trim();$('#list').innerHTML=listHtml(SHOPS.filter(s=>(state.cat==='all'||s.c===state.cat)&&(!state.q||(s.n+' '+s.p.map(p=>p.n).join(' ')).includes(state.q))))};
}
function listHtml(list){
  if(!list.length)return '<div class="empty"><div>🔍</div>مفيش نتائج. جرّب كلمة تانية.</div>';
  return list.map(s=>`<a class="shop" href="#/shop/${s.id}"><div class="ic">${s.e}</div><div><h3>${esc(s.n)}</h3><small>${CATS.find(c=>c.id===s.c).n} · توصيل ${money(s.fee)} · ${s.t}</small><span class="tag ${s.open?'open':'closed'}">${s.open?'مفتوح':'مقفول دلوقتي'}</span></div></a>`).join('');
}
function shop(id){
  const s=shopOf(id);if(!s){location.hash='#/';return}
  tab('home');
  const rows=()=>s.p.map(p=>{const q=cart.items[p.id]||0;return `<div class="prod"><div class="em">${p.e}</div><div class="t"><b>${esc(p.n)}</b><span class="price">${money(p.pr)}</span></div>${q?`<div class="step"><button data-a="1" data-p="${p.id}" aria-label="زوّد">+</button><span>${num(q)}</span><button data-a="-1" data-p="${p.id}" aria-label="قلّل">−</button></div>`:`<button class="add" data-a="1" data-p="${p.id}">أضف</button>`}</div>`}).join('');
  app.innerHTML=`<button class="back" onclick="location.hash='#/'">→ كل المحلات</button>
  <div class="shophead"><div class="ic">${s.e}</div><div><h1 style="font-size:24px">${esc(s.n)}</h1><small class="small">${CATS.find(c=>c.id===s.c).n} · ${s.t}</small><br><span class="tag ${s.open?'open':'closed'}">${s.open?'مفتوح':'مقفول دلوقتي'}</span> <span class="tag">توصيل ${money(s.fee)}</span>${s.min?` <span class="tag">أقل طلب ${money(s.min)}</span>`:''}</div></div>
  ${s.open?'':'<div class="note">المحل مقفول دلوقتي. تقدر تشوف المنتجات بس الطلب هيتفتح لما يفتح.</div>'}
  <h2 class="sec">المنتجات</h2><div class="grid" id="prods">${rows()}</div>`;
  $('#prods').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!s.open){toast('المحل مقفول دلوقتي');return}
    if(change(id,b.dataset.p,+b.dataset.a)){$('#prods').innerHTML=rows()}};
}
function cartView(){
  tab('cart');
  const s=shopOf(cart.shop);
  if(!s||!count()){app.innerHTML='<div class="empty"><div>🛒</div><h2>السلة فاضية</h2><p>اختار محل وضيف اللي محتاجه.</p><a class="btn" href="#/">تصفح المحلات</a></div>';return}
  const sub=subtotal(),tot=sub+s.fee;
  app.innerHTML=`<h2 class="sec">سلتك من ${esc(s.n)}</h2>
  <div class="grid">${Object.entries(cart.items).map(([id,q])=>{const p=prodOf(s,id);return `<div class="prod"><div class="em">${p.e}</div><div class="t"><b>${esc(p.n)}</b><span class="price">${money(p.pr*q)}</span></div><div class="step"><button data-a="1" data-p="${id}" aria-label="زوّد">+</button><span>${num(q)}</span><button data-a="-1" data-p="${id}" aria-label="قلّل">−</button></div></div>`}).join('')}</div>
  <div class="card" style="margin-top:14px"><div class="row"><span>المنتجات</span><span>${money(sub)}</span></div><div class="row"><span>التوصيل</span><span>${money(s.fee)}</span></div><div class="row total"><span>الإجمالي</span><span>${money(tot)}</span></div><div class="small">الدفع عند الاستلام</div></div>
  ${sub<s.min?`<div class="note">أقل طلب من المحل ده ${money(s.min)}. ضيف ${money(s.min-sub)} كمان.</div>`:''}
  <div class="card"><h3>بيانات التوصيل</h3>
  <label for="nm">الاسم</label><input id="nm" autocomplete="name" value="${esc(store.get('nm',''))}">
  <label for="ph">رقم الموبايل</label><input id="ph" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" value="${esc(store.get('ph',''))}">
  <label for="ad">العنوان (القرية أو الشارع وأقرب علامة)</label><textarea id="ad" rows="2">${esc(store.get('ad',''))}</textarea>
  <label for="nt">ملاحظات (اختياري)</label><input id="nt">
  <button class="btn" id="send">تأكيد الطلب</button><div id="err" class="small" style="color:var(--clay);margin-top:6px"></div></div>`;
  app.querySelector('.grid').onclick=e=>{const b=e.target.closest('button');if(!b)return;change(cart.shop,b.dataset.p,+b.dataset.a);cartView()};
  $('#send').onclick=()=>{
    const nm=$('#nm').value.trim(),ph=$('#ph').value.trim(),ad=$('#ad').value.trim(),err=$('#err');
    if(sub<s.min){err.textContent='الطلب أقل من الحد الأدنى للمحل.';return}
    if(!nm){err.textContent='اكتب الاسم.';return}
    if(!/^(\+?20|0)?1[0125]\d{8}$/.test(ph.replace(/[\s-]/g,''))){err.textContent='رقم الموبايل مش مظبوط.';return}
    if(ad.length<5){err.textContent='اكتب العنوان بالتفصيل.';return}
    store.set('nm',nm);store.set('ph',ph);store.set('ad',ad);
    const o={id:'ق'+num(Math.floor(1000+Math.random()*9000)),t:new Date().toISOString(),shop:s.n,items:Object.entries(cart.items).map(([id,q])=>({n:prodOf(s,id).n,q,pr:prodOf(s,id).pr})),sub,fee:s.fee,tot,ad,nt:$('#nt').value.trim()};
    orders.unshift(o);store.set('orders',orders);cart={shop:null,items:{}};save();
    toast('تم تسجيل الطلب');location.hash='#/orders';
  };
}
function ordersView(){
  tab('orders');
  if(!orders.length){app.innerHTML='<div class="empty"><div>🧾</div><h2>لسه مفيش طلبات</h2><a class="btn" href="#/">ابدأ الطلب</a></div>';return}
  app.innerHTML=`<h2 class="sec">طلباتي</h2><div class="note">النسخة التجريبية بتحفظ الطلبات على جهازك بس، ومش بتتبعت لمحل حقيقي.</div>`+orders.map(o=>`<div class="card"><div class="row"><b>طلب ${o.id}</b><span class="status">مسجّل (تجريبي)</span></div><div class="small">${esc(o.shop)} · ${new Date(o.t).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'})}</div>
  <div style="margin:6px 0">${o.items.map(i=>`<div class="row"><span>${num(i.q)} × ${esc(i.n)}</span><span>${money(i.q*i.pr)}</span></div>`).join('')}</div>
  <div class="row"><span>التوصيل</span><span>${money(o.fee)}</span></div><div class="row total"><span>الإجمالي</span><span>${money(o.tot)}</span></div><div class="small">${esc(o.ad)}</div></div>`).join('');
}
function partners(){
  tab('partners');
  const mine=store.get('myshops',[]);
  app.innerHTML=`<h2 class="sec">للمحلات</h2>
  <div class="card"><p style="margin-top:0">عندك محل في قلين؟ سجّل بياناتك وهتظهر في التطبيق لما يتفتح للمحلات.</p>
  <label for="sn">اسم المحل</label><input id="sn">
  <label for="sc">النشاط</label><select id="sc">${CATS.map(c=>`<option value="${c.id}">${c.n}</option>`).join('')}</select>
  <label for="sp">رقم التواصل</label><input id="sp" type="tel" inputmode="tel">
  <label for="sa">مكان المحل</label><input id="sa">
  <button class="btn" id="reg">سجّل المحل</button><div id="rerr" class="small" style="color:var(--clay);margin-top:6px"></div>
  <div class="small" style="margin-top:8px">في النسخة التجريبية التسجيل بيتحفظ على جهازك بس.</div></div>
  ${mine.length?`<h2 class="sec">محلاتك المسجّلة</h2>${mine.map(m=>`<div class="card"><b>${esc(m.n)}</b><div class="small">${CATS.find(c=>c.id===m.c).n} · ${esc(m.a)}</div></div>`).join('')}`:''}
  <h2 class="sec">شركات التوصيل</h2>
  <div class="card soon"><b>🛵 قريبًا</b><p class="small" style="margin:4px 0 0">هنفتح الباب لشركات ومناديب التوصيل بعد ما نجرب مع المحلات.</p></div>`;
  $('#reg').onclick=()=>{const n=$('#sn').value.trim(),p=$('#sp').value.trim(),a=$('#sa').value.trim(),e=$('#rerr');
    if(n.length<2||p.length<8||a.length<2){e.textContent='كمّل اسم المحل والرقم والمكان.';return}
    mine.push({n,c:$('#sc').value,p,a});store.set('myshops',mine);toast('تم تسجيل المحل');partners()};
}
function route(){
  const h=location.hash||'#/';scrollTo(0,0);
  if(h.startsWith('#/shop/'))shop(h.slice(7));
  else if(h==='#/cart')cartView();else if(h==='#/orders')ordersView();else if(h==='#/partners')partners();else home();
  updateCart();
}
window.addEventListener('hashchange',route);route();
// install
let dp;const ib=$('#installBtn');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;ib.hidden=false});
ib.onclick=async()=>{if(!dp)return;dp.prompt();await dp.userChoice;dp=null;ib.hidden=true};
window.addEventListener('appinstalled',()=>{ib.hidden=true});
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone){ib.hidden=false;ib.textContent='ثبّت التطبيق';ib.onclick=()=>alert('اضغط زر المشاركة في سفاري، ثم "إضافة إلى الشاشة الرئيسية".')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
