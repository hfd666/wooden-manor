// Level 04: wooden Angkor Wat. A three-tier stepped cream plinth with a
// projecting central stair; two pillared galleries with teal roof parapets and
// red-accented corner piers; a central pointed-arch gopura portal with real
// doorway opening, stacked Khmer pediments and a tiered tower capped by a gold
// bell tier and lotus-bud finial; two shorter flanking towers repeat the same
// pointed-gable language, red shoulder blocks and gold buds.
export function angkor(baseTop){
 const parts=[];
 const add=(id,shape,p,props)=>parts.push({id,shape,p,...props});
 const T=baseTop+.35; // top of the stepped terrace
 const Z=.14;        // front colonnade line
 const groove=(h,d)=>({dx:0,dy:0,w:.012,h:h-.032,t:.01,color:'groove',z:d/2+.001,plain:true});
 // ---- 1. three-tier stepped plinth, split into two blocks per side
 const tiers=[
  {h:.12,d:1.64,z:-.28,outer:2.35,inner:.40,cols:['cream','cream2']},
  {h:.12,d:1.50,z:-.28,outer:2.22,inner:.40,cols:['cream2','cream']},
  {h:.11,d:1.36,z:-.28,outer:2.08,inner:.40,cols:['cream','cream2']}
 ];
 let by=baseTop;
 tiers.forEach((t,ti)=>{
  const gap=.022,half=(t.outer-t.inner-gap)/2,mid=(t.outer+t.inner)/2;
  const cOuter=(mid+gap/2+t.outer)/2,cInner=(t.inner+mid-gap/2)/2,y=by+t.h/2;
  for(const s of [-1,1]){
   const floor=ti===2?[{dx:0,dy:t.h/2+.006,w:half-.04,h:.012,t:.55,color:'shade',rad:.01,z:.10}]:[];
   add(`base-t${ti}-out-${s}`,'box',[s*cOuter,y,t.z],{w:half,h:t.h,d:t.d,color:t.cols[0],bevel:.042,clad:[groove(t.h,t.d),...floor]});
   add(`base-t${ti}-in-${s}`,'box',[s*cInner,y,t.z],{w:half,h:t.h,d:t.d,color:t.cols[1],bevel:.042,clad:[groove(t.h,t.d),...floor]});
  }
  by+=t.h;
 });
 add('base-core-l','box',[-.20,baseTop+.175,-.28],{w:.375,h:.35,d:1.36,color:'cream',bevel:.045,clad:[groove(.35,1.36)]});
 add('base-core-r','box',[.20,baseTop+.175,-.28],{w:.375,h:.35,d:1.36,color:'cream2',bevel:.045,clad:[groove(.35,1.36)]});
 const stepD=[.76,.62,.48,.34],stepH=.0875,stepC=['cream','cream2','cream','cream2'];
 for(let i=0;i<4;i++){
  const d=stepD[i],y=baseTop+i*stepH+stepH/2,z=.40+d/2;
  add('stair-'+i,'box',[0,y,z],{w:.78,h:stepH,d,color:stepC[i],bevel:.028,
   clad:[{dx:-.13,dy:0,w:.012,h:stepH-.024,t:.01,color:'groove',z:d/2+.001,plain:true},{dx:.13,dy:0,w:.012,h:stepH-.024,t:.01,color:'groove',z:d/2+.001,plain:true},...(i===0?[{dx:-.448,dy:.03125,w:.11,h:.15,t:.34,color:'cream2',rad:.028,z:-.21},{dx:.448,dy:.03125,w:.11,h:.15,t:.34,color:'cream2',rad:.028,z:-.21}]:[])]});
 }
 // ---- 1b. deeper rear annex: two stepped terraces behind the main plinth so the
 // temple has real depth from the side while the front silhouette stays unchanged
 add('annex-outer','box',[0,baseTop+.12,-1.58],{w:3.20,h:.24,d:.96,color:'cream2',bevel:.045});
 add('annex-inner','box',[0,baseTop+.295,-1.66],{w:3.10,h:.11,d:.74,color:'cream',bevel:.042});
 // ---- 2. galleries: two rows of posts (front and rear) under each wing roof
 const colX=[.64,.90,1.16,1.42,1.68,1.94],colH=.56,colW=.185,colD=.185,colTop=T+colH;
 const ZB=-.50; // rear colonnade line, creating a real covered aisle between the two rows
 const pad=(s,base)=>({dx:0,dy:base?-colH/2+.04:colH/2-.045,w:base?.245:.255,h:base?.08:.09,t:base?.25:.26,rad:.03,color:base?(s<0?'red':'red2'):(s<0?'red2':'red')});
 colX.forEach((a,i)=>{
  const accent=a===1.94||a===.64;
  for(const s of [-1,1]){
   const frontBase={dx:0,dy:-.24,w:accent?.245:.235,h:.08,t:accent?.25:.235,rad:.03,color:accent?(s<0?'red':'red2'):'cream2'};
   const frontCap={dx:0,dy:.235,w:accent?.255:.24,h:.09,t:accent?.26:.24,rad:.03,color:accent?(s<0?'red2':'red'):'cream2'};
   add(`col-${i}-${s}`,'box',[s*a,T+colH/2,Z],{w:colW,h:colH,d:colD,color:i%2?'cream2':'cream',bevel:.04,clad:[frontBase,frontCap]});
   const backBase={dx:0,dy:-.24,w:accent?.245:.235,h:.08,t:accent?.25:.235,rad:.03,color:accent?(s<0?'red2':'red'):'cream'};
   const backCap={dx:0,dy:.235,w:accent?.255:.24,h:.09,t:accent?.26:.24,rad:.03,color:accent?(s<0?'red':'red2'):'cream'};
   add(`bcol-${i}-${s}`,'box',[s*a,T+colH/2,ZB],{w:colW,h:colH,d:colD,color:i%2?'cream':'cream2',bevel:.04,clad:[backBase,backCap]});
  }
 });
 // gate posts stand proudly in front of the portal wall, thicker like the sheet
 for(const s of [-1,1]){
  add('gate-col-'+s,'box',[s*.38,T+.29,.37],{w:.20,h:.58,d:.20,color:'cream',bevel:.042,clad:[
   {dx:0,dy:-.245,w:.245,h:.09,t:.245,rad:.032,color:s<0?'red':'red2'},
   {dx:0,dy:.24,w:.255,h:.10,t:.255,rad:.032,color:s<0?'red2':'red'}
  ]});
 }
 // ---- 3. deep gallery roofs spanning both post rows, with teal parapet bands
 const beamH=.16,beamY=colTop+beamH/2,beamZ=-.18,beamD=.94;
 for(const s of [-1,1]){
  const innerC=.935,innerW=.79,outerC=1.775,outerW=.85;
  const frontZ=Z-beamZ,backZ=ZB-beamZ;
  add('beam-in-'+s,'box',[s*innerC,beamY,beamZ],{w:innerW,h:beamH,d:beamD,color:'cream',bevel:.048,clad:[
   {dx:s*(.59-innerC),dy:.16,w:.10,h:.16,t:.30,rad:.028,color:'cream2',z:frontZ-.01},
   {dx:s*(.78-innerC),dy:.155,w:.28,h:.15,t:.26,rad:.03,color:'teal',z:frontZ},
   {dx:0,dy:.155,w:innerW-.10,h:.13,t:.13,rad:.025,color:'teal2',z:backZ+.01}
  ]});
  add('beam-out-'+s,'box',[s*outerC,beamY,beamZ],{w:outerW,h:beamH,d:beamD,color:'cream2',bevel:.048,clad:[
   {dx:s*(1.80-outerC),dy:.155,w:.44,h:.15,t:.26,rad:.03,color:'teal2',z:frontZ},
   {dx:s*(2.10-outerC),dy:.16,w:.20,h:.16,t:.30,rad:.028,color:'cream',z:frontZ-.01},
   {dx:0,dy:.155,w:outerW-.10,h:.13,t:.13,rad:.025,color:'teal',z:backZ+.01}
  ]});
 }
 // Khmer pointed pediment with a dark rim/halo for a carved, shadowed edge,
 // plus a recessed dark plate inside the niche opening.
 function pedClads(dx,dy,z,w,h,open,jamb,rise,gable,color){
  return [
   {shape:'pediment',dx,dy,z:z-.025,w:w+.024,h:h+.016,d:.045,open,jamb:jamb+.004,rise:rise+.004,gable:gable+.006,color:'shade'},
   {shape:'pediment',dx,dy,z,w,h,d:.06,open,jamb,rise,gable,color},
   {dx,dy:dy-h/2+(jamb+rise)/2,w:open*.90,h:(jamb+rise)*.90,t:.012,color:'shade',plain:true,z:z+.01}
  ];
 }
 // ---- 4. two flanking towers on the galleries
 for(const s of [-1,1]){
  const tx=s*1.25,idp=s<0?'L':'R';
  add(`tower${idp}-s0`,'box',[tx,1.44,Z],{w:.62,h:.16,d:.56,color:'cream',bevel:.042});
  add(`tower${idp}-s1`,'box',[tx,1.62,Z],{w:.72,h:.20,d:.54,color:'cream2',bevel:.042,clad:pedClads(0,.11,.275,.66,.42,.14,.22,.10,.17,'cream')});
  add(`tower${idp}-s2`,'box',[tx,1.81,Z],{w:.64,h:.18,d:.50,color:'cream',bevel:.04,clad:[
   {dx:-.31,dy:0,w:.15,h:.13,t:.34,rad:.03,color:s<0?'red':'red2',z:0},
   {dx:.31,dy:0,w:.15,h:.13,t:.34,rad:.03,color:s<0?'red2':'red',z:0}
  ]});
  add(`tower${idp}-s3`,'box',[tx,1.97,Z],{w:.56,h:.14,d:.44,color:'cream2',bevel:.038,clad:pedClads(0,.08,.22,.50,.40,.10,.17,.075,.15,'cream')});
  add(`tower${idp}-gold`,'trapezoid',[tx,2.11,Z],{w:.68,wTop:.42,h:.14,d:.46,color:'goldbright',clad:[
   {shape:'bud',dx:0,dy:.17,z:0,r:.15,h:.20,color:'goldpale'}
  ]});
 }
 // ---- 4b. rear gallery block, its roof and the two hidden rear corner towers:
 // completes a five-tower quincunx with real courtyard depth behind the front row
 const ZR=-1.66;
 for(const s of [-1,1]){
  add('rwall-'+s,'box',[s*.75,T+.28,ZR],{w:1.42,h:.56,d:.44,color:s<0?'cream2':'cream',bevel:.042,clad:[
   {dx:s*-.30,dy:0,w:.24,h:.34,t:.02,color:'shade',plain:true,z:.22},
   {dx:s*.32,dy:0,w:.012,h:.46,t:.012,color:'groove',plain:true,z:.221}
  ]});
  add('rbeam-'+s,'box',[s*.795,colTop+.08,ZR],{w:1.58,h:.16,d:.78,color:s<0?'cream':'cream2',bevel:.048,clad:[
   {dx:0,dy:.155,w:1.32,h:.14,t:.14,rad:.025,color:s<0?'teal':'teal2',z:.33},
   {dx:0,dy:.155,w:1.32,h:.14,t:.14,rad:.025,color:s<0?'teal2':'teal',z:-.33}
  ]});
  const tx=s*1.25,idp=s<0?'L':'R';
  add(`rtower${idp}-s0`,'box',[tx,1.44,ZR],{w:.62,h:.16,d:.56,color:'cream',bevel:.042});
  add(`rtower${idp}-s1`,'box',[tx,1.62,ZR],{w:.72,h:.20,d:.54,color:'cream2',bevel:.042,clad:pedClads(0,.11,.275,.66,.42,.14,.22,.10,.17,'cream')});
  add(`rtower${idp}-s2`,'box',[tx,1.81,ZR],{w:.64,h:.18,d:.50,color:'cream',bevel:.04,clad:[
   {dx:-.31,dy:0,w:.15,h:.13,t:.34,rad:.03,color:s<0?'red':'red2',z:0},
   {dx:.31,dy:0,w:.15,h:.13,t:.34,rad:.03,color:s<0?'red2':'red',z:0}
  ]});
  add(`rtower${idp}-s3`,'box',[tx,1.97,ZR],{w:.56,h:.14,d:.44,color:'cream2',bevel:.038,clad:pedClads(0,.08,.22,.50,.40,.10,.17,.075,.15,'cream')});
  add(`rtower${idp}-gold`,'trapezoid',[tx,2.11,ZR],{w:.68,wTop:.42,h:.14,d:.46,color:'goldbright',clad:[
   {shape:'bud',dx:0,dy:.17,z:0,r:.15,h:.20,color:'goldpale'}
  ]});
 }
 // ---- 5. central gopura portal with a real pointed doorway
 const gateH=.92,gateW=1.04,gateY=T+gateH/2;
 add('gate-portal','gopura',[0,gateY,Z],{w:gateW,h:gateH,d:.30,open:.46,jamb:.48,rise:.28,color:'cream2',clad:[
  {shape:'pediment',dx:0,dy:.06,z:.155,w:1.064,h:1.056,d:.045,open:.46,jamb:.484,rise:.284,gable:.386,color:'shade'},
  {shape:'pediment',dx:0,dy:.06,z:.18,w:1.04,h:1.04,d:.065,open:.46,jamb:.48,rise:.28,gable:.38,color:'cream'},
  {dx:0,dy:-.09,w:.44,h:.74,t:.02,color:'shade',plain:true,z:-.10}
 ]});
 // ---- 6. central tiered tower
 const CZ=Z;
 add('towerC-0','box',[0,1.66,CZ],{w:1.06,h:.20,d:.78,color:'cream2',bevel:.048});
 add('towerC-1','box',[0,1.86,CZ],{w:.94,h:.20,d:.72,color:'cream',bevel:.045,clad:[
  {dx:-.50,dy:0,w:.28,h:.14,t:.72,rad:.03,color:'teal2',z:0},
  {dx:0,dy:0,w:.68,h:.14,t:.72,rad:.03,color:'teal',z:0},
  {dx:.50,dy:0,w:.28,h:.14,t:.72,rad:.03,color:'teal2',z:0},
  ...pedClads(0,.12,.36,.96,.62,.15,.22,.10,.25,'cream2')
 ]});
 add('towerC-2','box',[0,2.05,CZ],{w:.82,h:.18,d:.64,color:'cream2',bevel:.045});
 add('towerC-3','box',[0,2.21,CZ],{w:.70,h:.14,d:.56,color:'cream',bevel:.04,clad:[
  {dx:-.34,dy:0,w:.17,h:.12,t:.56,rad:.03,color:'red',z:0},
  {dx:.34,dy:0,w:.17,h:.12,t:.56,rad:.03,color:'red2',z:0},
  ...pedClads(0,.08,.28,.72,.46,.11,.18,.085,.18,'cream2')
 ]});
 add('towerC-eave','box',[0,2.335,CZ],{w:.90,h:.11,d:.66,color:'goldbright',bevel:.045});
 add('towerC-4','box',[0,2.47,CZ],{w:.58,h:.16,d:.50,color:'cream',bevel:.045});
 add('towerC-gold','trapezoid',[0,2.63,CZ],{w:.68,wTop:.42,h:.16,d:.52,color:'goldbright',clad:[
  {shape:'bud',dx:0,dy:.18,z:0,r:.155,h:.20,color:'goldpale'}
 ]});
 // ---- 7. unify the overall scale: wider footprint, slightly taller, centered on the disk
 const SX=1.34,SY=2.08,SZ=1.32;
 const scaleClad=c=>{
  const q={...c},sc=(k,f)=>{if(q[k]!==undefined)q[k]*=f};
  sc('dx',SX);sc('dy',SY);sc('w',SX);sc('h',SY);sc('t',SZ);sc('z',SZ);sc('r',SX);sc('d',SZ);
  sc('open',SX);sc('jamb',SY);sc('rise',SY);sc('gable',SY);sc('wTop',SX);
  if(q.rad!==undefined)q.rad*=Math.min(SX,SY);
  return q;
 };
 for(const p of parts){
  p.p[0]*=SX;p.p[1]=baseTop+(p.p[1]-baseTop)*SY;p.p[2]*=SZ;
  const sc=(k,f)=>{if(p[k]!==undefined)p[k]*=f};
  sc('w',SX);sc('h',SY);sc('d',SZ);sc('r',SX);sc('wTop',SX);
  sc('open',SX);sc('jamb',SY);sc('rise',SY);sc('gable',SY);
  if(p.bevel!==undefined)p.bevel*=Math.min(SX,SY);
  if(p.clad)p.clad=p.clad.map(scaleClad);
 }
 return parts;
}
export default angkor;
