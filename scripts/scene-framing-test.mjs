import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeLayout,geometryFor,LEVELS,cladPosition} from '../src/model.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {frameBuilding} from '../src/turntable.js';
import {buildingEnvelope,fitSafeView,projectedEnvelope,foregroundYOffset} from '../src/scene-framing.js';
import {orbitView,lockForeground,VIEW_MIN,VIEW_MAX} from '../src/view-controls.js';
for(const aspect of [.43,.462,.5625]){
 const camera=new THREE.PerspectiveCamera(39,aspect,.1,100);
 let ref,az,referenceInverse;
 for(let l=0;l<LEVELS.length;l++){
  const meshes=makeLayout(l).map(d=>{
   const m=new THREE.Mesh(geometryFor(d,true));m.position.set(...d.p);if(d.euler)m.rotation.set(...d.euler);else m.rotation.y=d.yaw||0;
   for(const c of d.clad||[]){
    const t=c.t||.08;
    const geometry=c.shape?geometryFor(c,true):c.plain?new THREE.BoxGeometry(c.w,c.h,t):new RoundedBoxGeometry(c.w,c.h,t,2,Math.min(c.rad||.02,c.w*.45,c.h*.45,t*.45));
    const decoration=new THREE.Mesh(geometry);decoration.position.set(...cladPosition(d,c));
    if(c.rotY)decoration.rotation.y=c.rotY;if(c.rotZ)decoration.rotation.z=c.rotZ;
    assert(decoration.position.toArray().every(Number.isFinite),LEVELS[l].name+' '+d.id+' invalid decoration position');
    m.add(decoration);
   }
   return m;
  });
  if(!ref){frameBuilding(camera,meshes);ref=camera.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()),18.7);const off=camera.position.clone().sub(ref);az=Math.atan2(off.x,off.z);referenceInverse=camera.matrixWorldInverse.clone()}
  const points=buildingEnvelope(meshes);
  assert(points.length&&points.every(p=>p.toArray().every(Number.isFinite)),LEVELS[l].name+' invalid camera envelope');
  // Worst-case compact header / safe-area reserve; narrow screen and all yaw.
  const top=.18,bottom=.71,fit=fitSafeView(camera,points,ref,az,{top,bottom});
  assert(fit.center.toArray().every(Number.isFinite)&&Number.isFinite(fit.distance),LEVELS[l].name+' invalid camera fit');
  const b=projectedEnvelope(camera,points,fit.center,az,fit.distance,60);
  assert(b.maxY<=1-2*top&&b.minY>=1-2*bottom&&b.maxX<=1&&b.minX>=-1,LEVELS[l].name+' intersects HUD or viewport');
  const rig=new THREE.Group();rig.matrixAutoUpdate=false;
  const sample=[new THREE.Vector3(0,.005,8.4),new THREE.Vector3(.4,.7,7.5)];
  const referencePoints=sample.map(p=>p.clone().applyMatrix4(referenceInverse));
  const offset=foregroundYOffset(camera,referencePoints,.905);
  for(const e of [VIEW_MIN,VIEW_MAX]){
   orbitView(camera,fit.center,az,fit.distance,e);lockForeground(rig,camera,referenceInverse,offset);
   const screen=sample.map(p=>rig.localToWorld(p.clone()).project(camera));
   assert(Math.abs(Math.min(...screen.map(p=>p.y))-(1-2*.905))<1e-8);
   for(const p of sample)assert(rig.worldToLocal(rig.localToWorld(p.clone())).distanceTo(p)<1e-8,'physical pivot unchanged');
  }
  console.log(LEVELS[l].name,aspect,'top/bottom',((1-b.maxY)/2).toFixed(3),((1-b.minY)/2).toFixed(3));
 }
}
console.log('PASS: all levels, all yaw, elevation sweep, three screen widths; cannon pinned above bottom controls.');
