// The heat loss sums. No DOM. Everything is metric, and in watts.

export const AGES=['Before 1900','1900–1929','1930–1949','1950–1966','1967–1975','1976–1982','1983–1990','1991–1995','1996–2002','2003–2006','2007–2011','2012 or later'];
export const UW={ // RdSAP 2012 v9.93 table S6, age bands A to L
 solid:[1.7,1.7,1.7,1.7,1.7,1,.6,.6,.45,.35,.3,.28],
 cavity:[1.5,1.5,1.5,1.5,1.5,1,.6,.6,.45,.35,.3,.28],
 filled:[.7,.7,.7,.7,.7,.4,.35,.35,.45,.35,.3,.28],
 sand:[2,2,2,2,1.7,1,.6,.6,.45,.35,.3,.28],   // 3 minus 0.002 for each mm, at the usual 500 mm
 granite:[2.3,2.3,2.3,2.3,1.7,1,.6,.6,.45,.35,.3,.28], // 3.3 minus the same
 cob:[.8,.8,.8,.8,.8,.8,.6,.6,.45,.35,.3,.28],
 timber:[2.5,1.9,1.9,1,.8,.45,.4,.4,.4,.35,.3,.28],
 lined:[.32,.32,.32,.32,.32,.28,.24,.24,.21,.19,.17,.16]};
// Outside on a cold day (99% of hours are warmer) in °C, and latitude. Made by tools/cities.py
export const CITIES={'Aberdeen':[-3.2,57.1],'Belfast':[-1.5,54.6],'Birmingham':[-3.2,52.5],'Bournemouth':[-3.4,50.7],'Bradford':[-2.5,53.8],'Brighton':[-1.7,50.8],'Bristol':[-1.5,51.5],'Cardiff':[-1.5,51.5],'Coventry':[-3.2,52.4],'Derby':[-2.4,52.9],'Edinburgh':[-3.2,55.9],'Glasgow':[-3.5,55.9],'Hull':[-1.9,53.8],'Leeds':[-1.9,53.8],'Leicester':[-3.2,52.6],'Liverpool':[-2.7,53.4],'London':[-1.7,51.5],'Luton':[-1.7,51.9],'Manchester':[-2.7,53.5],'Milton Keynes':[-2.9,52],'Newcastle':[-2,55],'Northampton':[-3.2,52.2],'Norwich':[-3.1,52.6],'Nottingham':[-2.4,53],'Plymouth':[-0.2,50.4],'Portsmouth':[-3.4,50.8],'Reading':[-1.7,51.5],'Sheffield':[-2.7,53.4],'Southampton':[-3.4,50.9],'Stoke-on-Trent':[-2.7,53],'Swindon':[-2.9,51.6],'Wolverhampton':[-3.2,52.6]};
// The temperature MCS designs for in each kind of room: homes up to 2006, then newer ones
const USUAL={living:[21,21],dining:[21,21],study:[21,21],kitchen:[18,21],bedroom:[18,21],bathroom:[22,22],hall:[18,21]};
export const usual=(kind,age)=>USUAL[kind]?.[+age<10?0:1];
export const OPT={
 kind:[['living','Living room'],['dining','Dining room'],['kitchen','Kitchen'],['bedroom','Bedroom'],['bathroom','Bathroom'],['study','Study'],['hall','Hall or landing'],['other','Something else']],
 age:AGES.map((t,i)=>[i,t]),
 wall:[['auto','Not sure: use the usual type for its age'],['solid','Solid brick'],['sand','Sandstone or limestone'],['granite','Granite or whinstone'],['lined','Solid brick or stone, 100 mm insulation added'],['cob','Cob'],['cavity','Cavity, unchanged since it was built'],['filled','Cavity, filled with insulation later'],['timber','Timber frame']],
 glass:[['4.8','Single'],['2.9','Single with secondary glazing'],['2.8','Double, before 2002'],['2','Double, 2002 to 2021'],['1.4','Double, 2022 or later'],['2.1','Triple, before 2002'],['0.8','Triple, high performance']],
 ceil:[['0','Heated room or flat'],['2.3','Loft, no insulation'],['0.68','Loft, 50 mm insulation'],['0.4','Loft, 100 mm insulation'],['0.3','Loft, 150 mm insulation'],['0.21','Loft, 200 mm insulation'],['0.16','Loft, 270 mm insulation'],['0.14','Loft, 300 mm insulation'],['2.30','Flat or sloping roof, no insulation'],['0.35','Flat or sloping roof, insulated']],
 floor:[['heated','Heated room or flat'],['solid','Solid ground floor'],['solidI','Solid ground floor, 100 mm insulation'],['susp','Suspended timber floor'],['suspI','Suspended timber floor, 100 mm insulation'],['over','Garage or passage']],
 ach:[['0.5','Well sealed (0.5 air changes an hour)'],['1','Average (1 an hour)'],['1.5','Draughty (1.5 an hour)'],['2','Very draughty (2 an hour)']],
 city:[['','My own temperature'],...Object.keys(CITIES).map(c=>[c,c])],
 src:[['gas','Gas boiler, 85% efficient'],['elec','Electric heater'],['hp','Heat pump, 3 units out per unit in']]};
export const WS=[['out','Outside'],['heat','Heated room'],['cold','Unheated space']];
export const EFF={gas:.85,elec:1,hp:3};
export const WALLS=['A','B','C','D'];
export const BASE={mode:'heat',Tc:24,Th:30,turn:'90',shade:'1',people:2,kit:150,ac:'split',pe:32.69,kind:'living',L:4,W:3.6,H:2.5,Ti:21,city:'Manchester',place:'Manchester',To:-2.7,age:'2',wall:'cavity',wA:'heat',wB:'heat',wC:'heat',wD:'out',Uw:'',gA:0,gB:0,gC:0,gD:2.4,glass:'2.8',doors:'0',ceil:'0',floor:'susp',ach:'1',chim:false,src:'gas',price:10.96,hrs:10,flow:'65',drop:3,warm:1.5,ft:false};
export const PRE={
 '1930s semi, living room':{},
 'Victorian terrace, front room':{L:4.2,W:3.8,H:2.8,age:'0',wall:'solid',glass:'4.8',ach:'1.5',chim:true,gD:3.6,turn:'180'},
 'Top-floor bedroom':{kind:'bedroom',L:3.6,W:3.2,H:2.4,Ti:18,age:'4',wall:'filled',wB:'heat',wC:'out',glass:'2',ceil:'0.4',floor:'heated',gC:1,gD:.8,turn:'45',people:1,kit:50},
 'New-build bedroom':{kind:'bedroom',L:3.4,W:3,H:2.4,Ti:21,age:'11',wall:'cavity',gD:1.6,glass:'1.4',floor:'heated',ach:'0.5',people:1,kit:50}};
export const NAME={walls:'Outside walls',windows:'Windows',doors:'Outside doors',inner:'Walls next to unheated spaces',ceil:'Ceiling and roof',floor:'Floor',joins:'Corners and joins',air:'Draughts and fresh air'};
export const wallKey=s=>s.wall!=='auto'?s.wall:+s.age<2?'solid':'cavity';
export function groundU(kind,A,P){ // BS EN ISO 13370, as used in RdSAP
 if(P<=0)return 0;
 const g=1.5,w=.3,B=2*A/P,ins=kind.endsWith('I')?.1/.035:0;
 if(kind[1]==='o'){const d=w+g*(.17+ins+.04);return d<B?2*g*Math.log(Math.PI*B/d+1)/(Math.PI*B+d):g/(.457*B+d)}
 const d=w+g*.21,Ug=2*g*Math.log(Math.PI*B/d+1)/(Math.PI*B+d),Ux=(2*.3*1.5)/B+1450*.003*5*.05/B;
 return 1/(2*.17+.2+ins+1/(Ug+Ux));
}
// Air coming in, in m³ an hour. A room with nothing to the outside has no draughts of its own (as MCS)
export const inside=s=>!WALLS.some(w=>s['w'+w]==='out')&&!+s.ceil&&s.floor==='heated';
export const airflow=(s,kv=1)=>(inside(s)?0:s.ach*s.L*s.W*s.H*kv)+(s.chim?80:0);
export function calc(s,kw=1,kv=1){
 const dT=Math.max(0,s.Ti-s.To),A=s.L*s.W,len={A:s.L,C:s.L,B:s.W,D:s.W},age=+s.age;
 const outs=WALLS.filter(w=>s['w'+w]==='out'),gross=outs.reduce((t,w)=>t+len[w]*s.H,0),per=outs.reduce((t,w)=>t+len[w],0);
 const wins={};for(const w of outs)wins[w]=Math.min(s['g'+w],len[w]*s.H);
 const win=Object.values(wins).reduce((a,b)=>a+b,0),door=Math.min(1.9*s.doors,gross-win),net=gross-win-door;
 const solid=gross>win?net/(gross-win):0; // doors come out of every outside wall alike
 const Uw=s.Uw>0?+s.Uw:UW[wallKey(s)][age],Ud=age<10?3:age<11?2:1.8;
 const cold=WALLS.filter(w=>s['w'+w]==='cold').reduce((t,w)=>t+len[w]*s.H,0);
 const Uc=+s.ceil,Uf=s.floor==='heated'?0:s.floor==='over'?1.2:groundU(s.floor,A,per);
 const y=age<9?.15:age<10?.11:.08,exp=gross+(Uc?A:0)+(Uf?A:0);
 const p={walls:net*Uw*dT*kw,windows:win*s.glass*dT,doors:door*Ud*dT,inner:cold*1.7*.5*dT,ceil:A*Uc*dT,floor:A*Uf*dT,joins:exp*y*dT,air:.33*airflow(s,kv)*dT};
 // What each surface loses per square metre, for the picture
 const flux={win:s.glass*dT,ceil:Uc*dT,floor:Uf*dT},wallNet={};
 for(const w of WALLS){if(s['w'+w]==='out'){flux[w]=Uw*dT;wallNet[w]=(len[w]*s.H-wins[w])*solid}else if(s['w'+w]==='cold')flux[w]=.85*dT}
 return{U:{wall:Uw,door:Ud,ceil:Uc,floor:Uf},area:{floor:A,door,cold,joins:exp*y},wallNet,flux,p,total:Object.values(p).reduce((a,b)=>a+b,0),dT,len,win,wins,over:outs.some(w=>s['g'+w]>len[w]*s.H)||1.9*s.doors>gross-win};
}
// How much each change takes off `measure`: the watts needed, or a year's cost
export function upgrades(s,measure=x=>calc(x).total){
 const t=measure(s),c=[],add=(n,o)=>c.push([n,t-measure({...s,...o})]);
 if(+s.glass>1.4)add('New double glazing',{glass:'1.4'});
 if(+s.glass>.8)add('High-performance triple glazing',{glass:'0.8'});
 if(!(s.Uw>0)){const k=wallKey(s);if(k==='cavity')add('Fill the cavity walls',{wall:'filled'});if(['solid','sand','granite'].includes(k))add('Insulate the solid walls',{wall:'lined'})}
 if(+s.ceil>.16)add(+s.ceil===.35||s.ceil==='2.30'?'Insulate the roof to a high standard':'Top the loft up to 300 mm',{ceil:'0.14'});
 if(s.floor==='solid'||s.floor==='susp')add('Insulate the floor',{floor:s.floor+'I'});
 if(+s.ach>.5)add('Draught-proof by one level',{ach:s.ach-.5});
 if(s.chim)add('Block the open chimney',{chim:false});
 add('Turn the room down by 1°C',{Ti:s.Ti-1});
 return c.filter(x=>x[1]>.5).sort((a,b)=>b[1]-a[1]);
}
