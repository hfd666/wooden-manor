import * as THREE from 'three';
import {orbitView,VIEW_MIN,VIEW_MAX} from './view-controls.js';

// A conservative radial envelope, constant under table yaw. Geometry box
// corners are grouped in small height bands and enclosed by circumscribed rings.
export function buildingEnvelope(meshes){
 const bands=new Map(),p=new THREE.Vector3(),step=.25;
 for(const mesh of meshes){
  mesh.updateWorldMatrix(true,true);
  mesh.traverse(o=>{
   if(!o.isMesh)return;
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   const b=o.geometry.boundingBox;
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
    p.set(x,y,z).applyMatrix4(o.matrixWorld);
    const band=Math.floor(p.y/step),r=Math.hypot(p.x,p.z);
    bands.set(band,Math.max(bands.get(band)||0,r));
   }
  });
 }
 const points=[],segments=20;
 for(const [band,radius] of bands){
  const r=radius/Math.cos(Math.PI/segments);
  for(const y of [band*step,(band+1)*step])for(let i=0;i<segments;i++){
   const a=i*Math.PI*2/segments;points.push(new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a)));
  }
 }
 return points;
}
const diskPoints=Array.from({length:32},(_,i)=>new THREE.Vector3(3.94*Math.sin(i*Math.PI/16),0,3.94*Math.cos(i*Math.PI/16)));

export function projectedEnvelope(camera,points,center,azimuth,distance,steps=12){
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 const p=new THREE.Vector3();
 for(let i=0;i<=steps;i++){
  orbitView(camera,center,azimuth,distance,VIEW_MIN+(VIEW_MAX-VIEW_MIN)*i/steps);
  for(const point of points){
   p.copy(point).project(camera);
   minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
   minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
  }
  // The plinth can extend to the side edges, but must stay above the cannon.
  for(const point of diskPoints)minY=Math.min(minY,p.copy(point).project(camera).y);
 }
 return {minX,maxX,minY,maxY};
}
// Fit once per pristine layout/viewport, not per animation frame. Preserve the
// original camera scale when possible and favor a slightly lower composition.
export function fitSafeView(camera,points,referenceCenter,azimuth,{top,bottom}){
 const probe=camera.clone(),topLimit=1-2*top-.018,bottomLimit=1-2*bottom+.018,xLimit=.965;
 const tan=Math.tan(camera.fov*Math.PI/360);
 const settle=distance=>{
  const center=referenceCenter.clone();center.y+=.95;
  let bounds;
  for(let j=0;j<5;j++){
   bounds=projectedEnvelope(probe,points,center,azimuth,distance);
   if(bounds.maxY<=topLimit&&bounds.minY>=bottomLimit)break;
   const correction=bounds.maxY>topLimit&&bounds.minY<bottomLimit?
    (bounds.minY+bounds.maxY-bottomLimit-topLimit)/2:
    bounds.maxY>topLimit?bounds.maxY-topLimit:bounds.minY-bottomLimit;
   // Nudge just inside the bounds instead of asymptotically landing on
   // the edge and needlessly increasing distance on floating-point residue.
   center.y+=(correction+Math.sign(correction)*.006)*distance*tan*1.02;
  }
  bounds=projectedEnvelope(probe,points,center,azimuth,distance);
  return {center,distance,bounds,fits:bounds.minX>=-xLimit&&bounds.maxX<=xLimit&&bounds.maxY<=topLimit&&bounds.minY>=bottomLimit};
 };
 // Find the closest camera that still clears the HUD and the viewport, so
 // every building (small or tall) looks as full and tangible as the sheet.
 const near=9,far=18.7,atFar=settle(far);
 const tighten=(notFit,first)=>{
  let lo=notFit,hi=first.distance,best=first;
  for(let i=0;i<8;i++){
   const mid=(lo+hi)/2,t=settle(mid);
   if(t.fits){best=t;hi=mid;}else lo=mid;
  }
  return best;
 };
 if(atFar.fits){
  const best=tighten(near,atFar);
  return {center:best.center,distance:best.distance,bounds:best.bounds};
 }
 let last=atFar;
 for(let i=1;i<=44;i++){
  last=settle(far+i*.4);
  if(last.fits){const best=tighten(last.distance-.4,last);return {center:best.center,distance:best.distance,bounds:best.bounds};}
 }
 return {center:last.center,distance:last.distance,bounds:last.bounds};
}
// Keep cannon projection fixed at the bottom while retaining its physical
// launch pivot (the display rig transform is inverted by the firing code).
export function foregroundYOffset(camera,referencePoints,bottom=.955){
 const yLimit=1-2*bottom,scale=camera.projectionMatrix.elements[5];
 let offset=-Infinity;
 for(const p of referencePoints)offset=Math.max(offset,yLimit*(-p.z)/scale-p.y);
 return Number.isFinite(offset)?offset:0;
}
