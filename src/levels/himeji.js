// Level 06: wooden Himeji Castle ("white heron" keep) on a stepped stone
// rampart. The flat concept sheet is rebuilt in full depth:
//   - a four-bay stone rampart in two battered courses, a central keep plinth
//     of three blocks and a red-posted gatehouse porch with a sage gable;
//   - a four-storey plaster keep. Each storey is one plaster wall drum carrying
//     a three-block overhanging sage eave and a darker roof shoulder, so every
//     roof reads as a stepped hip wrapping the narrower storey above;
//   - a plaster-filled chidori-hafu gable on the third roof and a ridge gable
//     on top with a sage ridge cap and golden shachihoko at both ends;
//   - two two-storey corner turrets, each with its own sage gable and gold tip.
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
export function himeji(baseTop){
 const KX=1.15,KY=1.1;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.045,...extra});
 const B=baseTop;
 const groove=(face,depth,h,dxs)=>dxs.map(dx=>({face,dx,dy:0,w:.012,h,color:'groove',plain:true,t:.012,z:face*(depth/2+.002)}));
 // ---- 1. stone rampart: two battered courses of four bays ----------------
 const bays=[-1.90,-.63,.63,1.90];
 bays.forEach((x,i)=>box('base-row1-'+i,x,B+.11,0,1.24,.22,1.56,'cream2',{clad:[-1,1].flatMap(face=>[
  ...groove(face,1.56,.15,[-.32,.32]),
  {face,dx:0,dy:.095,w:1.22,h:.04,t:.02,color:'shade',plain:true,z:face*(.78+.002)}
 ])}));
 bays.forEach((x,i)=>box('base-row2-'+i,x,B+.32,0,1.20,.20,1.34,'cream',{clad:[-1,1].flatMap(face=>[
  ...groove(face,1.34,.13,[-.30,.30]),
  ...(i===1||i===2?[{face,dx:i===1?.27:-.27,dy:.0,w:.12,h:.13,t:.03,color:'slate',rad:.025,z:face*(.67+.016)}]:[])
 ])}));
 const rampTop=B+.42;
 [-.84,0,.84].forEach((x,i)=>box('keep-plinth-'+i,x,rampTop+.09,0,.84,.18,1.34,'cream2',{bevel:.04,clad:[-1,1].flatMap(face=>[
  {face,dx:0,dy:0,w:.012,h:.14,t:.012,color:'groove',plain:true,z:face*(.67+.002)}
 ])}));
 let y=rampTop+.18; // keep plinth top
 // ---- 2. four-storey keep ------------------------------------------------
 const windowRow=(face,bw,D,count,dy,size=[.13,.115])=>{const a=[];for(let i=0;i<count;i++){
  const dx=count===1?0:-bw/2+.26+i*(bw-.52)/(count-1);
  a.push({face,dx,dy,w:size[0],h:size[1],t:.03,color:'shade',rad:.022,z:face*(D/2+.014)});
 }return a};
 const wallClads=(W,H,D,idx)=>{
  const clads=[];
  for(const face of [-1,1]){
   clads.push(...windowRow(face,W,D,Math.max(2,Math.round(W/.40)),.03));
   for(const s of [-1,1])clads.push({face,dx:s*(W/2-.10),dy:-.01,w:.09,h:H-.15,t:.06,color:s<0?(idx%2?'red':'red2'):(idx%2?'red2':'red'),rad:.025,z:face*(D/2+.03)});
   for(const s of [-1,1])clads.push({face,dx:s*W*.22,dy:-.02,w:.075,h:H*.6,t:.045,color:'red2',rad:.02,z:face*(D/2+.024)});
   clads.push({face,dx:0,dy:-H/2+.05,w:W-.08,h:.012,t:.012,color:'groove',plain:true,z:face*(D/2+.002)});
  }
  return clads;
 };
 const storeys=[
  {tag:'keep-1',W:2.40,D:1.36,H:.44,sw:3.02,sd:1.94,sh:.09,rw:2.56,rd:1.52,rh:.13},
  {tag:'keep-2',W:2.10,D:1.24,H:.42,sw:2.72,sd:1.82,sh:.09,rw:2.28,rd:1.40,rh:.13},
  {tag:'keep-3',W:1.82,D:1.10,H:.40,sw:2.44,sd:1.76,sh:.09,rw:2.02,rd:1.56,rh:.13}
 ];
 function buildStorey(s,index){
  const {tag,W,D,H}=s,yBase=y;
  box(tag+'-wall',0,yBase+H/2,0,W,H,D,'plaster',{clad:wallClads(W,H,D,index)});
  y+=H;
  // overhanging sage eave: one long timber with upturned tips and seams
  const yEave=y,tips=[];
  for(const face of [-1,1]){
   for(const side of [-1,1])tips.push({face,dx:side*(s.sw/2-.18),dy:.03,w:.30,h:.08,t:.12,color:'tile2',rad:.028,rotZ:-face*side*.36});
   for(const sx of [-1,1])tips.push({face,dx:sx*s.sw/6,dy:0,w:.012,h:.055,color:'groove',plain:true,t:.012,z:face*(s.sd/2+.002)});
  }
  box(tag+'-eave',0,yEave+s.sh/2,0,s.sw,s.sh,s.sd,'tile',{bevel:.035,clad:tips});
  y+=s.sh;
  // darker roof shoulder the next storey stands on
  const rClads=[];
  for(const face of [-1,1]){
   for(const sx of [-1,1])rClads.push({face,dx:sx*s.rw/6,dy:0,w:.012,h:.10,color:'groove',plain:true,t:.012,z:face*(s.rd/2+.002)});
   rClads.push({face,dx:0,dy:.0,w:s.rw-.06,h:.02,t:.02,color:'tile',rad:.01,z:face*(s.rd/2+.012)});
  }
  box(tag+'-roof',0,y+s.rh/2,0,s.rw,s.rh,s.rd,'tile2',{bevel:.035,clad:rClads});
  y+=s.rh;
 }
 buildStorey(storeys[0],0);
 buildStorey(storeys[1],1);
 buildStorey(storeys[2],2);
 // third-roof front gable (chidori-hafu): green gable with plaster infill
 add('keep-gable-front','gable',[0,y+.13,.66],{w:.86,h:.26,d:.42,color:'tile',clad:[
  {shape:'gable',dx:0,dy:-.02,z:.215,w:.60,h:.17,d:.05,color:'plaster'}
 ]});
 // fourth storey
 {
  const tag='keep-4',W=1.54,D=.90,H=.38;
  box(tag+'-wall',0,y+H/2,0,W,H,D,'plaster',{clad:wallClads(W,H,D,3)});
  y+=H;
  box(tag+'-eave',0,y+.045,0,2.16,.09,1.48,'tile',{bevel:.035,clad:[-1,1].flatMap(face=>[
   ...[-1,1].map(side=>({face,dx:side*(1.08-.18),dy:.03,w:.28,h:.075,t:.11,color:'tile2',rad:.026,rotZ:-face*side*.36})),
   ...[-.36,.36].map(dx=>({face,dx,dy:0,w:.012,h:.055,color:'groove',plain:true,t:.012,z:face*(.74+.002)}))
  ])});
  y+=.09;
 }
 // top ridge roof: a rotated gable so its ridge runs across the keep; the
 // ridge cap and golden shachihoko are clads (local z -> world x).
 add('keep-roof-top','gable',[0,y+.24,0],{w:1.42,h:.48,d:2.10,color:'tile',euler:[0,Math.PI/2,0],clad:[
  {shape:'box',dx:0,dy:.255,z:0,w:.18,h:.12,d:2.14,color:'tile2'},
  {shape:'bud',dx:0,dy:.37,z:-1.05,r:.08,h:.21,color:'goldbright'},
  {shape:'bud',dx:0,dy:.37,z:1.05,r:.08,h:.21,color:'goldbright'},
  {shape:'bud',dx:0,dy:.405,z:-1.05,r:.048,h:.11,color:'goldpale'},
  {shape:'bud',dx:0,dy:.405,z:1.05,r:.048,h:.11,color:'goldpale'}
 ]});
 y+=.48;
 // ---- 3. two corner turrets ----------------------------------------------
 const T=2.16;
 for(const s of [-1,1]){
  const tag=s<0?'turretL':'turretR',cx=s*T;
  box(tag+'-plinth',cx,rampTop+.05,0,.96,.10,1.16,'cream2',{bevel:.04,clad:[-1,1].flatMap(face=>[
   {face,dx:0,dy:0,w:.012,h:.07,t:.012,color:'groove',plain:true,z:face*(.58+.002)}
  ])});
  let ty=rampTop+.10;
  // storey A
  box(tag+'-wallA',cx,ty+.23,0,.84,.46,1.12,'plaster',{clad:wallClads(.84,.46,1.12,0)});
  ty+=.46;
  box(tag+'-eaveA',cx,ty+.04,0,1.26,.08,1.52,'tile',{bevel:.032,clad:[-1,1].flatMap(face=>[-1,1].map(side=>(
   {face,dx:side*.47,dy:.025,w:.26,h:.07,t:.10,color:'tile2',rad:.024,rotZ:-face*side*.36}
  )))});
  ty+=.08;
  box(tag+'-roofA',cx,ty+.06,0,1.00,.12,1.22,'tile2',{bevel:.032});
  ty+=.12;
  // storey B
  box(tag+'-wallB',cx,ty+.19,0,.74,.38,.96,'plaster',{clad:wallClads(.74,.38,.96,1)});
  ty+=.38;
  box(tag+'-eaveB',cx,ty+.04,0,1.10,.08,1.30,'tile',{bevel:.032});
  ty+=.08;
  add(tag+'-roof','gable',[cx,ty+.15,0],{w:.92,h:.30,d:1.12,color:'tile',clad:[
   {shape:'gable',dx:0,dy:-.015,z:.57,w:.62,h:.20,d:.05,color:'plaster'},
   {shape:'gable',dx:0,dy:-.015,z:-.57,w:.62,h:.20,d:.05,color:'plaster'},
   {shape:'bud',dx:0,dy:.22,z:0,r:.052,h:.13,color:'goldbright'}
  ]});
 }
 // ---- 4. central gatehouse porch on the rampart -------------------------
 for(const s of [-1,1])box('porch-post-'+s,s*.30,B+.27,1.02,.15,.54,.16,'red',{bevel:.036});
 box('porch-lintel',0,B+.54+.05,1.02,.94,.10,.22,'cream2',{bevel:.036});
 add('porch-roof','gable',[0,B+.64+.12,1.02],{w:1.04,h:.24,d:.32,color:'tile',clad:[
  {shape:'gable',dx:0,dy:-.015,z:.165,w:.70,h:.145,d:.05,color:'plaster'}
 ]});
 return enlarge(parts,baseTop,KX,KY);
}
export default himeji;
