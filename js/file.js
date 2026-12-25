// Everything entered, as a file: the settings on screen and the saved rooms. No DOM.
const KIND='greeky.org/btu-calculator';
export const pack=(settings,rooms)=>JSON.stringify({kind:KIND,version:1,settings,rooms},null,1);
// Gives {settings,rooms}, or null if it isn't one of our files. What's inside still has to be checked.
export function unpack(text){
 let f;try{f=JSON.parse(text)}catch{return null}
 if(f?.kind!==KIND||typeof f.settings!=='object'||!f.settings||!Array.isArray(f.rooms))return null;
 const rooms=f.rooms.filter(r=>typeof r?.name==='string'&&r.name.trim()&&typeof r.room==='object'&&r.room).slice(0,200);
 return{settings:f.settings,rooms:rooms.map(r=>({name:r.name.trim().slice(0,40),room:r.room}))};
}
