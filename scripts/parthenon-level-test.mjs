import {assess} from '../src/scoring.js';
import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PhysicsEngine} from '../src/physics-engine.js';
import {makeLayout,geometryFor,LEVELS,BASE_TOP,volume} from '../src/model.js';
import {solveShot} from '../src/ballistics.js';
import {outsideDisk} from '../src/turntable.js';
const e=await PhysicsEngine.create();
const layout=makeLayout(1),level=LEVELS[1],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'帕特农神庙');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.filter(p=>p.shape==='column').length,30);assert.equal(layout.filter(p=>p.id.endsWith('-abacus')).length,10);
assert.equal(layout.filter(p=>p.shape==='trapezoid').length,2);
assert.equal(layout.filter(p=>p.id.startsWith('roof-')).length,6);
assert(layout.length<100&&layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.91));
assert(layout.every(p=>!p.id.startsWith('temple')&&!p.id.includes(' ')));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(1,mobile);
 assert(s.stable&&!s.active&&s.rate===0);
 let maxHorizontal=0,maxTilt=0,maxVertical=0;
 for(const p of e.parts){
  maxHorizontal=Math.max(maxHorizontal,Math.hypot(p.start.x-p.d.p[0],p.start.z-p.d.p[2]));
  maxVertical=Math.max(maxVertical,Math.abs(p.start.y-p.d.p[1]));
  const want=p.d.euler?new T.Quaternion().setFromEuler(new T.Euler(...p.d.euler)):new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.d.yaw||0);
  const got=new T.Quaternion(p.rot.x,p.rot.y,p.rot.z,p.rot.w);
  maxTilt=Math.max(maxTilt,got.angleTo(want));
 }
 assert(maxHorizontal<.13&&maxTilt<.1&&maxVertical<.22,'initial assembly must remain aligned and upright');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(id,lx=0,ly=0){
 const p=e.parts.find(p=>p.d.id===id),q=new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0),z=(p.d.d||p.d.r*2||.2)/2-.01;
 const target=new T.Vector3(lx,ly,z).applyQuaternion(q).add(new T.Vector3().copy(p.body.translation()));
 // Legacy centered impulse fixture. Screen-space shots use launchAt in visible-routes-test.
 const pivot=new T.Vector3(0,.395,8);
 let shot=solveShot(pivot,target),origin=pivot.clone();
 for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
 const preview=e.preview(origin.toArray(),shot.velocity.toArray(),shot.time,0);assert(preview.actual||preview.dots.length);
 e.fire(e.shots+1,origin.toArray(),shot.velocity.toArray(),0);let hits=0,s;
 for(let i=0;i<450;i++){s=e.step(1/60,0);hits+=s.hits.length;}
 assert(hits>0,'real physical impact');
 return {s};
}
build(false);assert(e.parts.every(p=>p.body.isFixed()||p.body.isSleeping()));for(let i=0;i<180;i++)e.step(1/60,0);assert.equal(e.rate,0);
build(true);
const first=hit('architrave-1');assert(first.s.rate>0&&first.s.rate<level.goal,'single architrave hit damages but cannot trivially clear the temple');
for(const id of ['col-front-2-shaft','ridge-cap','tympanum-center']){
 build(true);assert(hit(id).s.rate<level.goal,'single hit should not casually clear original fixture 02');
}
for(const offset of [-.4,.5]){
 build(true);const result=assess(level,hit('architrave-1',offset).s);
 assert(result.rate>60 && !result.passed,'a large chain can be an opening, with no automatic clear');
}
const route=[['architrave-1'],['architrave-0'],['architrave-2'],['base-tier-2-0',.7,.06],['base-tier-2-0',.7,.06]];
build(true);const rates=[];
for(const [id,lx,ly] of route)rates.push(hit(id,lx,ly).s.rate);
assert(assess(level,e.snapshot()).passed,'a deliberate five-shot route reaches goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: five-shot route',rates,'; 92-piece Parthenon stable, collapsible and non-trivial.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(new T.Vector3(0,1,0),.8);assert(before.distanceTo(after)<1e-4);}
