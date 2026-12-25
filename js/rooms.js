// Saved rooms, kept in this browser. Each is a name and the settings that belong to a room.
const KEY='room-heat-rooms';
export const ROOM=['L','W','H','Ti','Tc','age','wall','wA','wB','wC','wD','Uw','Aw','glass','doors','ceil','floor','ach','chim','face','shade','people','kit'];
export const roomOnly=s=>Object.fromEntries(ROOM.map(k=>[k,s[k]]));
export function loadRooms(){
 try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v.filter(r=>typeof r?.name==='string'&&r.room):[]}catch{return[]}
}
export function saveRooms(list){try{localStorage.setItem(KEY,JSON.stringify(list));return true}catch{return false}}
