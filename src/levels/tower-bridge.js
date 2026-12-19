// Level 05: wooden Tower Bridge on a two-tower bascule plan.
// The concept sheet is a flat elevation; here each tower is a real square
// masonry stack with depth, the high-level walkways are two parallel beam
// bridges resting on projecting tower bands, and the lower roadway is a
// four-bay slate-blue truss girder carried by tower footings and three stub
// piers. Approach abutments on both sides carry slate struts as relief.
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
export function towerBridge(baseTop){
 const KX=1.12,KY=1.1;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.045,...extra});
 const B=baseTop,TX=1.72,W=.78,D=.82;
 const PH=.34,TA=.66,RB=.13,TB=.60,RB2=.13,TC=.60,BAND=.14,CROWN=.20;
 const roofH=.78,roofW=.56;
 // Arched window relief on both faces of a tower tier: a raised cream frame
 // with a recessed dark arch inside so the openings read as real niches.
 const windowClads=(dy,w,h,depth)=>{
  const clads=[];
  for(const face of [-1,1]){
   clads.push({face,dx:0,dy,z:face*(depth/2+.012),w:w+.09,h:h+.09,t:.03,color:'cream2',rad:.032});
   clads.push({shape:'arcade',dx:0,dy,z:face*(depth/2+.030),w,h,d:.03,open:w*.60,jamb:h*.44,color:'shade'});
  }
  return clads;
 };
 // ---- 1. Two masonry towers -------------------------------------------------
 let bandTop=B, crownTop=B;
 for(const s of [-1,1]){
  const cx=s*TX,tag=s<0?'towerL':'towerR';
  // Broad plinth with a slate-blue belt; the roadway girder bears on its top.
  box(tag+'-plinth',cx,B+PH/2,0,1.04,PH,1.00,'cream2',{clad:[-1,1].flatMap(face=>[
   {face,dx:0,dy:.075,w:.88,h:.12,t:.055,color:'slate',rad:.03},
   {face,dx:-.24,dy:-.02,w:.012,h:PH-.08,t:.012,color:'groove',plain:true,z:face*.503},
   {face,dx:0,dy:-.02,w:.012,h:PH-.08,t:.012,color:'groove',plain:true,z:face*.503},
   {face,dx:.24,dy:-.02,w:.012,h:PH-.08,t:.012,color:'groove',plain:true,z:face*.503}
  ])});
  let y=B+PH;
  // lower storey: round-headed window
  box(tag+'-tierA',cx,y+TA/2,0,W,TA,D,'cream',{clad:windowClads(0,.34,.50,D)});
  y+=TA;
  box(tag+'-redA',cx,y+RB/2,0,.86,RB,.90,'red',{bevel:.04});
  y+=RB;
  // middle storey
  box(tag+'-tierB',cx,y+TB/2,0,W,TB,D,'cream2',{clad:windowClads(0,.32,.44,D)});
  y+=TB;
  box(tag+'-redB',cx,y+RB2/2,0,.86,RB2,.90,'red2',{bevel:.04});
  y+=RB2;
  // upper belfry with a wider opening
  box(tag+'-tierC',cx,y+TC/2,0,W,TC,D,'cream',{clad:windowClads(0,.40,.44,D)});
  y+=TC;
  // projecting slate band: the high walkway rails rest on its top
  box(tag+'-band',cx,y+BAND/2,0,1.10,BAND,.94,'slate',{bevel:.042});
  y+=BAND;bandTop=y;
  // crenellated parapet crown
  const crownClad=[];
  for(const face of [-1,1]){
   for(const dx of [-.30,-.10,.10,.30])crownClad.push({face,dx,dy:CROWN/2+.005,w:.14,h:.11,t:.07,color:'cream',rad:.028});
   crownClad.push({face,dx:0,dy:-.02,w:.012,h:CROWN-.04,t:.012,color:'groove',plain:true,z:face*(.80/2+.002)});
  }
  box(tag+'-crown',cx,y+CROWN/2,0,.86,CROWN,.80,'cream2',{clad:crownClad});
  y+=CROWN;crownTop=y;
  // four corner pinnacles with slate caps and gold tips (caps are relief)
  for(const px of [-.36,.36])for(const pz of [-.30,.30]){
   box(tag+'-pin-'+px+'-'+pz,cx+px,crownTop+.16,pz,.12,.32,.12,'cream',{bevel:.03,clad:[
    {shape:'pyramid',dx:0,dy:.28,w:.17,h:.24,d:.11,color:'slate'},
    {shape:'bud',dx:0,dy:.455,z:0,r:.042,h:.11,color:'goldbright'}
   ]});
  }
  // steep slate main roof with gold bud finial
  add(tag+'-roof','pyramid',[cx,crownTop+roofH/2,0],{w:roofW,h:roofH,d:roofH,color:'slate',clad:[
   {shape:'bud',dx:0,dy:roofH/2+.07,z:0,r:.09,h:.18,color:'goldbright'},
   {shape:'bud',dx:0,dy:roofH/2+.11,z:0,r:.058,h:.10,color:'goldpale'}
  ]});
 }
 // ---- 2. High-level walkway: two parallel footbridges with a central house --
 const RAIL_H=.12,POST_H=.24,BEAM_H=.10,HOUSE_H=.28;
 const railY=bandTop+RAIL_H/2,postY=bandTop+RAIL_H+POST_H/2,beamY=bandTop+RAIL_H+POST_H+BEAM_H/2,houseY=bandTop+RAIL_H+HOUSE_H/2;
 for(const z of [-.20,.20])box('walk-rail-'+z,0,railY,z,2.54,RAIL_H,.30,'cream',{bevel:.04});
 for(const z of [-.20,.20])for(const x of [-1.06,-.50,.50,1.06]){
  box('walk-post-'+x+'-'+z,x,postY,z,.10,POST_H,.10,'cream2',{bevel:.028});
 }
 for(const z of [-.20,.20])for(const s of [-1,1]){
  box('walk-beam-'+s+'-'+z,s*.77,beamY,z,1.00,BEAM_H,.18,'slate',{bevel:.034,clad:[
   {face:1,dx:0,dy:.0,w:1.00,h:.04,t:.05,color:'slate2',rad:.018},
   {face:-1,dx:0,dy:.0,w:1.00,h:.04,t:.05,color:'slate2',rad:.018}
  ]});
 }
 // central gatehouse spanning both walkways
 box('walk-house',0,houseY,0,.50,HOUSE_H,.70,'cream2',{clad:[-1,1].flatMap(face=>[
  {face,dx:0,dy:-.02,z:face*(.35+.008),w:.28,h:.24,t:.02,color:'shade',rad:.025},
  {face,dx:0,dy:-.02,z:face*(.35+.022),w:.18,h:.16,t:.02,color:'goldbright',rad:.018}
 ])});
 add('walk-roof','gable',[0,houseY+HOUSE_H/2+.13,0],{w:.50,h:.26,d:.82,color:'cream'});
 // ---- 3. Lower roadway: blue truss girder, deck slab and slate kerb ---------
 for(const x of [-.60,0,.60])box('pier-'+x,x,B+PH/2,0,.36,PH,.74,'cream2',{bevel:.04,clad:[-1,1].flatMap(face=>[
  {face,dx:0,dy:.08,w:.32,h:.06,t:.04,color:'slate',rad:.02},
  {face,dx:0,dy:-.05,w:.012,h:.20,t:.012,color:'groove',plain:true,z:face*(.37+.002)}
 ])});
 const trussClads=[];
 for(const face of [-1,1]){
  const z=face*(.31+.034);
  trussClads.push({face,dx:0,dy:.105,w:.62,h:.07,t:.03,color:'slate',rad:.024,z});
  trussClads.push({face,dx:0,dy:-.105,w:.62,h:.06,t:.03,color:'slate2',rad:.024,z});
  trussClads.push({face,dx:-.13,dy:0,w:.50,h:.062,t:.028,color:'slate',rotZ:.60,rad:.02,z});
  trussClads.push({face,dx:.13,dy:0,w:.50,h:.062,t:.028,color:'slate',rotZ:-.60,rad:.02,z});
 }
 const gy=B+PH;
 for(const x of [-.99,-.33,.33,.99]){
  box('girder-'+x,x,gy+.15,0,.65,.30,.62,'cream',{bevel:.04,clad:trussClads.map(c=>({...c}))});
 }
 for(const x of [-.99,-.33,.33,.99]){
  box('deck-'+x,x,gy+.30+.05,0,.63,.10,.86,'cream2',{bevel:.04,clad:[-1,1].flatMap(face=>[
   {face,dx:0,dy:.01,w:.58,h:.012,t:.012,color:'groove',plain:true,z:face*.432}
  ])});
  box('kerb-'+x,x,gy+.40+.045,0,.60,.09,.70,'slate',{bevel:.034});
 }
 // ---- 4. Approach abutments with slate struts as relief ---------------------
 for(const s of [-1,1]){
  const ax=s*2.64,tag=s<0?'approachL':'approachR';
  box(tag+'-base',ax,B+.28,0,.76,.56,.88,'cream2',{bevel:.042,clad:[-1,1].flatMap(face=>[
   {face,dx:0,dy:-.04,w:.012,h:.42,t:.012,color:'groove',plain:true,z:face*.442},
   {face,dx:-s*.26,dy:.04,w:.012,h:.42,t:.012,color:'groove',plain:true,z:face*.442},
   {face,dx:s*.26,dy:.04,w:.012,h:.42,t:.012,color:'groove',plain:true,z:face*.442}
  ])});
  box(tag+'-body',ax,B+.76,0,.60,.40,.70,'cream',{bevel:.042,clad:[-1,1].flatMap(face=>[
   {face,dx:-s*.02,dy:.02,w:1.05,h:.08,t:.04,color:'slate',rotZ:s*.62,rad:.028,z:face*(.35+.022)},
   {face,dx:-s*.22,dy:.15,w:.66,h:.07,t:.04,color:'slate2',rad:.024,z:face*(.35+.020)}
  ])});
  box(tag+'-cap',ax,B+.96+.05,0,.70,.10,.82,'slate',{bevel:.036});
 }
 return enlarge(parts,baseTop,KX,KY);
}
export default towerBridge;
