<script>
{
const TZ='Australia/Adelaide';
const HOME={lat:-34.93,lon:138.60};
const Chance=Object.freeze({UNKNOWN:'UNKNOWN',NO:'NO',SLIM:'SLIM',MAYBE:'MAYBE',GOOD:'GOOD',ON:'ON'});
const Now=Object.freeze({UNKNOWN:'UNKNOWN',QUIET:'QUIET',BUILDING:'BUILDING',ON:'ON'});
const View=Object.freeze({TONIGHT:'TONIGHT',PAST:'PAST',DETAILED:'DETAILED'});
const Source=Object.freeze({LIVE:'LIVE',SAVED:'SAVED',FILE:'FILE'});
const FEEDS={
 kpFc:'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json',
 kpNow:'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json',
 mag:'https://services.swpc.noaa.gov/products/solar-wind/mag-2-hour.json',
 plasma:'https://services.swpc.noaa.gov/products/solar-wind/plasma-2-hour.json',
 cloud:'https://api.open-meteo.com/v1/forecast?latitude=-35.2&longitude=138.7&hourly=cloud_cover&forecast_days=4&timeformat=unixtime&timezone=GMT'};
const MAX_AGE={kpFc:36*36e5,kpNow:36e5,mag:36e5,plasma:36e5,cloud:24*36e5};
const L1_KM=1.5e6;
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtT=new Intl.DateTimeFormat('en-AU',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const fmtD=new Intl.DateTimeFormat('en-AU',{timeZone:TZ,weekday:'short'});
const tm=ms=>fmtT.format(new Date(ms)).replace(/\s/g,' ');
const ago=ms=>{const m=Math.round((Date.now()-ms)/6e4);return m<2?'just now':m<90?m+' min ago':Math.round(m/60)+' hours ago'};

/* ---------- info markers ---------- */
const I_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/></svg>';
const open=new Set();
const info=k=>`<button class="i" type="button" data-i="${k}" aria-expanded="${open.has(k)}" aria-controls="more-${k}" aria-label="Why? More detail">${I_SVG}</button>`;
const more=(k,html)=>`<div class="more" id="more-${k}" ${open.has(k)?'':'hidden'}>${html}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.i');if(!b)return;const k=b.dataset.i,box=$('more-'+k);if(!box)return;const on=box.hidden;box.hidden=!on;b.setAttribute('aria-expanded',on);on?open.add(k):open.delete(k)});

/* ---------- time, sun, moon ---------- */
function tzOff(ms){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(ms).map(x=>[x.type,x.value]));return Date.UTC(+p.year,p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(ms/1000)*1000}
function localNoon(ms){const off=tzOff(ms),l=new Date(ms+off);return Date.UTC(l.getUTCFullYear(),l.getUTCMonth(),l.getUTCDate(),12)-off}
function sunAlt(ms,lat,lon){const r=Math.PI/180,d=(ms-946728000000)/864e5,g=(357.529+.98560028*d)*r,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=(23.439-3.6e-7*d)*r,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L)),gmst=(18.697374558+24.06570982441908*d)%24,H=(gmst*15+lon)*r-ra;return Math.asin(Math.sin(lat*r)*Math.sin(dec)+Math.cos(lat*r)*Math.cos(dec)*Math.cos(H))/r}
const isDark=ms=>sunAlt(ms,HOME.lat,HOME.lon)<-12;
function darkWindow(noon){let a=null,b=null;for(let t=noon;t<noon+864e5;t+=5*6e4){if(isDark(t)){if(a===null)a=t;b=t+5*6e4}}return{noon,a,b}}
function nightList(n){let s=localNoon(Date.now()-12*36e5);const first=darkWindow(s);if(first.b!==null&&Date.now()>first.b)s=localNoon(s+36*36e5);const out=[];for(let i=0;i<n;i++)out.push(darkWindow(localNoon(s+i*864e5+6*36e5)));return out}
function moonLit(ms){const P=29.530588853,age=(((ms-947182440000)/864e5)%P+P)%P;return(1-Math.cos(2*Math.PI*age/P))/2}

/* ---------- data ---------- */
const state={};
const keep={get(k){try{return JSON.parse(localStorage.getItem('aurora-simple-'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('aurora-simple-'+k,JSON.stringify(v))}catch(e){}}};
for(const k of Object.keys(FEEDS)){const v=keep.get(k);if(v&&v.t&&Date.now()-v.t<MAX_AGE[k])state[k]={...v,src:Source.SAVED}}
function rows(j){if(Array.isArray(j)&&Array.isArray(j[0])&&typeof j[0][0]==='string'&&isNaN(+j[0][1])){const h=j[0];return j.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))}return Array.isArray(j)?j:[]}
const toMs=t=>{const s=String(t).trim().replace(' ','T');return Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(s)?s:s+'Z')};
const num=x=>{const v=parseFloat(x);return isFinite(v)?v:null};
function kindOf(j){
 if(j&&j.hourly&&Array.isArray(j.hourly.cloud_cover))return'cloud';
 const r=rows(j);if(!r.length||typeof r[0]!=='object')return null;const k=r[0];
 if('bz_gsm' in k)return'mag';
 if('speed' in k&&'density' in k)return'plasma';
 if('estimated_kp' in k||'kp_index' in k)return'kpNow';
 if('kp' in k&&('observed' in k||'noaa_scale' in k))return'kpFc';
 return null}
function parse(kind,j){
 if(kind==='cloud'){const h=j.hourly;return h.time.map((t,i)=>({t:(typeof t==='number'?t*1000:toMs(t)),c:num(h.cloud_cover[i])})).filter(x=>x.c!==null)}
 const r=rows(j);
 if(kind==='kpFc')return r.map(x=>({t:toMs(x.time_tag),k:num(x.kp),obs:String(x.observed||'')})).filter(x=>x.k!==null&&isFinite(x.t));
 if(kind==='kpNow')return r.map(x=>({t:toMs(x.time_tag),k:num(x.estimated_kp??x.kp_index)})).filter(x=>x.k!==null&&isFinite(x.t)).slice(-30);
 if(kind==='mag')return r.map(x=>({t:toMs(x.time_tag),bz:num(x.bz_gsm)})).filter(x=>x.bz!==null&&isFinite(x.t));
 if(kind==='plasma')return r.map(x=>({t:toMs(x.time_tag),v:num(x.speed)})).filter(x=>x.v!==null&&isFinite(x.t));
 return[]}
function ingest(name,j,src=Source.FILE){const kind=kindOf(j);if(!kind)return null;const data=parse(kind,j);if(!data.length)return null;const rec={t:Date.now(),data};keep.set(kind,rec);state[kind]={...rec,src};render();return kind}
window.__auroraIngest=(n,j)=>ingest(n,j,Source.FILE);
let lastTry=null,lastFail=0,loading=false;
async function fetchAll(){
 lastTry=Date.now();lastFail=0;loading=true;render();$('upd').textContent='Checking…';
 await Promise.allSettled(Object.entries(FEEDS).map(async([k,u])=>{try{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();const kind=kindOf(j);if(kind!==k)throw 0;const data=parse(k,j);if(!data.length)throw 0;const rec={t:Date.now(),data};keep.set(k,rec);state[k]={...rec,src:Source.LIVE}}catch(e){lastFail++}}));
 loading=false;render()}

/* ---------- judging ---------- */
function chanceOfKp(k){if(k===null||k===undefined)return Chance.UNKNOWN;if(k>=6.67)return Chance.GOOD;if(k>=5.67)return Chance.MAYBE;if(k>=4.67)return Chance.SLIM;return Chance.NO}
function nightKp(w){const fc=state.kpFc?.data;if(!fc||w.a===null)return null;const bins=fc.filter(x=>x.t<w.b&&x.t+3*36e5>w.a);if(!bins.length)return null;const top=bins.reduce((m,x)=>x.k>m.k?x:m,bins[0]);return{k:top.k,from:Math.max(top.t,w.a),to:Math.min(top.t+3*36e5,w.b),pred:/pred/i.test(top.obs)}}
function nightCloud(w){const c=state.cloud?.data;if(!c||w.a===null)return null;const h=c.filter(x=>x.t>=w.a-18e5&&x.t<=w.b);if(!h.length)return null;return Math.round(h.reduce((s,x)=>s+x.c,0)/h.length)}
function nowState(){
 const kp=state.kpNow?.data,mag=state.mag?.data,pl=state.plasma?.data;
 if(!kp&&!mag)return{s:Now.UNKNOWN};
 const kNow=kp?kp[kp.length-1].k:null;
 const recent=mag?mag.filter(x=>x.t>Date.now()-40*6e4):[];
 const bz=recent.length?recent.reduce((s,x)=>s+x.bz,0)/recent.length:(mag?mag[mag.length-1].bz:null);
 const v=pl?pl[pl.length-1].v:null;
 const out={kNow,bz,v};
 if(kNow!==null&&kNow>=6.67)return{...out,s:isDark(Date.now())?Now.ON:Now.BUILDING,strongDay:!isDark(Date.now())};
 if((bz!==null&&bz<=-10&&(v===null||v>=500))||(kNow!==null&&kNow>=5.67))return{...out,s:Now.BUILDING};
 return{...out,s:Now.QUIET}}

const WORDS={
 [Chance.GOOD]:['Good chance tonight','Good chance'],
 [Chance.MAYBE]:['Worth a look tonight','Maybe'],
 [Chance.SLIM]:['Small chance tonight','Small chance'],
 [Chance.NO]:['Not tonight','Quiet'],
 [Chance.UNKNOWN]:['Can’t check right now','Not known'],
 [Chance.ON]:['It’s happening now','Now']};
const KP_TABLE='<table><thead><tr><th>Storm level (Kp)</th><th>From Adelaide</th></tr></thead><tbody><tr><td>0 to 4</td><td>Nothing to see</td></tr><tr><td>5</td><td>Very unlikely, even on camera</td></tr><tr><td>6</td><td>Maybe a faint glow on a phone photo from a dark spot</td></tr><tr><td>7</td><td>Often visible to the eye, low in the south</td></tr><tr><td>8 to 9</td><td>Bright, can be seen even near town</td></tr></tbody></table>';

function render(){
 const nights=nightList(3),ns=nowState();
 const t0=nights[0],nk0=nightKp(t0);
 let c=nk0?chanceOfKp(nk0.k):Chance.UNKNOWN;
 const live=ns.s===Now.ON;if(live)c=Chance.ON;
 const hero=$('hero');hero.className='hero t-'+c;
 $('h-word').textContent=WORDS[c][0];$('h-i').innerHTML=info('hero');
 const when=nk0?`${tm(nk0.from)} and ${tm(nk0.to)}`:'';
 const SAY={
  [Chance.ON]:'Go somewhere dark, face south and look low on the sky. Take a photo with your phone too, it often shows more than your eyes.',
  [Chance.GOOD]:`A strong storm is forecast while it’s dark. Best between ${when}. Go somewhere dark and look south.`,
  [Chance.MAYBE]:`A storm is forecast, but it may be faint. Your best bet is a phone photo looking south from a dark spot, between ${when}.`,
  [Chance.SLIM]:'Some activity is forecast, but probably not enough to see from here.',
  [Chance.NO]:'The forecast is quiet. There won’t be anything to see from here.',
  [Chance.UNKNOWN]:'The forecast didn’t load. Try again a bit later.'};
 $('h-say').textContent=SAY[c];
 if(c===Chance.UNKNOWN&&loading){$('h-word').textContent='Checking the forecast…';$('h-say').textContent='This takes a few seconds.';$('h-i').innerHTML=''}
 let why;
 if(c===Chance.UNKNOWN)why=`<p>This page gets its forecast from the US space weather forecasters (NOAA). It couldn’t reach them just now.</p><p>If this keeps happening, the page may be open inside the Claude app, which blocks it from reaching other websites. It works when opened from its own web address.</p>`;
 else if(c===Chance.ON)why=`<p>Space weather satellites show a strong storm happening right now (storm level Kp ${ns.kNow.toFixed(1)} on a 0 to 9 scale), and it’s dark here.</p><p>Storms like this can fade within an hour, so it’s worth going now rather than later.</p>${KP_TABLE}`;
 else why=`<p>This comes from the US space weather forecasters’ 3-day outlook (NOAA). They rate how strong a storm will be on a 0 to 9 scale called Kp. The highest they forecast while it’s dark here tonight is <b>Kp ${nk0.k.toFixed(1)}</b>.</p>${KP_TABLE}<p>Forecasts a day or more ahead are rough. The arrival time of a solar storm can be out by about half a day, and whether it’s strong enough is only known 15 to 60 minutes before it reaches us, when it passes a satellite between us and the Sun.</p><p class="small mute">Kp levels for Adelaide follow the Bureau of Meteorology’s aurora guide. ${state.kpFc?.src===Source.LIVE?'Forecast checked '+ago(state.kpFc.t)+'.':state.kpFc?'Forecast saved '+ago(state.kpFc.t)+'.':''}</p>`;
 $('h-more').innerHTML=(c===Chance.UNKNOWN&&loading)?'':more('hero',why);

 const facts=[];
 if(t0.a!==null)facts.push(['When',`Dark from ${tm(t0.a)} to ${tm(t0.b)}`,'dark','<p>The sky has to be properly dark to see the lights, which is once the Sun is well below the horizon (more than 12° down). Your phone works this out itself, so it’s always right even when the forecast won’t load.</p>']);
 const cl=nightCloud(t0);
 facts.push(['Clouds',cl===null?'Not known':cl<30?'Mostly clear':cl<70?'Some cloud':'Cloudy, which may block the view','cloud',cl===null?'<p>The weather forecast didn’t load.</p>':`<p>On average <b>${cl}%</b> of the sky is forecast to be covered by cloud over the hills south of Adelaide during tonight’s dark hours.</p><p class="small mute">From the Open-Meteo weather forecast.</p>`]);
 const lit=moonLit((t0.a??Date.now())+3*36e5);
 facts.push(['Moon',lit>0.6?'Bright, so faint lights are harder to see':lit<0.3?'Dim, good for viewing':'Half lit','moon',`<p>The Moon is about <b>${Math.round(lit*100)}%</b> lit tonight. Moonlight washes out a faint aurora the same way city lights do.</p>`]);
 const NOW_TXT={[Now.ON]:'Strong, look now',[Now.BUILDING]:ns.strongDay?'Strong, but it’s still light':'Stirring, worth keeping an eye on',[Now.QUIET]:'Quiet',[Now.UNKNOWN]:'Not known'};
 const mins=ns.v?Math.round(L1_KM/ns.v/60):null;
 facts.push(['Right now',NOW_TXT[ns.s],'now',ns.s===Now.UNKNOWN?'<p>The live satellite readings didn’t load.</p>':`<p>Satellites about 1.5 million km away, towards the Sun, measure the solar wind before it reaches us. Storms build when it’s fast and its magnetic field points south.</p><table><tbody>${ns.v!==null?`<tr><td>Speed</td><td>${Math.round(ns.v)} km/s</td></tr>`:''}${ns.bz!=null?`<tr><td>Field direction (Bz)</td><td>${ns.bz.toFixed(1)} nT ${ns.bz<=-10?'(south, storm-driving)':ns.bz<0?'(slightly south)':'(north, calm)'}</td></tr>`:''}${ns.kNow!=null?`<tr><td>Storm level now</td><td>Kp ${ns.kNow.toFixed(1)}</td></tr>`:''}</tbody></table>${mins?`<p>At this speed, what the satellites see now reaches Earth in about <b>${mins} minutes</b>.</p>`:''}`]);
 $('facts').innerHTML=facts.map(([k,v,id,m])=>`<li><span class="k">${k}</span><span>${esc(v)} ${info(id)}${more(id,m)}</span></li>`).join('');

 $('nights').innerHTML=nights.map((w,i)=>{const nk=nightKp(w);const ch=nk?chanceOfKp(nk.k):Chance.UNKNOWN;return`<div class="night t-${ch}"><div class="d">${i===0?'Tonight':esc(fmtD.format(new Date(w.noon)))+' night'}</div><div class="w">${ch===Chance.UNKNOWN&&loading?'Checking…':WORDS[ch][1]}</div><span class="dot" aria-hidden="true"></span></div>`}).join('');

 $('w-i').innerHTML=info('where');
 $('w-more').innerHTML=more('where','<p>Driving south hardly brings you closer to the lights. What matters is getting away from city lights to a place with a clear, low view to the south.</p><p>Face south, a little to the right of due south. The lights usually show as a glow or tall stripes low on the horizon. To the eye they can look grey or pale; a phone photo often shows green and pink.</p><p>A firm “it’s on” only comes 15 to 60 minutes ahead, so the nearer spots are the ones you can reach in time.</p>');
 const SPOTS=[
  ['Your own backyard','Fine for a big storm if you can get away from streetlights',null],
  ['Kuitpo Forest','About 45 minutes from Adelaide. Closed on total fire ban days.','Kuitpo Forest, South Australia'],
  ['Victor Harbor','About an hour. Open sea to the south.','Victor Harbor, South Australia']];
 $('spots').innerHTML=SPOTS.map(([n,d,q])=>`<div class="spot"><div><b>${esc(n)}</b><div class="small mute">${esc(d)}</div></div>${q?`<a class="btn" href="https://maps.apple.com/?daddr=${encodeURIComponent(q)}&dirflg=d" target="_blank" rel="noopener">Directions</a>`:''}</div>`).join('');

 const srcs=Object.values(state).map(s=>s.src);
 let u;
 if(srcs.includes(Source.LIVE))u='Checked '+ago(Math.max(...Object.values(state).filter(s=>s.src===Source.LIVE).map(s=>s.t)))+'.';
 else if(srcs.includes(Source.FILE))u='Using files loaded by hand.';
 else if(srcs.length)u='Couldn’t reach the forecast, so this uses the one saved '+ago(Math.max(...Object.values(state).map(s=>s.t)))+'.';
 else u=lastTry?'Couldn’t reach the forecast.':'Not checked yet.';
 $('upd').textContent=u;
 $('home-i').innerHTML=info('home');
 $('home-more').innerHTML=more('home','<p><b>Keep it on your Home Screen:</b> in Safari, tap the Share button, then “Add to Home Screen”. It then opens like an app.</p><p>The page checks the forecast when you open it and every 15 minutes while it stays open. It can’t send alerts by itself yet.</p>');
}

/* ---------- views ---------- */
const OLD=['storms','prior','where'];
function viewFromHash(){const h=location.hash.slice(1);return h==='past'?View.PAST:OLD.includes(h)?View.DETAILED:View.TONIGHT}
function applyView(v){const inDetail=v!==View.TONIGHT;$('simple').hidden=inDetail;$('detail').hidden=!inDetail;document.body.classList.toggle('detail',v===View.DETAILED);document.body.classList.toggle('past',v===View.PAST);$('back-row').hidden=v!==View.DETAILED;for(const b of document.querySelectorAll('.tabs [role=tab]'))b.setAttribute('aria-selected',String(b.dataset.v===v))}
function setView(v){const h=location.hash.slice(1);const want=v===View.PAST?'past':v===View.DETAILED?(OLD.includes(h)?h:'prior'):'';if(h!==want){if(want)location.hash=want;else history.replaceState(null,'',location.pathname+location.search)}applyView(v);scrollTo(0,0)}
addEventListener('hashchange',()=>applyView(viewFromHash()));
for(const b of document.querySelectorAll('.tabs [role=tab]'))b.addEventListener('click',()=>setView(b.dataset.v));
$('to-detail').addEventListener('click',()=>setView(View.DETAILED));
$('to-simple').addEventListener('click',()=>setView(View.TONIGHT));
$('refresh').addEventListener('click',fetchAll);
applyView(viewFromHash());
render();fetchAll();
setInterval(fetchAll,15*6e4);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-(lastTry||0)>5*6e4)fetchAll()});
setInterval(render,6e4);
}
</script>
