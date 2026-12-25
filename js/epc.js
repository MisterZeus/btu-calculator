// Reads the descriptions in a pasted energy certificate. No DOM.
// s is the current state; returns what to change (o) and what was read (said).
import {OPT} from './heat.js';

export function readEPC(txt,s){
 const o={},said=[];
 for(const l of txt.toLowerCase().split(/\n|;/)){
  const tr=l.match(/thermal transmittance\s*(\d*\.?\d+)/),mm=l.match(/(\d+)\s*\+?\s*mm/);
  if(!o.wall&&!o.Uw){
   const w=/cavity/.test(l)?(/filled/.test(l)&&!/unfilled/.test(l)||/insulated/.test(l)&&+s.age<5||/(external|internal) insulation/.test(l)?'filled':'cavity')
    :/solid brick|sandstone|limestone|granite|whinstone/.test(l)?(/(external|internal) insulation|, insulated/.test(l)?'lined':/brick/.test(l)?'solid':/granite|whin/.test(l)?'granite':'sand'):/\bcob\b/.test(l)?'cob':/timber frame/.test(l)?'timber':0;
   if(w){o.wall=w;o.Uw='';said.push('walls: '+OPT.wall.find(x=>x[0]===w)[1].toLowerCase())}
   else if(tr&&/wall/.test(l)){o.Uw=+tr[1];said.push('wall U-value: '+tr[1])}
  }
  if(!o.r&&/pitched|loft|flat, |roof room/.test(l)&&!/wall|floor/.test(l)){
   o.r=1;const lofts=[[0,'2.3'],[50,'0.68'],[100,'0.4'],[150,'0.3'],[200,'0.21'],[270,'0.16'],[300,'0.14']];
   const v=/flat, |roof room|rafters/.test(l)?(/no insulation|limited/.test(l)?'2.30':'0.35'):mm?lofts.filter(x=>x[0]<=+mm[1]).pop()[1]:/no insulation/.test(l)?'2.3':0;
   if(s.ceil==='0')said.push('roof: found, but not used because the ceiling is set to a heated room above');
   else if(v){o.ceil=v;said.push('roof: '+OPT.ceil.find(x=>x[0]===v)[1].toLowerCase())}
  }
  if(!o.f&&/suspended|solid, /.test(l)&&!/wall|brick/.test(l)){
   o.f=1;const v=(/suspended/.test(l)?'susp':'solid')+(/no insulation|limited/.test(l)?'':/insulated/.test(l)?'I':'');
   if(s.floor==='heated'||s.floor==='over')said.push('floor: found, but not used because this isn’t set as a ground-floor room');
   else{o.floor=v;said.push('floor: '+OPT.floor.find(x=>x[0]===v)[1].toLowerCase())}
  }
  if(!o.glass){
   const old=+s.age<9,g=/single glaz/.test(l)?'4.8':/secondary glaz/.test(l)?'2.9':/triple glaz/.test(l)?(old?'2.1':'1.4'):/double glaz|high performance glaz/.test(l)?(s.glass==='2'||s.glass==='1.4'?s.glass:old?'2.8':'2'):0;
   if(g){o.glass=g;said.push('windows: '+OPT.glass.find(x=>x[0]===g)[1].toLowerCase()+(/partial|some|mostly/.test(l)?' (your home has a mix, so check this room)':''))}
  }
 }
 delete o.r;delete o.f;return{o,said};
}
