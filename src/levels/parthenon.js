// Level 02: wooden Parthenon on a three-step stylobate.
// Assembly logic follows real timber construction:
//   - three staggered crepidoma courses with a flush three-step stair and
//     cheek posts; every course is split into jointed blocks;
//   - ten columns (six front, four staggered rear) each built from a square
//     plinth, torus base, tapered shaft, wide cushion echinus and square
//     abacus, stacked in real contact;
//   - a five-block gold architrave carries a recessed slate-blue frieze whose
//     block joints are pinned by narrow cream triglyphs on the column axes,
//     topped by a two-layer projecting cream cornice;
//   - a solid gable core carries a wide golden tympanum (two sloping gold
//     cheeks flanking a cream center block), two slopes of three sage planks
//     each and a small flush ridge cap.
// Blocks touch face-to-face (no painted lines). Rounded bevels create real V
// joints, and the core/underlayers behind them catch shadows at every seam.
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
  if(typeof q.seamW==='number')q.seamW*=kx;
  if(q.clad)q.clad=q.clad.map(c=>{const d={...c};for(const k of SCALE_X)if(typeof d[k]==='number')d[k]*=kx;for(const k of SCALE_Y)if(typeof d[k]==='number')d[k]*=ky;return d;});
  q.densityScale=1/(kx*kx*ky);
  return q;
 });
 out.kx=kx;out.ky=ky;
 return out;
}
export function parthenon(baseTop){
 const KX=1.17,KY=1.05;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.04,...extra});
 const column=(id,x,y,z,r,h,color='cream',extra={})=>add(id,'column',[x,y,z],{r,h,color,...extra});
 // A course of touching blocks; optional dark cores behind the joints turn
 // each block's rounded bevel into a crisp shadowed seam.
 const row=(prefix,y,h,W,D,widths,colors,z=0,{seam=false,extra={}}={})=>{
  let x=-W/2;
  widths.forEach((w,i)=>{box(prefix+'-'+i,x+w/2,y+h/2,z,w,h,D,colors[i%colors.length],{...extra,...(seam?{seamW:w+.025}:{})});x+=w;});
 };
 let y=baseTop;
 // 1. Crepidoma: three staggered courses (3 / 4 / 3 blocks). The top course is
 // split 0.78 + 3.50 + 0.78 so every column plinth sits fully on one block.
 const tierH=.18,tier1=5.50,tier2=5.26,tier3=5.06,D1=2.92,D2=2.76,D3=2.60;
 row('base-tier-1',y,tierH,tier1,D1,[tier1/3,tier1/3,tier1/3],['cream2','cream','cream2'],0,{seam:true});
 y+=tierH;
 row('base-tier-2',y,tierH,tier2,D2,[tier2/4,tier2/4,tier2/4,tier2/4],['cream','cream2','cream2','cream'],0,{seam:true});
 y+=tierH;
 row('base-tier-3',y,tierH,tier3,D3,[.78,3.50,.78],['cream2','cream','cream2'],0,{seam:true});
 y+=tierH;
 const stylo=y;
 // Flush central stair: every tread is carried by the tier behind it and the
 // tread below; chunky cheek posts flank the flight.
 const stairY=baseTop;
 box('stair-0',0,stairY+tierH*.5,D1/2+.18,2.10,tierH,.36,'cream',{bevel:.05});
 box('stair-1',0,stairY+tierH*1.5,D2/2+.15,1.76,tierH,.30,'cream2',{bevel:.05});
 box('stair-2',0,stairY+tierH*2.5,D3/2+.11,1.40,tierH,.22,'cream',{bevel:.05});
 for(const side of [-1,1])for(const level of [0,1]){
  box('stair-cheek-'+side+'-'+level,side*1.17,stairY+tierH*(level+.5),D1/2+.17,.24,tierH,.34,'cream2',{bevel:.05});
 }
 // 2. Columns: 6 front (z=+.78) and 4 staggered rear (z=-.68); plinth, torus
 // base, tapered shaft, cushion echinus and square abacus in real contact.
 const colXs=[-2.18,-1.31,-.44,.44,1.31,2.18],backXs=[-1.98,-.86,.86,1.98];
 const PL=.10,BS=.11,SH=1.50,EC=.13,AB=.16;
 const colRows=[{tag:'front',z:.78,xs:colXs,shaft:'cream',cap:'cream'},{tag:'back',z:-.68,xs:backXs,shaft:'cream2',cap:'cream2'}];
 for(const rowDef of colRows)for(const [i,x] of rowDef.xs.entries()){
  const tag='col-'+rowDef.tag+'-'+i;
  box(tag+'-plinth',x,stylo+PL/2,rowDef.z,.64,PL,.64,'cream2',{bevel:.045});
  column(tag+'-base',x,stylo+PL+BS/2,rowDef.z,.335,BS,'cream');
  column(tag+'-shaft',x,stylo+PL+BS+SH/2,rowDef.z,.235,SH,rowDef.shaft,{taper:.14});
  column(tag+'-echinus',x,stylo+PL+BS+SH+EC/2,rowDef.z,.335,EC,'cream2');
  box(tag+'-abacus',x,stylo+PL+BS+SH+EC+AB/2,rowDef.z,.70,AB,.70,rowDef.cap,{bevel:.04});
 }
 y=stylo+PL+BS+SH+EC+AB;
 // 3. Entablature: five flat gold architrave blocks spanning both colonnades
 // flush with the abaci, a recessed slate-blue frieze in five bays whose
 // joints are pinned by narrow cream triglyphs on every column axis.
 const entZ=.05,archH=.30,friezeH=.26;
 row('architrave',y,archH,5.12,2.28,[5.12/5,5.12/5,5.12/5,5.12/5,5.12/5],['goldbright','goldbright2'],entZ,{extra:{bevel:.028}});
 y+=archH;
 // Five slate-blue frieze blocks; narrow cream triglyph posts pinned on the
 // column axes as relief cladding, so the blue metopes dominate as drawn.
 const bayW=.88,friezeW=4.40,friezeD=2.10;
 row('frieze',y,friezeH,friezeW,friezeD,[bayW,bayW,bayW,bayW,bayW],['slate','slate2'],entZ,{extra:{bevel:.035}});
 for(const [i,x] of colXs.entries()){
  // Attach each triglyph to the nearest frieze block centre so it rides with it.
  const bi=x<-.44?0:x<0?1:x<.44?2:x<1.31?3:4,fc=[-1.76,-.88,0,.88,1.76][bi];
  const c=parts[parts.length-5+bi].clad||(parts[parts.length-5+bi].clad=[]);
  for(const face of [-1,1])c.push({face,dx:x-fc,dy:0,w:.26,h:friezeH-.02,t:.10,color:face>0?'cream':'cream2',rad:.03});
 }
 y+=friezeH;
 // 4. Two-layer cornice: a slim bed molding and a deep three-block corona.
 const bedH=.09,coronaH=.20,cornW=5.68,cornD=2.62;
 box('cornice-bed',0,y+bedH/2,entZ,5.34,bedH,2.42,'cream2',{bevel:.035});
 y+=bedH;
 row('cornice',y,coronaH,cornW,cornD,[cornW/3,cornW/3,cornW/3],['cream','cream2','cream'],entZ,{seam:true,extra:{bevel:.04}});
 y+=coronaH;
 const corniceTop=y;
 // 5. Pediment: solid cream gable core; a wide golden band (two sloping gold
 // cheeks flanking a taller cream center block) rests on the cornice in front
 // of the gable face, leaving a cream frame around the tympanum.
 const gableW=5.10,gableH=1.14,gableD=2.04,gableFront=entZ+gableD/2;
 add('gable-core','gable',[0,corniceTop+gableH/2,entZ],{w:gableW,h:gableH,d:gableD,color:'cream'});
 const tympBase=corniceTop+.12,tympD=.14,tympZ=gableFront+.02+tympD/2;
 box('tympanum-center',0,tympBase+.31,tympZ,.32,.62,tympD,'cream',{bevel:.035});
 add('tympanum-gold--1','trapezoid',[-.53,tympBase+.23,tympZ],{w:.74,h:.46,slant:.24,d:tympD,color:'goldbright'});
 add('tympanum-gold-1','trapezoid',[.53,tympBase+.23,tympZ],{w:.74,h:.46,slant:-.24,d:tympD,color:'goldbright'});
 // 6. Sage roof planks rest on the gable's physical slope: three touching
 // segments per side, capped by a small flush cream ridge block.
 const slopeW=gableW-.03,slopeH=gableH-.02,half=slopeW/2,th=Math.atan2(slopeH,half),cs=Math.cos(th),sn=Math.sin(th);
 const L=Math.hypot(half,slopeH),plankL=L/3,plankT=.18,plankD=2.20,roofZ=entZ,roofLift=plankT/2+.008;
 for(const side of [-1,1]){
  const ex=side*half,ey=corniceTop;
  for(let i=0;i<3;i++){
   const t=plankL*(i+.5);
   const px=ex+(-side*cs)*t+(side*sn)*roofLift;
   const py=ey+sn*t+cs*roofLift;
   add('roof-'+side+'-'+i,'box',[px,py,roofZ],{w:plankL-.008,h:plankT,d:plankD,color:i%2?'sage2':'sage',euler:[0,0,-side*th],bevel:.045});
  }
 }
 box('ridge-cap',0,corniceTop+slopeH+.27,roofZ,.42,.16,2.26,'cream',{bevel:.05});
 return enlarge(parts,baseTop,KX,KY);
}
export default parthenon;
