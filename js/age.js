// Suggests when the homes around a postcode were built. No DOM.
// data/ages/ has a file for each postcode district, such as M20.json, made by tools/ages.py.
// Only the district's file is asked for, so the full postcode never leaves the page.

// The Valuation Office's build periods, and the house age (AGES in heat.js) each fits best.
// The two sets don't line up exactly: 1945–1954, 1993–1999 and 2000–2008 each cross into a neighbouring one.
export const PERIODS=[['before 1900',0],['1900–1918',1],['1919–1929',1],['1930–1939',2],['1945–1954',3],['1955–1964',3],['1965–1972',4],['1973–1982',5],['1983–1992',6],['1993–1999',8],['2000–2008',9],['2009–2011',10],['2012 or later',11]];

export function parsePostcode(t){
 const m=t.toUpperCase().replace(/[^A-Z0-9]/g,'').match(/^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/);
 return m&&{out:m[1],inn:m[2]};
}
export const elsewhere=out=>/^(AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|ZE)\d/.test(out)?'Scotland':/^BT\d/.test(out)?'Northern Ireland':/^(JE|GY|IM)\d/.test(out)?'the Channel Islands or the Isle of Man':'';

// A district's file is a list of small areas: [homes in each period, every postcode ending in the area run together]
export function nearby(areas,inn){
 for(const[homes,ends]of areas)for(let i=0;i<ends.length;i+=3)if(ends.startsWith(inn,i)){
  const total=homes.reduce((a,b)=>a+b,0);
  return total?homes.map((n,i)=>({name:PERIODS[i][0],age:String(PERIODS[i][1]),share:n/total})).filter(x=>x.share>=.05).sort((a,b)=>b.share-a.share).slice(0,3):[];
 }
 return null;
}
