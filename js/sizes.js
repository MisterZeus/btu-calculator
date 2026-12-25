// Turns an answer into something to look for in a shop. No DOM.
// Radiators: certified (EN 442) watts for each metre of length, 600 mm high, with water 50°C hotter
// than the room, and how that falls away with cooler water. Stelrad Classic Compact.
const PANEL={single:{watts:923,n:1.29},double:{watts:1732,n:1.33}};
const LENGTHS=[400,500,600,700,800,900,1000,1100,1200,1400,1600,1800,2000]; // mm, as commonly sold
// The fewest radiators, then the shortest length, that give `watts`. warmer: average water minus room, °C
export function radiator(watts,warmer,panel,most=9){
 if(watts<=0||warmer<=0)return null;
 const {watts:w,n}=PANEL[panel],metre=w*(warmer/50)**n;
 for(let count=1;count<=most;count++){const mm=LENGTHS.find(l=>l/1000*metre*count>=watts);if(mm)return{count,mm}}
 return null;
}
// Air conditioners: common sizes in BTU/h. Typical, as ranges differ
const SOLD={split:[7000,9000,12000,18000,24000],hose:[5000,7000,9000,12000,14000]};
export const nextSize=(btu,kind)=>SOLD[kind].find(x=>x>=btu)||0;
export const biggest=kind=>SOLD[kind].at(-1);
// Windows to add with one tap, in m²: about 0.6 × 0.9, 1.2 × 1.2, 1.8 × 1.2 and 1.8 × 2.1 m
export const WINDOWS=[['Small',.5],['Medium',1.4],['Large',2.2],['Patio door',3.8]];
