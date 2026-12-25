// The cooling sums, for a clear day in late July. No DOM. Everything is metric, and in watts.
// Works through the day half an hour at a time and keeps the worst moment.
import {WALLS,calc} from './heat.js';

export const FACES=[['0','North'],['45','North-east'],['90','East'],['135','South-east'],['180','South'],['225','South-west'],['270','West'],['315','North-west']];
export const SHADES=[['1','Nothing'],['0.85','Dark curtains or roller blind'],['0.6','Light curtains or roller blind'],['0.7','Light slatted blind'],['0.24','Closed white shutters outside']]; // SAP table P3
export const EER={split:3.5,hose:2.5};           // cooling out for each unit of electricity in: typical
export const HOSE=450;                           // m³ an hour a single-hose portable blows outside
const GAIN={'4.8':.85,'2.9':.85,'2.8':.76,'2':.72,'1.4':.72,'2.1':.68,'0.8':.57}; // sun let in by each glazing
const LAT={'-1.5':54.6,'-3.2':52.5,'-1.50':51.5,'-3.20':55.9,'-3.5':55.9,'-1.9':53.8,'-1.7':51.5,'-2.7':53.5,'-2':55,'-3.1':52.6,'-2.4':53,'-0.2':50.4,'-3.4':50.9,'-2.9':51.6};
const RAD=Math.PI/180,DECL=20.6*RAD,A=1093,B=.186,C=.138; // ASHRAE clear sky, 21 July

// Sunshine in W/m² at an hour by the sun, on a wall facing `face` degrees from north, or flat if it's null
export function sun(hour,lat,face){
 const h=(hour-12)*15*RAD,l=lat*RAD,up=Math.cos(l)*Math.cos(DECL)*Math.cos(h)+Math.sin(l)*Math.sin(DECL);
 if(up<=.01)return 0;
 const beam=A*Math.exp(-B/up),sky=C*beam;
 if(face===null)return beam*up+sky;
 const east=-Math.cos(DECL)*Math.sin(h),north=Math.cos(l)*Math.sin(DECL)-Math.sin(l)*Math.cos(DECL)*Math.cos(h);
 return beam*Math.max(0,east*Math.sin(face*RAD)+north*Math.cos(face*RAD))+sky/2+.1*(beam*up+sky);
}
// Walls and furniture soak up sunshine and pass it on later, so use the last three hours' average
const soaked=(hour,lat,face)=>{let t=0;for(let i=0;i<6;i++)t+=sun(hour-i/2,lat,face);return t/6};
// Coolest near 2am and hottest near 2pm by the sun, with a 10°C swing
const outside=(hour,top)=>top-5*(1-Math.cos((hour-14)*15*RAD));
const moisture=t=>.5*.622*6.112*Math.exp(17.62*t/(243.12+t))/1013.25*1000; // g/kg at half humidity

// Which way each wall faces. Going clockwise from above, the walls run A, D, C, B.
export function facing(s){
 const turn=['A','D','C','B'],first=turn.indexOf(WALLS.find(w=>s['w'+w]==='out')||'A'),o={};
 turn.forEach((w,i)=>o[w]=(+s.face+90*(i-first)+360)%360);return o;
}
export function cool(s,kw=1,kv=1,ks=1){
 const base=calc(s),{U,area}=base,lat=LAT[s.city]||53,face=facing(s),damp=Math.max(0,10-moisture(s.Tc));
 const flow=(s.ach*area.floor*s.H*kv+(s.chim?80:0)),win=base.win*.7*.9*GAIN[s.glass]*s.shade*ks,windowWall=WALLS.find(w=>s['w'+w]==='out');
 let best;
 for(let hour=5;hour<=21;hour+=.5){
  const To=outside(hour,s.Th),dT=Math.max(0,To-s.Tc),warm=(q,soak)=>Math.max(0,To+q*soak*.04-s.Tc); // sun-warmed outer surfaces
  const roof=warm(soaked(hour,lat,null),s.ceil==='2.30'||s.ceil==='0.35'?.8:.4),q={};let walls=0;
  for(const w of WALLS)if(s['w'+w]==='out'){q[w]=U.wall*warm(soaked(hour,lat,face[w]),.6);walls+=q[w]*base.wallNet[w]*kw}
   else if(s['w'+w]==='cold')q[w]=.85*dT;
  const through=windowWall?soaked(hour,lat,face[windowWall]):0;
  const p={sun:win*through,windows:base.win*s.glass*dT,walls,doors:area.door*U.door*dT,inner:area.cold*.85*dT,ceil:area.floor*U.ceil*roof,floor:s.floor==='over'?area.floor*U.floor*dT:0,joins:area.joins*dT,air:.33*flow*dT,damp:.83*flow*damp,people:115*s.people,kit:+s.kit};
  const total=Object.values(p).reduce((a,b)=>a+b,0);
  if(!best||total>best.total){
   if(base.win)q.win=(p.sun+p.windows)/base.win;q.ceil=U.ceil*roof;q.floor=s.floor==='over'?U.floor*dT:0;
   best={...base,p,total,flux:q,To,clock:hour+1.25,hose:HOSE*(.33*dT+.83*damp)};
  }
 }
 return best;
}
export const COOLNAME={sun:'Sun through windows',windows:'Warm air outside windows',walls:'Outside walls',doors:'Outside doors',inner:'Walls to unheated spaces',ceil:'Ceiling and roof',floor:'Floor',joins:'Corners and junctions',air:'Draughts and fresh air',damp:'Drying the air',people:'People',kit:'Lights and appliances'};
export function coolUpgrades(s,t){
 const c=[],add=(n,o)=>c.push([n,t-cool({...s,...o}).total]);
 if(s.shade>.24)add('Shutters outside, kept closed',{shade:.24});
 if(s.shade>.6)add('Light blinds, kept closed',{shade:.6});
 if(+s.ceil>.16)add('Insulate the roof or loft to 300 mm',{ceil:'0.14'});
 if(+s.ach>.5)add('Keep windows shut and draughts one level lower',{ach:s.ach-.5});
 if(s.chim)add('Block the open chimney',{chim:false});
 if(+s.kit)add('Halve the lights and appliances',{kit:s.kit/2});
 add('Settle for 1°C warmer',{Tc:s.Tc+1});
 return c.filter(x=>x[1]>.5).sort((a,b)=>b[1]-a[1]);
}
