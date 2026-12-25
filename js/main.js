// The controls and the results.
import {OPT,WS,BASE,EFF,WALLS,PRE,NAME,calc,upgrades} from './heat.js';
import {parsePostcode,elsewhere,nearby} from './age.js';
import {readEPC} from './epc.js';
import {draw} from './room.js';
import {initAbbrTips} from './abbr-tips.js';

const $=i=>document.getElementById(i),K=3.412,FT=3.28084,LEN=['L','W','H'];
let S={...BASE};
const n0=x=>Math.round(x).toLocaleString('en-GB'),btu=w=>(Math.round(w*K/10)*10).toLocaleString('en-GB');
const bars=(a,max,tot)=>a.map(([n,w])=>`<div class="b"><b>${n}</b><span>${btu(w)} BTU/h, ${n0(100*w/tot)}%</span><i data-pc="${Math.max(0,100*w/max)}"></i></div>`).join('');
function render(){
 const s=S,r=calc(s),t=r.total,lo=calc(s,.8,.6).total,hi=calc(s,1.2,1.4).total;
 $('big').innerHTML=btu(t)+'<small>BTU/h</small>';
 $('sub').textContent=`${n0(t)} watts to hold ${s.Ti}°C when it’s ${s.To}°C outside`;
 $('range').textContent=r.over?'The windows and doors are bigger than the outside walls, so they’ve been limited to fit. Check their size, or which walls are outside.':t?`Likely between ${btu(lo)} and ${btu(hi)} BTU/h, as walls and draughts vary.`:'No heating needed: it’s as warm outside as in.';
 $('dock').textContent=`${btu(t)} BTU/h · ${n0(t)} W`;
 const p=Object.entries(r.p).filter(x=>x[1]>.5).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[NAME[k],v]);
 $('loss').innerHTML=bars(p,p[0]?.[1]||1,t||1)||'<p>Nothing to show.</p>';
 const u=t?upgrades(s,t):[];$('save').innerHTML=bars(u,p[0]?.[1]||1,t||1)||'<p>Nothing to show.</p>';
 const kwh=t/1000/EFF[s.src],per=kwh*s.price/100,mean=s.flow-5-s.Ti,f=mean>0?(mean/50)**1.3:0,up=12*r.A*s.drop/s.warm;
 $('cost').innerHTML=[
  ['£'+(per*s.hrs).toFixed(2)+' a day',`On a day this cold, for ${s.hrs} hours at ${s.price}p per kWh. That’s ${(per*100).toFixed(0)}p an hour.`],
  [f?btu(t/f)+' BTU/h':'Not possible',f?`Radiator size to look for in a shop. Labels assume water 50°C hotter than the room; yours averages ${n0(mean)}°C hotter.`:'The water is no warmer than the room.'],
  [btu(t+up)+' BTU/h',`Heater output to also warm the room by ${s.drop}°C in ${s.warm} hours. That’s ${btu(up)} on top of holding steady.`]
 ].map(([a,b])=>`<div><strong>${a}</strong>${b}</div>`).join('');
 draw($('pic'),s,r);
 // The security policy forbids style attributes in HTML, so widths are set from here.
 document.querySelectorAll('[data-pc]').forEach(e=>e.style.width=e.dataset.pc+'%');
 try{localStorage.setItem('room-heat',JSON.stringify(S))}catch{}
}
const show=()=>{ // write the state into the controls
 for(const k in BASE){const e=$(k);if(!e)continue;e.removeAttribute('aria-invalid');
  if(e.type==='checkbox')e.checked=S[k];
  else e.value=S.ft&&LEN.includes(k)?+(S[k]*FT).toFixed(2):S.ft&&k==='Aw'?+(S[k]*FT*FT).toFixed(1):S[k]}
 document.querySelectorAll('[data-u]').forEach(e=>e.textContent=`(${S.ft?e.dataset.u.replace('m','ft'):e.dataset.u})`);
 $('units').setAttribute('aria-pressed',S.ft);
};
const LIM={L:[1,30],W:[1,30],H:[1.5,8],Ti:[5,30],To:[-30,30],Aw:[0,100],Uw:[.05,5],price:[0,500],hrs:[0,24],drop:[0,20],warm:[.25,24]};
function change(e){
 const k=e.target.id;if(!(k in BASE))return;
 let v=e.target.type==='checkbox'?e.target.checked:e.target.value;
 if(LIM[k]&&!(k==='Uw'&&v==='')){v=v===''?NaN:+v;if(S.ft)v/=LEN.includes(k)?FT:k==='Aw'?FT*FT:1;
  const bad=!(v>=LIM[k][0]&&v<=LIM[k][1]);e.target.setAttribute('aria-invalid',bad);if(bad)return}
 S[k]=v;
 if(k==='city'&&v!==''){S.To=+v;$('To').value=S.To;$('To').removeAttribute('aria-invalid')}
 if(k==='To'){S.city='';$('city').value=''}
 if(k==='src'){S.price=v==='gas'?10.96:32.69;$('price').value=S.price;$('price').removeAttribute('aria-invalid')}
 render();
}
// set up
for(const k in OPT)$(k).innerHTML=OPT[k].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
document.querySelectorAll('.ws').forEach(e=>e.innerHTML=WS.map(([v,t])=>`<option value="${v}">${t}</option>`).join(''));
$('presets').innerHTML=Object.keys(PRE).map(k=>`<button data-p="${k}">${k}</button>`).join('');
$('presets').onclick=e=>{const k=e.target.dataset.p;if(k){const{city,To,ft,src,price,hrs,flow}=S;S={...BASE,city,To,ft,src,price,hrs,flow,...PRE[k]};show();render()}};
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
if(kept)for(const k in BASE)if(typeof kept[k]===typeof BASE[k]||k==='Uw')S[k]=kept[k];
show();render();initAbbrTips();
