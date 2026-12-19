// Level 07: wooden Taj Mahal on a stepped sandstone plinth. The flat sheet is
// rebuilt with real depth: a two-tier plinth, a blind-arcade ground storey with
// red end doors and a stepped central entry, twin wings stacked with pointed
// niches and red corner blocks, a raised pishtaq portal whose blue spandrel
// field frames a layered pointed arch, a red drum carrying a ribbed onion dome
// with a golden finial, two chhatris on the wings, slim corner spires, and four
// minarets (two tall in front, two shorter on the rear deck) banded in blue.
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
export function tajMahal(baseTop){
 const KX=1.06,KY=1.06;
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const box=(id,x,y,z,w,h,d,color='cream',extra={})=>add(id,'box',[x,y,z],{w,h,d,color,bevel:.04,...extra});
 const B=baseTop;
 const PT=B+.22;            // top of the two-tier plinth
 const A1=PT+.40;           // arcade storey top / foot of the main mass
 const WTOP=A1+1.26;        // wing top (chhatri deck)
 const CTOP=A1+1.60;        // core and pishtaq top
 const DRUM0=CTOP+.10;      // cornice top
 const DRUM1=DRUM0+.16;     // red drum top / dome springing
 const grooves=(face,halfD,h,dxs,dy=0)=>dxs.map(dx=>({dx,dy,w:.012,h,t:.012,plain:true,color:'groove',z:face*(halfD+.002)}));
 // Layered pointed niche: a raised cream frame behind, a proud dark (or red)
 // pointed infill in front, giving carved depth without any flat painted look.
 const niche=(face,halfD,dx,dy,w,h,rise,fill='shade',frame='cream2')=>[
  {shape:'pointed',dx,dy,z:face*(halfD-.018),w:w+.11,h:h+.09,d:.05,rise:rise+.035,color:frame},
  {shape:'pointed',dx,dy,z:face*(halfD+.02),w,h,d:.05,rise,color:fill}
 ];
 // ---- 1. two-tier stepped plinth -----------------------------------------
 const t0x=[-2.235,-.745,.745,2.235],t0c=['cream','cream2','cream2','cream'];
 t0x.forEach((x,i)=>box('plinth-0-'+i,x,B+.06,-.025,1.47,.12,2.53,t0c[i],{bevel:.045,clad:[-1,1].flatMap(f=>[
  ...grooves(f,1.265,.082,[-.40,.40]),
  {dx:0,dy:.03,w:1.34,h:.014,t:.012,plain:true,color:'groove',z:f*(1.265+.002)}
 ])}));
 const t1x=[-2.04,-.68,.68,2.04],t1c=['cream2','cream','cream','cream2'];
 t1x.forEach((x,i)=>box('plinth-1-'+i,x,B+.17,-.045,1.34,.10,2.42,t1c[i],{bevel:.042,clad:[-1,1].flatMap(f=>[
  ...grooves(f,1.21,.068,[-.38,.38])
 ])}));
 // ---- 2. blind-arcade ground storey --------------------------------------
 for(const s of [-1,1]){
  const cx=s*1.255,tag=s<0?'L':'R',clads=[];
  for(const f of [-1,1]){
   clads.push(...niche(f,.73,s*.605,-.015,.26,.30,.145,s<0?'red':'red2','cream2'));
   clads.push(...niche(f,.73,s*.165,-.015,.34,.30,.16,'shade','cream2'));
   clads.push(...niche(f,.73,-s*.275,-.015,.34,.30,.16,'shade','cream2'));
   clads.push(...grooves(f,.73,.30,[s*.385,-s*.055,-s*.49],-.01));
   clads.push({dx:0,dy:.168,w:1.42,h:.014,t:.012,plain:true,color:'groove',z:f*(.73+.002)});
  }
  box('arcade-'+tag,cx,PT+.20,-.02,1.53,.40,1.46,'cream',{bevel:.045,clad:clads});
 }
 box('arcade-C',0,PT+.20,-.02,.98,.40,1.58,'cream2',{bevel:.045,clad:[-1,1].flatMap(f=>[
  ...niche(f,.79,0,-.01,.36,.33,.165,'shade','cream'),
  {dx:0,dy:.172,w:.88,h:.014,t:.012,plain:true,color:'groove',z:f*(.79+.002)}
 ])});
 box('entry',0,PT+.17,.86,.54,.34,.18,'cream2',{bevel:.038,clad:[
  ...niche(1,.09,0,.002,.25,.25,.12,'shade','cream'),
  ...grooves(1,.09,.26,[-.19,.19],.02)
 ]});
 box('entry-step',0,PT+.03,1.04,.58,.06,.18,'cream',{bevel:.028,clad:[-1,1].flatMap(f=>[-.20,.20].map(dx=>({dx,dy:0,w:.012,h:.04,t:.012,plain:true,color:'groove',z:f*(.09+.002)})))});
 // ---- 3. wings: twin stacked niches, red corner blocks -------------------
 for(const s of [-1,1]){
  const cx=s*1.025,tag=s<0?'L':'R',clads=[];
  for(const f of [-1,1]){
   clads.push(...niche(f,.65,0,-.30,.40,.42,.20,'shade','cream2'));
   clads.push(...niche(f,.65,0,.27,.40,.42,.20,'shade','cream2'));
   clads.push({dx:0,dy:-.015,w:.98,h:.075,t:.035,color:'cream2',rad:.022,z:f*(.65+.006)});
   clads.push(...grooves(f,.65,1.12,[s*.455,-s*.455],0));
   clads.push({dx:s*.455,dy:.48,w:.10,h:.12,t:.035,color:s<0?'red':'red2',rad:.026,z:f*(.65+.012)});
   clads.push({dx:s*.455,dy:-.50,w:.10,h:.14,t:.035,color:s<0?'red2':'red',rad:.026,z:f*(.65+.012)});
   clads.push({dx:-s*.455,dy:-.50,w:.10,h:.14,t:.035,color:s<0?'red':'red2',rad:.026,z:f*(.65+.012)});
  }
  box('wing-'+tag,cx,A1+.63,0,1.07,1.26,1.30,'cream',{bevel:.045,clad:clads});
 }
 // ---- 4. chhatris on the wing roofs --------------------------------------
 for(const s of [-1,1]){
  const tag=s<0?'L':'R',cx=s*1.0;
  box('chhatri'+tag+'-base',cx,WTOP+.105,0,.44,.21,.44,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>[
   ...niche(f,.21,0,-.01,.12,.15,.07,'shade','cream'),
   ...grooves(f,.21,.14,[-.16,.16]),
   {dx:0,dy:.084,w:.34,h:.014,t:.012,plain:true,color:'groove',z:f*(.21+.002)}
  ])});
  box('chhatri'+tag+'-drum',cx,WTOP+.255,0,.36,.10,.36,'red',{bevel:.03,clad:[-1,1].flatMap(f=>[
   ...[-.10,0,.10].map(dx=>({dx,dy:0,w:.05,h:.055,t:.02,color:'cream2',rad:.014,z:f*(.17+.006)}))
  ])});
  add('chhatri'+tag+'-dome','dome',[cx,WTOP+.305+.16,0],{r:.205,h:.32,color:'cream',grooves:1,clad:[
   {shape:'bud',dx:0,dy:.18,z:0,r:.05,h:.12,color:'goldbright'},
   {shape:'dome',dx:0,dy:.27,z:0,r:.036,h:.085,color:'goldpale'}
  ]});
 }
 // ---- 5. slim spires flanking the portal ---------------------------------
 for(const s of [-1,1]){
  const tag=s<0?'L':'R',x=s*.77,z=.87;
  box('spire-'+tag,x,PT+.975,z,.10,1.95,.10,'cream2',{bevel:.032,clad:[-1,1].flatMap(f=>[
   {dx:0,dy:-.52,w:.012,h:.70,t:.012,plain:true,color:'groove',z:f*(.05+.002)},
   {dx:0,dy:.38,w:.012,h:.70,t:.012,plain:true,color:'groove',z:f*(.05+.002)}
  ])});
  box('spire-'+tag+'-cap',x,PT+1.985,z,.16,.07,.16,'cream2',{bevel:.028,clad:[
   {shape:'bud',dx:0,dy:.085,z:0,r:.045,h:.11,color:'goldbright'},
   {shape:'dome',dx:0,dy:.16,z:0,r:.03,h:.07,color:'goldpale'}
  ]});
 }
 // ---- 6. core block, raised pishtaq portal, cornice ----------------------
 box('core',0,A1+.80,0,.94,1.60,1.44,'cream',{bevel:.045,clad:[-1].flatMap(f=>[
  {dx:0,dy:.42,w:.82,h:.70,t:.03,color:'slate',rad:.02,z:f*(.72+.004)},
  {shape:'pointed',dx:0,dy:-.06,z:f*(.72+.02),w:.84,h:1.44,d:.06,rise:.40,color:'cream2'},
  {shape:'pointed',dx:0,dy:-.14,z:f*(.72+.045),w:.72,h:1.28,d:.05,rise:.34,color:'cream'},
  {shape:'pointed',dx:0,dy:-.32,z:f*(.72+.06),w:.36,h:.86,d:.05,rise:.26,color:'shade'},
  {dx:-.375,dy:-.66,w:.08,h:.20,t:.04,color:'red',rad:.026,z:f*(.72+.035)},
  {dx:.375,dy:-.66,w:.08,h:.20,t:.04,color:'red2',rad:.026,z:f*(.72+.035)}
 ])});
 box('pishtaq',0,A1+.80,.82,1.34,1.60,.20,'cream',{bevel:.045,clad:[
  {dx:0,dy:.42,w:1.18,h:.72,t:.03,color:'slate',rad:.02,z:.10},
  {shape:'pointed',dx:0,dy:-.06,z:.125,w:1.12,h:1.44,d:.07,rise:.52,color:'cream2'},
  {shape:'pointed',dx:0,dy:-.14,z:.155,w:.94,h:1.28,d:.06,rise:.44,color:'cream'},
  {shape:'pointed',dx:0,dy:-.32,z:.168,w:.46,h:.92,d:.05,rise:.32,color:'shade'},
  {dx:-.615,dy:-.68,w:.09,h:.22,t:.045,color:'red',rad:.028,z:.145},
  {dx:.615,dy:-.68,w:.09,h:.22,t:.045,color:'red2',rad:.028,z:.145}
 ]});
 box('cornice',0,CTOP+.05,0,1.44,.10,1.52,'cream2',{bevel:.04,clad:[-1,1].flatMap(f=>[
  ...[-.51,-.34,-.17,0,.17,.34,.51].flatMap(dx=>[
   {dx,dy:0,w:.12,h:.06,t:.03,color:'cream',rad:.02,z:f*(.76+.008)},
   {dx:dx+.085,dy:0,w:.012,h:.05,t:.012,plain:true,color:'groove',z:f*(.76+.002)}
  ])
 ])});
 // ---- 7. red drum and ribbed onion dome with golden finial ---------------
 box('drum',0,DRUM0+.08,0,.90,.16,.90,'red',{bevel:.04,clad:[-1,1].flatMap(f=>[
  ...[-.30,-.15,0,.15,.30].map(dx=>({dx,dy:0,w:.06,h:.10,t:.025,color:'cream2',rad:.018,z:f*(.45+.008)})),
  {dx:0,dy:-.058,w:.80,h:.014,t:.012,plain:true,color:'groove',z:f*(.45+.002)}
 ])});
 add('dome','dome',[0,DRUM1+.31,0],{r:.46,h:.62,color:'cream',grooves:3,clad:[
  {shape:'dome',dx:0,dy:.395,z:0,r:.10,h:.18,color:'goldbright'},
  {shape:'dome',dx:0,dy:.555,z:0,r:.075,h:.15,color:'goldpale'},
  {shape:'bud',dx:0,dy:.675,z:0,r:.03,h:.10,color:'goldpale'}
 ]});
 // ---- 8. four minarets: two tall front, two shorter on the rear deck -----
 function minaret(tag,cx,cz,k){
  let y=PT;
  const bx=.54*k;
  box(tag+'-base',cx,y+.18*k,cz,bx,.36*k,bx,'cream2',{bevel:.045,clad:[-1,1].flatMap(f=>[
   ...grooves(f,bx/2,.24*k,[-.13*k,.13*k]),
   {dx:0,dy:-.162*k,w:bx-.10*k,h:.016,t:.012,plain:true,color:'groove',z:f*(bx/2+.002)}
  ])});
  y+=.36*k;
  box(tag+'-band1',cx,y+.065*k,cz,.50*k,.13*k,.50*k,'slate',{bevel:.035,clad:[-1,1].flatMap(f=>[
   {dx:0,dy:0,w:.36*k,h:.055*k,t:.02,color:'slate2',rad:.016,z:f*(.25*k+.006)}
  ])});
  y+=.13*k;
  const drumPart=(name,r,hh,color='cream',extra={})=>{add(tag+'-'+name,'column',[cx,y+hh*k/2,cz],{r:r*k,h:hh*k,color,...extra});y+=hh*k;};
  drumPart('shaftA',.185,.70);
  drumPart('ringA',.225,.058,'cream2');
  drumPart('band2',.202,.115,'slate');
  drumPart('shaftB',.175,.78);
  drumPart('balcony',.252,.078,'cream2');
  drumPart('lantern',.19,.20,'red',{clad:[-1,1].flatMap(f=>[
   {dx:0,dy:0,z:f*.176*k,w:.08*k,h:.14*k,t:.03,color:'shade',rad:.012},
   {dx:-.122*k,dy:0,z:f*.138*k,w:.055*k,h:.15*k,t:.03,color:'cream2',rad:.012},
   {dx:.122*k,dy:0,z:f*.138*k,w:.055*k,h:.15*k,t:.03,color:'cream2',rad:.012}
  ])});
  drumPart('ringB',.212,.05,'cream2');
  add(tag+'-cap','dome',[cx,y+.145*k,cz],{r:.215*k,h:.29*k,color:'cream',grooves:1,clad:[
   {shape:'bud',dx:0,dy:.165*k,z:0,r:.05*k,h:.11*k,color:'goldbright'},
   {shape:'dome',dx:0,dy:.25*k,z:0,r:.036*k,h:.08*k,color:'goldpale'}
  ]});
 }
 for(const s of [-1,1]){
  minaret(s<0?'minTallL':'minTallR',s*2.42,.05,1);
  minaret(s<0?'minShortL':'minShortR',s*1.84,-1.0,.76);
 }
 return enlarge(parts,baseTop,KX,KY);
}
export default tajMahal;
