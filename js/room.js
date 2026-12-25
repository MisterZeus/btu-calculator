// Draws the cutaway room, each surface coloured by the heat it loses.
import {WALLS} from './heat.js';

const n0=x=>Math.round(x).toLocaleString('en-GB');
export function heat(q){ // watts per square metre to colour
 const st=[[0,[143,208,212]],[35,[246,211,101]],[110,[242,112,63]]];q=Math.max(0,Math.min(110,q));
 const i=q<35?0:1,[a,x]=st[i],[b,z]=st[i+1],f=(q-a)/(b-a);return`rgb(${x.map((v,j)=>Math.round(v+(z[j]-v)*f))})`;
}
export function draw(svg,s,r){
 const k=430/((s.L+s.W)*.866),gap=.35*s.H,P=(x,y,z)=>[(x-y)*.866*k+s.W*.866*k+15,((x+y)*.5-z)*k+(s.H+gap)*k+12];
 const poly=(pts,f,x='')=>`<polygon points="${pts.map(p=>P(...p).map(v=>v.toFixed(1)).join()).join(' ')}" fill="${f}" stroke="#0e3d46" stroke-width="2" stroke-linejoin="round" ${x}/>`;
 const T=(x,y,z,t,dy=0,f='#10262b')=>{const p=P(x,y,z);return`<text x="${p[0].toFixed(1)}" y="${(p[1]+dy+5).toFixed(1)}" fill="${f}">${t}</text>`};
 const {L,W,H}=s,g='#dbe5e4',dT=r.dT,col={out:heat(r.Uw*dT),heat:g,cold:heat(.85*dT)};
 const wf=w=>col[s['w'+w]],lo=.22*H,a=w=>`data-w="${w}"`;
 const at={A:(u,z)=>[u*L,0,z],B:(u,z)=>[0,u*W,z],C:(u,z)=>[u*L,W,z],D:(u,z)=>[L,u*W,z]};
 const quad=(w,u,v,z,t)=>[at[w](u,z),at[w](v,z),at[w](v,t),at[w](u,t)];
 // the window goes on a back wall if one is outside, otherwise on the first front one
 const ww=r.win>0&&WALLS.find(w=>s['w'+w]==='out'),front=ww==='C'||ww==='D';
 let o=poly([[0,0,0],[L,0,0],[L,W,0],[0,W,0]],s.floor==='heated'?g:heat(r.Uf*dT));
 for(const w of['A','B'])o+=poly(quad(w,0,1,0,H),wf(w),a(w));
 const full=(w,op)=>poly(quad(w,0,1,0,H),wf(w),`${a(w)} fill-opacity="${op}"`);
 const pane=w=>{const len=r.len[w],wh=Math.min(H*.55,r.win/(len*.3)),f=Math.min(.9,r.win/wh/len),h=Math.min(H*.9,r.win/(f*len)),z=Math.min(H*.36,H*.95-h),u=.5-f/2,c=heat(s.glass*dT);
  return poly(quad(w,u,u+f,z,z+h),c,'pointer-events="none"')+poly(quad(w,.5,.5,z,z+h),c,'pointer-events="none"')};
 if(ww&&!front)o+=pane(ww);
 o+=T(L*.33,W*.67,0,s.floor==='heated'?'Floor':'Floor '+n0(r.p.floor)+' W',-6);
 for(const w of['C','D'])o+=w===ww?full(w,.55)+pane(w):poly(quad(w,0,1,0,lo),wf(w),a(w));
 o+=poly([[0,0,H+gap],[L,0,H+gap],[L,W,H+gap],[0,W,H+gap]],+s.ceil?heat(s.ceil*dT):g,'fill-opacity=".9"');
 o+=T(L/2,W/2,H+gap,+s.ceil?'Ceiling '+n0(r.p.ceil)+' W':'Ceiling');
 const tag=(w,z,dx)=>{const p=P(...at[w](.5,z));return`<text x="${p[0]+dx}" y="${p[1]+5}" fill="#fff" pointer-events="none">${w}</text>`};
 const e=17;o+=tag('A',H*.5,0).replace(/x="([\d.]+)"/,()=>`x="${P(L,0,0)[0]-14}"`).replace(/y="[\d.]+"/,`y="${P(L,0,H)[1]+36}"`).replace('#fff','#10262b');
 o+=`<text x="${P(0,W,0)[0]+14}" y="${P(0,W,H)[1]+36}" fill="#10262b" pointer-events="none">B</text>`+tag('C',0,-e)+tag('D',0,e);
 const ht=P(L,W,0)[1]+16;svg.setAttribute('viewBox',`0 0 460 ${ht.toFixed(0)}`);svg.innerHTML=o;
}
