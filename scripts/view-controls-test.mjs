import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {orbitView,clampView,VIEW_MIN,VIEW_MAX,VIEW_DEFAULT,forwardTarget,emptyTarget,lockForeground,launchBlend} from '../src/view-controls.js';
import {frameBuilding} from '../src/turntable.js';
import {makeLayout,geometryFor,LEVELS} from '../src/model.js';
const pivot=new THREE.Vector3(0,.395,8);
assert(forwardTarget(pivot,new THREE.Vector3(0,4,0)));
assert(forwardTarget(pivot,new THREE.Vector3(3,0,4)));
assert(!forwardTarget(pivot,new THREE.Vector3(0,0,9)));
assert(!forwardTarget(pivot,new THREE.Vector3(10,0,8)));
assert(!emptyTarget(new THREE.Ray(new THREE.Vector3(0,6,18),new THREE.Vector3(0,-1,-.1).normalize()),pivot));
assert(emptyTarget(new THREE.Ray(new THREE.Vector3(0,6,18),new THREE.Vector3(0,-.2,-1).normalize()),pivot));
assert.equal(clampView(2),VIEW_MAX);assert.equal(clampView(-2),VIEW_MIN);
for(let l=0;l<LEVELS.length;l++){
 const meshes=makeLayout(l).map(d=>{const o=new THREE.Mesh(geometryFor(d,true));o.position.set(...d.p);if(d.euler)o.rotation.set(...d.euler);else o.rotation.y=d.yaw||0;return o});
 const camera=new THREE.PerspectiveCamera(39,9/16,.1,100);frameBuilding(camera,meshes);
 const rig=new THREE.Group();rig.matrixAutoUpdate=false;const reference=camera.matrixWorldInverse.clone();
 const vertices=[pivot,new THREE.Vector3(.4,.1,8.3),new THREE.Vector3(-.3,.7,7.5)];
 const original=vertices.map(v=>v.clone().project(camera));
 const center=camera.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()),18.7);
 const offset=camera.position.clone().sub(center),az=Math.atan2(offset.x,offset.z);
 for(const elev of [VIEW_DEFAULT,VIEW_MIN,VIEW_MAX]){
   orbitView(camera,center,az,18.7,elev);
   lockForeground(rig,camera,reference);
   vertices.forEach((v,i)=>{const world=rig.localToWorld(v.clone());assert(world.clone().project(camera).distanceTo(original[i])<1e-10,"cannon screen position and scale stay fixed");assert(rig.worldToLocal(world).distanceTo(v)<1e-10,"physical launch position recovered");});
   let peak=0;
   for(const m of meshes){m.updateMatrixWorld(true);const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const point=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).project(camera);peak=Math.max(peak,Math.abs(point.y));}}
   assert(peak<1,'building remains vertically in frame');
 }
 for(const m of meshes)m.geometry.dispose();
}
assert.equal(launchBlend(0,.3),1);assert.equal(launchBlend(.3,.3),0);assert.equal(launchBlend(.5,.3),0);assert(launchBlend(.1,.3)>launchBlend(.2,.3));
console.log('PASS: fixed foreground projection, launch correction, forward-only targeting, ground rejection, camera elevation bounds and vertical framing for all playable buildings.');
