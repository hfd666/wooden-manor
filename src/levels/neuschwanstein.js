// Level 08: wooden Neuschwanstein, the Romanesque-revival castle on a crag.
// Flat sheet rebuilt in depth: a four-bay arcade plinth with red doors and a
// blue cornice course, a terrace with a five-step stair, a slender red-column
// loggia, the palas with a projecting bay and a staircase gable in front of a
// steep slate roof, a slate-roofed wing, a blue-pyramid gatehouse, two blue
// and two red turrets, and the tall keep spire with its corbelled gallery.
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
export function neuschwanstein(baseTop){
 const KX=1.3,KY=1.1;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.04,...extra});
 const B=baseTop;
 const T=B+.65;                 // terrace deck the whole castle stands on
 const grooves=(face,halfD,h,dxs,dy=0)=>dxs.map(dx=>({dx,dy,w:.012,h,t:.012,plain:true,color:'groove',z:face*(halfD+.002)}));
 const pointed=(face,halfD,dx,dy,w,h,rise,fill='shade',frame='cream2')=>[
  {shape:'pointed',dx,dy,z:face*(halfD-.018),w:w+.10,h:h+.08,d:.05,rise:rise+.03,color:frame},
  {shape:'pointed',dx,dy,z:face*(halfD+.02),w,h,d:.05,rise,color:fill}
 ];
 const roundArch=(face,halfD,dx,dy,w,h,fill='shade',frame='cream2')=>[
  {shape:'arch',dx,dy,z:face*(halfD-.018),w:w+.10,h:h+.08,d:.05,color:frame},
  {shape:'arch',dx,dy,z:face*(halfD+.02),w,h,d:.05,color:fill}
 ];
 // A lathe cone with slate ribs and a golden pot-ball-tip finial.
 const coneClad=(hh,scale=1)=>[
  {shape:'bud',dx:0,dy:hh+.03*scale,z:0,r:.055*scale,h:.13*scale,color:'goldbright'},
  {shape:'dome',dx:0,dy:hh+.11*scale,z:0,r:.04*scale,h:.09*scale,color:'goldpale'}
 ];
 // ---- 1. arcade plinth: four bays, round arches, red end doors -----------
 // arch positions on the front/back elevation, assigned to the bay that holds them
 const bayClads=[[[-1.752,-1.152],-1.986],[[-.552],null],[[.552],null],[[1.152,1.752],1.986]];
 const bayX=[-1.602,-.534,.534,1.602];
 bayX.forEach((cx,i)=>{
  const clads=[];
  for(const f of [-1,1]){
   for(const ax of bayClads[i][0])clads.push(...roundArch(f,1.18,ax-cx,-.07,.30,.34,'shade','cream2'));
   if(bayClads[i][1]!==null)clads.push(...roundArch(f,1.18,bayClads[i][1]-cx,-.02,.18,.28,i<2?'red':'red2','cream2'));
   clads.push(...grooves(f,1.18,.44,[-.30,.30],-.01));
   clads.push({dx:0,dy:.22,w:1.02,h:.11,t:.035,color:'slate',rad:.02,z:f*(1.18+.008)});
  }
  box('plinth-'+i,cx,B+.29,0,1.056,.58,2.36,i%3===1?'cream2':'cream',{bevel:.045,clad:clads});
 });
 box('terrace',0,B+.615,0,3.70,.07,2.46,'cream2',{bevel:.038,clad:[-1,1].flatMap(f=>[
  ...grooves(f,1.23,.045,[-.55,.55],0)
 ])});
 // ---- 2. five-step stair in front, up to the terrace ----------------------
 for(let k=0;k<5;k++){
  const h=.65-k*.13,z=1.271+k*.10;
  box('stair-'+k,-.42,B+h/2,z,.60,h,.092,k%2?'cream2':'cream',{bevel:.028,clad:[-1,1].flatMap(f=>[
   {dx:0,dy:-h/2+.035,w:.52,h:.014,t:.012,plain:true,color:'groove',z:f*(.046+.002)}
  ])});
 }
 // ---- 3. red-columned loggia on the terrace --------------------------------
 [-.58,-.29,0,.29,.58].forEach((x,i)=>{
  box('col-'+i,x,T+.20,.85,.11,.40,.11,i%2?'red':'red2',{bevel:.032,clad:[
   {dx:0,dy:-.168,w:.15,h:.05,t:.15,color:'cream2',rad:.02,z:0},
   {dx:0,dy:.168,w:.155,h:.05,t:.15,color:'cream2',rad:.02,z:0}
  ]});
 });
 box('loggia-beam',0,T+.475,.85,1.42,.15,.26,'cream2',{bevel:.038,clad:[-1,1].flatMap(f=>[
  ...grooves(f,.13,.10,[-.48,-.24,0,.24,.48],.0),
  {dx:0,dy:.052,w:1.34,h:.042,t:.03,color:'slate',rad:.015,z:f*(.13+.008)}
 ])});
 // ---- 4. palas: core block, projecting window bay, stepped gable ----------
 const PAL_H=1.52;
 box('palace',0,T+PAL_H/2,.02,1.56,PAL_H,.80,'cream',{bevel:.045,clad:[-1,1].flatMap(f=>{
  const a=[];
  for(const s of [-1,1]){
   a.push(...pointed(f,.40,s*.63,.34,.14,.42,.13,'shade','cream2'));
   a.push(...pointed(f,.40,s*.63,-.16,.14,.32,.10,'shade','cream2'));
  }
  return a;
 })});
 box('bay',0,T+PAL_H/2,.51,1.02,PAL_H,.16,'cream',{bevel:.042,clad:[
  ...[-.30,0,.30].flatMap(dx=>[
   ...pointed(1,.08,dx,.34,.19,.46,.14,'shade','cream2'),
   ...pointed(1,.08,dx,-.28,.16,.22,.08,'shade','cream2')
  ]),
  {dx:-.44,dy:.02,w:.065,h:.15,t:.03,color:'red',rad:.02,z:.08+.014},
  {dx:.44,dy:.02,w:.065,h:.15,t:.03,color:'red2',rad:.02,z:.08+.014}
 ]});
 add('palace-roof','gable',[0,T+PAL_H+.30,.02],{w:1.04,h:.60,d:.84,color:'slate',clad:[
  {shape:'box',dx:0,dy:.285,z:0,w:.10,h:.06,d:.88,color:'slate2'}
 ]});
 const gableW=[.98,.82,.66,.50,.34];
 gableW.forEach((w,i)=>{
  const y=T+PAL_H+.06+i*.12,clads=[];
  for(const f of [-1,1]){
   if(i<4)clads.push({dx:-(w/2-.065),dy:0,w:.07,h:.075,t:.03,color:i%2?'red2':'red',rad:.02,z:f*(.08+.014)});
   if(i<4)clads.push({dx:w/2-.065,dy:0,w:.07,h:.075,t:.03,color:i%2?'red':'red2',rad:.02,z:f*(.08+.014)});
   clads.push({dx:0,dy:.035,w:w-.12,h:.014,t:.012,plain:true,color:'groove',z:f*(.08+.002)});
  }
  if(i===4)clads.push({shape:'bud',dx:0,dy:.10,z:0,r:.05,h:.12,color:'goldbright'},{shape:'dome',dx:0,dy:.155,z:0,r:.035,h:.08,color:'goldpale'});
  box('gable-'+i,0,y,.51,w,.12,.16,i%2?'cream':'cream2',{bevel:.032,clad:clads});
 });
 // ---- 5. slate-roofed right wing -------------------------------------------
 box('wing',1.235,T+.58,.02,.89,1.16,.84,'cream',{bevel:.045,clad:[-1,1].flatMap(f=>{
  const a=[];
  for(const row of [.30,-.06])for(const dx of [-.26,0,.26])a.push(...roundArch(f,.42,dx,row,.15,.22,'shade','cream2'));
  a.push(...grooves(f,.42,.90,[-.39,.39],0));
  return a;
 })});
 const dormers=[-.26,0,.26].flatMap(wx=>[
  {shape:'arch',dx:-.225,dy:.105,z:wx,w:.17,h:.24,d:.07,color:'cream',rotY:Math.PI/2},
  {shape:'arch',dx:-.245,dy:.10,z:wx,w:.11,h:.16,d:.06,color:'shade',rotY:Math.PI/2}
 ]);
add('wing-roof','gable',[1.245,T+1.16+.19,.02],{w:1.06,h:.38,d:.86,color:'slate',euler:[0,Math.PI/2,0],clad:[
  {shape:'box',dx:0,dy:.175,z:0,w:.09,h:.06,d:.90,color:'slate2'},...dormers
 ]});
 // ---- 6. the keep spire, centre back ---------------------------------------
 const KEEP_H=2.22;
 box('keep',0,T+KEEP_H/2,-.68,.58,KEEP_H,.58,'cream',{bevel:.045,clad:[-1,1].flatMap(f=>[
  ...[.35,.62,.88].flatMap(dy=>pointed(f,.29,0,dy,.13,.24,.08,'shade','cream2')),
  ...grooves(f,.29,KEEP_H-.22,[-.19,.19],0)
 ])});
 box('keep-gallery',0,T+KEEP_H+.09,-.68,.86,.18,.86,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>[
  ...[-.23,0,.23].flatMap(dx=>roundArch(f,.43,dx,0,.15,.15,'shade','cream')),
  ...grooves(f,.43,.13,[-.34,.34],0)
 ])});
 add('keep-cone','cone',[0,T+KEEP_H+.18+.44,-.68],{r:.46,h:.88,color:'slate',grooves:2,clad:coneClad(.44,1.05)});
 // ---- 7. flanking towers: left blue cone, right red cone -------------------
 for(const [tag,x,z,hTop,cr,ch,cCol] of [['towerL',-1.16,-.82,1.86,.43,.88,'slate'],['towerR',1.21,-.82,1.96,.44,.86,'red']]){
  const sw=tag==='towerL'?.56:.54;
  const wys=tag==='towerL'?[.22,.66]:[.28,.72];
  box(tag+'-shaft',x,T+hTop/2,z,sw,hTop,sw,'cream',{bevel:.045,clad:[-1,1].flatMap(f=>[
   ...wys.flatMap(dy=>pointed(f,sw/2,0,dy,.15,.28,.09,'shade','cream2')),
   ...grooves(f,sw/2,hTop-.24,[sw/2-.09,-(sw/2-.09)],0)
  ])});
  box(tag+'-gallery',x,T+hTop+.09,z,.80,.18,.80,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>[
   ...[-.23,0,.23].flatMap(dx=>roundArch(f,.40,dx,0,.15,.15,'shade','cream')),
   ...grooves(f,.40,.13,[-.32,.32],0)
  ])});
  add(tag+'-cone','cone',[x,T+hTop+.18+ch/2,z],{r:cr,h:ch,color:cCol,grooves:2,clad:coneClad(ch/2)});
 }
 // ---- 8. blue-pyramid gatehouse, front left --------------------------------
 box('gate',-1.26,T+.51,.50,.62,1.02,.68,'cream2',{bevel:.045,clad:[-1,1].flatMap(f=>[
  ...roundArch(f,.34,0,.16,.23,.34,'shade','cream'),
  ...[-.15,.15].flatMap(dx=>roundArch(f,.34,dx,-.32,.14,.20,'shade','cream')),
  ...grooves(f,.34,.88,[-.23,.23],0)
 ])});
 add('gate-roof','pyramid',[-1.26,T+1.29,.50],{w:.82,h:.54,color:'slate',clad:[
  {shape:'bud',dx:0,dy:.29,z:0,r:.05,h:.12,color:'goldbright'},
  {shape:'dome',dx:0,dy:.35,z:0,r:.035,h:.08,color:'goldpale'}
 ]});
 // ---- 9. front turrets: blue slate pyramid and red cone --------------------
 box('turretB',.95,T+.46,.80,.44,.92,.44,'cream',{bevel:.04,clad:[-1,1].flatMap(f=>[
  ...[.16,-.14].flatMap(dy=>pointed(f,.22,0,dy,.15,.21,.07,'shade','cream2')),
  ...grooves(f,.22,.78,[-.14,.14],0)
 ])});
 add('turretB-roof','pyramid',[.95,T+1.15,.80],{w:.58,h:.46,color:'slate',clad:[
  {shape:'bud',dx:0,dy:.25,z:0,r:.045,h:.11,color:'goldbright'},
  {shape:'dome',dx:0,dy:.31,z:0,r:.032,h:.07,color:'goldpale'}
 ]});
 box('turretR',1.58,T+.46,.90,.46,.92,.46,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>[
  ...[.19,-.10].flatMap(dy=>pointed(f,.23,0,dy,.13,.21,.07,'shade','cream')),
  ...grooves(f,.23,.78,[-.14,.14],0)
 ])});
 add('turretR-roof','cone',[1.58,T+.92+.31,.90],{r:.29,h:.62,color:'red',grooves:1,clad:[
  {shape:'bud',dx:0,dy:.34,z:0,r:.045,h:.11,color:'goldbright'},
  {shape:'dome',dx:0,dy:.415,z:0,r:.032,h:.07,color:'goldpale'}
 ]});
 return enlarge(parts,baseTop,KX,KY);
}
export default neuschwanstein;
