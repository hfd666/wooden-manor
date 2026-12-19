import * as THREE from 'three';
export const VIEW_MIN=.15,VIEW_MAX=.55,VIEW_DEFAULT=.235;
export const DRAG_THRESHOLD=7;
export const clampView=e=>THREE.MathUtils.clamp(e,VIEW_MIN,VIEW_MAX);
// The building camera orbits vertically; the real physics table remains upright.
export function orbitView(camera,target,azimuth,distance,elev){
  const e=clampView(elev);
  camera.position.set(target.x+Math.sin(azimuth)*distance*Math.cos(e),target.y+Math.sin(e)*distance,target.z+Math.cos(azimuth)*distance*Math.cos(e));camera.lookAt(target);camera.updateMatrixWorld(true);
}
export function forwardTarget(pivot,target){
  const dx=target.x-pivot.x,dz=target.z-pivot.z;
  return Number.isFinite(target.x+target.y+target.z)&&-dz>.35&&-dz/Math.max(.001,Math.hypot(dx,dz))>.087;
}
export function emptyTarget(ray,pivot){
  const plane=ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),new THREE.Vector3());
  const ground=ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
  // A foreground click refers to the ground, even if it is behind the cannon.
  const target=ground&&(!plane||ray.origin.distanceToSquared(ground)<ray.origin.distanceToSquared(plane))?ground:plane;
  return target&&forwardTarget(pivot,target)?target:null;
}

// Match the original camera-space pose without a second render pass.
const foregroundShift=new THREE.Matrix4();
export function lockForeground(rig,camera,referenceInverse,offsetY=0){
  rig.matrix.multiplyMatrices(camera.matrixWorld,foregroundShift.makeTranslation(0,offsetY,0)).multiply(referenceInverse);
  rig.matrixWorldNeedsUpdate=true;
  rig.updateMatrixWorld(true);
}
// Fade the rendering-only launch correction out before the target; physics is unchanged.
export function launchBlend(age,duration){
  const u=THREE.MathUtils.clamp(age/Math.max(.001,duration),0,1);
  return 1-u*u*(3-2*u);
}
