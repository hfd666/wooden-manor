import {assess} from '../src/scoring.js';
import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {PhysicsEngine} from '../src/physics-engine.js';
import {makeLayout,geometryFor,LEVELS,LEVEL_PLAN,BASE_TOP,volume} from '../src/model.js';
import {solveShot} from '../src/ballistics.js';
import {outsideDisk} from '../src/turntable.js';
const e=await PhysicsEngine.create();
const layout=makeLayout(0);
assert.equal(LEVEL_PLAN.length,10);assert.equal(LEVELS.length,10);assert.equal(LEVELS[0].name,'凯旋门');assert.equal(LEVELS[1].name,'帕特农神庙');assert.equal(LEVELS[2].name,'古罗马斗兽场');assert.equal(LEVELS[3].name,'吴哥窟');
assert.throws(()=>makeLayout(LEVELS.length),/尚未开放/);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.filter(p=>p.shape==='voussoir').length,11);
assert.equal(layout.filter(p=>p.shape==='spandrel').length,4);
assert.equal(layout.filter(p=>p.shape==='box').length,91);
assert.equal(layout.length,106);assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.91));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(0,mobile);
 assert(s.stable&&!s.active&&s.rate===0);
 let maxHorizontal=0,maxTilt=0,maxVertical=0;
 for(const p of e.parts){
  maxHorizontal=Math.max(maxHorizontal,Math.hypot(p.start.x-p.d.p[0],p.start.z-p.d.p[2]));
  maxVertical=Math.max(maxVertical,Math.abs(p.start.y-p.d.p[1]));
  maxTilt=Math.max(maxTilt,2*Math.acos(Math.min(1,Math.abs(p.rot.w))));
 }
 assert(maxHorizontal<.13&&maxTilt<.1&&maxVertical<.24,'initial assembly must remain aligned and upright');
 const opening=e.world.castRay(new R.Ray({x:0,y:BASE_TOP+1.5,z:3},{x:0,y:0,z:-1}),6,true);
 assert.equal(opening,null,'real open arch passage must not have an invisible solid collider');
 const pier=e.world.castRay(new R.Ray({x:1.75,y:BASE_TOP+.7,z:3},{x:0,y:0,z:-1}),6,true);
 assert(pier,'pier must actually block the ray');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(id,lx=0,ly=0){
 const p=e.parts.find(p=>p.d.id===id),z=p.d.d/2-.01,target=new T.Vector3(lx,ly,z).add(new T.Vector3().copy(p.body.translation()));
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
const roof=hit('top-cap-0');assert(roof.s.rate>0&&roof.s.rate<20);assert(e.localized&&roof.peak<=12,'local cap impact should not release whole building');
assert(roof.s.rate<LEVELS[0].goal,'capping the roof alone cannot clear the Arch');
const route=['green-band--1-1','green-band-1-1','springer-1-1'];
build(true);const rates=[];
for(const id of route)rates.push(hit(id).s.rate);
assert(assess(LEVELS[0],e.snapshot()).passed,'a deliberate three-shot route reaches the demolition goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: three-shot route',rates,'; real open arch and 11 independent voussoirs.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(new T.Vector3(0,1,0),.8);assert(before.distanceTo(after)<1e-4);}
for(const id of ['arch-stone-4','blue-band-1-1','foot--1-1','spandrel--1-0','green-band-1-1','green-band--1-1']){
 build(true);assert(hit(id).s.rate<LEVELS[0].goal,'single hit should not casually clear the level');
}
console.log('PASS: varied first shots cannot trivially clear Level 01.');
