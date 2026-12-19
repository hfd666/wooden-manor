// Level 09: wooden Saint Basil's Cathedral, nine towers on a round base.
// Flat sheet rebuilt in depth: a cream arcade of five arches with red columns
// and green gable roofs, a red-brick core, two tall towers crowned with 16-
// stripe blue/ivory and red/ivory onion domes, fluted green and gold onions on
// stepped shafts, two outer turrets with green tent cones, two small green
// tents behind, and the central tent tower with green kokoshnik teeth, a
// cream belfry arcade, a red cone and a golden onion spire.
const SCALE_X=['w','d','r','open','jamb','petalR','petalW','bevel','rad','dx','dz','z','t'],SCALE_Y=['h','rise','slant','dy'];
// Enlarge the finished model: kx widens the plan, ky stretches height above
// the pedestal. Offsets and decorations follow; angles and counts do not.
// Density is divided out so every piece keeps its original mass and the
// marble still bites at the tuned strength.
function enlarge(parts,baseTop,kx,ky){
 const out=parts.map(p=>{
  const q={...p,p:[p.p[0]*kx,baseTop+(p.p[1]-baseTop)*ky,p.p[2]*kx]};
  for(const k of SCALE_X)if(typeof q[k]==='number')q[k]*=kx;
  for(const k of SCALE_Y)if(typeof q[k]==='number')q[k]*=ky;
  if(q.clad)q.clad=q.clad.map(c=>{const d={...c};for(const k of SCALE_X)if(typeof d[k]==='number')d[k]*=kx;for(const k of SCALE_Y)if(typeof d[k]==='number')d[k]*=ky;return d;});
  q.densityScale=1/(kx*kx*ky);
  return q;
 });
 out.kx=kx;out.ky=ky;
 return out;
}
export function saintBasil(baseTop){
 const KX=1.25,KY=1.08;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.04,...extra});
 const B=baseTop,G=B+.12;
 const grooves=(face,halfD,h,dxs,dy=0,color='groove')=>dxs.map(dx=>({dx,dy,w:.012,h,t:.012,plain:true,color,z:face*(halfD+.002)}));
 const archWin=(halfD,face,dx,dy,w,h,fill='shade',frame='cream2')=>[
  {shape:'arch',dx,dy,z:face*(halfD-.02),w:w+.09,h:h+.07,d:.05,color:frame},
  {shape:'arch',dx,dy,z:face*(halfD+.015),w,h,d:.05,color:fill}
 ];
 const sideWin=(halfW,side,zoff,dy,w,h,fill='shade',frame='cream2')=>[
  {shape:'arch',dx:side*(halfW-.02),dy,z:zoff,rotY:side*Math.PI/2,w:w+.09,h:h+.07,d:.05,color:frame},
  {shape:'arch',dx:side*(halfW+.015),dy,z:zoff,rotY:side*Math.PI/2,w,h,d:.05,color:fill}
 ];
 const stripes=(n,cols,r,h)=>Array.from({length:n},(_,k)=>({shape:'wedge',dx:0,dy:0,z:0,rotY:k*Math.PI*2/n,r,h,color:cols[k%cols.length]}));
 // ---- 1. plinth deck and front step ---------------------------------------
 box('plinth',0,B+.06,0,4.30,.12,2.44,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>grooves(f,1.22,.10,[-1.85,-1.4,-.95,-.5,0,.5,.95,1.4,1.85],0))});
 box('step',0,G+.035,.99,.60,.07,.26,'cream',{bevel:.028});
 // ---- 2. cream ground arcade: five real arch openings ---------------------
 const arc=(id,x,w,h,open,jamb,color)=>add(id,'arcade',[x,G+h/2,.66],{w,h,d:.28,open,jamb,color});
 arc('arch-C',0,.70,.72,.46,.40,'cream');
 arc('arch-L',-.735,.62,.66,.40,.36,'cream2');
 arc('arch-R',.735,.62,.66,.40,.36,'cream2');
 arc('arch-LL',-1.30,.50,.60,.26,.38,'cream');
 arc('arch-RR',1.30,.50,.60,.26,.38,'cream');
 box('backdrop',0,G+.32,.494,3.06,.64,.04,'shade',{bevel:.012});
 // ---- 3. red columns: front row with pedestals, set-back rows in doors ---
 [-1.50,-1.06,-.385,.385,1.06,1.50].forEach((x,i)=>{
  box('ped-'+i,x,G+.04,.895,.21,.08,.21,i%2?'cream2':'cream',{bevel:.025});
  add('col-'+i,'column',[x,G+.36,.895],{r:.085,h:.56,taper:.10,color:i%2?'brick2':'brick',clad:[
   {dx:0,dy:-.265,w:.215,h:.05,t:.215,color:'cream2',rad:.022,z:0},
   {dx:0,dy:.265,w:.225,h:.055,t:.225,color:'cream2',rad:.022,z:0}
  ]});
 });
 [[-.11,.50],[.11,.50],[-.82,.46],[-.65,.46],[.65,.46],[.82,.46],[-1.30,.42],[1.30,.42]].forEach(([x,h],i)=>{
  add('incol-'+i,'column',[x,G+h/2,.60],{r:.052,h,taper:.08,color:i%2?'brick2':'brick'});
 });
 // ---- 4. green gable roofs over the side bays and low centre roof --------
 add('roof-L','gable',[-.735,G+.66+.17,.62],{w:.74,h:.34,d:.44,color:'emerald',clad:[
  {shape:'box',dx:0,dy:-.14,z:0,w:.76,h:.055,d:.46,color:'cream2'}
 ]});
 add('roof-R','gable',[.735,G+.66+.17,.62],{w:.74,h:.34,d:.44,color:'emerald',clad:[
  {shape:'box',dx:0,dy:-.14,z:0,w:.76,h:.055,d:.46,color:'cream2'}
 ]});
 add('roof-C','gable',[0,G+.72+.08,.58],{w:.64,h:.16,d:.44,color:'emerald',clad:[
  {shape:'box',dx:0,dy:-.05,z:0,w:.66,h:.030,d:.46,color:'cream2'}
 ]});
 // ---- 5. red-brick core behind the arcade ---------------------------------
 const ccl=[];
 for(const dx of [-1.10,0,1.10])ccl.push(...archWin(.62,-1,dx,.02,.36,.42));
 ccl.push(...grooves(-1,.62,.48,[-.55,.55],0,'reddark'));
 ccl.push({dx:0,dy:.25,w:3.58,h:.06,t:.04,color:'cream2',z:-.62-.014});
 for(const s of [-1,1]){
  ccl.push(...sideWin(1.92,s,0,.02,.36,.42));
  ccl.push({dx:s*(1.56+.014),dy:.25,z:0,w:2.10,h:.06,t:.04,color:'cream2',rotY:s*Math.PI/2});
 }
 box('core',0,G+.30,-.16,3.84,.60,1.24,'brick',{bevel:.045,clad:ccl});
 // ---- 6. two tall towers with 16-stripe onion domes -----------------------
 for(const [tag,x,cols] of [['towerL',-1.55,['slate','plaster']],['towerR',1.55,['brick','plaster']]]){
  const z=-.26,hw=.26,cl=[];
  const panels=[[-.165,.30,.095,.40,'cream'],[0,.44,.095,.20,'cream2'],[.165,.30,.095,.40,'cream']];
  for(const f of [-1,1]){
   for(const [dx,dy,w,h,c] of panels)cl.push({dx,dy,w,h,t:.035,color:c,z:f*(hw+.012)});
   cl.push({dx:0,dy:-.06,w:.515,h:.10,t:.04,color:'sun',z:f*(hw+.015)});
   cl.push({dx:0,dy:-.24,w:.515,h:.18,t:.04,color:'slate',z:f*(hw+.015)});
  }
  for(const s of [-1,1]){
   for(const [zo,dy,w,h,c] of panels)cl.push({dx:s*(hw+.012),dy,z:zo,w,h,t:.035,color:c,rotY:s*Math.PI/2});
   cl.push({dx:s*(hw+.015),dy:-.06,z:0,w:.515,h:.10,t:.04,color:'sun',rotY:s*Math.PI/2});
   cl.push({dx:s*(hw+.015),dy:-.24,z:0,w:.515,h:.18,t:.04,color:'slate',rotY:s*Math.PI/2});
  }
  box(tag+'-shaft',x,G+1.21,z,.52,1.22,.52,'brick',{bevel:.045,clad:cl});
  box(tag+'-cornice',x,G+1.87,z,.62,.10,.62,'cream2',{bevel:.038,clad:[-1,1].flatMap(f=>grooves(f,.31,.065,[-.20,0,.20],0))});
  const dcl=[];
  for(const f of [-1,1]){
   dcl.push(...archWin(.24,f,0,0,.24,.24));
   dcl.push({dx:-.205,dy:0,w:.05,h:.26,t:.03,color:'cream2',z:f*(.24+.012)},{dx:.205,dy:0,w:.05,h:.26,t:.03,color:'cream2',z:f*(.24+.012)});
  }
  for(const s of [-1,1])dcl.push(...sideWin(.24,s,0,0,.24,.24));
  box(tag+'-drum',x,G+2.07,z,.48,.30,.48,'brick2',{bevel:.038,clad:dcl});
  box(tag+'-collar',x,G+2.28,z,.64,.12,.64,'cream',{bevel:.04,clad:[-1,1].flatMap(f=>grooves(f,.32,.075,[-.20,0,.20],0))});
  add(tag+'-onion','dome',[x,G+2.65,z],{r:.44,h:.62,color:'plaster',clad:[
   ...stripes(16,cols,.446,.626),
   {shape:'dome',dx:0,dy:.38,z:0,r:.085,h:.18,color:'goldbright'},
   {shape:'bud',dx:0,dy:.49,z:0,r:.035,h:.08,color:'goldpale'}
  ]});
 }
 // ---- 7. outer turrets with green tent cones ------------------------------
 for(const [tag,sx] of [['turretL',-1],['turretR',1]]){
  const x=sx*1.75,z=.34,tcl=[];
  for(const f of [-1,1]){
   tcl.push(...archWin(.23,f,0,0,.22,.24,'shade','cream'));
   tcl.push(...grooves(f,.23,.32,[-.15,.15],-.07,'reddark'));
  }
  for(const s of [-1,1])tcl.push(...sideWin(.23,s,0,0,.22,.24,'shade','cream'));
  box(tag+'-shaft',x,G+.82,z,.46,.44,.46,'brick',{bevel:.04,clad:tcl});
  box(tag+'-cornice',x,G+1.09,z,.58,.10,.58,'cream2',{bevel:.036});
  add(tag+'-cone','cone',[x,G+1.44,z],{r:.35,h:.60,color:'emerald',grooves:0,clad:[
   {shape:'bud',dx:0,dy:.36,z:0,r:.06,h:.14,color:'goldbright'},
   {shape:'dome',dx:0,dy:.43,z:0,r:.036,h:.08,color:'goldpale'}
  ]});
 }
 // ---- 8. fluted green and golden onion towers -----------------------------
 for(const [tag,sx,cols,accent] of [['gTower',-1,['emerald','emerald2'],'emerald'],['yTower',1,['sun','sun2'],'sun']]){
  const x=sx*.62,z=.04,c0=[];
  for(const f of [-1,1]){
   c0.push(...archWin(.25,f,0,-.03,.27,.33,'shade','cream'));
   c0.push({dx:-.20,dy:-.03,w:.06,h:.36,t:.035,color:accent,z:f*(.25+.018)});
   c0.push({dx:.20,dy:-.03,w:.06,h:.36,t:.035,color:accent,z:f*(.25+.018)});
   c0.push({dx:0,dy:-.165,w:.23,h:.09,t:.035,color:'sun',z:f*(.25+.018)});
   c0.push({dx:0,dy:-.235,w:.49,h:.10,t:.04,color:'slate',z:f*(.25+.016)});
  }
  for(const s of [-1,1]){
   c0.push(...sideWin(.25,s,0,-.03,.27,.33,'shade','cream'));
   c0.push({dx:s*(.25+.016),dy:-.235,z:0,w:.49,h:.10,t:.04,color:'slate',rotY:s*Math.PI/2});
  }
  box(tag+'-shaft0',x,G+.88,z,.50,.56,.50,'brick',{bevel:.045,clad:c0});
  box(tag+'-eave',x,G+1.20,z,.56,.08,.56,'emerald',{bevel:.03,clad:[-1,1].flatMap(f=>grooves(f,.28,.045,[-.17,0,.17],0,'emerald2'))});
  const c1=[];
  for(const f of [-1,1]){
   c1.push(...archWin(.22,f,0,.02,.20,.22,'shade','cream'));
   c1.push({dx:0,dy:-.12,w:.42,h:.07,t:.035,color:accent,z:f*(.22+.018)});
  }
  for(const s of [-1,1])c1.push(...sideWin(.22,s,0,.02,.20,.22,'shade','cream'));
  box(tag+'-shaft1',x,G+1.43,z,.44,.38,.44,'brick2',{bevel:.038,clad:c1});
  const cl2=[];
  for(const f of [-1,1]){
   cl2.push(...archWin(.27,f,0,0,.18,.20,accent,'cream2'));
   cl2.push(...grooves(f,.27,.13,[-.18,.18],0));
  }
  for(const s of [-1,1])cl2.push(...sideWin(.27,s,0,0,.18,.20,accent,'cream2'));
  box(tag+'-collar',x,G+1.71,z,.54,.18,.54,'cream',{bevel:.038,clad:cl2});
  add(tag+'-onion','dome',[x,G+2.04,z],{r:.32,h:.48,color:cols[0],clad:[
   ...stripes(12,cols,.326,.486),
   {shape:'dome',dx:0,dy:.31,z:0,r:.07,h:.16,color:'goldbright'},
   {shape:'bud',dx:0,dy:.40,z:0,r:.03,h:.07,color:'goldpale'}
  ]});
 }
 // ---- 9. small green tents behind the mid towers --------------------------
 for(const sx of [-1,1]){
  const tag=sx<0?'tentL':'tentR',x=sx*.56,z=-.56;
  box(tag+'-drum',x,G+.77,z,.32,.34,.32,'brick2',{bevel:.035,clad:[
   {shape:'arch',dx:0,dy:0,z:.16+.02,w:.18,h:.20,d:.04,color:'cream'}
  ]});
  add(tag+'-roof','pyramid',[x,G+1.12,z],{w:.40,h:.38,color:'emerald'});
 }
 // ---- 10. central tent tower: tiers, belfry, cone and golden onion --------
 const cc0=[];
 for(const f of [-1,1]){
  cc0.push(...archWin(.37,f,0,0,.30,.34));
  cc0.push({dx:0,dy:.185,w:.54,h:.05,t:.035,color:'cream2',z:f*(.37+.014)});
 }
 for(const s of [-1,1])cc0.push(...sideWin(.31,s,0,0,.30,.34));
 box('ct-0',0,G+.83,-.20,.62,.46,.74,'brick',{bevel:.045,clad:cc0});
 box('ct-ledge0',0,G+1.10,-.20,.70,.08,.80,'cream2',{bevel:.035,clad:[-1,1].flatMap(f=>grooves(f,.40,.05,[-.24,.24],0))});
 const cc1=[];
 for(const f of [-1,1]){
  cc1.push(...archWin(.35,f,0,-.14,.26,.30));
  cc1.push(...archWin(.35,f,0,.19,.22,.22));
 }
 for(const s of [-1,1]){
  cc1.push(...sideWin(.27,s,0,-.14,.26,.30));
  cc1.push(...sideWin(.27,s,0,.19,.22,.22));
 }
 box('ct-1',0,G+1.49,-.20,.54,.70,.70,'brick2',{bevel:.042,clad:cc1});
 box('ct-ledge1',0,G+1.88,-.12,.64,.08,1.04,'cream',{bevel:.035,clad:[-1,1].flatMap(f=>grooves(f,.52,.05,[-.24,0,.24],0))});
 add('ct-tent','pyramid',[0,G+2.13,.25],{w:.50,h:.42,color:'emerald'});
 const bcl=[];
 for(const f of [-1,1]){
  for(const dx of [-.17,.17])bcl.push(...archWin(.22,f,dx,0,.16,.26,'shade','cream'));
  bcl.push({dx:0,dy:0,w:.065,h:.38,t:.035,color:'brick',z:f*(.22+.015)});
  bcl.push({dx:-.30,dy:0,w:.05,h:.38,t:.035,color:'brick2',z:f*(.22+.015)},{dx:.30,dy:0,w:.05,h:.38,t:.035,color:'brick2',z:f*(.22+.015)});
 }
 for(const s of [-1,1]){
  bcl.push(...sideWin(.34,s,0,0,.16,.26,'shade','cream'));
  bcl.push({dx:s*(.34+.015),dy:0,z:-.17,w:.05,h:.38,t:.035,color:'brick',rotY:s*Math.PI/2});
  bcl.push({dx:s*(.34+.015),dy:0,z:.17,w:.05,h:.38,t:.035,color:'brick2',rotY:s*Math.PI/2});
 }
 box('ct-belfry',0,G+2.14,-.36,.68,.44,.44,'cream2',{bevel:.042,clad:bcl});
 box('ct-cornice',0,G+2.40,-.38,.70,.08,.52,'cream',{bevel:.035,clad:[-1,1].flatMap(f=>grooves(f,.26,.05,[-.20,0,.20],0))});
 const teeth=[];
 for(let k=0;k<8;k++){
  const th=k*Math.PI/4,R=.345;
  teeth.push({shape:'gable',dx:Math.sin(th)*R,dy:-.26,z:Math.cos(th)*R,rotY:th,w:.30,h:.36,d:.055,color:k%2?'emerald2':'emerald'});
 }
 add('ct-cone','cone',[0,G+2.90,-.38],{r:.42,h:.92,color:'brick',grooves:1,clad:[
  ...teeth,
  {shape:'box',dx:0,dy:.52,z:0,w:.30,h:.12,d:.30,color:'cream'},
  {shape:'box',dx:0,dy:.52,z:.162,w:.14,h:.075,d:.03,color:'sun'},
  {shape:'box',dx:0,dy:.52,z:-.162,w:.14,h:.075,d:.03,color:'sun'},
  {shape:'box',dx:.162,dy:.52,z:0,w:.03,h:.075,d:.14,color:'sun'},
  {shape:'box',dx:-.162,dy:.52,z:0,w:.03,h:.075,d:.14,color:'sun'},
  ...stripes(10,['sun','sun2'],.215,.346).map(c=>({...c,dy:.75})),
  {shape:'dome',dx:0,dy:1.0,z:0,r:.07,h:.16,color:'goldbright'},
  {shape:'bud',dx:0,dy:1.095,z:0,r:.03,h:.07,color:'goldpale'}
 ]});
  return enlarge(parts,baseTop,KX,KY);
}
export default saintBasil;
