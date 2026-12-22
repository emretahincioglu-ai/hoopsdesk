/* HoopsDesk ESPN-style Team + Players pages (Dec 23, 2026).
   Hooks into the app's render (HDLAB.after) and replaces only the content of the Team and Waivers tabs.
   The app's top bar and bottom tab bar are untouched. Old pages stay one tap away ("Classic view"). */
(function(){
if(window.ESPX||!/[?&]espx=1/.test(location.search))return; /* parked Dec 23: replaced pages broke the header; restyling the originals instead */
/* rollout: Emre only until he signs off (or ?espx=1 / localStorage espx_all=1) */
try{const u=JSON.parse(localStorage.getItem("fp_user")||"null");if(!(u&&u.u==="Emre")&&localStorage.getItem("espx_all")!=="1"&&!/[?&]espx=1/.test(location.search))return}catch(e){return}
const W="https://fantasy-plus.emre-tahincioglu.workers.dev",WEB="https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba";
const BASE=(document.currentScript&&document.currentScript.src||"").replace(/espnx\.js.*$/,"")||"/hoopsdesk/";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LOGO=t=>`https://a.espncdn.com/i/teamlogos/nba/500/${String({UTAH:"utah",GS:"gs",NO:"no",SA:"sa",NY:"ny",WSH:"wsh",PHX:"phx"}[t]||t).toLowerCase()}.png`;
const HS=id=>`https://a.espncdn.com/i/headshots/nba/players/full/${id}.png`;
const TCOL={ATL:"#c8102e",BOS:"#007a33",BKN:"#333",CHA:"#1d1160",CHI:"#ce1141",CLE:"#860038",DAL:"#00538c",DEN:"#0e2240",DET:"#c8102e",GS:"#1d428a",HOU:"#ce1141",IND:"#002d62",LAC:"#c8102e",LAL:"#552583",MEM:"#5d76a9",MIA:"#98002e",MIL:"#00471b",MIN:"#0c2340",NO:"#0c2340",NY:"#006bb6",OKC:"#007ac1",ORL:"#0077c0",PHI:"#006bb6",PHX:"#1d1160",POR:"#e03a3e",SAC:"#5a2d81",SA:"#444",TOR:"#ce1141",UTAH:"#002b5c",WSH:"#002b5c"};
const nm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\b(jr|sr|ii|iii|iv)\b/g,"").replace(/[^a-z]/g,"");
const J=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const ini=n=>String(n).split(" ").map(w=>w[0]).slice(0,2).join("");
const short=n=>{const p=String(n).split(" ");return p.length>1?p[0][0]+". "+p.slice(1).join(" "):n};
const f1=x=>x==null||isNaN(x)?"-":(+x).toFixed(1),pct=x=>x==null||isNaN(x)?"-":(x>=1?"1.000":(+x).toFixed(3).replace(/^0/,""));
const tm=t=>({SAS:"SA",UTA:"UTAH",GSW:"GS",NOP:"NO",NYK:"NY",PHO:"PHX",WAS:"WSH",BRK:"BKN",CHO:"CHA"})[t]||t;
const cap=t=>t?t[0]+t.slice(1).toLowerCase():"";
const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const S={R:null,A:null,live:null,pool:null,sched:null,day:0,rview:lsG("espx_rv")||"today",pview:lsG("espx_pv")||"s",pos:"All",q:"",limit:50,seg:"t",t:0,lid:null,tid:null};
const D=()=>(window.HDX&&HDX.D)||{};
const on=()=>{try{return sessionStorage.getItem("espx_off")!=="1"}catch(e){return true}};

/* ---------- styles ---------- */
const CSS=`
#views .view.espv{zoom:1!important;padding:0 0 128px!important}
.espx{--bg:#151617;--card:#1f2023;--row:#1f2023;--row2:#252629;--ink:#fff;--sub:#a7a9ad;--dim:#7c7f84;--blue:#5aa1ff;--pill:#3d7fd9;--green:#3cba3c;
 --cond:"Roboto Condensed","Arial Narrow",sans-serif;--sans:Roboto,-apple-system,"Helvetica Neue",Arial,sans-serif;background:var(--bg);color:var(--ink);font:15px/1.3 var(--sans);margin:0;min-height:60vh}
.espx *{box-sizing:border-box;min-width:0}.espx button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.espx .team{display:grid;grid-template-columns:56px 1fr auto;gap:12px;align-items:center;padding:18px 16px 12px}
.espx .team .lg{width:56px;height:56px;border-radius:50%;background:#fff;display:grid;place-items:center;font:800 14px var(--cond);color:#1e4bb3;border:3px solid #1e4bb3;overflow:hidden}
.espx .team .lg img{width:100%;height:100%;object-fit:cover}
.espx .team b{display:block;font:700 24px/1.05 var(--cond)}.espx .team small{color:var(--sub);font-size:13px}.espx .team .rec{font:700 26px var(--cond)}
.espx .chips{display:flex;gap:8px;overflow-x:auto;padding:4px 16px 14px;scrollbar-width:none}.espx .chips::-webkit-scrollbar{display:none}
.espx .chip{flex:none;background:var(--card);border-radius:8px;padding:9px 12px;min-width:150px}.espx .chip b{display:block;font:500 15px var(--sans)}.espx .chip small{color:var(--sub);font-size:13px}
.espx .rd{display:inline-block;width:8px;height:8px;border-radius:50%;background:#ff4d4d;margin-left:6px;vertical-align:middle}
.espx .dnav{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;border-top:1px solid #2c2d30;border-bottom:1px solid #2c2d30;height:52px}
.espx .dnav b{text-align:center;color:var(--blue);font:500 16px var(--sans)}.espx .dnav button{height:52px;display:grid;place-items:center}
.espx .btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px 16px}
.espx .ob{height:38px;border:1.5px solid var(--blue);border-radius:20px;color:var(--blue);font:500 14px var(--sans);display:flex;align-items:center;justify-content:center;gap:6px;position:relative;white-space:nowrap;overflow:hidden}
.espx .ob select{position:absolute;inset:0;opacity:0;font-size:16px}
.espx .grid{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;border-top:1px solid #2c2d30}.espx .grid::-webkit-scrollbar{display:none}
.espx .grid table{border-collapse:separate;border-spacing:0;min-width:100%;font-variant-numeric:tabular-nums}
.espx .grid th,.espx .grid td{white-space:nowrap;text-align:right;padding:0 12px;border-bottom:1px solid #2c2d30}
.espx .grid thead th{height:46px;font:700 14px var(--cond);letter-spacing:.02em;color:#fff;background:var(--bg)}
.espx .grid thead th:first-child{text-align:left;padding-left:16px;position:sticky;left:0;z-index:3}
.espx .grid tbody td{height:80px;font:400 16px var(--sans);color:#e6e7e9;background:var(--row)}
.espx .grid tbody tr:nth-child(even) td{background:var(--row2)}
.espx .grid td.pc{position:sticky;left:0;z-index:2;text-align:left;padding:0 6px 0 16px;width:1%}
.espx .grid td.pc::after{content:"";position:absolute;top:0;right:-10px;bottom:0;width:10px;background:linear-gradient(90deg,rgba(0,0,0,.35),transparent);opacity:var(--sh,0)}
.espx .grid td.opp{text-align:left;color:var(--sub);font-size:14px;line-height:1.2;min-width:84px}.espx .grid td.ds,.espx .zero{color:var(--dim)}
.espx .pl{display:flex;align-items:center;gap:12px;width:230px}
.espx .slot{flex:none;width:64px;height:30px;border:1.5px solid var(--pill);border-radius:16px;display:grid;place-items:center;color:#7fb2ff;font:700 14px var(--cond)}
.espx .hs,#espsheet .hs{flex:none;position:relative;width:58px;height:58px;border-radius:50%;background:#2c2d31;overflow:hidden;display:grid;place-items:center;font:700 16px var(--cond);color:#9b9da1}
.espx .hs img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;position:absolute;inset:0}
.espx .inj{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);font:800 12px/1 var(--cond);padding:3px 5px 2px;border-radius:4px;background:#ff8f8f;color:#5a0b0b;z-index:2}
.espx .pn{min-width:0;flex:1}.espx .pn b{display:block;font:500 17px/1.2 var(--sans);color:#fff;overflow:hidden;text-overflow:ellipsis}
.espx .pn small{display:flex;align-items:center;gap:6px;margin-top:3px;font:700 14px var(--sans);color:#bfc1c5}.espx .pn small img{width:18px;height:18px}
.espx .add{flex:none;width:30px;height:30px;border-radius:50%;background:var(--green);display:grid;place-items:center}
.espx .sec{display:flex;align-items:center;justify-content:space-between;padding:18px 16px 14px;gap:10px}.espx .sec h3{margin:0;font:700 19px var(--cond)}
.espx .ld{padding:30px;text-align:center;color:var(--sub)}
.espx .flt{display:flex;gap:10px;overflow-x:auto;padding:14px 16px;border-bottom:1px solid #2c2d30;scrollbar-width:none}.espx .flt::-webkit-scrollbar{display:none}
.espx .fp{flex:none;height:44px;min-width:54px;padding:0 16px;border-radius:24px;border:1.5px solid #3a3c40;font:500 16px var(--sans);color:#c9cbcf;display:grid;place-items:center}
.espx .fp.on{border:2.5px solid #fff;color:#fff;font-weight:700}.espx .fsep{flex:none;width:1px;background:#3a3c40;margin:4px 0}
.espx .srch{display:none;padding:10px 16px}.espx .srch.on{display:block}.espx .srch input{width:100%;height:42px;border-radius:21px;border:1.5px solid #3a3c40;background:#1f2023;color:#fff;padding:0 16px;font-size:16px}
.espx .trend{margin:16px 0 0;background:var(--card);border-radius:16px 16px 0 0;padding:16px 0 20px}
.espx .trend h3{margin:0 16px 14px;font:700 19px var(--cond);padding-bottom:14px;border-bottom:1px dashed #3a3c40}
.espx .seg{display:grid;grid-template-columns:1fr 1fr;margin:0 16px 18px;background:#3a3b3f;border-radius:22px;padding:2px}
.espx .seg button{height:40px;border-radius:20px;font:500 16px var(--sans)}.espx .seg button.on{background:#101112}
.espx .tlab{display:flex;align-items:center;gap:12px;margin:0 16px 16px;font:700 19px var(--cond)}
.espx .cards{display:flex;gap:12px;overflow-x:auto;padding:0 16px;scroll-snap-type:x mandatory;scrollbar-width:none}.espx .cards::-webkit-scrollbar{display:none}
.espx .tc{flex:none;width:170px;scroll-snap-align:start;background:#26272b;border-radius:12px;overflow:hidden;text-align:center;padding-bottom:12px}
.espx .tc .ph{height:96px;position:relative;overflow:hidden;display:grid;place-items:end center}
.espx .tc .ph img.l{position:absolute;width:150px;opacity:.28;top:-14px;left:10px}.espx .tc .ph img.h{position:relative;height:96px}
.espx .tc b{display:block;margin-top:12px;font:500 16px var(--sans)}.espx .tc b i{font-style:normal;color:var(--sub);font-size:13px;margin-left:4px}
.espx .tc small{display:block;color:var(--sub);font-size:14px;margin:3px 0 10px}.espx .tc small em{font-style:normal;color:var(--green);margin-left:6px;padding-left:6px;border-left:1px solid #4a4c50}
.espx .gadd{margin:0 12px;height:36px;border-radius:18px;background:var(--green);color:#071a07;font:700 16px var(--sans);display:flex;align-items:center;justify-content:center;gap:6px;width:calc(100% - 24px)}
.espx .avail{margin-top:14px;background:var(--card);border-radius:16px 16px 0 0;overflow:hidden}
.espx .sv{position:relative;height:42px;padding:0 18px;border-radius:21px;border:1.5px solid #4a4c50;background:#000;display:flex;align-items:center;gap:10px;font:500 16px var(--sans)}
.espx .sv select{position:absolute;inset:0;opacity:0;font-size:16px}
.espx .more{display:block;margin:14px auto 0;color:var(--blue);font:500 15px var(--sans);padding:10px}
.espx .old{display:block;margin:18px auto 0;color:var(--sub);font:500 13px var(--sans);padding:10px;text-decoration:underline}
#espsheet{position:fixed;inset:0;z-index:2147483000;display:none;--cond:"Roboto Condensed","Arial Narrow",sans-serif;--sans:Roboto,-apple-system,"Helvetica Neue",Arial,sans-serif;--blue:#5aa1ff;--sub:#a7a9ad;--green:#3cba3c;font:15px/1.3 var(--sans);color:#fff}
#espsheet.on{display:block}#espsheet *{box-sizing:border-box;min-width:0}#espsheet button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
#espsheet .sc{position:absolute;inset:0;background:rgba(0,0,0,.6)}
#espsheet .pnl{position:absolute;left:0;right:0;bottom:0;top:calc(env(safe-area-inset-top) + 64px);background:#1b1c1e;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden;animation:espup .22s ease-out}
@keyframes espup{from{transform:translateY(40px);opacity:.4}}
#espsheet .sh{display:grid;grid-template-columns:auto 1fr 40px;gap:10px;align-items:center;padding:14px 16px;border-bottom:1px solid #2c2d30;background:linear-gradient(180deg,var(--tc,#3a1018) 0%,#1b1c1e 60%)}
#espsheet .acts{display:flex;gap:10px}#espsheet .acts span{width:30px;height:30px;border-radius:50%;display:grid;place-items:center}
#espsheet .nmh{display:flex;align-items:center;justify-content:center;gap:8px;font:700 18px var(--cond);white-space:nowrap;overflow:hidden}#espsheet .nmh img{width:24px;height:24px}#espsheet .nmh i{font:400 16px var(--sans);font-style:normal;color:#d8dade}
#espsheet .x{width:40px;height:40px;display:grid;place-items:center}
#espsheet .stabs{display:flex;overflow-x:auto;border-bottom:1px solid #2c2d30;scrollbar-width:none;flex:none}#espsheet .stabs::-webkit-scrollbar{display:none}
#espsheet .stabs button{flex:none;height:50px;padding:0 14px;font:500 17px var(--sans);color:#a7a9ad;position:relative}#espsheet .stabs button.on{color:#fff}
#espsheet .stabs button.on::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:5px;border-radius:3px;background:#fff}
#espsheet .sbody{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:calc(30px + env(safe-area-inset-bottom))}
#espsheet .blk{margin:12px 0;background:#232427;border-radius:14px;overflow:hidden}
#espsheet .blk h4{margin:0 16px;padding:18px 0 14px;font:700 19px var(--cond);border-bottom:1px dashed #3a3c40}
#espsheet .blk h5{margin:0;padding:16px;font:700 17px var(--cond)}
#espsheet .grid{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;border-top:1px solid #2c2d30}#espsheet .grid::-webkit-scrollbar{display:none}
#espsheet .grid table{border-collapse:separate;border-spacing:0;min-width:100%;font-variant-numeric:tabular-nums}
#espsheet .grid th,#espsheet .grid td{white-space:nowrap;text-align:right;padding:0 12px;border-bottom:1px solid #2c2d30}
#espsheet .grid thead th{height:46px;font:700 14px var(--cond);background:#232427;color:#fff}
#espsheet .grid thead th:first-child{text-align:left;padding-left:16px;position:sticky;left:0;z-index:3}
#espsheet .grid tbody td{height:62px;font:400 16px var(--sans);color:#e6e7e9;background:#232427}
#espsheet .grid tbody tr:nth-child(even) td{background:#27282b}
#espsheet .grid td.dt{position:sticky;left:0;z-index:2;text-align:left;padding-left:16px;color:#c9cbcf;min-width:150px}
#espsheet .grid td.dt span{display:inline-block;width:62px}
#espsheet .lnk{display:block;width:100%;text-align:center;color:var(--blue);font:500 17px var(--sans);padding:18px 0;border-top:1px dashed #3a3c40}
#espsheet .kv{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;padding:14px 8px 18px}#espsheet .kv b{display:block;font:700 22px var(--cond)}#espsheet .kv small{color:var(--sub);font-size:12px}
#espsheet .news{padding:4px 16px 14px}#espsheet .news a{display:block;color:#fff;text-decoration:none;padding:12px 0;border-bottom:1px solid #2c2d30}#espsheet .news a small{display:block;color:var(--sub);margin-top:4px}
#espsheet .ld{padding:30px;text-align:center;color:var(--sub)}#espsheet .note{padding:14px 16px;color:var(--sub);font-size:13px}
`;
function addCss(){if(document.getElementById("espxcss"))return;const st=document.createElement("style");st.id="espxcss";st.textContent=CSS;document.head.appendChild(st);
 const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@500;700;800&family=Roboto:wght@400;500;700&display=swap";document.head.appendChild(l)}

/* ---------- dates (ESPN game days are US Eastern) ---------- */
const etToday=()=>{const d=new Date(Date.now()-5*3600e3);return d.toISOString().slice(0,10)};
const addDays=(iso,n)=>{const d=new Date(iso+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dayLab=iso=>new Date(iso+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
const colLab=iso=>new Date(iso+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}).toUpperCase();
const gameOn=(t,iso)=>((S.sched||{})[iso]||[]).find(x=>x[0]===t||x[1]===t);
const oppOn=(t,iso)=>{const g=gameOn(t,iso);return g?(g[0]===t?"@"+cap(g[1]):cap(g[0])):""};
const tipTime=(t,iso)=>{const g=gameOn(t,iso);return g&&g[2]?new Date(g[2]).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):""};

/* ---------- cells ---------- */
const COLS=[["MIN","MIN"],["FGM/FGA","FG"],["FG%","FG%"],["FTM/FTA","FT"],["FT%","FT%"],["3PM","3PM"],["REB","REB"],["AST","AST"],["STL","STL"],["BLK","BLK"],["TO","TO"],["PTS","PTS"]];
function cellsFromDay(s){if(!s)return COLS.map(()=>`<td class="zero">-</td>`).join("");const fg=s.FGA?s.FGM/s.FGA:null,ft=s.FTA?s.FTM/s.FTA:null,i=x=>x==null?"-":Math.round(x);
 const v={MIN:i(s.MIN),FG:`${i(s.FGM)}/${i(s.FGA)}`,"FG%":pct(fg),FT:`${i(s.FTM)}/${i(s.FTA)}`,"FT%":pct(ft),"3PM":i(s["3PM"]),REB:i(s.REB),AST:i(s.AST),STL:i(s.STL),BLK:i(s.BLK),TO:i(s.TO),PTS:i(s.PTS)};
 return COLS.map(([,k])=>`<td>${v[k]}</td>`).join("")}
const PCOLS=["MIN","PTS","3PM","REB","AST","STL","BLK","FG%","FT%","TO","GP","RANK"];
function cellsFromPool(r){if(!r)return PCOLS.map(()=>`<td class="zero">-</td>`).join("");const [rk,g,m,p,t,rb,a,s,b,fg,ft,to]=r;return [f1(m),f1(p),f1(t),f1(rb),f1(a),f1(s),f1(b),pct(fg),pct(ft),f1(to),g,rk].map(x=>`<td>${x}</td>`).join("")}
const PLUS=`<svg width="16" height="16"><path d="M8 2v12M2 8h12" stroke="#071a07" stroke-width="3"/></svg>`;
function headshot(id,inj,name){const b=inj&&inj!=="ACTIVE"?`<span class="inj">${({OUT:"OUT",DAY_TO_DAY:"DTD",INJURY_RESERVE:"IR",SUSPENSION:"SSPD",QUESTIONABLE:"Q"})[inj]||"O"}</span>`:"";
 return `<span class="hs">${esc(ini(name))}${id?`<img loading="lazy" alt="" src="${HS(id)}" onerror="this.remove()">`:""}${b}</span>`}
function plCell(p,lead){return `<td class="pc"><div class="pl">${lead}${headshot(p.id,p.inj,p.n)}<div class="pn"><b>${esc(short(p.n))}</b><small><img alt="" src="${LOGO(p.tm)}" onerror="this.remove()">${esc((p.pos||[]).join(", "))}</small></div></div></td>`}
function shadow(g){if(!g)return;const f=()=>g.style.setProperty("--sh",g.scrollLeft>2?1:0);g.addEventListener("scroll",f,{passive:true});f()}
let POOLIX=null;function poolOf(n){if(!S.pool)return null;if(!POOLIX){POOLIX={};for(const p of S.pool.p)POOLIX[nm(p.n)]=p}return POOLIX[nm(n)]}

/* ---------- data ---------- */
let loading=null;
function load(force){const lid=String(D().lid||""),tid=+D().my;if(!lid)return Promise.resolve();
 if(!force&&S.lid===lid&&Date.now()-S.t<60e3)return Promise.resolve();if(loading)return loading;
 S.lid=lid;S.tid=tid;
 loading=Promise.allSettled([J(`${W}/live?lid=${lid}&r=1`),J(`${W}/live?lid=${lid}`),S.pool?Promise.resolve(S.pool):J(BASE+"pool.json"),S.sched?Promise.resolve(S.sched):J(BASE+"nba_sched.json")]).then(([r,l,p,s])=>{
  if(r.status==="fulfilled"){S.R=r.value.R;S.A=r.value.A}if(l.status==="fulfilled")S.live=l.value;if(p.status==="fulfilled"){S.pool=p.value;POOLIX=null}if(s.status==="fulfilled")S.sched=s.value;S.t=Date.now()}).finally(()=>{loading=null});
 return loading}

/* ---------- Team ---------- */
const SLOTORD=["PG","SG","SF","PF","C","G","F","UTIL","BE","IR"];
function teamHTML(){
 const R=(S.R||{})[S.tid]||[],L=S.live||{},name=(L.teams||{})[S.tid]||D().me||"My Team",rec=(L.rec||{})[S.tid];
 const m=(L.m||[]).find(x=>x.h&&x.h.id===S.tid||x.a&&x.a.id===S.tid),me=m?(m.h.id===S.tid?m.h:m.a):null;
 const logo=(D().plogos||{})[name];
 const u=S.A?((S.A.used||{})[S.tid]||0):0,lim=S.A?S.A.lim:-1;
 const iso=addDays(etToday(),S.day),v=S.rview;
 const rows=[...R].sort((a,b)=>SLOTORD.indexOf(a.slot)-SLOTORD.indexOf(b.slot));
 const live={};if(L.sp&&S.day===0)for(const p of (L.P||{})[S.tid]||[])live[p.id]=p.s;
 let head,body;
 if(!R.length)body=null;
 else if(v==="sched"){const days=[...Array(7)].map((_,i)=>addDays(iso,i));
  head=`<th>EDIT STARTERS</th>`+days.map((d,i)=>`<th>${i===0&&S.day===0?"TODAY":colLab(d)}</th>`).join("");
  body=rows.map(p=>`<tr data-n="${esc(p.n)}">${plCell(p,`<span class="slot">${p.slot==="BE"?"Bench":esc(p.slot)}</span>`)}${days.map(d=>{const o=oppOn(p.tm,d);return `<td class="${o?"":"ds"}">${o||"-"}</td>`}).join("")}</tr>`).join("");
 }else{const pool=v!=="today";
  head=`<th>EDIT STARTERS</th><th style="text-align:left">OPP</th>`+(pool?PCOLS:COLS.map(c=>c[0])).map(c=>`<th>${c}</th>`).join("");
  body=rows.map(p=>{const o=oppOn(p.tm,iso);const pr=pool?poolOf(p.n):null;
   return `<tr data-n="${esc(p.n)}">${plCell(p,`<span class="slot">${p.slot==="BE"?"Bench":esc(p.slot)}</span>`)}<td class="opp">${o?esc(o)+"<br>"+tipTime(p.tm,iso):"-"}</td>${pool?cellsFromPool(pr&&pr[v]):cellsFromDay(live[p.id])}</tr>`}).join("")}
 const opts=[["today","Today's Stats"],["s","2027 Stats"],["l7","Last 7"],["l14","Last 15"],["l30","Last 30"],["ros","Projections"],["sched","Schedule"]];
 return `<div class="espx" data-esp="team">
 <div class="team"><div class="lg">${logo?`<img alt="" src="${esc(logo)}" onerror="this.remove()">`:esc(ini(name))}</div><div><b>${esc(name)}</b><small>${rec?`${rec[0]}-${rec[1]}${rec[2]?"-"+rec[2]:""}`:""}</small></div><div class="rec">${me?`${me.w}-${me.l}-${me.t}`:""}</div></div>
 <div class="chips"><div class="chip"><b>\u24d8 Matchup Acq. Limits</b><small>${u}/${lim>0?Math.round(lim):"\u221e"}${lim>0&&u>=lim-1?'<i class="rd"></i>':""}</small></div><div class="chip"><b>Week ${S.A?S.A.per:""}</b><small>${m?"vs "+esc((L.teams||{})[m.h.id===S.tid?m.a.id:m.h.id]||""):""}</small></div></div>
 <div class="dnav"><button data-esp-d="-1" aria-label="Previous day"><svg width="11" height="18"><path d="M9 2 2 9l7 7" stroke="#5aa1ff" stroke-width="2" fill="none"/></svg></button><b>${S.day===0?`Today (${dayLab(iso)})`:dayLab(iso)}</b><button data-esp-d="1" aria-label="Next day"><svg width="11" height="18"><path d="m2 2 7 7-7 7" stroke="#5aa1ff" stroke-width="2" fill="none"/></svg></button></div>
 <div class="btns"><button class="ob" data-esp-old="1">Manage IR</button><button class="ob" data-esp-old="1">Quick Lineup</button><label class="ob"><span>${opts.find(o=>o[0]===v)[1]}</span><svg width="12" height="8"><path d="m1 1 5 5 5-5" stroke="#5aa1ff" stroke-width="1.8" fill="none"/></svg><select data-esp-rv>${opts.map(o=>`<option value="${o[0]}"${o[0]===v?" selected":""}>${o[1]}</option>`).join("")}</select></label></div>
 ${body==null?`<div class="ld">Loading roster\u2026</div>`:`<div class="grid"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`}
 <button class="old" data-esp-old="1">Classic view (lineup moves)</button></div>`}

/* ---------- Players ---------- */
const POSMAP={PG:["PG"],SG:["SG"],SF:["SF"],PF:["PF"],C:["C"]};
function freeAgents(){if(!S.pool||!S.R)return[];const own=new Set(Object.values(S.R).flat().map(p=>nm(p.n)));return S.pool.p.filter(p=>!own.has(nm(p.n))&&p.s)}
const fa=p=>({id:p.id,n:p.n,tm:tm(p.t),inj:"ACTIVE",pos:(p.pos||"").split(" ")});
function playersHTML(){
 const FA=freeAgents(),pos=["All","PG","SG","SF","PF","C"];
 const flt=`<div class="flt"><button class="fp" data-esp-srch aria-label="Search"><svg width="20" height="20"><circle cx="8.5" cy="8.5" r="6.5" stroke="#c9cbcf" stroke-width="1.8" fill="none"/><path d="m13.5 13.5 5 5" stroke="#c9cbcf" stroke-width="1.8"/></svg></button><span class="fsep"></span>${pos.map(x=>`<button class="fp${S.pos===x?" on":""}" data-esp-pos="${x}">${x}</button>`).join("")}</div><div class="srch${S.q?" on":""}"><input data-esp-q type="search" placeholder="Search players" autocomplete="off" value="${esc(S.q)}"></div>`;
 if(!FA.length)return `<div class="espx" data-esp="players">${flt}<div class="ld">Loading players\u2026</div></div>`;
 let list=FA.filter(p=>S.pos==="All"||(p.pos||"").split(" ").some(x=>POSMAP[S.pos].includes(x)));
 if(S.q)list=list.filter(p=>nm(p.n).includes(nm(S.q)));
 const v=S.pview,key=v==="sched"?"s":v;list.sort((a,b)=>((a[key]||[999])[0])-((b[key]||[999])[0]));
 const tr=S.seg==="t"?FA.filter(p=>p.l7&&p.s).sort((a,b)=>(a.l7[0]-a.s[0])-(b.l7[0]-b.s[0])).slice(0,8):FA.filter(p=>p.ros).sort((a,b)=>a.ros[0]-b.ros[0]).slice(0,8);
 const cards=tr.map(p=>{const ps=(p.pos||"").split(" ")[0],t=tm(p.t);const sub=S.seg==="t"?`Last 7 #${p.l7[0]}<em>\u25b2${p.s[0]-p.l7[0]}</em>`:`ROS #${p.ros[0]}`;
  return `<div class="tc" data-n="${esc(p.n)}"><div class="ph" style="background:linear-gradient(180deg,${TCOL[t]||"#333"},#26272b)"><img class="l" alt="" src="${LOGO(t)}" onerror="this.remove()">${p.id?`<img class="h" alt="" src="${HS(p.id)}" onerror="this.remove()">`:""}</div><b>${esc(short(p.n))}<i>${ps}</i></b><small>${sub}</small><span class="gadd">\u271a Add</span></div>`}).join("");
 const show=list.slice(0,S.limit),iso=etToday();let head,body;
 if(v==="sched"){const days=[...Array(7)].map((_,i)=>addDays(iso,i));head=`<th>PLAYERS</th>`+days.map((d,i)=>`<th>${i===0?"TODAY":colLab(d)}</th>`).join("");
  body=show.map(p=>`<tr data-n="${esc(p.n)}">${plCell(fa(p),`<span class="add">${PLUS}</span>`)}${days.map(d=>{const o=oppOn(tm(p.t),d);return `<td class="${o?"":"ds"}">${o||"-"}</td>`}).join("")}</tr>`).join("")}
 else{head=`<th>PLAYERS</th><th style="text-align:left">OPP</th>`+PCOLS.map(c=>`<th>${c}</th>`).join("");
  body=show.map(p=>{const o=oppOn(tm(p.t),iso);return `<tr data-n="${esc(p.n)}">${plCell(fa(p),`<span class="add">${PLUS}</span>`)}<td class="opp">${o?esc(o)+"<br>"+tipTime(tm(p.t),iso):"-"}</td>${cellsFromPool(p[v])}</tr>`}).join("")}
 const opts=[["s","2027 Stats"],["l7","Last 7"],["l14","Last 15"],["l30","Last 30"],["ros","Projections"],["sched","Schedule"]];
 return `<div class="espx" data-esp="players">${flt}
 <div class="trend"><h3>TRENDING &amp; RECOMMENDED PLAYERS</h3><div class="seg"><button class="${S.seg==="t"?"on":""}" data-esp-seg="t">Trending</button><button class="${S.seg==="r"?"on":""}" data-esp-seg="r">Recommended</button></div>
 <div class="tlab"><svg width="36" height="22"><path d="M2 20 13 9l6 6L33 3m0 0h-8m8 0v8" stroke="#fff" stroke-width="2.4" fill="none"/></svg>${S.seg==="t"?"TRENDING PLAYERS":"RECOMMENDED PLAYERS"}</div><div class="cards">${cards}</div></div>
 <div class="avail"><div class="sec"><h3>AVAILABLE</h3><label class="sv"><span>${opts.find(o=>o[0]===v)[1]}</span><svg width="13" height="8"><path d="m1 1 5.5 5.5L12 1" stroke="#fff" stroke-width="1.8" fill="none"/></svg><select data-esp-pv>${opts.map(o=>`<option value="${o[0]}"${o[0]===v?" selected":""}>${o[1]}</option>`).join("")}</select></label></div>
 <div class="grid"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${list.length>S.limit?`<button class="more" data-esp-more>Show more</button>`:""}</div>
 <button class="old" data-esp-old="1">Classic view</button></div>`}

/* ---------- mount into the app's view ---------- */
let curEl=null,curTab=null;
function paint(keep){if(!curEl||!curEl.isConnected)return;const box=curEl.querySelector(".espx");if(!box)return;
 const y=curEl.scrollTop,gx=[...box.querySelectorAll(".grid")].map(g=>g.scrollLeft);
 const tmp=document.createElement("div");tmp.innerHTML=curTab==="team"?teamHTML():playersHTML();box.replaceWith(tmp.firstElementChild);
 const nb=curEl.querySelector(".espx");nb.querySelectorAll(".grid").forEach((g,i)=>{if(keep&&gx[i])g.scrollLeft=gx[i];shadow(g)});if(keep)curEl.scrollTop=y}
function mount(el,cur){if(!on())return;const tab=cur==="team"&&el.querySelector("#fprost")?"team":cur==="waivers"&&el.querySelector(".avbar,.avcard")?"players":null;if(!tab)return;addCss();
 curEl=el;curTab=tab;el.classList.add("espv");
 const keepHdr=[...el.children].filter(c=>c.matches(".hdstk,.ehdr,.lt,.nav"));el.innerHTML="";keepHdr.forEach(c=>el.appendChild(c));
 const box=document.createElement("div");box.className="espx";el.appendChild(box);paint(false);
 load().then(()=>paint(true))}
function bindOnce(){if(window.__espxB)return;window.__espxB=1;
 document.addEventListener("click",e=>{const box=e.target.closest(".espx");if(!box)return;const t=e.target.closest("[data-esp-d],[data-esp-old],[data-esp-pos],[data-esp-seg],[data-esp-more],[data-esp-srch]");
  if(t){e.stopPropagation();
   if(t.dataset.espD){S.day+=+t.dataset.espD;paint(true);return}
   if(t.dataset.espOld){try{sessionStorage.setItem("espx_off","1")}catch(_){}curEl=null;try{HDX.go(HDX.TAB)}catch(_){location.reload()}return}
   if(t.dataset.espPos){S.pos=t.dataset.espPos;S.limit=50;paint(true);return}
   if(t.dataset.espSeg){S.seg=t.dataset.espSeg;paint(true);return}
   if(t.hasAttribute("data-esp-more")){S.limit+=50;paint(true);return}
   if(t.hasAttribute("data-esp-srch")){const s=box.querySelector(".srch");s.classList.toggle("on");s.querySelector("input").focus();return}}
  const r=e.target.closest("tr[data-n],.tc[data-n]");if(r){e.stopPropagation();openCard(r.dataset.n)}},true);
 document.addEventListener("change",e=>{const s=e.target;if(!s.closest||!s.closest(".espx"))return;if(s.hasAttribute("data-esp-rv")){S.rview=s.value;lsS("espx_rv",s.value);paint(true)}if(s.hasAttribute("data-esp-pv")){S.pview=s.value;lsS("espx_pv",s.value);paint(true)}},true);
 let qt;document.addEventListener("input",e=>{if(e.target.hasAttribute&&e.target.hasAttribute("data-esp-q")){S.q=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{paint(true);const i=curEl&&curEl.querySelector("[data-esp-q]");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}},true)}

/* ---------- player card ---------- */
const GL={};
async function logs(id){if(GL[id])return GL[id];const n=new Date(),y=n.getMonth()>=8?n.getFullYear()+1:n.getFullYear();
 const j=await J(`${WEB}/athletes/${id}/gamelog?season=${y}`);const names=j.names||[],ev=j.events||{},out=[];
 for(const t of j.seasonTypes||[]){if(!/Regular/.test(t.displayName||""))continue;for(const c of t.categories||[])for(const e of c.events||[]){const s={};names.forEach((k,i)=>s[k]=(e.stats||[])[i]);const m=ev[e.eventId]||{};out.push({when:m.gameDate||"",opp:(m.atVs==="@"?"@":"")+cap(((m.opponent||{}).abbreviation||"")),s})}}
 out.sort((a,b)=>a.when<b.when?1:-1);return GL[id]=out}
const GCOLS=[["MIN","minutes"],["FG","fieldGoalsMade-fieldGoalsAttempted"],["FG%","fieldGoalPct"],["3PT","threePointFieldGoalsMade-threePointFieldGoalsAttempted"],["FT","freeThrowsMade-freeThrowsAttempted"],["REB","totalRebounds"],["AST","assists"],["STL","steals"],["BLK","blocks"],["TO","turnovers"],["PTS","points"]];
let C={};
function glTable(G,n){const md=w=>{const d=new Date(w);return (d.getMonth()+1)+"/"+d.getDate()};const iso=etToday();let nx=null;for(let i=0;i<7&&!nx;i++){const d=addDays(iso,i),o=oppOn(C.t,d);if(o)nx=[d,o]}
 return `<div class="grid"><table><thead><tr><th>DATE&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;OPP</th>${GCOLS.map(c=>`<th>${c[0]}</th>`).join("")}</tr></thead><tbody>${nx?`<tr><td class="dt"><span>${+nx[0].slice(5,7)}/${+nx[0].slice(8)}</span>${nx[1]}</td>${GCOLS.map(()=>"<td>-</td>").join("")}</tr>`:""}${G.slice(0,n).map(g=>`<tr><td class="dt"><span>${md(g.when)}</span>${esc(g.opp)}</td>${GCOLS.map(([k,f])=>{let x=g.s[f];if(k==="3PT"&&x)x=String(x).split("-")[0];if(k==="FG%"&&x!=null)x=(+x).toFixed(1);return `<td>${esc(x??"-")}</td>`}).join("")}</tr>`).join("")}</tbody></table></div>`}
function sheetEl(){let s=document.getElementById("espsheet");if(s)return s;s=document.createElement("div");s.id="espsheet";s.setAttribute("role","dialog");s.innerHTML=`<div class="sc"></div><div class="pnl"><div class="sh"></div><div class="stabs"></div><div class="sbody"></div></div>`;document.body.appendChild(s);
 s.querySelector(".sc").onclick=closeCard;s.addEventListener("click",e=>{const b=e.target.closest("[data-st]");if(b)showTab(b.dataset.st);if(e.target.closest(".x"))closeCard()});return s}
function openCard(n){addCss();const r=Object.values(S.R||{}).flat().find(p=>nm(p.n)===nm(n)),pp=poolOf(n)||{};
 C={n,id:(r&&r.id)||pp.id,t:(r&&r.tm)||tm(pp.t||""),pos:(r&&r.pos&&r.pos.join(", "))||(pp.pos||"").replace(" ",", "),mine:((S.R||{})[S.tid]||[]).some(p=>nm(p.n)===nm(n))};
 const s=sheetEl();s.style.setProperty("--tc",TCOL[C.t]||"#333");
 s.querySelector(".sh").innerHTML=`<div class="acts"><span style="background:${C.mine?"#ff6b6b":"var(--green)"}">${C.mine?`<svg width="14" height="14"><path d="M7 1v10m-4-4 4 4 4-4" stroke="#3a0606" stroke-width="2.4" fill="none"/></svg>`:PLUS}</span></div><div class="nmh">${esc(n.toUpperCase())}<img alt="" src="${LOGO(C.t)}" onerror="this.remove()"><i>${esc(C.t)} \u2022 ${esc(C.pos)}</i></div><button class="x" aria-label="Close"><svg width="20" height="20"><path d="m2 2 16 16M18 2 2 18" stroke="#d8dade" stroke-width="2"/></svg></button>`;
 s.querySelector(".stabs").innerHTML=["Overview","News","Stats","Game Log","Schedule"].map((x,i)=>`<button class="${i?"":"on"}" data-st="${x}">${x}</button>`).join("");
 s.classList.add("on");showTab("Overview")}
function closeCard(){const s=document.getElementById("espsheet");if(s)s.classList.remove("on")}
async function showTab(x){const s=sheetEl();[...s.querySelector(".stabs").children].forEach(b=>b.classList.toggle("on",b.dataset.st===x));const B=s.querySelector(".sbody");B.scrollTop=0;const pp=poolOf(C.n)||{},me=C.n;
 if(x==="Overview"||x==="Game Log"){B.innerHTML=`<div class="ld">Loading game log\u2026</div>`;if(!C.id){B.innerHTML=`<div class="ld">No ESPN id for this player yet.</div>`;return}
  try{const G=await logs(C.id);if(C.n!==me)return;const ss=pp.s;
   const top=x==="Overview"&&ss?`<div class="blk"><h4>2027 SEASON</h4><div class="kv"><div><b>${f1(ss[3])}</b><small>PTS</small></div><div><b>${f1(ss[5])}</b><small>REB</small></div><div><b>${f1(ss[6])}</b><small>AST</small></div><div><b>#${ss[0]}</b><small>BBM RANK</small></div></div></div>`:"";
   B.innerHTML=top+`<div class="blk"><h4>GAME LOG</h4><h5>2027 Regular Season (${esc(C.t)})</h5>${glTable(G,x==="Overview"?6:200)}${x==="Overview"?`<button class="lnk" data-st="Game Log">See Full Game Log</button>`:""}</div>`;B.querySelectorAll(".grid").forEach(shadow)}
  catch(e){B.innerHTML=`<div class="ld">Couldn't load the game log.</div>`}}
 else if(x==="Stats"){const w=[["Season","s"],["Last 7","l7"],["Last 15","l14"],["Last 30","l30"],["Projected","ros"]];
  B.innerHTML=`<div class="blk"><h4>PER GAME</h4><div class="grid"><table><thead><tr><th>SPLIT</th>${PCOLS.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${w.map(([l,k])=>`<tr><td class="dt">${l}</td>${cellsFromPool(pp[k])}</tr>`).join("")}</tbody></table></div><p class="note">Basketball Monster per game. Rank = DURANT H2H, standard 9-cat.</p></div>`;B.querySelectorAll(".grid").forEach(shadow)}
 else if(x==="Schedule"){const iso=etToday(),d=[...Array(14)].map((_,i)=>addDays(iso,i)).map(z=>[z,oppOn(C.t,z),tipTime(C.t,z)]).filter(z=>z[1]);
  B.innerHTML=`<div class="blk"><h4>NEXT 2 WEEKS</h4><div class="grid"><table><tbody>${d.map(([z,o,t])=>`<tr><td class="dt">${dayLab(z)}</td><td style="text-align:left">${o}</td><td>${t}</td></tr>`).join("")||`<tr><td class="dt">No games found</td></tr>`}</tbody></table></div></div>`}
 else if(x==="News"){B.innerHTML=`<div class="ld">Loading news\u2026</div>`;
  try{const j=await J(`https://site.api.espn.com/apis/fantasy/v2/games/fba/news/players?playerId=${C.id}&limit=10`);if(C.n!==me)return;const f=j.feed||j.articles||[];
   B.innerHTML=`<div class="blk"><h4>LATEST</h4><div class="news">${f.map(a=>`<a href="${esc((a.links&&a.links.web&&a.links.web.href)||"#")}" target="_blank" rel="noopener">${esc(a.headline||a.title||"")}<small>${esc((a.story||a.description||"").replace(/<[^>]+>/g,"").slice(0,180))}</small></a>`).join("")||"No news."}</div></div>`}
  catch(e){B.innerHTML=`<div class="ld">Couldn't load news.</div>`}}}

/* ---------- hook ---------- */
function hook(){const H=window.HDLAB;if(!H||H.__espx)return !!(H&&H.__espx);const prev=H.after;H.after=function(el,cur){try{prev&&prev.call(H,el,cur)}catch(e){}try{mount(el,cur)}catch(e){console.warn("espx",e)}};H.__espx=1;bindOnce();
 try{const v=[...document.querySelectorAll("#views .view")].pop(),T=window.HDX&&HDX.TAB;if(v&&(T==="team"||T==="waivers"))mount(v,T)}catch(e){}return true}
window.ESPX={on:()=>{try{sessionStorage.removeItem("espx_off")}catch(e){}try{HDX.go(HDX.TAB)}catch(e){}},open:openCard};
if(!hook()){let n=0;const iv=setInterval(()=>{if(hook()||++n>100)clearInterval(iv)},100)}
setInterval(()=>{if(curEl&&curEl.isConnected&&document.visibilityState==="visible"&&!document.querySelector("#espsheet.on"))load(true).then(()=>paint(true))},90e3);
})();
