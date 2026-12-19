// Level 01: wooden Arc de Triomphe, enlarged and recoloured to match the
// concept sheet. Two massive piers (front/back rows of touching blocks) carry
// a real open arch of eleven independent voussoirs on projecting imposts,
// deep spandrel shoulders with resting gold plaques, and a layered attic:
// cream header, brick-red frieze, nine chunky dentils, a projecting cornice,
// golden attic panels framed by stacked pilasters and a chunky cap.
// All relief (pilasters, panels, quoins) is real 3D cladding, never paint.
const SX=['w','d','r','bevel','rad','dx','dz','z','t'],SY=['h','dy'];
// Scale one construction group from its local unit space into the finished
// model: horizontal by kx, vertical by ky from the group base, then lift it
// to world y = lift. Density is divided out so every block keeps its unit
// mass and the marble still bites at the tuned strength.
function scaled(list,kx,ky,lift){
 return list.map(p=>{
  const q={...p,p:[p.p[0]*kx,p.p[1]*ky+lift,p.p[2]*kx]};
  for(const k of SX)if(typeof q[k]==='number')q[k]*=kx;
  for(const k of SY)if(typeof q[k]==='number')q[k]*=ky;
  if(typeof q.seamW==='number')q.seamW*=kx;
  if(q.densityScale===undefined)q.densityScale=1/(kx*kx*ky);
  if(q.clad)q.clad=q.clad.map(c=>{const d={...c};for(const k of SX)if(typeof d[k]==='number')d[k]*=kx;for(const k of SY)if(typeof d[k]==='number')d[k]*=ky;return d;});
  return q;
 });
}
export function arcDeTriomphe(baseTop){
 const KX=1.20,KY=1.10,KG=KX*KX*KY;
 // Unit-space design (scaled by KX/KY when assembled): a broad plan with a
 // wide, deep arch ring and chunky piers.
 const depth=1.70,half=2.52,ri=1.02,ro=1.46;
 const pierW=half-ri,px=(half+ri)/2;
 const innerX=ri+.20,outerX=half-.14,panelX=px+.05;
 // ---------- 1. Piers (unit space, local y from 0) ----------
 const piers=[];
 const pAdd=(id,shape,p,props)=>piers.push({id,shape,p,...props});
 const pBox=(id,x,y,z,w,h,d,color='cream',extra={})=>pAdd(id,'box',[x,y,z],{w,h,d,color,...extra});
 let y=0;
 const footClad=(side,row,cx,cy)=>[
  {face:row,dx:side*innerX-cx,dy:.07,w:.36,h:.46,t:.12,color:'cream',rad:.05},
  {face:row,dx:side*panelX-cx,dy:.03,w:.80,h:.42,t:.13,color:'brick2',rad:.05}
 ];
 const plinthClad=(side,row,cx,cy)=>[
  {face:row,dx:side*innerX-cx,dy:.005,w:.28,h:.20,t:.11,color:'cream',rad:.05},
  {face:row,dx:side*outerX-cx,dy:.005,w:.30,h:.20,t:.11,color:'cream',rad:.05}
 ];
 // Foot: brick block with a cream inner pilaster, cream2 outer quoin and a
 // lighter brick panel. Plinth: a slim cream2 band tying the two together.
 for(const side of [-1,1])for(const row of [-1,1]){
  const z=row*depth/4,cx=side*px,cy=y+.16;
  pBox('foot-'+side+'-'+row,cx,cy,z,pierW,.32,depth/2,'brick',{bevel:.045,clad:footClad(side,row,cx,cy)});
 }
 y+=.32;
 for(const side of [-1,1])for(const row of [-1,1]){
  const z=row*depth/4,cx=side*px,cy=y+.07;
  pBox('plinth-'+side+'-'+row,cx,cy,z,pierW+.04,.14,depth/2,'cream2',{bevel:.045,clad:plinthClad(side,row,cx,cy)});
 }
 y+=.14;
 // Shaft: inner block carries a stacked pilaster (base, shaft, capital); the
 // wider outer block carries one tall cream pilaster relief.
 const SH=.71,split=.46;
 for(const side of [-1,1])for(const row of [-1,1]){
  const z=row*depth/4,cy=y+SH/2;
  const blocks=[[ri,split,'cream'],[ri+split,pierW-split,'cream2']];
  for(const [k,[x0,w,col]] of blocks.entries()){
   const cx=side*(x0+w/2),inner=k===0,clad=[];
   if(inner){
    const dx=side*innerX-cx;
    clad.push({face:row,dx,dy:-SH/2+.11,w:.44,h:.20,t:.12,color:'cream2',rad:.05});
    clad.push({face:row,dx,dy:.03,w:.42,h:.40,t:.13,color:'cream',rad:.05});
    clad.push({face:row,dx,dy:SH/2-.07,w:.46,h:.11,t:.14,color:'cream2',rad:.05});
   }else{
    const dx=side*(px+.20)-cx;
    clad.push({face:row,dx,dy:-SH/2+.07,w:.34,h:.11,t:.12,color:'cream2',rad:.05});
    clad.push({face:row,dx,dy:.04,w:.32,h:.48,t:.13,color:'cream',rad:.05});
    clad.push({face:row,dx,dy:SH/2-.05,w:.36,h:.08,t:.12,color:'cream',rad:.04});
   }
   pBox('pier-shaft-'+side+'-'+row+'-'+k,cx,cy,z,w,SH,depth/2,col,{bevel:.04,clad});
  }
 }
 y+=SH;
 for(const side of [-1,1])for(const row of [-1,1]){
  const z=row*depth/4;
  pBox('pier-cap-'+side+'-'+row,side*px,y+.065,z,pierW+.06,.13,depth/2+.02,'cream',{bevel:.045});
 }
 y+=.13;
 // Projecting belt courses: one solid block per pier per row, standing proud
 // of the pier faces by its own extra depth (front and back rows alternate
 // tone so the thick band reads from the side as well).
 const band=(id,h,colA,colB,proj)=>{
  for(const side of [-1,1])for(const row of [-1,1]){
   pBox(id+'-'+side+'-'+row,side*px,y+h/2,row*(depth/4+proj/2),pierW,h,depth/2+proj,row>0?colA:colB,{bevel:.055});
  }
  y+=h;
 };
 band('green-band',.19,'emerald','emerald2',.05);
 band('blue-band',.27,'slate','slate2',.07);
 // Springer course: a projecting inner impost stone (takes the arch foot)
 // and a plain outer block, both top-flush at the springing line.
 const IMPW=.46;
 for(const side of [-1,1])for(const row of [-1,1]){
  pBox('impost-'+side+'-'+row,side*(ri+IMPW/2),y+.10,row*(depth/4+.03),IMPW,.20,depth/2+.06,'cream2',{bevel:.05});
  const ow=pierW-IMPW;
  pBox('springer-'+side+'-'+row,side*(ri+IMPW+ow/2),y+.10,row*depth/4,ow,.20,depth/2,'cream',{bevel:.045});
 }
 y+=.20;
 const P=y;
 // Assemble piers in world space.
 const parts=scaled(piers,KX,KY,baseTop);
 // ---------- 2. Arch ring, spandrels and gold plaques (world space) ----------
 const SPR=baseTop+P*KY, RI=ri*KX, RO=ro*KX, HW=half*KX, DW=depth*KX;
 const add=(id,shape,p,props)=>parts.push({id,shape,p,densityScale:1/KG,...props});
 const wBox=(id,x,yy,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,yy,z],{w,h,d,color,bevel:.04,...extra});
 // Eleven wedge-shaped voussoirs, alternating cream tones with a taller gold keystone.
 const count=11;
 for(let i=0;i<count;i++){
  const a=i*Math.PI/count,b=(i+1)*Math.PI/count,m=(a+b)/2,rm=(RI+RO)/2,key=i===5;
  const cx=Math.cos(m)*rm,cy=Math.sin(m)*rm;
  add('arch-stone-'+i,'voussoir',[cx,SPR+cy,0],{ri:RI,ro:RO+(key?.09*KX:0),a,b,cx,cy,d:DW,color:key?'sun':(i%2?'cream2':'cream')});
 }
 // Spandrels: a full-depth lower shoulder carrying the gold plaques and a
 // recessed upper shoulder that closes the triangle up to the cornice.
 const splitH=.66*KX,upperD=1.42*KX;
 for(const side of [-1,1]){
  for(const [i,lo,hi] of [[0,0,splitH],[1,splitH,RO]]){
   const inner=Math.sqrt(Math.max(0,RO*RO-lo*lo)),x=(inner+HW)/2;
   add('spandrel-'+side+'-'+i,'spandrel',[side*x,SPR+(lo+hi)/2,0],{side,lo,hi,ro:RO,outer:HW,cx:side*x,cy:(lo+hi)/2,d:i===1?upperD:DW,color:'cream'});
  }
  const gx=(Math.sqrt(RO*RO-splitH*splitH)+HW)/2-.08*KX,gz=upperD/2+.06*KX+.004;
  for(const zside of [-1,1])wBox('spandrel-gold-'+side+'-'+zside,side*gx,SPR+splitH+.17*KY,zside*gz,.90*KX,.34*KY,.12*KX,zside>0?'goldbright':'goldbright2',{bevel:.045});
 }
 // ---------- 3. Entablature (unit space from 0, lifted onto the arch) ----------
 const ent=[];
 const eBox=(id,x,yy,z,w,h,d,color,extra={})=>ent.push({id,shape:'box',p:[x,yy,z],w,h,d,color,...extra});
 let ey=0;
 const course=(id,h,w,d,color,n=3,vis=null)=>{
  const gap=vis&&vis.gap!==undefined?vis.gap:.016,extra=vis?(vis.w-w)/2:0,t=vis?vis.d/2-d/2+.005:0,vh=vis&&vis.h?vis.h:h;
  for(let i=0;i<n;i++){
   const bw=w/n,cx=-w/2+bw*(i+.5),clads=[];
   eBox(id+'-'+i,cx,ey+h/2,0,bw,h,d,color,{bevel:.04});
   if(vis){
    const edge=i===0?-1:i===n-1?1:0;
    const cw=bw-gap/2+(edge?extra:0),ccx=cx+edge*extra/2;
    for(const face of [-1,1])clads.push({face,dx:ccx-cx,dy:vis.dy||0,w:cw,h:vh,t,color:vis.color||(i%2?'cream2':color),rad:vis.rad||.045});
    ent[ent.length-1].clad=clads;
   }
  }
  ey+=h;
 };
 course('arch-header',.28,5.10,1.78,'cream',3,{w:5.18,d:1.94,h:.31});
 course('red-frieze',.21,5.20,1.82,'brick',3,{w:5.26,d:1.88,h:.23,color:'brick2',rad:.05});
 course('dentil-base',.06,5.22,1.84,'cream',3,{w:5.22,d:1.92,h:.28,dy:.13,color:'shade',gap:.006,rad:.012});
 // Nine independent projecting dentils throwing the shadow line of the sheet.
 for(let i=0;i<9;i++){
  const x=(i-4)*.56;
  eBox('dentil-'+i,x,ey+.12,0,.44,.28,1.88,'cream',{bevel:.04});
  const clads=[];
  for(const face of [-1,1])clads.push({face,dx:0,w:.46,h:.29,t:.075,color:'cream',rad:.045});
  ent[ent.length-1].clad=clads;
 }
 ey+=.26;
 course('lower-cornice',.21,5.38,1.99,'cream',4,{w:5.64,d:2.20,h:.28});
 course('attic-sill',.08,5.07,1.76,'cream',3,{w:5.14,d:1.96,h:.10});
 // Attic: three gold panels (real blocks resting on cream sills) between four
 // stacked posts, every corner block slightly deeper than the inner ones.
 const atticH=.56,aw=5.06,post=.44,panel=(aw-4*post)/3;
 let x=-aw/2;
 for(let i=0;i<7;i++){
  const isPanel=i%2===1,w=isPanel?panel:post;
  if(isPanel){
   const sillH=.09,goldH=atticH-sillH;
   eBox('attic-panel-core-'+i,x+w/2,ey+atticH/2,0,w,atticH,1.15,'cream',{bevel:.035});
   for(const side of [-1,1]){
    eBox('attic-sill-'+i+'-'+side,x+w/2,ey+sillH/2,side*.72,w,sillH,.29,'cream',{bevel:.035});
    eBox('attic-gold-'+i+'-'+side,x+w/2,ey+sillH+goldH/2,side*.72,w,goldH,.29,'goldbright',{bevel:.04});
   }
  }else{
   eBox('attic-post-'+i,x+w/2,ey+atticH/2,0,w,atticH,1.73,'cream',{bevel:.04});
   const corner=i===0||i===6,hs=corner?[.18,.215,.135]:[.27,.27],gap=.016,clad=[];
   let yy=ey;
   for(const [bi,bh] of hs.entries()){
    for(const face of [-1,1])clad.push({face,dx:0,dy:yy+bh/2-(ey+atticH/2),w:w-.008,h:bh,t:.14,color:bi%2?'cream2':'cream',rad:.05});
    yy+=bh+gap;
   }
   ent[ent.length-1].clad=clad;
  }
  x+=w;
 }
 ey+=atticH;
 course('upper-cornice',.22,5.32,1.95,'cream',4,{w:5.60,d:2.20,h:.28});
 course('top-cap',.24,5.19,1.89,'cream',3,{w:5.28,d:2.02,h:.27});
 parts.push(...scaled(ent,KX,KY,SPR+RO));
 parts.kx=KX;parts.ky=KY;
 return parts;
}
export default arcDeTriomphe;
