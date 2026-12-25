// The controls and the results.
import {OPT,CITIES,WS,BASE,EFF,WALLS,PRE,NAME,calc,upgrades} from './heat.js';
import {parsePostcode,elsewhere,nearby} from './age.js';
import {readEPC} from './epc.js';
import {cool,coolUpgrades,COOLNAME,FACES,SHADES,EER,facing,turnFor} from './cool.js';
import {year,MONTHS} from './year.js';
import {draw} from './room.js';
import {roomOnly,upToDate,loadRooms,saveRooms} from './rooms.js';
import {initAbbrTips} from './abbr-tips.js';

const $=i=>document.getElementById(i),K=3.412,FT=3.28084,LEN=['L','W','H'],AREA=['gA','gB','gC','gD'];
let S={...BASE},rooms=loadRooms();
Object.assign(OPT,{shade:SHADES,ac:[['split','Fixed split unit'],['hose','Portable with one hose']]});
const n0=x=>Math.round(x).toLocaleString('en-GB'),btu=w=>(Math.round(w*K/10)*10).toLocaleString('en-GB');
const rows=(a,max,say)=>a.map(([n,w])=>`<div class="b"><b>${n}</b><span>${say(w)}</span><i data-pc="${Math.max(0,100*w/max)}"></i></div>`).join('');
const bars=(a,max,tot)=>rows(a,max,w=>`${btu(w)} BTU/h, ${n0(100*w/tot)}%`);
const time=h=>{const m=Math.round(h*2)*30,c=Math.floor(m/60);return`${c%12||12}${m%60?':30':''}${c<12?'am':'pm'}`};
function render(){
 document.body.dataset.mode=S.mode;
 document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 // A window row for each outside wall. Turning one wall turns them all.
 const face=facing(S);let any=false;
 for(const w of WALLS){const out=S['w'+w]==='out';$('win'+w).hidden=!out;any||=out;$('f'+w).value=face[w]}
 $('noWin').hidden=any;
 (S.mode==='cool'?renderCool:renderHeat)();
 // The security policy forbids style attributes in HTML, so widths are set from here.
 document.querySelectorAll('[data-pc]').forEach(e=>e.style.width=e.dataset.pc+'%');
 renderRooms();
 try{localStorage.setItem('room-heat',JSON.stringify(S))}catch{}
}
const boxes=a=>a.map(([a,b])=>`<div><strong>${a}</strong>${b}</div>`).join('');
const TOOBIG='The windows and doors don’t fit in the outside walls, so they’ve been made smaller. Check their size, or which walls are outside.';
function results(t,p,u){
 $('big').innerHTML=btu(t)+'<small>BTU/h</small>';$('dock').textContent=`${S.mode==='cool'?'Cooling':'Heating'}: ${btu(t)} BTU/h · ${n0(t)} W`;
 $('loss').innerHTML=bars(p,p[0]?.[1]||1,t||1)||'<p>Nothing to show.</p>';
 $('save').innerHTML=bars(u,p[0]?.[1]||1,t||1)||'<p>Nothing to show.</p>';
}
const parts=(p,names)=>Object.entries(p).filter(x=>x[1]>.5).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[names[k],v]);
function renderCool(){
 const s=S,r=cool(s),t=r.total,lo=cool(s,.8,.6,.7).total,hi=cool(s,1.2,1.4,1.2).total,hose=s.ac==='hose',size=hose?t+r.hose:t;
 results(t,parts(r.p,COOLNAME),coolUpgrades(s,t));
 $('sub').textContent=`${n0(t)} watts to hold ${s.Tc}°C on a sunny ${s.Th}°C day, at its worst around ${time(r.clock)}`;
 $('range').textContent=r.over?TOOBIG:`Likely between ${btu(lo)} and ${btu(hi)} BTU/h, as sun, walls and draughts vary.`;
 $('cost').innerHTML=boxes([
  [btu(t)+' BTU/h','Size of a fixed split unit to look for. Its fan stays outside, so it doesn’t pull hot air in.'],
  [btu(t+r.hose)+' BTU/h',`Size of a one-hose portable for the same job. It blows about 450 m³ of air an hour outside, and hot air comes in to replace it: ${btu(r.hose)} extra.`],
  [`${n0(size/1000/EER[s.ac]*s.pe)}p an hour`,`At the hottest time of day, with ${hose?'the portable':'the split unit'} at ${s.pe}p per kWh. Most hours cost less.`]]);
 draw($('pic'),s,r);
}
function renderRooms(){
 const c=S.mode==='cool',w=rooms.map(r=>{const s={...S,...r.room};return(c?cool(s):calc(s)).total}),sum=w.reduce((a,b)=>a+b,0);
 $('rooms').replaceChildren(...rooms.map((r,i)=>{
  const li=document.createElement('li'),b=document.createElement('b'),v=document.createElement('span');b.textContent=r.name;v.textContent=`${btu(w[i])} BTU/h`;li.append(b,v);
  for(const[t,k]of[['Open','open'],['Remove','drop']]){const x=document.createElement('button');x.type='button';x.textContent=t;x.dataset[k]=i;x.setAttribute('aria-label',`${t} ${r.name}`);li.append(x)}
  return li}));
 $('roomSum').textContent=!rooms.length?'':c?`Together: up to ${btu(sum)} BTU/h (${(sum/1000).toFixed(1)} kW). Rooms facing different ways peak at different times, so the real total is usually lower.`:`Together: ${btu(sum)} BTU/h, or ${(sum/1000).toFixed(1)} kW, at ${S.To}°C outside. Heating them all costs about £${n0(rooms.reduce((t,r)=>t+year({...S,...r.room}).cost,0))} a year.`;
}
function renderHeat(){
 const s=S,r=calc(s),t=r.total,lo=calc(s,.8,.6).total,hi=calc(s,1.2,1.4).total;
 results(t,parts(r.p,NAME),t?upgrades(s):[]);
 $('sub').textContent=`${n0(t)} watts to hold ${s.Ti}°C when it’s ${s.To}°C outside`;
 $('range').textContent=r.over?TOOBIG:t?`Likely between ${btu(lo)} and ${btu(hi)} BTU/h, as walls and draughts vary.`:'No heating needed: it’s as warm outside as in.';
 const kwh=t/1000/EFF[s.src],per=kwh*s.price/100,mean=s.flow-5-s.Ti,f=mean>0?(mean/50)**1.3:0,up=12*r.area.floor*s.drop/s.warm;
 $('cost').innerHTML=boxes([
  ['£'+(per*s.hrs).toFixed(2)+' a day',`On a day this cold, for ${s.hrs} hours at ${s.price}p per kWh. That’s ${(per*100).toFixed(0)}p an hour.`],
  [f?btu(t/f)+' BTU/h':'Not possible',f?`Radiator size to look for in a shop. Labels assume water 50°C hotter than the room; yours averages ${n0(mean)}°C hotter.`:'The water is no warmer than the room.'],
  [btu(t+up)+' BTU/h',`Heater output to also warm the room by ${s.drop}°C in ${s.warm} hours. That’s ${btu(up)} on top of holding steady.`]
]);
 renderYear(s);
 draw($('pic'),s,r);
}
function renderYear(s){
 const y=year(s),lo=year(s,.8,.6),hi=year(s,1.2,1.4),pound=x=>'£'+n0(x),most=Math.max(...y.months)||1;
 $('yearCost').textContent=pound(y.cost)+' a year';
 $('yearSub').textContent=`${n0(y.kwh)} kWh, to keep this room at ${s.Ti}°C for ${s.hrs} hours a day in ${s.place?`an ordinary year in ${s.place}`:'an average UK year'}. Likely between ${pound(lo.cost)} and ${pound(hi.cost)}.`;
 $('months').innerHTML=rows([9,10,11,0,1,2,3,4].map(i=>[MONTHS[i],y.months[i]]),most,q=>pound(q*s.price/100));
 const u=y.cost?upgrades(s,x=>year(x).cost).filter(x=>x[1]>=1).slice(0,6):[];
 $('yearSave').innerHTML=rows(u,u[0]?.[1]||1,x=>pound(x)+' a year')||'<p>Nothing would save as much as £1 a year.</p>';
}
const show=()=>{ // write the state into the controls
 for(const k in BASE){const e=$(k);if(!e)continue;e.removeAttribute('aria-invalid');
  if(e.type==='checkbox')e.checked=S[k];
  else e.value=S.ft&&LEN.includes(k)?+(S[k]*FT).toFixed(2):S.ft&&AREA.includes(k)?+(S[k]*FT*FT).toFixed(1):S[k]}
 document.querySelectorAll('[data-u]').forEach(e=>e.textContent=`(${S.ft?e.dataset.u.replace('m','ft'):e.dataset.u})`);
 $('units').setAttribute('aria-pressed',S.ft);
};
const LIM={Tc:[16,30],Th:[20,45],people:[0,30],kit:[0,10000],pe:[0,500],L:[1,30],W:[1,30],H:[1.5,8],Ti:[5,30],To:[-30,30],gA:[0,100],gB:[0,100],gC:[0,100],gD:[0,100],Uw:[.05,5],price:[0,500],hrs:[0,24],drop:[0,20],warm:[.25,24]};
function change(e){
 const k=e.target.id;if(/^f[A-D]$/.test(k)){S.turn=turnFor(k[1],e.target.value);return render()}
 if(!(k in BASE))return;
 let v=e.target.type==='checkbox'?e.target.checked:e.target.value;
 if(LIM[k]&&!(k==='Uw'&&v==='')){v=v===''?NaN:+v;if(S.ft)v/=LEN.includes(k)?FT:AREA.includes(k)?FT*FT:1;
  const bad=!(v>=LIM[k][0]&&v<=LIM[k][1]);e.target.setAttribute('aria-invalid',bad);if(bad)return}
 S[k]=v;
 if(k==='city'&&v){S.place=v;S.To=CITIES[v][0];$('To').value=S.To;$('To').removeAttribute('aria-invalid')}
 if(k==='To'){S.city='';$('city').value=''}
 if(k==='src'){S.price=v==='gas'?10.96:32.69;$('price').value=S.price;$('price').removeAttribute('aria-invalid')}
 render();
}
// Only settings this version knows, of the right kind, are taken from storage
function fit(o){o=upToDate(o);const r={};for(const k in BASE)if(typeof o[k]===typeof BASE[k]||k==='Uw'&&typeof o[k]==='number')r[k]=o[k];if(r.city&&!CITIES[r.city])r.city='';return r}
// set up
for(const k in OPT)$(k).innerHTML=OPT[k].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
for(const w of WALLS)$('f'+w).innerHTML=FACES.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
document.querySelectorAll('.ws').forEach(e=>e.innerHTML=WS.map(([v,t])=>`<option value="${v}">${t}</option>`).join(''));
$('presets').innerHTML=Object.keys(PRE).map(k=>`<button data-p="${k}">${k}</button>`).join('');
$('presets').onclick=e=>{const k=e.target.dataset.p;if(k){S={...S,...roomOnly({...BASE,...PRE[k]})};show();render()}};
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{S.mode=b.dataset.m;render()});
$('roomForm').onsubmit=e=>{
 e.preventDefault();const name=$('roomName').value.trim();if(!name)return $('roomSaid').textContent='Give the room a name first.';
 const at=rooms.findIndex(r=>r.name.toLowerCase()===name.toLowerCase()),room={name,room:roomOnly(S)};
 if(at<0)rooms.push(room);else rooms[at]=room;
 $('roomSaid').textContent=saveRooms(rooms)?(at<0?`Added ${name}.`:`Updated ${name}.`):'This browser won’t store rooms, so they’ll go when you close the page.';
 renderRooms();
};
$('rooms').onclick=e=>{
 const{open,drop}=e.target.dataset;
 if(drop){const[r]=rooms.splice(+drop,1);saveRooms(rooms);$('roomSaid').textContent=`Removed ${r.name}.`;renderRooms()}
 if(open){const r=rooms[+open];S={...S,...fit(r.room)};$('roomName').value=r.name;show();render();$('top').scrollIntoView()}
};
$('units').onclick=()=>{S.ft=!S.ft;show();render()};
$('pic').onclick=e=>{const w=e.target.dataset.w;if(w){const i=WS.findIndex(x=>x[0]===S['w'+w]);S['w'+w]=WS[(i+1)%3][0];show();render()}};
$('read').onclick=()=>{const{o,said}=readEPC($('epc').value,S);S={...S,...o};show();render();
 $('epcOut').textContent=said.length?'Read '+said.join('; ')+'. Set the building age yourself, as certificates don’t show it.':'No wall, roof, floor or window descriptions found in that text.'};
$('pcForm').onsubmit=async e=>{
 e.preventDefault();
 const say=t=>$('pcOut').textContent=t,pc=parsePostcode($('pc').value);
 if(!pc)return say('Enter a full postcode, such as M20 2AB.');
 const far=elsewhere(pc.out);if(far)return say(`There are no building ages for ${far}: the records cover England and Wales.`);
 say('Looking…');let list;
 try{const r=await fetch(`data/ages/${pc.out}.json`);if(!r.ok&&r.status!==404)throw 0;list=r.ok?nearby(await r.json(),pc.inn):null}
 catch{return say('The building ages couldn’t be loaded. Check your connection and try again.')}
 if(!list)return say('That postcode isn’t in the records for England and Wales. Check it, or choose the age yourself.');
 if(!list.length)return say('The records don’t say when homes near there were built.');
 $('pcOut').innerHTML=`<p>${list[0].share<.5?'Homes near there are a mix of ages. ':''}Pick the one that looks right for yours:</p>`+
  list.map(x=>`<button type="button" data-age="${x.age}">${x.name[0].toUpperCase()+x.name.slice(1)}, ${n0(100*x.share)}% of homes</button>`).join('');
};
$('pcOut').onclick=e=>{const a=e.target.dataset.age;if(!a)return;S.age=a;S.wall='auto';show();render();
 $('pcOut').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===e.target))};
addEventListener('input',change);
let kept;try{kept=JSON.parse(localStorage.getItem('room-heat'))}catch{}
if(kept)Object.assign(S,{place:CITIES[kept.city]?kept.city:''},fit(kept));
rooms=rooms.map(r=>({name:r.name,room:roomOnly({...BASE,...fit(r.room)})}));
show();render();initAbbrTips();
