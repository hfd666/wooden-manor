import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const BASE_TOP=.29;
// Decorations without a face or explicit depth (e.g. column caps) are
// centered on their parent block. Never multiply an absent face by a depth.
export function cladPosition(part,clad){
 const t=clad.t||.08;
 return [clad.dx??0,clad.dy??0,clad.z??(clad.face===undefined?0:clad.face*(part.d/2+t/2-.005))];
}

export const PALETTE={maple:0xd2a26f,cream:0xe9af77,cream2:0xe1a56c,red:0x922b20,red2:0x9a2f23,reddark:0x79231b,blue:0x1b3a62,blue2:0x17345b,green:0x5f6d3a,green2:0x556532,dark:0x77502c,shade:0x8b5a36,stone:0xcfa370,goldwood:0xd08e0a,gold2:0xc98708,goldbright:0xf0ad12,goldbright2:0xe5a00f,teal:0x5d8a74,teal2:0x527c67,goldpale:0xf5cd85,sage:0x9aa86e,sage2:0x8e9e64,slate:0x426592,slate2:0x3a5a84,sand:0xd0a46c,groove:0xa56a36,plaster:0xf2e3c6,tile:0x7d9980,tile2:0x6d8871,emerald:0x5c9850,emerald2:0x4f8746,brick:0xc4483b,brick2:0xb93f33,sun:0xe9b345,sun2:0xdda233};
export {LEVEL_PLAN,LEVELS} from './level-catalog.js';
import {LEVELS} from './level-catalog.js';
// Only registered/loaded levels can produce a layout. Geometry and physics
// never import a specific building module.
const factories=new Map();
export function registerLevel(index,factory){if(!LEVELS[index]||typeof factory!=='function')throw new RangeError('关卡尚未开放: '+index);factories.set(index,factory);}
export function makeLayout(index=0){
 if(!LEVELS[index])throw new RangeError('关卡尚未开放: '+index);
 const factory=factories.get(index);if(!factory)throw new Error('关卡尚未加载: '+index);
 return factory(BASE_TOP);
}
function extrude(shape,depth,bevel=.012,mobile=false){let g=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.01,depth-bevel*2),bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:mobile?2:3,curveSegments:mobile?12:18,steps:1});g.translate(0,0,-(depth-bevel*2)/2);g.computeVertexNormals();return g}
// Rounded square contour and soft, curved apex; preserve the original physical envelope.
function roundedPyramid(d){const h=d.h/2,r=d.w/2,b=Math.min(.035,h*.1),t=Math.min(.13,h*.25),rings=[[-h,r-b],[-h+b*.4,r-b*.2],[-h+b,r], [h-t,t*r/h*.5],[h-t*.48,t*r/h*.32],[h-t*.12,t*r/h*.14],[h-t*.035,.008]],p=[],uv=[],idx=[],n=24;for(const [y,a] of rings){const corner=Math.min(.045,a*.28);for(let i=0;i<4;i++){const theta=i*Math.PI/2,cx=Math.cos(theta+Math.PI/4)*(a-corner)*Math.SQRT2,cz=Math.sin(theta+Math.PI/4)*(a-corner)*Math.SQRT2;for(let j=0;j<6;j++){const ang=theta+j*Math.PI/10;p.push(cx+Math.cos(ang)*corner,y,cz+Math.sin(ang)*corner);uv.push((i*6+j)/n,(y+h)/(2*h))}}}for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){let a=k*n+i,b=k*n+(i+1)%n,c=a+n,d=b+n;idx.push(a,c,b,b,c,d)}let top=p.length/3;p.push(0,h,0);uv.push(.5,1);let bottom=p.length/3;p.push(0,-h,0);uv.push(.5,0);for(let i=0;i<n;i++){idx.push(top,(rings.length-1)*n+(i+1)%n,(rings.length-1)*n+i);idx.push(bottom,i,(i+1)%n)}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function archOutline(d){
 const pts=[];
 if(d.shape==='voussoir'){
  const steps=5;
  for(let i=0;i<=steps;i++){const t=d.a+(d.b-d.a)*i/steps;pts.push([d.ro*Math.cos(t)-d.cx,d.ro*Math.sin(t)-d.cy]);}
  for(let i=steps;i>=0;i--){const t=d.a+(d.b-d.a)*i/steps;pts.push([d.ri*Math.cos(t)-d.cx,d.ri*Math.sin(t)-d.cy]);}
 }else{
  pts.push([d.side*d.outer-d.cx,d.lo-d.cy],[d.side*d.outer-d.cx,d.hi-d.cy]);
  for(let i=10;i>=0;i--){const y=d.lo+(d.hi-d.lo)*i/10;pts.push([d.side*Math.sqrt(Math.max(0,d.ro*d.ro-y*y))-d.cx,y-d.cy]);}
 }
 return pts;
}
function woodContour(d,mobile){
 const pts=archOutline(d),shape=new THREE.Shape();
 // Slightly inset the visual face before beveling for rounded seams.
 const center=pts.reduce((p,q)=>[p[0]+q[0]/pts.length,p[1]+q[1]/pts.length],[0,0]);
 const inset=d.shape==='voussoir'?.025:.014;
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i],dx=x-center[0],dy=y-center[1],len=Math.hypot(dx,dy)||1;
  const px=x-dx/len*inset,py=y-dy/len*inset;
  i?shape.lineTo(px,py):shape.moveTo(px,py);
 }
 shape.closePath();return extrude(shape,d.d,.014,mobile);
}
function trapezoidPoints(d){
 if(d.slant!==undefined){const drop=d.slant;return [[-d.w/2,-d.h/2],[d.w/2,-d.h/2],[d.w/2,d.h/2+Math.min(0,drop)],[-d.w/2,d.h/2-Math.max(0,drop)]];}
 return [[-d.w/2,-d.h/2],[d.w/2,-d.h/2],[d.wTop/2,d.h/2],[-d.wTop/2,d.h/2]];
}
function roundedTrapezoid(d){
 const pts=trapezoidPoints(d);
 const r=Math.min(.055,d.h*.22,(d.wTop??d.w)*.22),sh=new THREE.Shape();
 for(let i=0;i<4;i++){
  const p=pts[i],a0=pts[(i+3)%4],b0=pts[(i+1)%4];
  const ua=[(a0[0]-p[0]),(a0[1]-p[1])],la=Math.hypot(...ua)||1;
  const ub=[(b0[0]-p[0]),(b0[1]-p[1])],lb=Math.hypot(...ub)||1;
  const a=[p[0]+ua[0]*r/la,p[1]+ua[1]*r/la],b=[p[0]+ub[0]*r/lb,p[1]+ub[1]*r/lb];
  i?sh.lineTo(a[0],a[1]):sh.moveTo(a[0],a[1]);
  sh.quadraticCurveTo(p[0],p[1],b[0],b[1]);
 }
 sh.closePath();return sh;
}
function pointedArchShape(d,outerGable){
 const w=d.w-.042,h=d.h-.042,r=Math.min(d.open/2,w*.44),j=Math.min(d.jamb,h-r-.06),rise=Math.min(d.rise??r*1.15,h-j-.05);
 const g=outerGable?Math.min(d.gable??h*.36,h*.55):0;
 const sh=new THREE.Shape();
 sh.moveTo(-w/2,-h/2);sh.lineTo(-r,-h/2);sh.lineTo(-r,-h/2+j);
 sh.quadraticCurveTo(-r*.42,-h/2+j+rise*.66,0,-h/2+j+rise);
 sh.quadraticCurveTo(r*.42,-h/2+j+rise*.66,r,-h/2+j);
 sh.lineTo(r,-h/2);sh.lineTo(w/2,-h/2);
 if(g>0){sh.lineTo(w/2,h/2-g);sh.quadraticCurveTo(w*.16,h/2-g*.28,0,h/2);sh.quadraticCurveTo(-w*.16,h/2-g*.28,-w/2,h/2-g);}
 else{sh.lineTo(w/2,h/2);sh.lineTo(-w/2,h/2);}
 sh.closePath();return sh;
}
function gopuraDims(d){const w=d.w-.042,h=d.h-.042,r=Math.min(d.open/2,w*.44),j=Math.min(d.jamb,h-r-.06),rise=Math.min(d.rise??r*1.15,h-j-.05);return {w,h,r,j,rise}}
export function geometryFor(d,mobile=false){switch(d.shape){case 'voussoir':return woodContour({...d,d:d.d+.06},mobile);case 'spandrel':{const g=d.gap===undefined?.016:d.gap;return woodContour({...d,lo:d.lo+g,hi:d.hi-g},mobile)}case 'box':{const br=d.bevel!==undefined?Math.min(d.bevel,Math.min(d.w,d.h,d.d)*.45):Math.min(.07,d.w*.17,d.h*.23,d.d*.17);return new RoundedBoxGeometry(d.w,d.h,d.d,mobile?2:3,br)}case 'column':{const r=d.r,h=d.h/2,taper=d.taper||0,b=Math.min(.035,r*.23,d.h*.11),rt=r*(1-taper);const pts=taper?[new THREE.Vector2(0,-h),new THREE.Vector2(r-b,-h),new THREE.Vector2(r,-h+b*1.15),new THREE.Vector2(r*(1-taper*.28),-h*.12),new THREE.Vector2(r*(1-taper*.68),h*.42),new THREE.Vector2(rt,h-b),new THREE.Vector2(rt-b*.8,h),new THREE.Vector2(0,h)]:[new THREE.Vector2(0,-h),new THREE.Vector2(r-b,-h),new THREE.Vector2(r-b*.35,-h+b*.18),new THREE.Vector2(r,-h+b),new THREE.Vector2(r,h-b),new THREE.Vector2(r-b*.35,h-b*.18),new THREE.Vector2(r-b,h),new THREE.Vector2(0,h)];return new THREE.LatheGeometry(pts,mobile?24:32)}case 'trapezoid':return extrude(roundedTrapezoid(d),d.d,.028,mobile);case 'arch':{let w=d.w-.042,h=d.h-.042,r=Math.min(w*.32,h*.70);let sh=new THREE.Shape();sh.moveTo(-w/2,-h/2);sh.lineTo(-r,-h/2);sh.absarc(0,-h/2,r,Math.PI,0,true);sh.lineTo(w/2,-h/2);sh.lineTo(w/2,h/2);sh.lineTo(-w/2,h/2);sh.closePath();return extrude(sh,d.d,.021,mobile)}case 'arcade':{const w=d.w-.042,h=d.h-.042,r=Math.min(d.open/2,w*.44,(d.h-.06)*.6),j=Math.min(d.jamb,h*.72,h-r-.06),sh=new THREE.Shape();sh.moveTo(-w/2,-h/2);sh.lineTo(-r,-h/2);sh.lineTo(-r,-h/2+j);sh.absarc(0,-h/2+j,r,Math.PI,0,true);sh.lineTo(r,-h/2);sh.lineTo(w/2,-h/2);sh.lineTo(w/2,h/2);sh.lineTo(-w/2,h/2);sh.closePath();return extrude(sh,d.d,.022,mobile)}case 'rose':{const R=d.r-.02,n=d.petals||8,sh=new THREE.Shape();sh.absarc(0,0,R,0,Math.PI*2,false);for(let k=0;k<n;k++){const a=k/n*Math.PI*2,px=Math.cos(a)*R*.52,py=Math.sin(a)*R*.52;const hole=new THREE.Path();hole.absellipse(px,py,R*(d.petalR||.22),R*(d.petalW||.15),0,Math.PI*2,true,a);sh.holes.push(hole);}return extrude(sh,d.d||.06,.016,mobile)}case 'gable':{const w=d.w-.05,h=d.h-.05,pts=[new THREE.Vector2(-w/2,-h/2),new THREE.Vector2(w/2,-h/2),new THREE.Vector2(0,h/2)],s=new THREE.Shape();for(let i=0;i<3;i++){const p=pts[i],cut=i===2?Math.min(w*.17,h*.24):Math.min(w*.075,h*.15),a=p.clone().add(pts[(i+2)%3].clone().sub(p).normalize().multiplyScalar(cut)),b=p.clone().add(pts[(i+1)%3].clone().sub(p).normalize().multiplyScalar(cut));i?s.lineTo(a.x,a.y):s.moveTo(a.x,a.y);s.quadraticCurveTo(p.x,p.y,b.x,b.y)}s.closePath();return extrude(s,d.d,.025,mobile)}case 'pyramid':return roundedPyramid(d);case 'gopura':return extrude(pointedArchShape(d,false),d.d,.022,mobile);
 case 'pediment':return extrude(pointedArchShape(d,true),d.d,.020,mobile);
 case 'pointed':{const w=d.w-.03,h=d.h-.03,r=w/2,rise=Math.min(d.rise??r*1.15,h*.72),spring=h/2-rise,tip=h/2,sh=new THREE.Shape();sh.moveTo(-r,-h/2);sh.lineTo(-r,spring);sh.quadraticCurveTo(-r*.42,spring+rise*.66,0,tip);sh.quadraticCurveTo(r*.42,spring+rise*.66,r,spring);sh.lineTo(r,-h/2);sh.closePath();return extrude(sh,d.d,.018,mobile)}
 case 'dome':{const r=d.r,h=d.h,hs=h/2,grooves=d.grooves||0,dipDepth=Math.min(.028,r*.062),dipW=.036,N=mobile?42:76;
  const shell=[[-.5,.78],[-.47,.87],[-.40,.945],[-.30,.987],[-.18,1],[-.06,.985],[.08,.94],[.20,.86],[.31,.72],[.40,.52],[.46,.30],[.5,0]];
  const f=u=>{for(let i=1;i<shell.length;i++)if(u<=shell[i][0]){const a=shell[i-1],b=shell[i],t=(u-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*t}return 0};
  const centres=grooves===1?[-.10]:grooves===2?[-.24,.06]:grooves===3?[-.30,-.05,.20]:grooves>=4?[-.34,-.13,.08,.28]:[];
  const dip=u=>{let s=0;for(const c of centres){const q=1-Math.abs(u-c)/dipW;if(q>0)s=Math.max(s,q)}return s};
  const pts=[new THREE.Vector2(0,-hs)];
  for(let i=0;i<=N;i++){const u=-.5+((i+.001)/N)*.998;pts.push(new THREE.Vector2(Math.max(.001,r*f(u)-dip(u)*dipDepth),u*h))}
  pts.push(new THREE.Vector2(0,hs));return new THREE.LatheGeometry(pts,mobile?20:30)}
 case 'cone':{const r=d.r,h=d.h,hs=h/2,grooves=d.grooves||0,dipDepth=Math.min(.024,r*.058),dipW=.05,N=mobile?34:60;
  const f=u=>{if(u<=-.47)return .88+((u+.5)/.03)*.08;if(u<=-.42)return .96+((u+.47)/.05)*.04;if(u<=-.36)return 1-((u+.42)/.06)*.055;return .945*Math.pow(Math.max(0,(.5-u)/.86),1.07)};
  const centres=grooves===1?[-.16]:grooves===2?[-.24,.02]:grooves>=3?[-.28,-.06,.20]:[];
  const dip=u=>{let s=0;for(const c of centres){const q=1-Math.abs(u-c)/dipW;if(q>0)s=Math.max(s,q)}return s};
  const pts=[new THREE.Vector2(0,-hs)];
  for(let i=0;i<=N;i++){const u=-.5+((i+.001)/N)*.998;pts.push(new THREE.Vector2(Math.max(.001,r*f(u)-dip(u)*dipDepth),u*h))}
  pts.push(new THREE.Vector2(0,hs));return new THREE.LatheGeometry(pts,mobile?18:26)}
 case 'wedge':{const r=d.r,h=d.h,step=Math.PI/8,N=mobile?12:22,M=mobile?3:5;
  const shell=[[-.5,.78],[-.47,.87],[-.40,.945],[-.30,.987],[-.18,1],[-.06,.985],[.08,.94],[.20,.86],[.31,.72],[.40,.52],[.46,.30],[.5,0]];
  const f=u=>{for(let i=1;i<shell.length;i++)if(u<=shell[i][0]){const a=shell[i-1],b=shell[i],t=(u-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*t}return 0};
  const rr=[],yy=[];for(let i=0;i<=N;i++){const u=-.5+((i+.001)/(N+.001))*.998;rr.push(Math.max(.002,r*f(u)));yy.push(u*h)}
  const P=(i,m)=>{const th=(-1+2*m/M)*step;return [Math.sin(th)*rr[i],yy[i],Math.cos(th)*rr[i]]};
  const pos=[],tri=(a,b,c)=>pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
  for(let i=0;i<N;i++)for(let m=0;m<M;m++){const a=P(i,m),b=P(i,m+1),c=P(i+1,m+1),d2=P(i+1,m);tri(a,b,c);tri(a,c,d2)}
  for(const m of [0,M])for(let i=0;i<N;i++){const a=P(i,m),b=P(i+1,m),o=[0,yy[i],0],o2=[0,yy[i+1],0];if(m===0){tri(a,o,o2);tri(a,o2,b)}else{tri(a,o2,o);tri(a,b,o2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
 case 'bud':{const r=d.r,h=d.h/2;const pts=[new THREE.Vector2(0,-h),new THREE.Vector2(r*.42,-h),new THREE.Vector2(r*.74,-h*.52),new THREE.Vector2(r*.98,-h*.16),new THREE.Vector2(r*.92,h*.16),new THREE.Vector2(r*.66,h*.52),new THREE.Vector2(r*.32,h*.82),new THREE.Vector2(0,h)];return new THREE.LatheGeometry(pts,mobile?18:28)}default:throw new Error('Unsupported geometry '+d.shape)}}
export function collidersFor(R,d,g){
 if(d.shape==='voussoir'){
  const pts=archOutline(d),v=[];
  for(const [x,y] of pts)for(const z of [-d.d/2,d.d/2])v.push(x*.997,y*.997,z);
  return [R.ColliderDesc.convexHull(new Float32Array(v))];
 }
 if(d.shape==='spandrel'){
  // Curved underside is concave; horizontal strips retain the actual arch
  // clearance and never replace it with a solid box.
  const n=12,h=(d.hi-d.lo)/n,result=[];
  for(let i=0;i<n;i++){
   const lo=d.lo+i*h,inner=Math.sqrt(Math.max(0,d.ro*d.ro-lo*lo)),w=d.outer-inner;
   result.push(R.ColliderDesc.cuboid(w/2,h/2,d.d/2).setTranslation(d.side*(inner+w/2)-d.cx,lo+h/2-d.cy,0));
  }
  return result;
 }
if(d.shape==='box')return [R.ColliderDesc.roundCuboid(Math.max(.01,d.w/2-.015),Math.max(.01,d.h/2-.015),Math.max(.01,d.d/2-.015),.015)];if(d.shape==='column')return [R.ColliderDesc.cylinder(d.h/2,d.r)];
 if(d.shape==='trapezoid'){const v=[];for(const [x,y] of trapezoidPoints(d))for(const z of [-d.d/2,d.d/2])v.push(x,y,z);return [R.ColliderDesc.convexHull(new Float32Array(v))];}
 if(d.shape==='arcade'){
 // Discrete convex strips retain the real doorway opening instead of a solid box.
 const n=9,w=d.w-.014,h=d.h-.014,r=Math.min(d.open/2,w*.44,(d.h-.06)*.6),j=Math.min(d.jamb,h*.72,h-r-.06);let result=[];for(let i=0;i<n;i++){let x=-w/2+(i+.5)*w/n,cut=Math.abs(x)<r?j+Math.sqrt(r*r-x*x):0;let height=h-cut;result.push(R.ColliderDesc.cuboid(w/n/2,height/2,d.d/2-.006).setTranslation(x,-h/2+cut+height/2,0))}return result;
 }
 if(d.shape==='gopura'){
 const n=11,w=d.w-.014,h=d.h-.014,r=Math.min(d.open/2,w*.44),j=Math.min(d.jamb,h*.72,h-r-.06),rise=Math.min(d.rise??r*1.15,h-j-.05);let result=[];for(let i=0;i<n;i++){let x=-w/2+(i+.5)*w/n,cut=Math.abs(x)<r?j+rise*Math.sqrt(Math.max(0,1-(x/r)*(x/r))):0;let height=h-cut;result.push(R.ColliderDesc.cuboid(w/n/2,height/2,d.d/2-.006).setTranslation(x,-h/2+cut+height/2,0))}return result;
 }
 if(d.shape==='arch'){
 // Discrete convex strips approximate the real arch opening, instead of a solid bounding box.
 const n=7,w=d.w-.014,h=d.h,r=Math.min((d.w-.018)*.32,(d.h-.018)*.70);let result=[];for(let i=0;i<n;i++){let x=-w/2+(i+.5)*w/n,cut=Math.abs(x)<r?Math.sqrt(r*r-x*x):0;let height=h-cut;result.push(R.ColliderDesc.cuboid(w/n/2,height/2,d.d/2-.006).setTranslation(x,-h/2+cut+height/2,0))}return result;
 } // Keep the previously tuned physical roof envelopes; roundness is a visual finish, not a change to stacking mechanics.
 if(d.shape==='gable'){const w=d.w-.02,h=d.h-.02,s=new THREE.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(0,h/2);s.closePath();const original=new THREE.ExtrudeGeometry(s,{depth:d.d-.02,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:1,curveSegments:12,steps:1});original.translate(0,0,-(d.d-.02)/2);const desc=R.ColliderDesc.convexHull(new Float32Array(original.attributes.position.array));original.dispose();return [desc]}
 if(d.shape==='pyramid'){let original=new THREE.CylinderGeometry(0,d.w/Math.SQRT2,d.h,4,1);original.rotateY(Math.PI/4);const desc=R.ColliderDesc.convexHull(new Float32Array(original.attributes.position.array));original.dispose();return [desc]}
 if(d.shape==='dome'){const n=12,v=[],prof=[[-.5,.78],[-.34,.98],[-.16,1],[.02,.97],[.2,.86],[.36,.64],[.46,.32]];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;for(const [u,f] of prof)v.push(Math.cos(a)*d.r*f,u*d.h,Math.sin(a)*d.r*f)}return [R.ColliderDesc.convexHull(new Float32Array(v))]}
 if(d.shape==='cone'){const n=12,v=[],prof=[[-.5,.88],[-.43,.99],[-.36,.945],[-.15,.72],[.08,.44],[.28,.22],[.44,.06]];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;for(const [u,f] of prof)v.push(Math.cos(a)*d.r*f,u*d.h,Math.sin(a)*d.r*f)}return [R.ColliderDesc.convexHull(new Float32Array(v))]}
 return [R.ColliderDesc.convexHull(new Float32Array(g.attributes.position.array))]}
export function volume(d){if(d.shape==='voussoir')return (d.ro*d.ro-d.ri*d.ri)*(d.b-d.a)*d.d/2;if(d.shape==='spandrel'){const f=y=>.5*(y*Math.sqrt(Math.max(0,d.ro*d.ro-y*y))+d.ro*d.ro*Math.asin(Math.min(1,y/d.ro)));return (d.outer*(d.hi-d.lo)-f(d.hi)+f(d.lo))*d.d;}if(d.shape==='box')return d.w*d.h*d.d;if(d.shape==='column')return Math.PI*d.r*d.r*d.h;if(d.shape==='trapezoid')return d.slant!==undefined?d.w*(d.h-Math.abs(d.slant)*.5)*d.d:(d.w+d.wTop)*.5*d.h*d.d;if(d.shape==='arch')return (d.w*d.h-Math.PI*Math.pow(Math.min(d.w*.32,d.h*.70),2)/2)*d.d;if(d.shape==='arcade'){const r=Math.min(d.open/2,d.w*.44,(d.h-.06)*.6),j=Math.min(d.jamb,d.h*.72,d.h-r-.06);return (d.w*d.h-2*r*j-Math.PI*r*r/2)*d.d;}if(d.shape==='gopura'){const q=gopuraDims(d);return (d.w*d.h-2*q.r*q.j-1.25*q.r*q.rise)*d.d;}if(d.shape==='pediment')return d.w*d.h*d.d*.5;if(d.shape==='bud')return Math.PI*d.r*d.r*d.h*.55;if(d.shape==='dome')return Math.PI*d.r*d.r*d.h*.52;if(d.shape==='cone')return Math.PI*d.r*d.r*d.h*.29;if(d.shape==='wedge')return Math.PI*d.r*d.r*d.h*.52/8;if(d.shape==='pointed'){const r=d.w/2,rise=Math.min(d.rise??r*1.15,d.h*.72),base=d.h-rise;return (d.w*base+rise*Math.PI*r*r*.42)*d.d}if(d.shape==='rose'){const n=d.petals||8;return Math.PI*d.r*d.r*(1-n*(d.petalR||.22)*(d.petalW||.15))*d.d}if(d.shape==='gable')return d.w*d.h*d.d/2;if(d.shape==='pyramid')return d.w*d.w*d.h/3;return 0}
