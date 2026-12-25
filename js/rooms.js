// Saved rooms, kept in this browser. Each is a name and the settings that belong to a room.
import {turnFor} from './cool.js';

const KEY='room-heat-rooms';
export const ROOM=['kind','L','W','H','Ti','Tc','age','wall','wA','wB','wC','wD','Uw','gA','gB','gC','gD','glass','doors','ceil','floor','ach','chim','turn','shade','people','kit'];
export const roomOnly=s=>Object.fromEntries(ROOM.map(k=>[k,s[k]]));
// Before December 2026's second version, all the windows were on the first outside wall, which `face` was for
export function upToDate(o){
 if(!('kind' in o))o={...o,kind:'other'}; // saved before rooms had a type
 if(!('Aw' in o)||'turn' in o)return o;
 const w=['A','B','C','D'].find(w=>o['w'+w]==='out')||'D';
 return{...o,gA:0,gB:0,gC:0,gD:0,['g'+w]:o.Aw,turn:turnFor(w,o.face||'180')};
}
export function loadRooms(){
 try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v.filter(r=>typeof r?.name==='string'&&r.room):[]}catch{return[]}
}
export function saveRooms(list){try{localStorage.setItem(KEY,JSON.stringify(list));return true}catch{return false}}
