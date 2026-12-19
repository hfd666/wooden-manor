// Level 03: wooden Colosseum, built on a circular ring plan of 14 wide bays
// (viewed from the game's 3/4 angle it reads as the oval of the concept sheet).
// The model follows the concept sheet: a slate-blue and cream plinth in a
// two-blue + one-cream rhythm; two tiers of tall arcades with real doorway
// openings, raised voussoir rings with a taller keystone, and chunky piers
// whose olive-green capitals straddle each bay corner (the left/back half
// rises two extra storeys, the right/front half stops at a lower cornice);
// segmented brick-red bands, a projecting cream cornice, and a tall attic of
// golden panels framed by cream pilasters under a chunky cap. Inside, the
// right half carries a half-ring arcade whose small-arch parapet peeks over
// the low outer wall, and a shaded timber arena floor fills the ring.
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
export function colosseum(baseTop){
 const KX=1.22,KY=1.06;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 // A bay sits on the apothem plane; local +x runs along the tangent (toward
 // the previous bay's corner), local +z points outward along the normal.
 function circleRing(R,n){
  const dA=Math.PI*2/n,chord=2*R*Math.sin(dA/2),ap=R*Math.cos(dA/2),bays=[];
  for(let i=0;i<n;i++){
   const t=Math.PI/2+i*dA,nx=Math.cos(t),nz=Math.sin(t);
   bays.push({i,t,cx:ap*nx,cz:ap*nz,nx,nz,tx:nz,tz:-nx,yaw:Math.atan2(nx,nz)});
  }
  return {R,n,dA,chord,ap,bays,tanHalf:Math.tan(Math.PI/n),halfTurn:Math.PI/n};
 }
 const place=(id,bay,shape,y,props,lx=0,lz=0,extraYaw=0)=>add(id,shape,[bay.cx+bay.nx*lz+bay.tx*lx,y,bay.cz+bay.nz*lz+bay.tz*lx],{yaw:bay.yaw+extraYaw,...props});
 // Arch opening dimensions exactly as geometryFor/collidersFor compute them.
 const archDims=(w,h,open,jamb)=>{const ww=w-.042,hh=h-.042,r=Math.min(open/2,ww*.44,(h-.06)*.6),j=Math.min(jamb,hh*.72,hh-r-.06);return {r,j,hh};};
 // Raised voussoir ring around one doorway: n chunky wedges with a taller,
 // lighter keystone, sitting proud of the panel face (real relief, not paint).
 const archRing=(w,h,open,jamb,depth,n=7)=>{
  const {r,j,hh}=archDims(w,h,open,jamb),cy=-hh/2+j,clads=[],z=depth/2-.012;
  for(let k=0;k<n;k++){
   const a=k*Math.PI/n,b=(k+1)*Math.PI/n,key=k===Math.floor(n/2);
   clads.push({shape:'voussoir',dx:0,dy:cy,z,ri:r-.03,ro:r+(key?.19:.155),a,b,cx:0,cy,d:.11,color:key?'cream2':(k%2?'cream2':'cream')});
  }
  return clads;
 };
 // One pier as projecting cladding straddling the bay's corner: every bay
 // contributes its right-hand half and each pair fuses into a chunky column.
 // Vertical rhythm: foot block, two shaft courses, neck band, capital.
 const pierClads=(chord,w,h,open,jamb,depth,halfTurn,{cap='cream',capH=.20,simple=false}={})=>{
  const {j,hh}=archDims(w,h,open,jamb);
  const half=(chord-open)/2,cw=half*2+.03,y0=-hh/2,clads=[];
  // All heights below are measured up from the pier foot; j is the springing.
  const at=(fromBottom,bh)=>y0+fromBottom+bh/2;
  const push=(dy,bh,width,pro,color,extra={})=>clads.push({dx:chord/2,dy,z:0,w:width,h:bh,t:depth+pro*2,color,rad:.045,rotY:halfTurn,...extra});
  const footH=.13,neckH=.075,shaftTop=j-capH-neckH,shaftH=shaftTop-footH;
  push(at(0,footH),footH,cw+.05,.055,'cream2');
  if(simple){
   push(at(footH,shaftH),shaftH,cw,.085,'cream');
  }else{
   const lo=shaftH*.44;
   push(at(footH,lo-.012),lo-.012,cw,.085,'cream');
   push(at(footH+lo+.012,shaftH-lo-.012),shaftH-lo-.012,cw,.085,'cream2');
  }
  push(at(shaftTop,neckH),neckH,cw+.045,.07,'cream2');
  push(at(j-capH,capH),capH,cw+.095,.125,cap,cap==='green'?{rad:.05}:{});
  return clads;
 };
 // ---- 1. Plinth: slate-blue pairs straddling each corner, cream between ----
 const N=14,R=2.50,outer=circleRing(R,N),chord=outer.chord,HT=outer.halfTurn;
 const fitW=(depth,gap=.012)=>chord-depth*outer.tanHalf-gap;
 const isTall=bay=>bay.t>=Math.PI/2-.001&&bay.t<3*Math.PI/2-.001;
 const PH=.30,PD=.36,yP=baseTop+PH/2;
 outer.bays.forEach((bay,i)=>{
  for(const s of [-1,1])place('plinth-blue-'+i+'-'+s,bay,'box',yP,{w:.42,h:PH,d:PD,color:i%2?'slate':'slate2',bevel:.045},chord/2+s*.228,0,HT);
  place('plinth-cream-'+i,bay,'box',yP,{w:.21,h:PH,d:PD-.04,color:'cream',bevel:.045,seamW:.26});
 });
 const baseRing=baseTop+PH;
 // ---- 2. Lower arcade, full ring, olive capitals on every pier -------------
 const H1=1.40,D1=.32,O1=.66,J1=.76,W1=fitW(D1),y1=baseRing+H1/2;
 outer.bays.forEach((bay,i)=>{
  place('tier1-'+i,bay,'arcade',y1,{w:W1,h:H1,d:D1,open:O1,jamb:J1,color:i%2?'cream':'cream2',backW:chord,
   clad:[...archRing(W1,H1,O1,J1,D1),...pierClads(chord,W1,H1,O1,J1,D1,HT,{cap:'green'})]});
 });
 // ---- 3. Middle brick-red band: two chunky bricks per bay -------------------
 const RB=.24,RD=.36,RW=fitW(RD,.016)/2,yR=baseRing+H1+RB/2;
 outer.bays.forEach((bay,i)=>{
  for(const s of [-1,1])place('red-band-1-'+i+'-'+s,bay,'box',yR,{w:RW,h:RB,d:RD,color:(i+s)%2?'brick':'brick2',bevel:.04,seamW:chord},s*(RW/2+.008),0);
 });
 const y2=baseRing+H1+RB;
 // ---- 4. Upper arcade: left/back half taller with olive capitals, right/
 // front half lower with plain cream capitals --------------------------------
 const H2T=1.56,H2L=1.34,O2T=.68,O2L=.64,J2T=.86,J2L=.74;
 outer.bays.forEach((bay,i)=>{
  const tall=isTall(bay),H=tall?H2T:H2L,open=tall?O2T:O2L,jamb=tall?J2T:J2L;
  place('tier2-'+(tall?'tall-':'low-')+i,bay,'arcade',y2+H/2,{w:W1,h:H,d:.32,open,jamb,color:tall?(i%2?'cream':'cream2'):'cream',backW:chord,
   clad:[...archRing(W1,H,open,jamb,.32),...pierClads(chord,W1,H,open,jamb,.32,HT,{cap:tall?'green':'cream',capH:tall?.20:.16})]});
 });
 // ---- 5. Projecting cream cornice across both halves ------------------------
 const CH=.18,CD=.46,CW=fitW(CD,.026);
 outer.bays.forEach((bay,i)=>{
  const tall=isTall(bay),top=y2+(tall?H2T:H2L);
  place('cornice-2-'+i,bay,'box',top+CH/2,{w:CW,h:CH,d:CD,color:i%2?'cream2':'cream',bevel:.045,seamW:chord});
 });
 // ---- 6. Tall half: red band, attic sill, panel wall, gold blocks, cap -----
 const tallBays=outer.bays.filter(isTall);
 let yT=y2+H2T+CH;
 const RB2=.22;
 tallBays.forEach((bay,i)=>{
  for(const s of [-1,1])place('red-band-2-'+i+'-'+s,bay,'box',yT+RB2/2,{w:RW,h:RB2,d:RD,color:(i+s)%2?'brick2':'brick',bevel:.04,seamW:chord},s*(RW/2+.008),0);
 });
 yT+=RB2;
 const S=.12,SD=.42,SW=fitW(SD,.024),AH=.58,AD=.22,AW=fitW(AD,.014),CAP=.20,CAPD=.48,CAPW=fitW(CAPD,.024);
 tallBays.forEach((bay,i)=>place('attic-sill-'+i,bay,'box',yT+S/2,{w:SW,h:S,d:SD,color:i%2?'cream2':'cream',bevel:.04,seamW:chord}));
 yT+=S;
 const goldW=AW-.43,goldH=AH-.18,goldLz=.09;
 tallBays.forEach((bay,i)=>{
  // Corner pilasters are tangent-aligned clads straddling the bay corner;
  // the flat dark plate leaves a shadowed frame around the gold block.
  const clad=[
   {dx:chord/2,dy:0,z:0,w:.40,h:AH-.02,t:AD+.20,color:'cream',rad:.045,rotY:HT},
   {plain:true,dx:0,dy:0,z:AD/2+.008,w:goldW+.055,h:goldH+.055,t:.014,color:'shade'}];
  place('attic-wall-'+i,bay,'box',yT+AH/2,{w:AW,h:AH,d:AD,color:'cream2',bevel:.04,clad},0,-.06);
  place('attic-gold-'+i,bay,'box',yT+goldH/2,{w:goldW,h:goldH,d:.12,color:i%2?'goldbright':'sun',bevel:.035},0,goldLz);
 });
 tallBays.forEach((bay,i)=>place('attic-cap-'+i,bay,'box',yT+AH+CAP/2,{w:CAPW,h:CAP,d:CAPD,color:i%2?'cream2':'cream',bevel:.045,seamW:chord}));
 yT+=AH+CAP;
 // ---- 7. Inner half-ring under the low side: two arcade tiers and a small-
 // arch parapet that peeks just above the low outer cornice -----------------
 const IN=14,IR=1.95,inner=circleRing(IR,IN),iChord=inner.chord;
 const fitIn=(depth,gap=.012)=>iChord-depth*inner.tanHalf-gap;
 const iD=.26,IH1=1.44,IO1=.52,IJ1=.78,IW=fitIn(iD),IB=.16,IUPH=1.60,IUPO=.54,IUPJ=.92,IC=.10,IPH=.52,IPO=.32,IPJ=.12;
 const innerClads=(H,open,jamb)=>[...archRing(IW,H,open,jamb,iD,5),...pierClads(iChord,IW,H,open,jamb,iD,inner.halfTurn,{cap:'cream',capH:.15,simple:true})];
 inner.bays.filter(bay=>bay.i>=7).forEach(bay=>{
  const i=bay.i,c=i%2?'cream':'cream2';
  place('inner-lower-'+i,bay,'arcade',baseTop+.02+IH1/2,{w:IW,h:IH1,d:iD,open:IO1,jamb:IJ1,color:c,backW:iChord,clad:innerClads(IH1,IO1,IJ1)});
  place('inner-band-'+i,bay,'box',baseTop+.02+IH1+IB/2,{w:fitIn(.32,.02),h:IB,d:.32,color:'cream',bevel:.04,seamW:iChord});
  place('inner-upper-'+i,bay,'arcade',baseTop+.02+IH1+IB+IUPH/2,{w:IW,h:IUPH,d:iD,open:IUPO,jamb:IUPJ,color:c,backW:iChord,clad:innerClads(IUPH,IUPO,IUPJ)});
  place('inner-cornice-'+i,bay,'box',baseTop+.02+IH1+IB+IUPH+IC/2,{w:fitIn(.36,.024),h:IC,d:.36,color:i%2?'cream2':'cream',bevel:.04,seamW:iChord});
  place('inner-parapet-'+i,bay,'arcade',baseTop+.02+IH1+IB+IUPH+IC+IPH/2,{w:fitIn(.22,.014),h:IPH,d:.22,open:IPO,jamb:IPJ,color:c,backW:iChord,clad:archRing(fitIn(.22,.014),IPH,IPO,IPJ,.22,5)});
 });
 // Shaded timber arena floor inside the ring.
 add('arena-floor','column',[0,baseTop+.025,0],{r:1.74,h:.05,color:'sand'});
 return enlarge(parts,baseTop,KX,KY);
}
export default colosseum;
