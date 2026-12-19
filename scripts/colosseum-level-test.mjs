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
const layout=makeLayout(2),level=LEVELS[2],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'古罗马斗兽场');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,190);
assert.equal(layout.filter(p=>p.shape==='box').length,140);
assert.equal(layout.filter(p=>p.shape==='arcade').length,49);
assert.equal(layout.filter(p=>p.id==='arena-floor').length,1);
assert.equal(layout.filter(p=>p.id.startsWith('attic-gold-')).length,7);
assert.equal(layout.filter(p=>p.id.startsWith('inner-parapet-')).length,7);
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.91));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(2,mobile);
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
 const opening=e.world.castRay(new R.Ray({x:0,y:BASE_TOP+.92,z:3.6},{x:0,y:0,z:-1}),7,true);
 assert.equal(opening,null,'real open doorway must let the ray pass through the ring');
 const pier=e.world.castRay(new R.Ray({x:.45,y:BASE_TOP+.72,z:3.6},{x:0,y:0,z:-1}),7,true);
 assert(pier,'pier beside the doorway must physically block the ray');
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
build(true);
const first=hit('tier1-4',.42);assert(first.s.rate>0&&first.s.rate<level.goal,'single tier hit damages but cannot trivially clear the Colosseum');
for(const [id,lx] of [['tier1-0',.42],['red-band-1-4-1',0],['tier2-low-9',.42],['plinth-blue-4-1',0]]){
 build(true);assert(hit(id,lx).s.rate<level.goal,'single hit should not casually clear original fixture 03');
}
const route=[['tier1-4',.42],['tier1-12',.42],['tier1-8',.42],['tier1-0',.42]];
build(true);const rates=[];
for(const [id,lx] of route)rates.push(hit(id,lx).s.rate);
assert(assess(level,e.snapshot()).passed,'a deliberate four-shot route reaches goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: four-shot route',rates,'; 190-piece Colosseum stable, with real arches and 7 independent attic gold blocks.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}