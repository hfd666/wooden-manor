import {assess} from '../src/scoring.js';
import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {PhysicsEngine} from '../src/physics-engine.js';
import {makeLayout,geometryFor,LEVELS,BASE_TOP,volume} from '../src/model.js';
import {solveShot} from '../src/ballistics.js';
import {outsideDisk} from '../src/turntable.js';
const e=await PhysicsEngine.create();
const layout=makeLayout(3),level=LEVELS[3],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'吴哥窟');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,82);
assert.equal(layout.filter(p=>p.shape==='gopura').length,1);
assert.equal(layout.filter(p=>p.id==='gate-portal').length,1);
assert.equal(layout.filter(p=>p.id.startsWith('towerC-')).length,7);
assert.equal(layout.filter(p=>p.id.startsWith('towerL-')).length,5);
assert.equal(layout.filter(p=>p.id.startsWith('towerR-')).length,5);
assert.equal(layout.filter(p=>p.id.startsWith('col-')).length,12);
assert.equal(layout.filter(p=>p.id.startsWith('bcol-')).length,12);
assert.equal(layout.filter(p=>p.id.startsWith('beam-')).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('rtowerL-')).length,5);
assert.equal(layout.filter(p=>p.id.startsWith('rtowerR-')).length,5);
assert.equal(layout.filter(p=>p.id.startsWith('rwall-')).length,2);
assert.equal(layout.filter(p=>p.id.startsWith('rbeam-')).length,2);
assert.equal(layout.filter(p=>p.id.startsWith('annex-')).length,2);
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.91));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(3,mobile);
 assert(s.stable&&!s.active&&s.rate===0);
 let maxHorizontal=0,maxTilt=0,maxVertical=0;
 for(const p of e.parts){
  maxHorizontal=Math.max(maxHorizontal,Math.hypot(p.start.x-p.d.p[0],p.start.z-p.d.p[2]));
  maxVertical=Math.max(maxVertical,Math.abs(p.start.y-p.d.p[1]));
  const want=new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0);
  const got=new T.Quaternion(p.rot.x,p.rot.y,p.rot.z,p.rot.w);
  maxTilt=Math.max(maxTilt,got.angleTo(want));
 }
 assert(maxHorizontal<.13&&maxTilt<.1&&maxVertical<.22,'initial assembly must remain aligned and upright');
 const gate=layout.find(p=>p.id==='gate-portal');
 // real doorway: ray through the centre of the pointed portal passes
 const doorY=gate.p[1]-gate.h/2+.30*gate.h;
 const opening=e.world.castRay(new R.Ray({x:0,y:doorY,z:3.4},{x:0,y:0,z:-1}),8,true);
 assert.equal(opening,null,'real open doorway must let the ray pass through');
 // solid pier beside doorway blocks
 const pier=e.world.castRay(new R.Ray({x:gate.w*.38,y:doorY,z:3.4},{x:0,y:0,z:-1}),8,true);
 assert(pier,'solid portal pier must physically block the ray');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(id,lx=0,ly=0){
 const p=e.parts.find(p=>p.d.id===id);assert(p,'missing part '+id);
 const q=new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0);
 const z=(p.d.d||p.d.r*2||.2)/2-.01;
 const target=new T.Vector3(lx,ly,z).applyQuaternion(q).add(new T.Vector3().copy(p.body.translation()));
 // Legacy centered impulse fixture. Screen-space shots use launchAt in visible-routes-test.
 const pivot=new T.Vector3(0,.395,8);
 let shot=solveShot(pivot,target),origin=pivot.clone();
 for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
 const preview=e.preview(origin.toArray(),shot.velocity.toArray(),shot.time,0);assert(preview.actual||preview.dots.length);
 e.fire(e.shots+1,origin.toArray(),shot.velocity.toArray(),0);let hits=0,peak=0,s;
 for(let i=0;i<450;i++){s=e.step(1/60,0);hits+=s.hits.length;peak=Math.max(peak,s.poses.filter((v,j)=>j%8===7&&v===0).length);}
 assert(hits>0,'real physical impact');
 return {s,peak};
}
build(false);assert(e.parts.every(p=>p.body.isFixed()||p.body.isSleeping()));for(let i=0;i<180;i++)e.step(1/60,0);assert.equal(e.rate,0);
for(const [id,lx] of [['col-1-1',0],['beam-in-1',0],['towerR-s1',0],['towerC-0',0],['base-t2-in-1',0],['gate-col-1',0]]){
 build(true);assert(hit(id,lx).s.rate<level.goal,'single hit should not casually clear original fixture 04');
}
// deliberate five-shot route: work around the four lower plinth blocks, then pop the core block
const route=[['base-t1-in-1',0],['base-t1-out-1',0],['base-t1-in--1',0],['base-t1-out--1',0],['base-core-r',0]];
build(true);const rates=[];
for(const [id,lx] of route)rates.push(hit(id,lx).s.rate);
assert(assess(level,e.snapshot()).passed,'a deliberate five-shot route reaches goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: five-shot route',rates,'; 82-piece Angkor Wat stable, with real pointed doorway, double colonnades and layered towers.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}
