<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crispy Chicken Delivery Dashboard</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
<style>
:root{--red:#c8102e;--dark:#1f2430;--gold:#ffb81c;--bg:#f5f4f1;--card:#fff;--muted:#6b7280;--line:#e5e2dc;--up:#15803d;--down:#b91c1c}
*{box-sizing:border-box}
body{margin:0;font-family:Segoe UI,Roboto,Arial,sans-serif;background:var(--bg);color:var(--dark);font-size:14px}
header{background:var(--red);color:#fff;padding:16px 20px;border-bottom:5px solid var(--gold)}
header h1{margin:0;font-size:22px} header p{margin:4px 0 0;opacity:.9}
nav{display:flex;gap:4px;overflow-x:auto;background:var(--dark);padding:6px 14px;position:sticky;top:0;z-index:5}
nav button{background:none;border:0;color:#cbd0da;padding:9px 14px;border-radius:6px;cursor:pointer;white-space:nowrap;font:inherit}
nav button.active{background:var(--gold);color:var(--dark);font-weight:700}
main{max-width:1200px;margin:auto;padding:16px}
.bar,.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:14px}
.bar{display:flex;flex-wrap:wrap;gap:12px;align-items:end}
label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}
select,input{font:inherit;padding:8px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--dark);min-width:130px}
.btn{font:inherit;padding:9px 14px;border:1px solid var(--dark);border-radius:6px;background:var(--dark);color:#fff;cursor:pointer}
.btn.alt{background:#fff;color:var(--dark)}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.two{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(360px,1fr))}
@media(max-width:480px){.two{grid-template-columns:1fr}}
.kpi small{color:var(--muted)} .kpi b{display:block;font-size:28px;margin:4px 0}
.up{color:var(--up);font-weight:600} .down{color:var(--down);font-weight:600}
h2{font-size:16px;margin:0 0 10px}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse;white-space:nowrap}
th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:right}
th:first-child,td:first-child{text-align:left}
th{font-size:12px;color:var(--muted);background:#faf9f7}
tfoot td{font-weight:700;border-top:2px solid var(--dark)}
.chart{position:relative;height:300px}
.tab{display:none} .tab.active{display:block}
.note{background:#fff7e0;border-color:#f3d680}
li{margin:6px 0}
#toast{position:fixed;right:16px;bottom:16px;background:var(--dark);color:#fff;padding:12px 16px;border-radius:8px;display:none;max-width:340px;z-index:9}
@media print{nav,.bar,.noprint,#toast{display:none!important}}
</style>
</head>
<body>
<header>
  <h1>Crispy Chicken · Delivery Dashboard</h1>
  <p id="subtitle"></p>
  <p id="sync">This device only</p>
</header>
<nav id="nav">
  <button data-tab="overview" class="active">Overview</button>
  <button data-tab="branches">Branches</button>
  <button data-tab="months">Monthly</button>
  <button data-tab="channels">Delivery Share</button>
  <button data-tab="data">Data Entry</button>
</nav>
<main>
  <div class="bar">
    <label>Year (vs previous year)<select id="fYear"></select></label>
    <label>From<select id="fFrom"></select></label>
    <label>To<select id="fTo"></select></label>
    <label>Branch<select id="fBranch"></select></label>
    <button class="btn" id="xlsxBtn">Export Excel</button>
    <button class="btn alt" id="pdfBtn">Export PDF</button>
    <button class="btn alt" id="csvBtn">Export CSV</button>
  </div>
  <div class="card note" id="coverage"></div>

  <section class="tab active" id="overview">
    <div class="grid" id="kpis"></div>
    <div class="card"><h2>Management actions</h2><ul id="actions"></ul></div>
    <div class="card"><h2>Delivery sales by month (AED)</h2><div class="chart"><canvas id="cSales"></canvas></div></div>
  </section>

  <section class="tab" id="branches">
    <div class="card"><h2>Branch ranking (by sales change)</h2><div class="scroll"><table id="tBranch"></table></div></div>
    <div class="card"><h2>Delivery sales by branch (AED, comparable months)</h2><div class="chart"><canvas id="cBranch"></canvas></div></div>
  </section>

  <section class="tab" id="months">
    <div class="card"><h2>Month by month</h2><div class="scroll"><table id="tMonth"></table></div></div>
    <div class="two">
      <div class="card"><h2>Orders</h2><div class="chart"><canvas id="cOrders"></canvas></div></div>
      <div class="card"><h2>Average order value (AED)</h2><div class="chart"><canvas id="cAov"></canvas></div></div>
    </div>
  </section>

  <section class="tab" id="channels">
    <div class="card"><h2>Delivery share of total sales</h2>
      <p>Calculated only from months where you entered total branch sales. Nothing is estimated.</p>
      <div class="scroll"><table id="tShare"></table></div>
    </div>
  </section>

  <section class="tab" id="data">
    <div class="card"><h2>Add or correct a month</h2>
      <form id="form">
        <div class="grid">
          <label>Year<input id="eYear" type="number" min="2020" max="2100" required></label>
          <label>Month<select id="eMonth" required></select></label>
          <label>Branch<select id="eBranch" required></select></label>
          <label>Delivery sales (AED)<input id="eSales" type="number" min="0" step="0.01" required></label>
          <label>Delivery orders<input id="eOrders" type="number" min="0" step="1" required></label>
          <label>Total branch sales (optional)<input id="eTotal" type="number" min="0" step="0.01"></label>
          <label>Total transactions (optional)<input id="eTx" type="number" min="0" step="1"></label>
        </div>
        <p><button class="btn">Save</button></p>
      </form>
    </div>
    <div class="card"><h2>Bulk import and backup</h2>
      <p id="storeNote">Saved data stays in this browser on this device. Download a backup after each update, and restore it on any other computer.</p>
      <p>
        <button class="btn alt" id="tplBtn">Excel template</button>
        <button class="btn alt" id="impBtn">Import Excel / CSV</button>
        <button class="btn alt" id="bakBtn">Download backup</button>
        <button class="btn alt" id="resBtn">Restore backup</button>
        <input type="file" id="impFile" accept=".xlsx,.xls,.csv" hidden>
        <input type="file" id="resFile" accept=".json" hidden>
      </p>
    </div>
    <div class="card"><h2>Your entries</h2><div class="scroll"><table id="tLog"></table></div></div>
  </section>
</main>
<div id="toast" role="status"></div>

<script>
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const BRANCHES=['Hamdan St','Al Khalidiyah','Shabiya 11','Muroor','Al Barsha','Al Satwa'];
const KEY='ccDashboard.v2';

/* Original figures. Order: branches as above; months from January. */
const BASE={
 2024:{
  orders:[
   [2797,2797,2474,2815,3066,3261,3236,3267,2658,2716,2835,2740],
   [1444,1270,1114,1268,1423,1467,1438,1505,1264,1298,1217,1225],
   [1184,1260,1167,1434,1380,1396,1366,1388,1135,1324,1272,1152],
   [1140,1078,899,1209,1294,1341,1360,1386,1295,1384,1380,1231],
   [802,928,928,1173,1487,1488,1740,1813,1749,1894,1595,1424],
   [0,0,0,0,555,684,795,965,799,831,765,768]],
  sales:[
   [130332,119033,112730,134005,142948,153855,140646,146010,124891,122430,122157,134030],
   [73203,64910,56006,63867,71236,78402,72570,70910,61308,60725,60461,85037],
   [53600,56902,50445,63642,62211,64920,60095,58704,50504,56993,59511,56257],
   [56696,54156,45652,59978,61958,71109,63143,64842,61113,65561,62004,63780],
   [30120,33556,30722,40737,50460,48778,56252,54008,54921,55783,44274,48203],
   [0,0,0,0,22337,26665,27671,34732,27068,29957,25687,29521]]},
 2025:{
  orders:[
   [2757,2460,1877,2363,2515,2318,2557,2247],
   [1241,1054,891,1156,1083,1078,1097,1032],
   [1201,1136,906,1246,1187,1114,1177,1162],
   [1255,1199,817,1211,1094,1076,1114,912],
   [1726,1527,1427,1816,881,891,1007,901],
   [818,719,645,881,506,463,528,492]],
  sales:[
   [119300,111546,87783,106625,117066,106229,109205,103184],
   [60360,51718,58862,54785,54610,56860,51618,51039],
   [52778,51105,40273,56981,56703,54611,55160,55336],
   [59749,58438,41808,56795,54302,56046,53001,44361],
   [55752,51699,42075,61422,36988,41436,44627,49296],
   [26849,24348,21934,29154,20631,21005,24685,22476]]}
};

/* ---------- storage ---------- */
let edits={};            // "year|month|branch" -> {sales,orders,total,tx}
let canSave=true;
try{edits=clean(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){canSave=false}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(edits));canSave=true}catch(e){canSave=false}}
function num(v){if(v===''||v===null||v===undefined)return null;const n=Number(String(v).replace(/,/g,''));return Number.isFinite(n)&&n>=0?n:NaN}
function validate(r){
  if([r.sales,r.orders].some(v=>v===null||Number.isNaN(v)))return 'Delivery sales and orders must be numbers of 0 or more';
  if([r.total,r.tx].some(v=>Number.isNaN(v)))return 'Totals must be numbers of 0 or more';
  if((r.sales>0)!==(r.orders>0))return 'Sales and orders must both be zero or both above zero';
  if(r.total!==null&&r.sales>r.total)return 'Delivery sales cannot exceed total sales';
  if(r.tx!==null&&r.orders>r.tx)return 'Delivery orders cannot exceed total transactions';
  return '';
}
function clean(obj){
  const out={};
  for(const [k,v] of Object.entries(obj||{})){
    const [y,m,b]=k.split('|').map(Number);
    if(!(y>=2020&&y<=2100&&MONTHS[m]&&BRANCHES[b])||!v)continue;
    const r={sales:num(v.sales),orders:num(v.orders),total:num(v.total),tx:num(v.tx)};
    if(!validate(r))out[`${y}|${m}|${b}`]=r;
  }
  return out;
}
function get(y,m,b){
  const e=edits[`${y}|${m}|${b}`];
  if(e)return e;
  const d=BASE[y];
  return {sales:d?.sales[b][m]||0,orders:d?.orders[b][m]||0,total:null,tx:null};
}
const has=r=>r.sales>0&&r.orders>0;

/* ---------- calculations ---------- */
const $=id=>document.getElementById(id);
const years=()=>[...new Set([...Object.keys(BASE).map(Number),...Object.keys(edits).map(k=>+k.split('|')[0])])].sort();
const filt=()=>({y:+$('fYear').value,from:+$('fFrom').value,to:+$('fTo').value,
  bs:$('fBranch').value==='all'?BRANCHES.map((_,i)=>i):[+$('fBranch').value]});
/* cur/prev = all data in selection. c/p = like-for-like: same branch and month present in both years. */
function agg(y,ms,bs){
  const z=()=>({sales:0,orders:0});
  const a={cur:z(),prev:z(),c:z(),p:z(),pairs:0,n:0,missing:0};
  const add=(t,r)=>{t.sales+=r.sales;t.orders+=r.orders};
  for(const m of ms)for(const b of bs){
    const c=get(y,m,b),p=get(y-1,m,b);
    if(has(c)){add(a.cur,c);a.n++}else a.missing++;
    if(has(p))add(a.prev,p);
    if(has(c)&&has(p)){add(a.c,c);add(a.p,p);a.pairs++}
  }
  return a;
}
const aov=t=>t.orders?t.sales/t.orders:null;
const chg=(c,p)=>(p&&c!==null)?(c-p)/p*100:null;
const money=v=>v===null?'–':'AED '+Math.round(v).toLocaleString('en-US');
const int=v=>v?v.toLocaleString('en-US'):'–';
const dec=v=>v===null?'–':v.toFixed(2);
const pct=v=>v===null?'–':(v>0?'+':'')+v.toFixed(1)+'%';
const tag=v=>v===null?'–':`<span class="${v>=0?'up':'down'}">${pct(v)}</span>`;
function range(){const f=filt(),a=[];for(let m=f.from;m<=f.to;m++)a.push(m);return a}

function branchRows(){
  const f=filt(),ms=range();
  return f.bs.map(b=>{const a=agg(f.y,ms,[b]);
    return {b,name:BRANCHES[b],a,ds:chg(a.c.sales,a.p.sales),dor:chg(a.c.orders,a.p.orders),dv:chg(aov(a.c),aov(a.p))}})
    .sort((x,y)=>(y.ds??-1e9)-(x.ds??-1e9));
}
function monthRows(){
  const f=filt();
  return range().map(m=>{const a=agg(f.y,[m],f.bs);
    return {m,a,ds:chg(a.c.sales,a.p.sales),dor:chg(a.c.orders,a.p.orders),dv:chg(aov(a.c),aov(a.p))}});
}

/* ---------- rendering ---------- */
const charts={};
function draw(id,type,labels,sets){
  if(!window.Chart){$(id).parentElement.dataset.off='1';$(id).parentElement.style.height='auto';$(id).hidden=true;if(!$(id).nextSibling)$(id).after('Charts need an internet connection.');return}
  charts[id]?.destroy();
  charts[id]=new Chart($(id),{type,data:{labels,datasets:sets},options:{responsive:true,maintainAspectRatio:false,animation:false,scales:{y:{beginAtZero:true}}}});
}
const pair=(y,prev,cur)=>[
  {label:String(y-1),data:prev,backgroundColor:'#c9c4ba',borderColor:'#9a9489'},
  {label:String(y),data:cur,backgroundColor:'#c8102e',borderColor:'#c8102e'}];

function render(){
  const f=filt(),ms=range(),a=agg(f.y,ms,f.bs),br=branchRows(),mr=monthRows();
  const period=`${MONTHS[f.from]}–${MONTHS[f.to]} ${f.y}`;
  $('subtitle').textContent=`${period} vs ${f.y-1} · ${f.bs.length>1?'All branches':BRANCHES[f.bs[0]]}`;
  const gaps=[];
  if(a.missing)gaps.push(`${a.missing} branch-month(s) in this selection have no ${f.y} data.`);
  if(!a.pairs)gaps.push(`No months can be compared with ${f.y-1}.`);
  gaps.push('Percentage changes compare only the same branch and month in both years.');
  if(!canSave)gaps.push('<b>This browser is blocking storage: download a backup or your entries will be lost.</b>');
  $('coverage').innerHTML=gaps.join(' ');

  const kpi=(title,value,c,p,fmt)=>`<div class="card kpi"><small>${title}</small><b>${value}</b>${tag(chg(c,p))} <small>like-for-like${p?` (was ${fmt(p)})`:''}</small></div>`;
  $('kpis').innerHTML=
    kpi('Delivery sales',money(a.n?a.cur.sales:null),a.c.sales,a.p.sales,money)+
    kpi('Delivery orders',int(a.cur.orders),a.c.orders,a.p.orders,int)+
    kpi('Average order value',aov(a.cur)===null?'–':'AED '+dec(aov(a.cur)),aov(a.c),aov(a.p),v=>'AED '+dec(v));

  $('actions').innerHTML=actions(f,a,br,mr).map(t=>`<li>${t}</li>`).join('');

  draw('cSales','bar',ms.map(m=>MONTHS[m]),pair(f.y,mr.map(r=>r.a.prev.sales||null),mr.map(r=>r.a.cur.sales||null)));
  draw('cOrders','line',ms.map(m=>MONTHS[m]),pair(f.y,mr.map(r=>r.a.prev.orders||null),mr.map(r=>r.a.cur.orders||null)));
  draw('cAov','line',ms.map(m=>MONTHS[m]),pair(f.y,mr.map(r=>aov(r.a.prev)),mr.map(r=>aov(r.a.cur))));
  draw('cBranch','bar',br.map(r=>r.name),pair(f.y,br.map(r=>r.a.p.sales),br.map(r=>r.a.c.sales)));

  $('tBranch').innerHTML=`<thead><tr><th>Branch</th><th>Months compared</th><th>Sales ${f.y}</th><th>Sales change</th><th>Orders ${f.y}</th><th>Orders change</th><th>Avg order (AED)</th><th>Avg order change</th></tr></thead><tbody>`+
    br.map(r=>`<tr><td>${r.name}</td><td>${r.a.pairs}/${ms.length}</td><td>${money(r.a.n?r.a.cur.sales:null)}</td><td>${tag(r.ds)}</td><td>${int(r.a.cur.orders)}</td><td>${tag(r.dor)}</td><td>${dec(aov(r.a.cur))}</td><td>${tag(r.dv)}</td></tr>`).join('')+'</tbody>';

  $('tMonth').innerHTML=`<thead><tr><th>Month</th><th>Sales ${f.y-1}</th><th>Sales ${f.y}</th><th>Change</th><th>Orders ${f.y-1}</th><th>Orders ${f.y}</th><th>Change</th><th>Avg order change</th></tr></thead><tbody>`+
    mr.map(r=>`<tr><td>${MONTHS[r.m]}</td><td>${money(r.a.prev.sales||null)}</td><td>${money(r.a.cur.sales||null)}</td><td>${tag(r.ds)}</td><td>${int(r.a.prev.orders)}</td><td>${int(r.a.cur.orders)}</td><td>${tag(r.dor)}</td><td>${tag(r.dv)}</td></tr>`).join('')+
    `</tbody><tfoot><tr><td>Like-for-like total</td><td>${money(a.p.sales||null)}</td><td>${money(a.c.sales||null)}</td><td>${tag(chg(a.c.sales,a.p.sales))}</td><td>${int(a.p.orders)}</td><td>${int(a.c.orders)}</td><td>${tag(chg(a.c.orders,a.p.orders))}</td><td>${tag(chg(aov(a.c),aov(a.p)))}</td></tr></tfoot>`;

  const share=f.bs.map(b=>{let d=0,t=0,n=0;for(const m of ms){const r=get(f.y,m,b);if(r.total){d+=r.sales;t+=r.total;n++}}return {b,d,t,n}});
  $('tShare').innerHTML=share.some(s=>s.n)
    ?`<thead><tr><th>Branch</th><th>Months entered</th><th>Delivery sales</th><th>Total sales</th><th>Delivery share</th></tr></thead><tbody>`+share.map(s=>`<tr><td>${BRANCHES[s.b]}</td><td>${s.n}</td><td>${s.n?money(s.d):'–'}</td><td>${s.n?money(s.t):'–'}</td><td>${s.t?(s.d/s.t*100).toFixed(1)+'%':'–'}</td></tr>`).join('')+'</tbody>'
    :`<tbody><tr><td>No total sales entered for ${period}. Add them in Data Entry.</td></tr></tbody>`;

  const keys=Object.keys(edits).sort();
  $('tLog').innerHTML=keys.length
    ?'<thead><tr><th>Month</th><th>Branch</th><th>Delivery sales</th><th>Orders</th><th>Total sales</th><th></th></tr></thead><tbody>'+keys.map(k=>{const [y,m,b]=k.split('|').map(Number),r=edits[k];return `<tr><td>${MONTHS[m]} ${y}</td><td>${BRANCHES[b]}</td><td>${money(r.sales)}</td><td>${r.orders}</td><td>${money(r.total)}</td><td><button class="btn alt" data-del="${k}">Undo</button></td></tr>`}).join('')+'</tbody>'
    :'<tbody><tr><td>No entries yet.</td></tr></tbody>';
}

function actions(f,a,br,mr){
  if(!a.pairs)return [`Enter ${f.y} and ${f.y-1} data for the same months to get recommendations.`];
  const out=[],ds=chg(a.c.sales,a.p.sales),dor=chg(a.c.orders,a.p.orders),dv=chg(aov(a.c),aov(a.p));
  if(ds<0)out.push(dor<dv
    ?`<b>Sales are down ${Math.abs(ds).toFixed(1)}%, mainly from fewer orders</b> (${pct(dor)}; average order ${pct(dv)}). Prioritise winning back order volume: check aggregator visibility, ratings and repeat customers.`
    :`<b>Sales are down ${Math.abs(ds).toFixed(1)}%, mainly from smaller orders</b> (average order ${pct(dv)}; orders ${pct(dor)}). Review bundles, upsells and discount depth.`);
  else out.push(`<b>Sales are up ${pct(ds)}</b> (orders ${pct(dor)}, average order ${pct(dv)}).`);
  const down=br.filter(r=>r.ds!==null&&r.ds<0).sort((x,y)=>(x.a.c.sales-x.a.p.sales)-(y.a.c.sales-y.a.p.sales));
  down.slice(0,2).forEach(r=>out.push(`<b>${r.name}</b> lost ${money(r.a.p.sales-r.a.c.sales)} (${pct(r.ds)}; orders ${pct(r.dor)}). Agree a recovery plan with the branch manager and review weekly.`));
  const up=br.filter(r=>r.ds>0);
  if(up.length)out.push(`<b>${up[0].name}</b> grew ${pct(up[0].ds)}. Find out what changed there and test it in weaker branches.`);
  const worst=mr.filter(r=>r.ds!==null).sort((x,y)=>x.ds-y.ds)[0];
  if(worst&&worst.ds<0&&mr.length>1)out.push(`Weakest month: <b>${MONTHS[worst.m]}</b> (${pct(worst.ds)}). Check campaigns, stock-outs and platform downtime for that month.`);
  if(a.missing)out.push(`Complete the ${a.missing} missing branch-month(s) before presenting this to management.`);
  return out;
}

/* ---------- filters and data entry ---------- */
const opts=(list,sel)=>list.map(([v,t])=>`<option value="${v}"${v==sel?' selected':''}>${t}</option>`).join('');
function latestMonth(y){for(let m=11;m>=0;m--)if(BRANCHES.some((_,b)=>has(get(y,m,b))))return m;return 11}
function setYears(sel){$('fYear').innerHTML=opts(years().filter(y=>years().includes(y-1)||y===sel).map(y=>[y,y]),sel)}
function setPeriod(){$('fFrom').value=0;$('fTo').value=latestMonth(+$('fYear').value)}
function toast(msg){const t=$('toast');t.textContent=msg;t.style.display='block';clearTimeout(t.h);t.h=setTimeout(()=>t.style.display='none',4000)}
function refresh(){setYears(+$('fYear').value);render()}
function prefill(){
  const k=`${+$('eYear').value}|${$('eMonth').value}|${$('eBranch').value}`;
  const r=get(+$('eYear').value,+$('eMonth').value,+$('eBranch').value);
  $('eSales').value=r.sales||'';$('eOrders').value=r.orders||'';$('eTotal').value=r.total??'';$('eTx').value=r.tx??'';
}

/* ---------- shared mode (only when opened through server.js) ---------- */
let shared=false,pass='';
function status(t){$('sync').textContent=t}
async function api(changes){
  const res=await fetch('/api/data',{method:changes?'POST':'GET',headers:{'x-passcode':pass,'Content-Type':'application/json'},body:changes?JSON.stringify({changes}):undefined});
  const body=await res.json();
  if(!res.ok){const e=new Error(body.error);e.code=res.status;throw e}
  return body.edits;
}
/* One path for every change. In shared mode nothing changes on screen until the server has saved it. */
async function commit(changes,done){
  try{
    if(shared)edits=clean(await api(changes));
    else{for(const [k,r] of Object.entries(changes)){if(r)edits[k]=r;else delete edits[k]}persist()}
    refresh();toast(shared||canSave?done:'Added, but this browser cannot store it. Download a backup.');
    return true;
  }catch(err){toast('NOT saved: '+err.message);return false}
}
async function sync(){
  try{
    const next=clean(await api());
    if(JSON.stringify(next)!==JSON.stringify(edits)){edits=next;refresh()}
    status('● Shared with team · updated '+new Date().toLocaleTimeString());
    return true;
  }catch(err){
    if(err.code===401){pass='';try{sessionStorage.removeItem('ccPass')}catch(e){}status('Wrong passcode. Reload the page to try again.')}
    else status('● Server unreachable. Changes cannot be saved.');
    return false;
  }
}
async function connect(){
  if(!location.protocol.startsWith('http'))return;
  try{if(!(await (await fetch('/api/ping')).json()).cc)return}catch(e){return}
  shared=true;edits={};canSave=true;render();
  try{pass=sessionStorage.getItem('ccPass')||''}catch(e){}
  if(!pass)pass=prompt('Team passcode')||'';
  $('storeNote').textContent='Entries are saved on the team server and appear on other screens within a few seconds.';
  if(await sync()){
    try{sessionStorage.setItem('ccPass',pass)}catch(e){}
    const latest=years().pop();setYears(latest);setPeriod();render();prefill();
  }
  (function poll(){setTimeout(async()=>{if(pass)await sync();poll()},5000)})();
}

/* ---------- import / export ---------- */
function save(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function reportRows(){
  const f=filt(),head=['Year','Month','Branch','Delivery Sales','Delivery Orders','Previous Year Sales','Previous Year Orders','Sales Change %','Orders Change %'];
  const rows=[];
  for(const m of range())for(const b of f.bs){
    const c=get(f.y,m,b),p=get(f.y-1,m,b),both=has(c)&&has(p);
    rows.push([f.y,MONTHS[m],BRANCHES[b],has(c)?c.sales:'',has(c)?c.orders:'',has(p)?p.sales:'',has(p)?p.orders:'',
      both?+chg(c.sales,p.sales).toFixed(1):'',both?+chg(c.orders,p.orders).toFixed(1):'']);
  }
  return [head,...rows];
}
const fileName=ext=>{const f=filt();return `Crispy_Chicken_${f.y}_${MONTHS[f.from]}-${MONTHS[f.to]}.${ext}`};
function needs(lib){if(window[lib])return true;toast('This export needs an internet connection.');return false}
$('xlsxBtn').onclick=()=>{if(!needs('XLSX'))return;const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(reportRows());ws['!cols']=Array(9).fill({wch:18});XLSX.utils.book_append_sheet(wb,ws,'Delivery Report');XLSX.writeFile(wb,fileName('xlsx'))};
$('csvBtn').onclick=()=>save(fileName('csv'),'\ufeff'+reportRows().map(r=>r.join(',')).join('\r\n'),'text/csv');
$('pdfBtn').onclick=()=>{if(!needs('jspdf'))return;const d=new jspdf.jsPDF({orientation:'landscape'}),r=reportRows();d.text('Crispy Chicken Delivery Report (AED)',14,14);d.setFontSize(10);d.text($('subtitle').textContent.replace('–','-').replace('·','|'),14,21);d.autoTable({head:[r[0]],body:r.slice(1),startY:26,styles:{fontSize:8},headStyles:{fillColor:[200,16,46]}});d.save(fileName('pdf'))};
$('tplBtn').onclick=()=>{if(!needs('XLSX'))return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Year','Month','Branch','Delivery Sales','Delivery Orders','Total Sales','Transactions']]),'Data');XLSX.writeFile(wb,'Crispy_Chicken_Import_Template.xlsx')};
$('impBtn').onclick=()=>$('impFile').click();
$('resBtn').onclick=()=>$('resFile').click();
$('bakBtn').onclick=()=>save('crispy-chicken-backup.json',JSON.stringify(edits,null,1),'application/json');
function importRows(rows){
  const found={},bad=[];
  rows.forEach((x,i)=>{
    const y=Number(x.Year),m=MONTHS.findIndex(n=>String(x.Month||'').trim().slice(0,3).toLowerCase()===n.toLowerCase());
    const b=BRANCHES.findIndex(n=>n.toLowerCase()===String(x.Branch||'').trim().toLowerCase());
    const r={sales:num(x['Delivery Sales']),orders:num(x['Delivery Orders']),total:num(x['Total Sales']),tx:num(x.Transactions)};
    if(!(y>=2020&&y<=2100)||m<0||b<0||validate(r))bad.push(i+2);else found[`${y}|${m}|${b}`]=r;
  });
  return {found,bad};
}
$('impFile').onchange=async e=>{
  const file=e.target.files[0];if(!file||!needs('XLSX'))return;
  try{
    const wb=XLSX.read(await file.arrayBuffer());
    const {found,bad}=importRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]));
    if(bad.length)return toast(`Nothing imported. Fix row(s): ${bad.slice(0,8).join(', ')}`);
    await commit(found,`${Object.keys(found).length} row(s) imported.`);
  }catch(err){toast('Could not read that file.')}
  finally{e.target.value=''}
};
$('resFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const found=clean(JSON.parse(await file.text()));const n=Object.keys(found).length;
    if(!n)return toast('No valid entries in that backup.');
    await commit(found,`${n} entries restored.`);
  }catch(err){toast('That is not a valid backup file.')}
  finally{e.target.value=''}
};

/* ---------- start ---------- */
const lastYear=years().filter(y=>BRANCHES.some((_,b)=>MONTHS.some((_,m)=>has(get(y,m,b))))).pop();
setYears(lastYear);
$('fFrom').innerHTML=opts(MONTHS.map((m,i)=>[i,m]),0);
$('fTo').innerHTML=opts(MONTHS.map((m,i)=>[i,m]),latestMonth(lastYear));
$('fBranch').innerHTML=opts([['all','All branches'],...BRANCHES.map((b,i)=>[i,b])],'all');
$('eMonth').innerHTML=opts(MONTHS.map((m,i)=>[i,m]),0);
$('eBranch').innerHTML=opts(BRANCHES.map((b,i)=>[i,b]),0);
$('eYear').value=lastYear;
$('eMonth').value=Math.min(latestMonth(lastYear)+1,11);
prefill();
$('fYear').onchange=()=>{setPeriod();render()};
$('fFrom').onchange=()=>{if(+$('fFrom').value>+$('fTo').value)$('fTo').value=$('fFrom').value;render()};
$('fTo').onchange=()=>{if(+$('fTo').value<+$('fFrom').value)$('fFrom').value=$('fTo').value;render()};
$('fBranch').onchange=render;
['eYear','eMonth','eBranch'].forEach(id=>$(id).onchange=prefill);
$('nav').onclick=e=>{const t=e.target.dataset.tab;if(!t)return;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b===e.target));
  document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('active',s.id===t));render()};
$('form').onsubmit=e=>{e.preventDefault();
  const y=+$('eYear').value,r={sales:num($('eSales').value),orders:num($('eOrders').value),total:num($('eTotal').value),tx:num($('eTx').value)};
  const err=validate(r);if(err)return toast(err);
  commit({[`${y}|${$('eMonth').value}|${$('eBranch').value}`]:r},'Saved.')};
$('tLog').onclick=e=>{const k=e.target.dataset.del;if(k&&confirm('Undo this entry and return to the original figure?'))commit({[k]:null},'Entry removed.').then(prefill)};
render();
connect();
</script>
</body>
</html>
