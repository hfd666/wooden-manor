// Wooden Notre-Dame de Paris, Gothic west front with twin towers.
// A cream plinth supports six independent façade blocks carrying
// three pointed portals with red buttress blocks and blue chevron gables, the
// gallery of Kings colonnade, the eight-petal rose window and twin lancets,
// the tall slit grand gallery, two square towers with paired belfry lancets and
// crenellated parapets, a steep slate crossing roof with lantern and spire
// crowned by a golden ball, plus stepped side aisles, leafy slate roofs and
// stepped buttress piers.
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
export function notreDame(baseTop){
 const KX=1.2,KY=1.08;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.04,...extra});
 const B=baseTop,G=B+.12;
 const grooves=(face,halfD,h,dxs,dy=0,color='groove')=>dxs.map(dx=>({dx,dy,w:.012,h,t:.012,plain:true,color,z:face*(halfD+.002)}));
 // ---- 1. plinth deck -------------------------------------------------------
 box('plinth',0,B+.06,-.25,4.76,.12,2.42,'cream2',{bevel:.04,clad:[
  ...[-1,1].flatMap(f=>grooves(f,1.21,.10,[-2.2,-1.7,-1.2,-.7,-.2,.3,.8,1.3,1.8,2.2],0)),
  ...[-1,1].flatMap(s=>[-.8,-.2,.4].map(zo=>({dx:s*(2.38+.002),dy:0,z:zo,w:.012,h:.10,t:.012,plain:true,color:'groove',rotY:Math.PI/2})))
 ]});
 // ---- 2. Three bays, each with a portal block and a window block ----------
 // Mount each relief on its own timber. Even the rails and pilasters stop at
 // the seams, so removing one bay never leaves trim floating across the gap.
 const bayW=3.02/3,storeyH=2.58/2,FZ=.86,F=k=>FZ-.014+k*.026;
 const pointed=(k,dx,dy,w,h,rise,color)=>({shape:'pointed',dx,dy,z:F(k),w,h,d:.045,rise,color});
 const rail=(dy,z,h=.06,t=.06)=>({dx:0,dy,z,w:bayW-.04,h,t,color:'cream2'});
 const pilasters=(dy,h)=>[-.44,.44].map(dx=>({dx,dy,w:.085,h,t:.06,color:'cream2',z:FZ+.022}));
 function portalBay(side){
  // Centre the doors over their original sills.
  const cx=side*(.90-bayW),bottom=.03-storeyH/2;
  const arches=side?[[.50,.72,.25],[.43,.65,.22],[.33,.56,.19]]:[[.60,.82,.29],[.52,.74,.26],[.40,.64,.22]];
  const clad=arches.map(([w,h,rise],k)=>pointed(k,cx,bottom+h/2,w,h,rise,['cream2','cream','shade'][k]));
  const [dw,dh]=arches[2],dy=bottom+dh/2;
  clad.push({dx:cx,dy,w:.026,h:dh-.16,t:.02,color:'dark',z:F(2)+.028},
            {dx:cx,dy,w:dw-.09,h:.026,t:.02,color:'dark',z:F(2)+.028});
  // Slate chevron caps and the gallery of Kings.
  const half=side?.28:.36,rise=side?.15:.19,t=side?.062:.07;
  for(const sign of [-1,1])clad.push({dx:cx+sign*half/2,dy:side?.12:.135,w:Math.hypot(half,rise),h:t,t,
    color:'slate',rotZ:-sign*Math.atan2(rise,half),z:F(3)});
  const n=side?5:6;
  clad.push({dx:0,dy:.377,w:.80,h:.14,t:.03,color:'shade',z:FZ+.005});
  for(let i=0;i<n;i++)clad.push({shape:'column',dx:(i/(n-1)-.5)*.71,dy:.377,z:FZ+.026,r:.023,h:.14,color:'cream'});
  clad.push(rail(.29,FZ+.022,.05,.05),rail(.47,FZ+.022,.05,.05),
            rail(.375,-(FZ+.02),.07),...pilasters(.195,.84));
  return clad;
 }
 function windowBay(side){
  const clad=[];
  if(side){
   // Paired lancets and the upper side windows above the aisle roofs.
   clad.push(pointed(0,0,-.235,.52,.74,.26,'cream2'),pointed(1,0,-.235,.45,.67,.24,'cream'));
   for(const dx of [-.105,.105])clad.push(pointed(2,dx,-.30,.15,.44,.15,'shade'));
   clad.push({shape:'arch',dx:0,dy:-.015,z:F(2),w:.18,h:.17,d:.045,color:'shade'});
   for(const z of [-.52,-.02]){
    clad.push({shape:'pointed',dx:side*(bayW/2-.02),dy:.215,z,rotY:side*Math.PI/2,w:.40,h:.62,d:.045,rise:.22,color:'cream2'},
              {shape:'pointed',dx:side*(bayW/2+.005),dy:.215,z,rotY:side*Math.PI/2,w:.32,h:.54,d:.045,rise:.19,color:'shade'});
   }
  }else{
   clad.push(pointed(0,0,-.235,.90,.74,.28,'cream2'),pointed(1,0,-.235,.83,.68,.25,'cream'),
             {shape:'rose',dx:0,dy:-.235,z:F(2)+.022,r:.31,d:.06,petals:8,petalR:.25,petalW:.155,color:'cream'});
  }
  // Four grand gallery arches per bay and a pointed rear window.
  for(const dx of [-.33,-.11,.11,.33])clad.push({shape:'arcade',dx,dy:.365,z:FZ+.012,w:.115,h:.30,d:.05,open:.065,jamb:.20,color:'cream'});
  clad.push({shape:'pointed',dx:0,dy:-.235,z:-(FZ-.014),w:.46,h:.74,d:.045,rise:.28,color:'cream2'},
            {shape:'pointed',dx:0,dy:-.235,z:-(FZ+.012),w:.38,h:.64,d:.045,rise:.24,color:'shade'},
            ...pilasters(-.06,1.11),rail(.185,FZ+.022),rail(.215,-(FZ+.02),.07));
  for(const f of [-1,1])clad.push(rail(.58,f*(FZ+.03),side?.09:.07,side?.10:.06));
  return clad;
 }
 for(let layer=0;layer<2;layer++)for(let col=0;col<3;col++){
  const side=col-1;
  box('body-'+col+'-'+layer,side*bayW,G+(layer+.5)*storeyH,-.29,bayW,storeyH,1.72,'cream',
      {bevel:.045,clad:layer?windowBay(side):portalBay(side)});
 }
 // portal sills on the plinth
 for(const [id,x,w] of [['sill-L',-.90,.56],['sill-C',0,.64],['sill-R',.90,.56]])box(id,x,G+.03,.665,w,.06,.14,'cream2',{bevel:.025});
 // red buttress blocks standing on cream pads in front of the piers
 [-1.38,-.46,.46,1.38].forEach((x,i)=>{
  box('rbase-'+i,x,G+.04,.634,.21,.08,.12,'cream',{bevel:.025});
  box('rblock-'+i,x,G+.25,.633,.165,.34,.10,i%2?'brick2':'brick',{bevel:.032});
 });
 // ---- 3. aisle bays, slate lean-to roofs and stepped buttress piers --------
 for(const s of [-1,1]){
  const tag=s<0?'L':'R';
  const acl=[];
  for(const f of [-1,1]){
   acl.push({shape:'arch',dx:0,dy:.10,z:f*(.66),w:.28,h:.44,d:.05,color:'cream2'});
   acl.push({shape:'arch',dx:0,dy:.10,z:f*(.685),w:.21,h:.37,d:.05,color:'shade'});
  }
  acl.push({shape:'arch',dx:s*(.20),dy:.10,z:0,rotY:s*Math.PI/2,w:.28,h:.44,d:.05,color:'cream2'});
  acl.push({shape:'arch',dx:s*(.226),dy:.10,z:0,rotY:s*Math.PI/2,w:.21,h:.37,d:.05,color:'shade'});
  box('aisle'+tag,s*1.78,G+.725,-.36,.44,1.45,1.36,'cream',{bevel:.042,clad:acl});
  add('aisle'+tag+'-roof','gable',[s*1.78,G+1.45+.12,-.36],{w:.52,h:.24,d:1.40,color:'slate',clad:[
   {shape:'box',dx:0,dy:.05,z:0,w:.10,h:.06,d:1.42,color:'slate2'}
  ]});
  const pierH=[1.42,1.05,.68],pierX=[1.64,1.94,2.24];
  pierX.forEach((px,i)=>{
   const x=s*px,h=pierH[i],ptag=(s<0?'pierL':'pierR')+i;
   box(ptag,x,G+h/2,.495,.24,h,.28,'cream',{bevel:.035,clad:[-1,1].flatMap(f=>grooves(f,.14,h*.6,[0],.05))});
   add(ptag+'-cap','trapezoid',[x,G+h+.065,.495],{w:.25,h:.13,d:.29,slant:s<0?.10:-.10,color:'cream2'});
  });
 }
 // ---- 4. twin towers: paired belfry lancets, cornice and merlons -----------
 const belfryZ=face=>{const hd=.46;return [
  {shape:'pointed',dx:0,dy:.02,z:face*(hd-.018),w:.58,h:.76,d:.05,rise:.25,color:'cream2'},
  {shape:'pointed',dx:0,dy:.02,z:face*(hd+.012),w:.50,h:.68,d:.05,rise:.22,color:'cream'},
  ...[-.105,.105].map(ox=>({shape:'pointed',dx:ox,dy:-.02,z:face*(hd+.036),w:.155,h:.53,d:.05,rise:.14,color:'shade'})),
  {dx:-.40,dy:0,w:.075,h:.86,t:.04,color:'cream2',z:face*(hd+.018)},
  {dx:.40,dy:0,w:.075,h:.86,t:.04,color:'cream2',z:face*(hd+.018)},
  {dx:0,dy:-.44,w:.88,h:.07,t:.05,color:'cream2',z:face*(hd+.022)},
  {dx:0,dy:.44,w:.88,h:.07,t:.05,color:'cream2',z:face*(hd+.022)}
 ];};
 const belfryX=side=>{const hw=.45,r=side*Math.PI/2;return [
  {shape:'pointed',dx:side*(hw-.018),dy:.02,z:0,rotY:r,w:.58,h:.76,d:.05,rise:.25,color:'cream2'},
  {shape:'pointed',dx:side*(hw+.012),dy:.02,z:0,rotY:r,w:.50,h:.68,d:.05,rise:.22,color:'cream'},
  ...[-.105,.105].map(oz=>({shape:'pointed',dx:side*(hw+.036),dy:-.02,z:oz,rotY:r,w:.155,h:.53,d:.05,rise:.14,color:'shade'})),
  {dx:side*(hw+.018),dy:0,z:-.39,w:.075,h:.86,t:.04,color:'cream2',rotY:r},
  {dx:side*(hw+.018),dy:0,z:.39,w:.075,h:.86,t:.04,color:'cream2',rotY:r},
  {dx:side*(hw+.022),dy:-.44,z:0,w:.78,h:.07,t:.05,color:'cream2',rotY:r},
  {dx:side*(hw+.022),dy:.44,z:0,w:.78,h:.07,t:.05,color:'cream2',rotY:r}
 ];};
 for(const [tag,sx] of [['towerL',-1],['towerR',1]]){
  const tx=sx*1.04;
  box(tag+'-top',tx,G+2.58+.49,.10,.90,.98,.92,'cream',{bevel:.045,clad:[
   ...belfryZ(1),...belfryZ(-1),...belfryX(1),...belfryX(-1)
  ]});
  box(tag+'-cornice',tx,G+3.61,.10,1.02,.10,1.00,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>grooves(f,.50,.065,[-.36,-.18,0,.18,.36],0))});
  let n=0;
  for(const zz of [.50,-.30])for(const ox of [-.36,0,.36]){
   box(tag+'-merlon-'+(n++),tx+ox,G+3.735,zz,.15,.15,.18,'cream',{bevel:.028});
  }
 }
 // ---- 5. slate crossing roof, lantern and golden-tipped spire ---------------
 add('roof-C','gable',[0,G+2.58+.19,-.29],{w:1.14,h:.38,d:1.72,color:'slate',clad:[
  {shape:'box',dx:0,dy:.19+.13,z:0,w:.32,h:.26,d:.32,color:'cream'},
  {shape:'arch',dx:0,dy:.19+.13,z:.17,w:.13,h:.17,d:.035,color:'shade'},
  {shape:'arch',dx:.17,dy:.19+.13,z:0,rotY:Math.PI/2,w:.13,h:.17,d:.035,color:'shade'},
  {shape:'arch',dx:-.17,dy:.19+.13,z:0,rotY:Math.PI/2,w:.13,h:.17,d:.035,color:'shade'},
  {shape:'box',dx:0,dy:.19+.27,z:0,w:.40,h:.05,d:.40,color:'cream2'},
  {shape:'cone',dx:0,dy:.19+.26+.05+.42,z:0,r:.185,h:.84,color:'slate',grooves:0},
  {shape:'dome',dx:0,dy:.19+.26+.05+.84+.06,z:0,r:.065,h:.15,color:'goldbright'},
  {shape:'dome',dx:0,dy:.19+.26+.05+.84+.15,z:0,r:.032,h:.07,color:'goldpale'}
 ]});
 for(const sx of [-1,1])add('roof-back'+(sx<0?'L':'R'),'gable',[sx*1.04,G+2.58+.09,-.755],{w:.92,h:.18,d:.76,color:'slate',clad:[
  {shape:'box',dx:0,dy:.05,z:0,w:.10,h:.06,d:.78,color:'slate2'}
 ]});
  return enlarge(parts,baseTop,KX,KY);
}
export default notreDame;
