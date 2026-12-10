import {collection,doc,onSnapshot,runTransaction,serverTimestamp,query,orderBy,limit,getDocs,getDoc,setDoc} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {data,onData,setPage,curPage,ensure,flags,isPerm,mkMove,loadXL,exTag} from './stock.js';
import {mkPdf,mkDoc,mkXlsx,dl,shareFile,EXT} from './export.js';
const $=i=>document.getElementById(i);
let C=null,page='',cart={},q='',cw='all',sel=false,lv='orders',mq='',OR={},MV=[],MVE='',BK,V=null,unO=null,unM=null;
const n=x=>Number(x||0).toLocaleString('en',{maximumFractionDigits:2});
const norm=t=>String(t||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
const T0=new Date();T0.setHours(0,0,0,0);
const dd=d=>d?Math.round((new Date(d+'T00:00:00')-T0)/864e5):9999;
const canW=()=>C.P.role==='admin'||C.P.role==='keeper';
const mail=()=>String(C.U.email).toLowerCase();
const pad=x=>x?String(x).padStart(4,'0'):'—';
const ts=o=>o.createdAt&&o.createdAt.toDate?o.createdAt.toDate():new Date();
const fd=d=>d.toLocaleDateString('en')+' '+d.toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'});
function err(e){const m=String(e&&e.message||'');if(m.startsWith('short:')){const p=m.split(':');return 'الكمية من '+p[1]+' أكبر من المتبقي ('+n(p[2])+')'}if(m.startsWith('missing:'))return 'صنف محذوف: '+m.slice(8);if(m==='done')return 'هذه الطلبية ملغاة مسبقاً';const c=String(e&&e.code||'');if(c.includes('unavailable')||c.includes('failed-precondition')||c.includes('network'))return 'يلزم اتصال بالإنترنت لتأكيد العملية';return C.msg(e)}
const act=()=>!curPage();
onData(()=>{if(!C||!act())return;if(page==='order')L();else if(page==='home'||page==='log')draw()});
export function stopOrders(){if(unO)unO();if(unM)unM();unO=unM=null;OR={};MV=[];MVE='';BK=undefined;cart={};q='';cw='all';sel=false;lv='orders';mq='';closeS()}
function subO(){
  if(unO)return;
  unO=onSnapshot(query(collection(C.db,'orders'),orderBy('createdAt','desc'),limit(300)),s=>{OR={};s.forEach(d=>{OR[d.id]=d.data({serverTimestamps:'estimate'})});if(act()&&(page==='home'||page==='log'))draw()},e=>C.toast(C.msg(e)));
}
function subM(){
  if(unM)return;
  unM=onSnapshot(query(collection(C.db,'moves'),orderBy('createdAt','desc'),limit(200)),s=>{MV=[];s.forEach(d=>{MV.push(d.data({serverTimestamps:'estimate'}))});MVE='';if(act()&&page==='log'&&lv==='moves')draw()},e=>{MVE=isPerm(e)?'rules':'err';if(act()&&page==='log'&&lv==='moves')draw()});
}
function loadBK(){
  BK=null;
  getDoc(doc(C.db,'meta','backup')).then(s=>{BK=s.exists()&&s.data().lastAt&&s.data().lastAt.toDate?s.data().lastAt.toDate():null;if(act()&&page==='home')draw()}).catch(()=>{BK=false});
}
export function mountOrders(p,ctx){
  C=ctx;page=p;setPage('');closeS();ensure(ctx);
  if(p==='home'||p==='log')subO();
  if(p==='log'&&lv==='moves')subM();
  if(p==='home'&&C.P.role==='admin'&&BK===undefined)loadBK();
  draw();
}
function draw(){({home:homeV,order:orderV,log:logV,more:moreV})[page]()}

/* ---------- الرئيسية ---------- */
const bkCard=()=>{
  if(C.P.role!=='admin'||BK===undefined||BK===false)return '';
  const d=BK?Math.floor((Date.now()-BK)/864e5):null;if(d!==null&&d<7)return '';
  return '<div class="card r"><div><b>النسخ الاحتياطي</b><div class="m">'+(d===null?'لم تؤخذ نسخة بعد':'آخر نسخة قبل '+d+' يوم')+'</div></div><button class="x" data-o="bk">نسخ الآن</button></div>';
};
function homeV(){
  const {WH,IT}=data(),it=Object.values(IT);
  const val=a=>a.reduce((s,i)=>s+(i.price||0)*i.rem,0);
  const nr=it.filter(i=>i.rem>0&&dd(i.exp)<=90).sort((a,b)=>dd(a.exp)-dd(b.exp)),lw=it.filter(i=>i.rem<=0||(i.min>0?i.rem<=i.min:(i.qty>0&&i.rem/i.qty<=.2)));
  let m=0;const out={};Object.values(OR).forEach(o=>{if(o.status!=='active'||Date.now()-ts(o)>2592e6)return;m+=o.total||0;o.lines.forEach(l=>{out[l.name]=(out[l.name]||0)+l.qty})});
  const top=Object.keys(out).sort((a,b)=>out[b]-out[a]).slice(0,3),ids=Object.keys(WH);
  const vs=ids.map(k=>val(it.filter(i=>i.wh===k))),mx=Math.max(1,...vs);
  $('pg').innerHTML='<div class="grid"><div class="stat key"><span>قيمة المخزون</span><b>'+n(val(it))+'</b></div><div class="stat"><span class="m">عدد الأصناف</span><b>'+n(it.length)+'</b></div><div class="stat"><span class="m">مصروف آخر 30 يوم</span><b>'+n(m)+'</b></div><div class="stat"><span class="m">قريب الانتهاء</span><b style="color:var(--bad)">'+nr.length+'</b></div><div class="stat"><span class="m">ناقص أو نافد</span><b style="color:var(--wn)">'+lw.length+'</b></div></div>'+bkCard()+
  (ids.length>1?'<h2>المخازن</h2>'+ids.map((k,j)=>'<div class="card"><div class="r"><b>'+C.esc(WH[k].name)+'</b><span>'+n(vs[j])+'</span></div><div class="bar"><i style="width:'+Math.round(vs[j]/mx*100)+'%"></i></div></div>').join(''):'')+
  '<h2>تنبيهات الانتهاء</h2>'+(nr.length?nr.slice(0,5).map(i=>'<div class="card r"><div><b>'+C.esc(i.name)+'</b><div class="m">'+C.esc((WH[i.wh]||{}).name||'')+' · متبقي '+n(i.rem)+'</div></div><span class="tag '+(dd(i.exp)<=30?'tb':'tw')+'">'+(dd(i.exp)<0?'منتهي':'بعد '+dd(i.exp)+' يوم')+'</span></div>').join(''):'<div class="card m">لا توجد أصناف قريبة الانتهاء.</div>')+
  '<h2>نقص المخزون</h2>'+(lw.length?lw.slice(0,5).map(i=>'<div class="card r"><b>'+C.esc(i.name)+'</b><span class="tag '+(i.rem<=0?'tb':'tw')+'">'+(i.rem<=0?'نافد':'متبقي '+n(i.rem))+'</span></div>').join(''):'<div class="card m">لا يوجد نقص.</div>')+
  '<h2>الأكثر خروجاً</h2>'+(top.length?top.map(k=>'<div class="card r"><span>'+C.esc(k)+'</span><b>'+n(out[k])+'</b></div>').join(''):'<div class="card m">ستظهر بعد أول طلبية.</div>');
}

/* ---------- صفحة الطلبية: كل الأصناف ---------- */
function orderV(){
  const {WH}=data(),ids=Object.keys(WH);
  $('pg').innerHTML='<div id="otot" class="otot"></div><div class="m" style="margin-bottom:10px">كل الأصناف أمامك مجمّعة حسب الكرتون. اضغط + أو اكتب الكمية، ويظهر السعر والإجمالي تلقائياً.</div><div class="r" style="gap:8px;margin-bottom:10px"><select id="ocw" style="flex:1;margin:0"><option value="all">كل المخازن</option>'+ids.map(k=>'<option value="'+k+'"'+(cw===k?' selected':'')+'>'+C.esc(WH[k].name)+'</option>').join('')+'</select><button class="s x" id="osel" data-o="sel" style="flex:none"></button></div><input id="oq" type="search" placeholder="ابحث بالاسم أو الكود أو رقم الكرتون" value="'+C.esc(q)+'"><div id="lst"></div><div id="obar"></div>';
  L();
}
function row(k,i,WH){
  const v=cart[k]||'',out=i.rem<=0,dis=out||!canW(),u=Number(i.unitsPerCarton||0),breakdown=i.itemType==='carton'&&u>0?(Math.floor(i.rem/u)+' كرتون'+((i.rem%u)?' + '+n(i.rem%u)+' حبة':'')):(i.itemType==='device'?'جهاز':i.itemType==='package'?'باكيت':'حبة');
  const chips=(i.code?'<span class="tag tc"><bdi>'+C.esc(i.code)+'</bdi></span>':'')+(i.company?'<span class="tag tg">'+C.esc(i.company)+'</span>':'')+(WH[i.wh]?'<span class="tag tg">'+C.esc(WH[i.wh].name)+'</span>':'')+(out?'<span class="tag tb">نافد</span>':exTag(i));
  return '<div class="card ord'+(v>0?' pick':'')+'" id="r'+k+'"><div class="on">'+C.esc(i.name)+'</div><div class="chips">'+chips+'</div><div class="m">المتبقي: <b>'+n(i.rem)+'</b> '+(i.itemType==='carton'&&u>0?'· '+breakdown+' · '+n(u)+' حبة/كرتون':'· '+breakdown)+' · السعر: <b>'+n(i.price||0)+'</b></div><div class="r" style="margin-top:10px"><div class="stp"><button class="s" data-o="dec" data-id="'+k+'"'+(dis?' disabled':'')+' aria-label="إنقاص">−</button><input type="number" inputmode="numeric" min="0" placeholder="0" data-qi="'+k+'" value="'+v+'"'+(dis?' disabled':'')+'><button data-o="inc" data-id="'+k+'"'+(dis?' disabled':'')+' aria-label="زيادة حبة">+</button>'+(i.itemType==='carton'&&u>0?'<button class="s" data-o="incbox" data-id="'+k+'"'+(dis?' disabled':'')+' style="min-width:76px">+ كرتون</button>':'')+'<button class="s" data-o="full" data-id="'+k+'"'+(dis?' disabled':'')+' style="min-width:78px">الكل</button></div><b class="gold big" id="st'+k+'">'+(v>0?n(v*(i.price||0)):'')+'</b></div></div>';
}
function L(){
  const {WH,IT}=data(),w=norm(q).split(/\s+/).filter(Boolean);
  const ks=Object.keys(IT).filter(k=>{const i=IT[k];if(cw!=='all'&&i.wh!==cw)return false;if(sel&&!(cart[k]>0))return false;const h=norm(i.name+' '+i.code+' '+i.company+' '+(i.boxes||''));return w.every(x=>h.includes(x))});
  const G={};ks.forEach(k=>{const b=String(IT[k].boxes||'').trim();(G[b]=G[b]||[]).push(k)});
  const gk=Object.keys(G).sort((a,b)=>(a===''?1:0)-(b===''?1:0)||a.localeCompare(b,'ar',{numeric:true}));
  $('lst').innerHTML=gk.length?gk.map(b=>'<div class="grp"><span>'+(b?'كرتون <b>'+C.esc(b)+'</b>':'بدون رقم كرتون')+'</span><span>'+G[b].length+' صنف</span></div>'+G[b].sort((a,c)=>IT[a].name.localeCompare(IT[c].name,'ar')).map(k=>row(k,IT[k],WH)).join('')).join(''):'<div class="card m">'+(sel?'لم تحدد أي صنف بعد.':'لا توجد أصناف.')+'</div>';
  bar();
}
function setQ(k,v,fromInput){
  const i=data().IT[k];if(!i)return;v=Math.max(0,v||0);
  if(v>0)cart[k]=v;else delete cart[k];
  const e=document.querySelector('[data-qi="'+k+'"]');
  if(e){if(!fromInput)e.value=v>0?v:'';e.style.borderColor=v>i.rem?'var(--bad)':''}
  const se=$('st'+k);if(se)se.textContent=v>0?n(v*(i.price||0)):'';
  const r=$('r'+k);if(r)r.classList.toggle('pick',v>0);
  bar();
}
function bar(){
  const {IT}=data();let t=0,c=0;
  Object.keys(cart).forEach(k=>{const i=IT[k];if(i){c++;t+=cart[k]*(i.price||0)}});
  const b=$('obar'),o=$('otot'),so=$('osel');
  if(so)so.textContent=sel?'عرض الكل':'المحدد فقط'+(c?' ('+c+')':'');
  if(b)b.innerHTML=c&&canW()?'<button class="cartbar" style="left:12px" data-o="cart">تأكيد الطلبية ('+c+' أصناف) · '+n(t)+'</button>':'';
  if(o){o.innerHTML='<span>'+c+' أصناف</span><span>الإجمالي <b class="gold big">'+n(t)+'</b></span>';if(o._t!==t){o._t=t;o.className='otot';void o.offsetWidth;o.className='otot bump'}}
}
function sheet(h){closeS();const d=document.createElement('div');d.className='sh';d.id='shy';d.onclick=e=>{if(e.target===d)closeS()};d.innerHTML='<div>'+h+'</div>';document.body.appendChild(d)}
function closeS(){const s=$('shy');if(s)s.remove()}
const hd=t=>'<div class="r noprint"><span class="nm" style="font-size:20px">'+t+'</span><button class="s x" data-o="close">إغلاق</button></div>';
function cartSheet(){
  const {IT}=data();let t=0;
  const rows=Object.keys(cart).filter(k=>IT[k]).map(k=>{const i=IT[k];t+=cart[k]*(i.price||0);return '<div class="ln"><span>'+C.esc(i.name)+(i.code?' <span class="tag tc"><bdi>'+C.esc(i.code)+'</bdi></span>':'')+'<div class="m">'+n(i.price||0)+' × '+n(cart[k])+'</div></span><b class="gold">'+n(cart[k]*(i.price||0))+'</b></div>'}).join('');
  sheet(hd('تأكيد الطلبية')+rows+'<div class="r" style="margin:8px 0"><span>الإجمالي</span><b class="big">'+n(t)+'</b></div><label>اسم المستلم *</label><input id="rn"><label>رقم المستلم *</label><input id="rp" type="tel" inputmode="tel"><div id="re" class="er"></div><div class="g2"><button data-o="confirm">تأكيد وخصم</button><button class="d" data-o="clear">مسح</button></div>');
}
let confirming=false;
async function confirmOrder(btn){
  if(confirming||btn.disabled)return;
  const {WH,IT}=data(),name=$('rn').value.trim(),phone=$('rp').value.trim(),er=m=>{$('re').textContent=m};
  if(!name||!phone)return er('اسم المستلم ورقمه مطلوبان');
  const lines=Object.keys(cart).filter(k=>IT[k]).map(k=>({id:k,name:IT[k].name,code:IT[k].code||'',box:IT[k].boxes||'',qty:cart[k],price:IT[k].price===''?0:(IT[k].price||0),wh:IT[k].wh,whName:(WH[IT[k].wh]||{}).name||''}));
  if(!lines.length||lines.some(l=>!(l.qty>0)))return er('كمية غير صحيحة');
  confirming=true;
  btn.disabled=true;btn.textContent='جارٍ حفظ الطلبية...';
  const oref=doc(collection(C.db,'orders')),total=lines.reduce((s,l)=>s+l.qty*l.price,0);let no=null;
  const run=async x=>{
    no=null;
    await runTransaction(C.db,async tx=>{
      const rows=[];
      for(const l of lines){const ref=doc(C.db,'items',l.id),s=await tx.get(ref);if(!s.exists())throw new Error('missing:'+l.name);const it=s.data();if(l.qty>it.rem)throw new Error('short:'+it.name+':'+it.rem);rows.push({ref,it,l})}
      let cref=null;
      if(x){cref=doc(C.db,'meta','counters');const cs=await tx.get(cref);no=((cs.exists()?cs.data().voucher:0)||0)+1}
      rows.forEach(r=>{
        tx.update(r.ref,{rem:r.it.rem-r.l.qty,updatedAt:serverTimestamp()});
        if(x)tx.set(doc(collection(C.db,'moves')),mkMove({id:r.l.id,name:r.it.name,wh:r.it.wh},'issue',-r.l.qty,r.it.rem,r.it.rem-r.l.qty,{order:no,recipient:name}));
      });
      if(x)tx.set(cref,{voucher:no},{merge:true});
      tx.set(oref,{recipient:name,phone:phone,lines:lines,total:total,status:'active',no:x?no:null,by:mail(),createdAt:serverTimestamp()});
    });
  };
  try{
    if(flags.noMoves)await run(false);
    else{try{await run(true)}catch(e){if(isPerm(e)){await run(false);flags.noMoves=true}else throw e}}
    const o={recipient:name,phone:phone,lines:lines,total:total,status:'active',no:no,by:mail()};
    cart={};confirming=false;closeS();C.toast('تم تسجيل الطلبية وخصمها من المخزون');if(page==='order')orderV();vSheet(o,oref.id)
  }catch(e){er(err(e));btn.disabled=false;btn.textContent='تأكيد وخصم';confirming=false}
}

/* ---------- السند ---------- */
let Vid=null,EX=null,RD=null,ED=null;
const isAdm=()=>C.P.role==='admin';
const tsv=v=>v&&v.toDate?v.toDate():new Date();
const lbox=l=>(l.code?l.code:'')+(l.box?(l.code?' · ':'')+'كرتون '+l.box:'');
function vHtml(o){
  const d=ts(o),rows=o.lines.map((l,ix)=>'<tr><td>'+(ix+1)+'</td><td>'+C.esc(l.name)+(lbox(l)?'<div class="m"><bdi>'+C.esc(lbox(l))+'</bdi></div>':'')+'</td><td>'+n(l.qty)+'</td><td>'+n(l.price)+'</td><td>'+n(l.qty*l.price)+'</td></tr>').join('');
  return '<div id="vch" class="vch"><div class="vh"><div class="lg">EZO</div><div class="vt1"><b>EZO MEDIKAL</b><div class="m">سند بيع / صرف</div></div><div class="vno"><span class="m">رقم السند</span><b>'+pad(o.no)+'</b></div></div><div class="vm"><div><span class="m">التاريخ</span> '+fd(d)+'</div><div><span class="m">المستلم</span> <b>'+C.esc(o.recipient)+'</b></div><div><span class="m">رقم المستلم</span> '+C.esc(o.phone)+'</div></div><div style="overflow-x:auto"><table class="vt"><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>'+rows+'</table></div><div class="vtot"><span>الإجمالي</span><b>'+n(o.total)+'</b></div><div class="vsig"><div>المستلم<i></i></div><div>أمين المخزن<i></i></div></div>'+(o.editedAt?'<div class="vft">عُدّل بواسطة '+C.esc(o.editedBy||'')+' · '+fd(tsv(o.editedAt))+'</div>':'')+'</div>';
}
function vDoc(o){
  const T='style="border:1px solid #999;padding:6px;text-align:right"',H='style="border:1px solid #999;background:#EEF1F5;padding:6px;text-align:right"';
  const rows=o.lines.map((l,ix)=>'<tr><td '+T+'>'+(ix+1)+'</td><td '+T+'>'+C.esc(l.name)+(lbox(l)?'<br><span style="color:#555;font-size:12px">'+C.esc(lbox(l))+'</span>':'')+'</td><td '+T+'>'+n(l.qty)+'</td><td '+T+'>'+n(l.price)+'</td><td '+T+'>'+n(l.qty*l.price)+'</td></tr>').join('');
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#111;padding:14px;font-size:14px"><table width="100%" style="width:100%;border-collapse:collapse"><tr><td style="text-align:right;border-bottom:2px solid #0B1D33;padding-bottom:10px"><b style="font-size:22px">EZO MEDIKAL</b><br><span style="color:#555">سند بيع / صرف</span></td><td style="text-align:left;border-bottom:2px solid #0B1D33;padding-bottom:10px"><span style="color:#555">رقم السند</span><br><b style="font-size:24px">'+pad(o.no)+'</b></td></tr></table><p style="margin:14px 0 4px">التاريخ: <b>'+fd(ts(o))+'</b></p><p style="margin:4px 0">المستلم: <b>'+C.esc(o.recipient)+'</b></p><p style="margin:4px 0 14px">رقم المستلم: <b>'+C.esc(o.phone)+'</b></p><table width="100%" border="1" cellspacing="0" style="width:100%;border-collapse:collapse"><tr><th '+H+'>#</th><th '+H+'>الصنف</th><th '+H+'>الكمية</th><th '+H+'>السعر</th><th '+H+'>الإجمالي</th></tr>'+rows+'</table><p style="font-size:20px;font-weight:bold;margin:14px 0">الإجمالي: '+n(o.total)+'</p><table width="100%" style="width:100%;margin-top:30px"><tr><td style="text-align:center;width:50%">المستلم<br><br>______________</td><td style="text-align:center">أمين المخزن<br><br>______________</td></tr></table>'+(o.editedAt?'<p style="text-align:center;color:#555;font-size:12px;margin-top:14px">عُدّل بواسطة '+C.esc(o.editedBy||'')+' · '+fd(tsv(o.editedAt))+'</p>':'')+'</div>';
}
function vRows(o){
  const r=[['EZO MEDIKAL'],['سند رقم',pad(o.no)],['التاريخ',fd(ts(o))],['المستلم',o.recipient],['رقم المستلم',o.phone],[],['#','الصنف','الكود','الكرتون','الكمية','السعر','الإجمالي']];
  o.lines.forEach((l,ix)=>r.push([ix+1,l.name,l.code||'',l.box||'',l.qty,l.price,l.qty*l.price]));
  r.push([],['','','','','','الإجمالي',o.total]);
  if(o.editedAt)r.push(['عُدّل بواسطة',o.editedBy||'',fd(tsv(o.editedAt))]);
  return r;
}
function vText(o){return 'EZO MEDIKAL\nسند رقم '+pad(o.no)+'\nالتاريخ: '+fd(ts(o))+'\nالمستلم: '+o.recipient+' ('+o.phone+')\n'+o.lines.map(l=>'- '+l.name+(lbox(l)?' ['+lbox(l)+']':'')+' × '+n(l.qty)+' = '+n(l.qty*l.price)).join('\n')+'\nالإجمالي: '+n(o.total)}
function vSheet(o,id){
  V=o;Vid=id||null;
  sheet(hd('سند الطلبية')+vHtml(o)+'<div class="g2 noprint" style="margin-top:14px"><button data-o="vexp">حفظ / مشاركة</button><button class="s" data-o="vprint">طباعة</button></div>'+(isAdm()&&Vid&&o.status!=='cancelled'?'<button class="s noprint" style="width:100%;margin-top:8px" data-o="vedit">تعديل الطلبية والسند</button>':''));
}
function vExp(){
  const o=V,nm='EZO-voucher-'+(o.no?pad(o.no):'new');
  expSheet('حفظ / مشاركة السند',nm,{pdf:()=>mkPdf(vDoc(o)),word:()=>mkDoc(vDoc(o),'Voucher '+pad(o.no)),xlsx:()=>mkXlsx([{name:'السند',rows:vRows(o),cols:[6,32,14,14,10,10,12]}]),text:()=>vText(o)},()=>vSheet(o,Vid));
}

/* ---------- نافذة الحفظ والمشاركة (PDF / Word / Excel) ---------- */
function expSheet(title,base,fm,back){EX={title:title,base:base,fm:fm,back:back};RD=null;expV()}
function expV(st){
  const f=EX.fm;
  sheet(hd(EX.title)+(RD?'<div class="card"><b>الملف جاهز</b><div class="m" style="direction:ltr;text-align:right">'+C.esc(RD.name)+'</div></div><div class="g2"><button data-o="xshare">مشاركة الملف</button><button class="s" data-o="xsave">حفظ على الجوال</button></div><button class="s" style="width:100%;margin-top:8px" data-o="xback">اختيار صيغة أخرى</button>':(st?'<div class="card m">'+st+'</div>':'<div class="m" style="margin:8px 0 12px">اختر صيغة الملف:</div><div class="fmts"><button data-o="xf" data-f="pdf">PDF</button><button data-o="xf" data-f="word">Word</button><button data-o="xf" data-f="xlsx">Excel</button>'+(f.text?'<button class="s" data-o="xf" data-f="text">نص</button>':'')+'</div>'))+'<button class="s" style="width:100%;margin-top:12px" data-o="xclose">رجوع</button>');
}
async function expPick(f){
  if(f==='text'){const t=EX.fm.text();if(navigator.share)navigator.share({text:t}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>C.toast('تم نسخ النص'));return}
  expV('جارٍ تجهيز الملف...');
  try{const blob=await EX.fm[f]();RD={blob:blob,name:EX.base+EXT[f]};expV()}
  catch(e){expV('تعذّر تجهيز الملف. تأكد من الإنترنت وحاول مرة أخرى.')}
}

/* ---------- تعديل الطلبية والسند (المدير فقط) ---------- */
function readED(){const a=$('er_n'),b=$('er_p');if(a)ED.recipient=a.value.trim();if(b)ED.phone=b.value.trim()}
function editOpen(){
  ED={id:Vid,base:V,recipient:V.recipient,phone:V.phone,lines:V.lines.map(l=>Object.assign({},l))};
  editV();
}
function editV(err){
  const {IT}=data();let t=0;
  const rows=ED.lines.map((l,ix)=>{t+=l.qty*l.price;return '<div class="card"><div class="on">'+C.esc(l.name)+'</div><div class="chips">'+(l.code?'<span class="tag tc"><bdi>'+C.esc(l.code)+'</bdi></span>':'')+(l.box?'<span class="tag tg">كرتون '+C.esc(l.box)+'</span>':'')+'</div><div class="g2"><div><label>الكمية</label><input type="number" inputmode="decimal" min="0" step="any" data-eq="'+ix+'" value="'+l.qty+'"></div><div><label>السعر</label><input type="number" inputmode="decimal" min="0" step="any" data-ep="'+ix+'" value="'+l.price+'"></div></div><div class="r"><b class="gold" id="el'+ix+'">'+n(l.qty*l.price)+'</b><button class="d x" data-o="erm" data-i="'+ix+'">حذف السطر</button></div></div>'}).join('');
  const have={};ED.lines.forEach(l=>{have[l.id]=1});
  const opts=Object.keys(IT).filter(k=>!have[k]).sort((a,b)=>IT[a].name.localeCompare(IT[b].name,'ar')).map(k=>'<option value="'+k+'">'+C.esc(IT[k].name)+(IT[k].code?' · '+C.esc(IT[k].code):'')+' (متبقي '+n(IT[k].rem)+')</option>').join('');
  sheet(hd('تعديل الطلبية '+(ED.base.no?pad(ED.base.no):''))+'<div class="m" style="margin:6px 0">أي تغيير في الكميات يُحدّث المخزون تلقائياً ويُسجَّل في سجل الحركات.</div><label>اسم المستلم</label><input id="er_n" value="'+C.esc(ED.recipient)+'"><label>رقم المستلم</label><input id="er_p" type="tel" value="'+C.esc(ED.phone)+'">'+rows+(opts?'<div class="card"><label style="margin-top:0">إضافة صنف للطلبية</label><select id="er_add">'+opts+'</select><button class="s" style="width:100%" data-o="eadd">إضافة الصنف</button></div>':'')+'<div class="r" style="margin:10px 0"><span>الإجمالي</span><b class="big" id="et">'+n(t)+'</b></div><div id="ee" class="er">'+(err?C.esc(err):'')+'</div><button style="width:100%" data-o="esave">حفظ التعديلات</button>');
}
function editTot(ix){
  let t=0;ED.lines.forEach(l=>{t+=l.qty*l.price});
  const e=$('et');if(e)e.textContent=n(t);
  const l=ED.lines[ix],s=$('el'+ix);if(s&&l)s.textContent=n(l.qty*l.price);
}
async function editSave(btn){
  readED();
  if(!ED.recipient||!ED.phone)return editV('اسم المستلم ورقمه مطلوبان');
  if(!ED.lines.length)return editV('يجب أن تبقى في الطلبية صنف واحد على الأقل. لإلغاء الطلبية استخدم زر الإلغاء من السجل.');
  if(ED.lines.some(l=>!(l.qty>0)||!(l.price>=0)))return editV('الكمية والسعر يجب أن يكونا أرقاماً صحيحة');
  const lines=ED.lines.map(l=>({id:l.id,name:l.name,code:l.code||'',box:l.box||'',qty:l.qty,price:l.price,wh:l.wh,whName:l.whName||''})),total=lines.reduce((s,l)=>s+l.qty*l.price,0);
  btn.disabled=true;
  const run=async x=>{
    await runTransaction(C.db,async tx=>{
      const oref=doc(C.db,'orders',ED.id),os=await tx.get(oref);
      if(!os.exists()||os.data().status!=='active')throw new Error('done');
      const old=os.data(),oq={},nq={};
      old.lines.forEach(l=>{oq[l.id]=(oq[l.id]||0)+l.qty});lines.forEach(l=>{nq[l.id]=(nq[l.id]||0)+l.qty});
      const ids=Object.keys(oq).concat(Object.keys(nq).filter(k=>!(k in oq))),rows=[];
      for(const id of ids){
        const ref=doc(C.db,'items',id),s=await tx.get(ref);
        if(!s.exists()){if(nq[id])throw new Error('missing:'+lines.find(l=>l.id===id).name);continue}
        const it=s.data(),d=(oq[id]||0)-(nq[id]||0),after=it.rem+d;
        if(after<0)throw new Error('short:'+it.name+':'+(it.rem+(oq[id]||0)));
        rows.push({ref:ref,id:id,it:it,d:d,after:Math.min(it.qty,after)});
      }
      rows.forEach(r=>{
        if(r.d===0)return;
        tx.update(r.ref,{rem:r.after,updatedAt:serverTimestamp()});
        if(x)tx.set(doc(collection(C.db,'moves')),mkMove({id:r.id,name:r.it.name,wh:r.it.wh},'adjust',r.after-r.it.rem,r.it.rem,r.after,{order:old.no||null,recipient:ED.recipient,note:'تعديل طلبية'}));
      });
      tx.update(oref,{recipient:ED.recipient,phone:ED.phone,lines:lines,total:total,editedBy:mail(),editedAt:serverTimestamp(),editCount:(old.editCount||0)+1});
    });
  };
  try{
    if(flags.noMoves)await run(false);
    else{try{await run(true)}catch(e){if(isPerm(e)&&!String(e.message||'').startsWith('short')){await run(false);flags.noMoves=true}else throw e}}
    const nv=Object.assign({},ED.base,{recipient:ED.recipient,phone:ED.phone,lines:lines,total:total,editedBy:mail(),editedAt:{toDate:()=>new Date()}});
    C.toast('تم حفظ تعديل الطلبية والسند');vSheet(nv,ED.id);
  }catch(e){editV(err(e))}
}

/* ---------- تقرير الجرد ---------- */
function repItems(w){
  const {IT}=data();
  return Object.keys(IT).filter(k=>w==='all'||IT[k].wh===w).map(k=>IT[k]).sort((a,b)=>(a.wh===b.wh?0:String(a.wh).localeCompare(b.wh))||a.name.localeCompare(b.name,'ar'));
}
function repSheet(){
  const {WH}=data(),ids=Object.keys(WH);
  sheet(hd('تقرير الجرد')+'<div class="m" style="margin:8px 0">تقرير بكل الأصناف والكميات المتبقية وقيمتها، تحفظه أو تشاركه بصيغة PDF أو Word أو Excel.</div><label>المخزن</label><select id="rw"><option value="all">كل المخازن</option>'+ids.map(k=>'<option value="'+k+'">'+C.esc(WH[k].name)+'</option>').join('')+'</select><button style="width:100%;margin-top:6px" data-o="rgo">إنشاء التقرير</button>');
}
function repGo(){
  const {WH}=data(),w=$('rw').value,a=repItems(w),wn=k=>(WH[k]||{}).name||'',day=new Date().toISOString().slice(0,10);
  const tv=a.reduce((s,i)=>s+(i.price||0)*i.rem,0),ttl='تقرير الجرد — '+(w==='all'?'كل المخازن':wn(w));
  const T='style="border:1px solid #999;padding:4px 5px;text-align:right;font-size:12px"',H='style="border:1px solid #999;background:#EEF1F5;padding:4px 5px;text-align:right;font-size:12px"';
  const html='<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#111;padding:12px"><h2 style="margin:0 0 4px">EZO MEDIKAL</h2><div style="margin-bottom:10px">'+C.esc(ttl)+' · '+day+'</div><table width="100%" border="1" cellspacing="0" style="width:100%;border-collapse:collapse"><tr>'+['الصنف','الكود','الكرتون','المخزن','المتبقي','السعر','القيمة','الانتهاء'].map(h=>'<th '+H+'>'+h+'</th>').join('')+'</tr>'+a.map(i=>'<tr><td '+T+'>'+C.esc(i.name)+'</td><td '+T+'>'+C.esc(i.code||'')+'</td><td '+T+'>'+C.esc(i.boxes||'')+'</td><td '+T+'>'+C.esc(wn(i.wh))+'</td><td '+T+'>'+n(i.rem)+'</td><td '+T+'>'+(i.price===''||i.price==null?'':n(i.price))+'</td><td '+T+'>'+n((i.price||0)*i.rem)+'</td><td '+T+'>'+C.esc(i.exp||'')+'</td></tr>').join('')+'</table><p style="font-size:16px;font-weight:bold;margin-top:12px">إجمالي القيمة: '+n(tv)+' · عدد الأصناف: '+a.length+'</p><p style="text-align:center;color:#555;font-size:12px;margin-top:14px">تصميم وتطوير عبدالله إبراهيم سفيان</p></div>';
  const rows=[['EZO MEDIKAL'],[ttl],['التاريخ',day],[],['الصنف','الكود','الكرتون','الشركة','المخزن','المتبقي','السعر','القيمة','تاريخ الانتهاء']].concat(a.map(i=>[i.name,i.code||'',i.boxes||'',i.company||'',wn(i.wh),i.rem,i.price===''?'':i.price,(i.price||0)*i.rem,i.exp||''])).concat([[],['','','','','','','إجمالي القيمة',tv]]);
  expSheet('تقرير الجرد','EZO-inventory-'+day,{pdf:()=>mkPdf(html,760),word:()=>mkDoc(html,ttl),xlsx:()=>mkXlsx([{name:'الجرد',rows:rows,cols:[30,12,12,16,16,10,10,12,14]}])},()=>repSheet());
}

/* ---------- السجل: الطلبيات والحركات ---------- */
const MT={transfer_out:['نقل (خروج)','tw'],transfer_in:['نقل (دخول)','to'],create:['إضافة صنف','to'],receive:['استلام','to'],return:['إرجاع','to'],adjust:['تعديل','tc'],issue:['صرف','tw'],delete:['حذف','tb']};
function logV(){
  const lg=$('lgb');
  if(lg&&lg.dataset.lv===lv){fillLog();return}
  $('pg').innerHTML='<div class="seg"><button class="'+(lv==='orders'?'on':'')+'" data-o="lv" data-v="orders">الطلبيات</button><button class="'+(lv==='moves'?'on':'')+'" data-o="lv" data-v="moves">حركات المخزون</button></div>'+(lv==='moves'?'<input id="mq" type="search" placeholder="ابحث باسم الصنف أو المستلم" value="'+C.esc(mq)+'">':'')+'<div id="lgb" data-lv="'+lv+'"></div>';
  fillLog();
}
function fillLog(){$('lgb').innerHTML=lv==='orders'?ordersHtml():movesHtml()}
function ordersHtml(){
  const ks=Object.keys(OR).sort((a,b)=>ts(OR[b])-ts(OR[a]));
  return ks.length?ks.map(k=>{const o=OR[k],d=ts(o);
    return '<div class="card" style="'+(o.status!=='active'?'opacity:.65':'')+'"><div class="r"><b>'+C.esc(o.recipient)+'</b><span class="m">'+fd(d)+'</span></div><div class="m">'+(o.no?'سند '+pad(o.no)+' · ':'')+C.esc(o.phone)+' · '+C.esc(o.by)+'</div>'+o.lines.map(l=>'<div class="r" style="padding:3px 0"><span>'+C.esc(l.name)+(l.box?' <span class="tag tc">'+C.esc(l.box)+'</span>':'')+' <span class="m">('+C.esc(l.whName)+')</span></span><b>× '+n(l.qty)+'</b></div>').join('')+'<div class="r" style="margin-top:8px"><b class="big">'+n(o.total)+'</b>'+(o.status!=='active'?'<span class="tag tb">ملغاة</span>':(o.editCount?'<span class="tag tw">معدّلة</span>':''))+'</div><div class="acts"><button class="s x" data-o="voucher" data-id="'+k+'">السند</button>'+(o.status==='active'&&isAdm()?'<button class="s x" data-o="oedit" data-id="'+k+'">تعديل</button>':'')+(o.status==='active'&&canW()?'<button class="d x" data-o="cancel" data-id="'+k+'">إلغاء وإرجاع</button>':'')+'</div></div>'}).join(''):'<div class="card m">لا توجد طلبيات بعد.</div>';
}
function movesHtml(){
  if(MVE==='rules')return '<div class="card"><b>سجل الحركات غير مفعّل بعد</b><div class="m" style="margin-top:4px">انسخ محتوى ملف firestore.rules الجديد إلى Firebase Console ثم اضغط Publish.</div></div>';
  if(MVE==='err')return '<div class="card er">تعذّر تحميل الحركات</div>';
  const w=norm(mq).split(/\s+/).filter(Boolean),a=MV.filter(m=>{const h=norm((m.name||'')+' '+(m.whName||'')+' '+(m.recipient||''));return w.every(x=>h.includes(x))});
  return (flags.noMoves?'<div class="card tw"><b>تنبيه:</b> الحركات الجديدة لا تُسجَّل حتى تُحدَّث قواعد Firestore.</div>':'')+(a.length?a.map(m=>{const t=MT[m.type]||[m.type,'tc'],dl=m.delta||0;
    return '<div class="card"><div class="r"><b>'+C.esc(m.name)+'</b><span class="tag '+t[1]+'">'+t[0]+'</span></div><div class="r" style="margin-top:6px"><span class="m">'+C.esc(m.whName||'')+(m.order?' · سند '+pad(m.order):'')+(m.recipient?' · '+C.esc(m.recipient):'')+(m.note?' · '+C.esc(m.note):'')+'</span><b class="'+(dl<0?'neg':'pos')+'">'+(dl>0?'+':'')+n(dl)+'</b></div><div class="m">قبل: '+n(m.before)+' · بعد: '+n(m.after)+'</div><div class="m">'+fd(ts(m))+' · '+C.esc(m.by||'')+'</div></div>'}).join(''):'<div class="card m">لا توجد حركات بعد.</div>');
}
async function cancelOrder(id,btn){
  if(!confirm('إلغاء الطلبية وإرجاع الكميات للمخزون؟'))return;
  btn.disabled=true;
  const run=async x=>{
    await runTransaction(C.db,async tx=>{
      const oref=doc(C.db,'orders',id),os=await tx.get(oref);if(!os.exists()||os.data().status!=='active')throw new Error('done');
      const o=os.data(),rows=[];for(const l of o.lines){const ref=doc(C.db,'items',l.id),s=await tx.get(ref);if(s.exists())rows.push({ref,it:s.data(),l})}
      rows.forEach(r=>{
        const after=Math.min(r.it.qty,r.it.rem+r.l.qty);
        tx.update(r.ref,{rem:after,updatedAt:serverTimestamp()});
        if(x)tx.set(doc(collection(C.db,'moves')),mkMove({id:r.l.id,name:r.it.name,wh:r.it.wh},'return',after-r.it.rem,r.it.rem,after,{order:o.no||null,recipient:o.recipient,note:'إلغاء طلبية'}));
      });
      tx.update(oref,{status:'cancelled',cancelledBy:mail(),cancelledAt:serverTimestamp()});
    });
  };
  try{
    if(flags.noMoves)await run(false);
    else{try{await run(true)}catch(e){if(isPerm(e)){await run(false);flags.noMoves=true}else throw e}}
    C.toast('تم الإلغاء وإرجاع الكميات')
  }catch(e){C.toast(err(e));btn.disabled=false}
}

/* ---------- النسخ الاحتياطي ---------- */
const ser=v=>{if(v==null||typeof v!=='object')return v;if(typeof v.toDate==='function')return v.toDate().toISOString();if(Array.isArray(v))return v.map(ser);const o={};Object.keys(v).forEach(k=>{o[k]=ser(v[k])});return o};
function bkSheet(){
  const last=BK?fd(BK):'لم تؤخذ نسخة بعد';
  sheet(hd('النسخ الاحتياطي')+'<div class="m" style="margin:8px 0 14px">ينزّل نسخة كاملة (الأصناف والمخازن والطلبيات والحركات). احفظ الملف في جوالك أو Google Drive. ننصح بنسخة كل أسبوع.</div><div class="card"><span class="m">آخر نسخة</span><div><b>'+last+'</b></div></div><div id="bke" class="er"></div><div class="g2"><button data-o="bkx">ملف Excel</button><button class="s" data-o="bkj">ملف JSON</button></div>');
}
async function backup(kind,btn){
  btn.disabled=true;const e0=$('bke');if(e0)e0.textContent='';
  try{
    const out={};
    for(const nm of ['warehouses','items','orders','moves','users']){
      try{const s=await getDocs(collection(C.db,nm));out[nm]=s.docs.map(d=>ser(Object.assign({id:d.id},d.data())))}
      catch(e){if(!isPerm(e))throw e;out[nm]=[]}
    }
    const day=new Date().toISOString().slice(0,10);
    if(kind==='json'){dl(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),'EZO-backup-'+day+'.json')}
    else{
      const X=await loadXL(),wn={};out.warehouses.forEach(w=>{wn[w.id]=w.name});
      const wb=X.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
      const add=(nm,rows)=>X.utils.book_append_sheet(wb,X.utils.json_to_sheet(rows.length?rows:[{'—':''}]),nm);
      add('الأصناف',out.items.map(i=>({'الصنف':i.name,'الكود':i.code,'الشركة':i.company,'رقم الكرتون':i.boxes,'المخزن':wn[i.wh]||'','السعر':i.price,'الكمية الكلية':i.qty,'المتبقي':i.rem,'عدد الكراتين':i.cartons,'الوزن':i.weight,'الوحدة':i.unit,'تاريخ الوصول':i.arr,'تاريخ الانتهاء':i.exp})));
      add('المخازن',out.warehouses.map(w=>({'المخزن':w.name})));
      add('الطلبيات',out.orders.map(o=>({'رقم السند':o.no||'','التاريخ':o.createdAt||'','المستلم':o.recipient,'الهاتف':o.phone,'الأصناف':(o.lines||[]).map(l=>l.name+(l.box?' [كرتون '+l.box+']':'')+' × '+l.qty).join(' | '),'الإجمالي':o.total,'الحالة':o.status==='active'?'نشطة':'ملغاة','المسجّل':o.by})));
      add('الحركات',out.moves.map(m=>({'التاريخ':m.createdAt||'','الصنف':m.name,'المخزن':m.whName,'النوع':(MT[m.type]||[m.type])[0],'التغيير':m.delta,'قبل':m.before,'بعد':m.after,'المستخدم':m.by})));
      X.writeFile(wb,'EZO-backup-'+day+'.xlsx');
    }
    BK=new Date();
    setDoc(doc(C.db,'meta','backup'),{lastAt:serverTimestamp(),by:mail()},{merge:true}).catch(()=>{});
    closeS();C.toast('تم تنزيل النسخة الاحتياطية');if(act()&&page==='home')draw();
  }catch(e){const x=$('bke');if(x)x.textContent='تعذّر إنشاء النسخة. تأكد من الإنترنت وحاول مرة أخرى.';btn.disabled=false}
}

/* ---------- المزيد ---------- */
function moreV(){
  const L=[['wh',C.ic.wh,'المخازن','إضافة وإدارة المخازن']].concat(C.P.role==='admin'?[['users',C.ic.users,'المستخدمون','الصلاحيات والحسابات']]:[],[['me',C.ic.me,'حسابي','الحساب وتسجيل الخروج']]);
  $('pg').innerHTML=L.map(x=>'<div class="card it r" data-a="nav" data-p="'+x[0]+'"><div class="mi"><span class="ico">'+x[1]+'</span><div><b>'+x[2]+'</b><div class="m">'+x[3]+'</div></div></div><span class="chev">‹</span></div>').join('')+'<div class="card it r" data-o="rep"><div class="mi"><span class="ico">'+C.ic.rep+'</span><div><b>تقرير الجرد</b><div class="m">حفظ أو مشاركة بصيغة PDF / Word / Excel</div></div></div><span class="chev">‹</span></div>'+(C.P.role==='admin'?'<div class="card it r" data-o="bk"><div class="mi"><span class="ico">'+C.ic.bk+'</span><div><b>النسخ الاحتياطي</b><div class="m">تنزيل نسخة كاملة من البيانات</div></div></div><span class="chev">‹</span></div>':'');
}
document.addEventListener('input',e=>{
  const t=e.target;if(!C)return;
  if(t.id==='oq'){q=t.value;L()}
  else if(t.id==='mq'){mq=t.value;fillLog()}
  else if(t.dataset&&t.dataset.qi){setQ(t.dataset.qi,parseFloat(t.value),true)}
  else if(ED&&t.dataset&&(t.dataset.eq!==undefined||t.dataset.ep!==undefined)){const ix=t.dataset.eq!==undefined?+t.dataset.eq:+t.dataset.ep,l=ED.lines[ix],v=parseFloat(t.value);if(l){if(t.dataset.eq!==undefined)l.qty=v>0?v:0;else l.price=v>=0?v:0;editTot(ix)}}
});
document.addEventListener('change',e=>{if(C&&e.target.id==='ocw'){cw=e.target.value;L()}});
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-o]');if(!b||!C)return;
  const a=b.dataset.o,k=b.dataset.id;
  if(a==='close')closeS();else if(a==='cart')cartSheet();else if(a==='clear'){cart={};closeS();if(page==='order')orderV()}
  else if(a==='confirm'&&canW())await confirmOrder(b);else if(a==='cancel'&&canW())await cancelOrder(k,b);
  else if(a==='sel'){sel=!sel;L()}
  else if(a==='inc'){const i=data().IT[k];if(i)setQ(k,Math.min((cart[k]||0)+1,Math.max(i.rem,0)))}
  else if(a==='incbox'){const i=data().IT[k],u=Number(i&&i.unitsPerCarton||0);if(i&&u>0)setQ(k,Math.min((cart[k]||0)+u,Math.max(i.rem,0)))}
  else if(a==='full'){const i=data().IT[k];if(i)setQ(k,Math.max(0,Number(i.rem)||0))}
  else if(a==='dec')setQ(k,(cart[k]||0)-1)
  else if(a==='voucher'){if(OR[k])vSheet(OR[k],k)}
  else if(a==='oedit'&&isAdm()){if(OR[k]){V=OR[k];Vid=k;editOpen()}}
  else if(a==='vprint')window.print();
  else if(a==='vexp')vExp();
  else if(a==='vedit'&&isAdm())editOpen();
  else if(a==='eadd'){readED();const i=data().IT[$('er_add').value];if(i){const {WH}=data();ED.lines.push({id:$('er_add').value,name:i.name,code:i.code||'',box:i.boxes||'',qty:1,price:i.price===''?0:(i.price||0),wh:i.wh,whName:(WH[i.wh]||{}).name||''});editV()}}
  else if(a==='erm'){readED();ED.lines.splice(parseInt(b.dataset.i,10),1);editV()}
  else if(a==='esave'&&isAdm())await editSave(b);
  else if(a==='xf')await expPick(b.dataset.f);
  else if(a==='xshare'&&RD){const r=await shareFile(RD.blob,RD.name);if(r==='saved')C.toast('تم حفظ الملف على الجوال')}
  else if(a==='xsave'&&RD){dl(RD.blob,RD.name);C.toast('تم حفظ الملف على الجوال')}
  else if(a==='xback'){RD=null;expV()}
  else if(a==='xclose'){if(EX&&EX.back)EX.back();else closeS()}
  else if(a==='rep')repSheet();
  else if(a==='rgo')repGo();
  else if(a==='lv'){lv=b.dataset.v;if(lv==='moves')subM();logV()}
  else if(a==='bk')bkSheet();
  else if(a==='bkx')await backup('xlsx',b);
  else if(a==='bkj')await backup('json',b);
});
