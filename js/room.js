// Draws the cutaway room, each surface coloured by the heat it loses, or lets in.

const n0=x=>Math.round(x).toLocaleString('en-GB');
export function heat(q){ // watts per square metre to colour
 const st=[[0,[143,208,212]],[35,[246,211,101]],[110,[242,112,63]]];q=Math.max(0,Math.min(110,q));
 const i=q<35?0:1,[a,x]=st[i],[b,z]=st[i+1],f=(q-a)/(b-a);return`rgb(${x.map((v,j)=>Math.round(v+(z[j]-v)*f))})`;
}
export function draw(svg,s,r){
 const k=430/((s.L+s.W)*.866),gap=.35*s.H,P=(x,y,z)=>[(x-y)*.866*k+s.W*.866*k+15,((x+y)*.5-z)*k+(s.H+gap)*k+12];
 const poly=(pts,f,x='')=>`<polygon points="${pts.map(p=>P(...p).map(v=>v.toFixed(1)).join()).join(' ')}" fill="${f}" stroke="#0e3d46" stroke-width="2" stroke-linejoin="round" ${x}/>`;
 const T=(x,y,z,t,dy=0,f='#10262b')=>{const p=P(x,y,z);return`<text x="${p[0].toFixed(1)}" y="${(p[1]+dy+5).toFixed(1)}" fill="${f}">${t}</text>`};
 const {L,W,H}=s,g='#dbe5e4',q=r.flux;
 const wf=w=>s['w'+w]==='heat'?g:heat(q[w]),lo=.22*H,a=w=>`data-w="${w}"`;
 const at={A:(u,z)=>[u*L,0,z],B:(u,z)=>[0,u*W,z],C:(u,z)=>[u*L,W,z],D:(u,z)=>[L,u*W,z]};
 const quad=(w,u,v,z,t)=>[at[w](u,z),at[w](v,z),at[w](v,t),at[w](u,t)];
 // A front wall without windows is cut away low down, along a wave. Whole waves, so two cut walls meet at the corner
 const cut=w=>{const n=Math.max(2,Math.round(r.len[w]/1.5)),p=[at[w](0,0),at[w](1,0)];
  for(let i=n*16;i>=0;i--)p.push(at[w](i/n/16,lo+.05*H*Math.sin(2*Math.PI*i/16)));return p};
 let o=poly([[0,0,0],[L,0,0],[L,W,0],[0,W,0]],q.floor?heat(q.floor):g);
 for(const w of['A','B'])o+=poly(quad(w,0,1,0,H),wf(w),a(w));
 const full=(w,op)=>poly(quad(w,0,1,0,H),wf(w),`${a(w)} fill-opacity="${op}"`);
 const pane=w=>{const len=r.len[w],m=r.wins[w],wh=Math.min(H*.55,m/(len*.3)),f=Math.min(.9,m/wh/len),h=Math.min(H*.9,m/(f*len)),z=Math.min(H*.36,H*.95-h),u=.5-f/2,c=heat(q['win'+w]??q.win);
  return poly(quad(w,u,u+f,z,z+h),c,'pointer-events="none"')+poly(quad(w,.5,.5,z,z+h),c,'pointer-events="none"')};
 for(const w of['A','B'])if(r.wins[w])o+=pane(w);
 const floor=r.p.floor<.5?'Floor':'Floor '+n0(r.p.floor)+' W',below=r.wins.C>0; // a window in wall C would hide it
 if(!below)o+=T(L*.33,Math.max(.4*W,Math.min(W*.67,W-1.3)),0,floor,-6);
 for(const w of['C','D'])o+=r.wins[w]?full(w,.55)+pane(w):poly(cut(w),wf(w),a(w));
 o+=poly([[0,0,H+gap],[L,0,H+gap],[L,W,H+gap],[0,W,H+gap]],+s.ceil?heat(q.ceil):g,'fill-opacity=".9"');
 o+=T(L/2,W/2,H+gap,+s.ceil?'Ceiling '+n0(r.p.ceil)+' W':'Ceiling');
 const tag=(w,z,dx)=>{const p=P(...at[w](.5,z));return`<text x="${p[0]+dx}" y="${p[1]+5}" fill="#fff" pointer-events="none">${w}</text>`};
 // A and B go on the back walls. A full wall in front hides all but a strip of the one behind, so aim for that strip
 const e=17,m=Math.min(.27*Math.min(L,W),.6*H+gap/2),name=(p,t)=>`<text x="${p[0].toFixed(1)}" y="${(p[1]+5).toFixed(1)}" fill="#10262b" pointer-events="none">${t}</text>`;
 const b=P(0,W,H);o+=name(P(L,m,H+gap/2),'A')+name(r.wins.C?P(m,W,H+gap/2):[b[0]+14,b[1]+31],'B')+tag('C',0,-e)+tag('D',0,e);
 if(below)o+=T(L,W,0,floor,20,'#fff');
 const ht=P(L,W,0)[1]+(below?36:16);svg.setAttribute('viewBox',`0 0 460 ${ht.toFixed(0)}`);svg.innerHTML=o;
}
