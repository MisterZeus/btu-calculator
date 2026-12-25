// What a year's heating uses, month by month, by the method in SAP 2012 (tables 9a to 9c and
// appendix U), cut down to one room. No DOM. Energy is in kWh.
import {WALLS,EFF,calc} from './heat.js';
import {facing,GAIN} from './cool.js';

// SAP's climate regions: latitude, then a figure for each month, January to December.
// t: average outdoor temperature in °C, table U1. s: sunshine on flat ground in W/m², table U3
const REGION={
 0:{lat:53.5,t:[4.3,4.9,6.5,8.9,11.7,14.6,16.6,16.4,14.1,10.6,7.1,4.2],s:[26,54,96,150,192,200,189,157,115,66,33,21]},
 1:{lat:51.6,t:[5.1,5.6,7.4,9.9,13,16,17.9,17.8,15.2,11.6,8,5.1],s:[30,56,98,157,195,217,203,173,127,73,39,24]},
 2:{lat:51.1,t:[5,5.4,7.1,9.5,12.6,15.4,17.4,17.5,15,11.7,8.1,5.2],s:[32,59,104,170,208,231,216,182,133,77,41,25]},
 3:{lat:50.9,t:[5.4,5.7,7.3,9.6,12.6,15.4,17.3,17.3,15,11.8,8.4,5.5],s:[35,62,109,172,209,235,217,185,138,80,44,27]},
 4:{lat:50.5,t:[6.1,6.4,7.5,9.3,11.9,14.5,16.2,16.3,14.6,11.8,9,6.4],s:[36,63,111,174,210,233,204,182,136,78,44,28]},
 5:{lat:51.5,t:[4.9,5.3,7,9.3,12.2,15,16.7,16.7,14.4,11.1,7.8,4.9],s:[32,59,105,167,201,226,206,175,130,74,40,25]},
 6:{lat:52.6,t:[4.3,4.8,6.6,9,11.8,14.8,16.6,16.5,14,10.5,7.1,4.2],s:[28,55,97,153,191,208,194,163,121,69,35,23]},
 7:{lat:53.5,t:[4.7,5.2,6.7,9.1,12,14.7,16.4,16.3,14.1,10.7,7.5,4.6],s:[24,51,95,152,191,203,186,152,115,65,31,20]},
 9:{lat:55.2,t:[4,4.5,5.8,7.9,10.4,13.3,15.2,15.1,13.1,9.7,6.6,3.7],s:[23,50,92,151,200,196,187,153,111,61,30,18]},
 11:{lat:53.5,t:[4.3,4.9,6.5,8.9,11.7,14.6,16.6,16.4,14.1,10.6,7.1,4.2],s:[26,54,96,150,192,200,189,157,115,66,33,21]},
 12:{lat:52.1,t:[4.7,5.2,7,9.5,12.5,15.4,17.6,17.6,15,11.4,7.7,4.7],s:[30,58,101,165,203,220,206,173,128,74,39,24]},
 14:{lat:55.9,t:[4,4.4,5.6,7.9,10.4,13,14.5,14.4,12.5,9.3,6.5,3.8],s:[19,46,88,148,196,193,185,150,101,55,25,15]},
 15:{lat:56.2,t:[3.6,4,5.4,7.7,10.1,12.9,14.6,14.5,12.5,9.2,6.1,3.2],s:[21,46,89,146,198,191,183,150,106,57,27,15]},
 16:{lat:57.3,t:[3.3,3.6,5,7.1,9.3,12.2,14,13.9,12,8.8,5.7,2.9],s:[19,45,89,143,194,188,177,144,101,54,25,14]},
 21:{lat:54.6,t:[4.8,5.2,6.4,8.4,10.9,13.5,15,14.9,13.1,10,7.2,4.7],s:[24,52,96,155,201,198,183,150,107,61,30,18]}};
// The region each city's postcodes are in, table U6
export const PLACE={Aberdeen:16,Belfast:21,Birmingham:6,Bournemouth:3,Bradford:11,Brighton:2,Bristol:5,Cardiff:5,Coventry:6,Derby:6,Edinburgh:15,Glasgow:14,Hull:11,Leeds:11,Leicester:6,Liverpool:7,London:1,Luton:1,Manchester:7,'Milton Keynes':1,Newcastle:9,Northampton:6,Norwich:12,Nottingham:11,Plymouth:4,Portsmouth:3,Reading:1,Sheffield:11,Southampton:3,'Stoke-on-Trent':6,Swindon:5,Wolverhampton:6};
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS=[31,28.25,31,30,31,30,31,31,30,31,30,31],RAD=Math.PI/180;
const DECL=[-20.7,-12.8,-1.8,9.8,18.8,23.1,21.2,13.7,2.9,-8.7,-18.4,-23];
const TILT=[ // table U5, k1 to k9, for walls 0, 45, 90, 135 and 180 degrees from north
 [26.3,-38.5,14.8,-16.5,27.3,-11.9,-1.06,.0872,-.191],[.165,-3.68,3,6.38,-4.53,-.405,-4.38,4.89,-1.99],
 [1.44,-2.36,1.07,-.514,1.89,-1.64,-.542,-.757,.604],[-2.95,2.89,1.17,5.67,-3.54,-4.28,-2.72,-.25,3.07],
 [-.66,-.106,2.93,3.63,-.374,-7.4,-2.71,-.991,4.59]];
export function wallSun(region,month,face){ // average W/m² on a wall, day and night, equations U1 to U3
 const r=REGION[region],k=TILT[Math.min(face,360-face)/45],h=Math.SQRT1_2,c=Math.cos((r.lat-DECL[month])*RAD);
 const poly=i=>k[i]*h**3+k[i+1]*h**2+k[i+2]*h;
 return r.s[month]*(poly(0)*c*c+poly(3)*c+poly(6)+1);
}
const INSIDE=5;   // W for each m² of floor from people, lights and appliances, averaged over the day: typical
const MASS=250;   // kJ/K for each m² of floor, SAP's medium
export function year(s,kw=1,kv=1){
 const region=PLACE[s.place]??0,r=REGION[region],one=calc({...s,Ti:1,To:0},kw,kv),H=one.total,floor=one.area.floor,face=facing(s);
 const tau=H?MASS*floor/(3.6*H):1e6,a=1+tau/15,cool=4+tau/4,off=(24-s.hrs)/2; // off twice a day, for equal times
 const months=r.t.map((te,m)=>{
  if(m>4&&m<9||!s.hrs||!H)return 0; // SAP counts no heating from June to September
  const gain=INSIDE*floor+WALLS.reduce((t,w)=>t+(one.wins[w]||0)*.9*.7*.77*GAIN[s.glass]*wallSun(region,m,face[w]),0);
  const used=ti=>{const L=H*(ti-te);if(L<=0)return 0;const g=gain/L;return Math.abs(g-1)<1e-9?a/(a+1):(1-g**a)/(1-g**(a+1))};
  const drop=Math.max(0,s.Ti-te-used(s.Ti)*gain/H),each=off>cool?drop*(off-cool/2)/24:.5*off*off*drop/(24*cool);
  const mean=s.Ti-2*each,q=.024*(H*(mean-te)-used(mean)*gain)*DAYS[m];
  return q<1?0:q/EFF[s.src];
 });
 const kwh=months.reduce((t,x)=>t+x,0);
 return{months,kwh,cost:kwh*s.price/100};
}
