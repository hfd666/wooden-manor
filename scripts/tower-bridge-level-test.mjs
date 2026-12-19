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
const layout=makeLayout(4),level=LEVELS[4],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'伦敦塔桥');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,63);
assert.equal(layout.filter(p=>p.shape==='pyramid').length,2);
assert.equal(layout.filter(p=>p.id.endsWith('-roof')&&p.shape==='pyramid').length,2);
assert.equal(layout.filter(p=>p.id.startsWith('walk-rail-')).length,2);
assert.equal(layout.filter(p=>p.id.startsWith('walk-beam-')).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('girder-')).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('pier-')).length,3);
assert.equal(layout.filter(p=>p.id.startsWith('approach')).length,6);
assert.equal(layout.filter(p=>/-pin-/.test(p.id)).length,8);
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.65));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(4,mobile);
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
 // the central gatehouse sits on the walkway and blocks a ray; the gap between
 // the roadway deck and the high walkway stays open sky.
 const house=layout.find(p=>p.id==='walk-house'),rail=layout.find(p=>p.id==='walk-rail-0.2'),deck=layout.find(p=>p.id==='deck-0.33');
 const gate=e.world.castRay(new R.Ray({x:0,y:house.p[1],z:3.4},{x:0,y:0,z:-1}),8,true);
 assert(gate,'the central gatehouse must block a ray at walkway height');
 const gapY=(deck.p[1]+.08+rail.p[1]-.06)/2;
 const under=e.world.castRay(new R.Ray({x:0,y:gapY,z:3.4},{x:0,y:0,z:-1}),8,true);
 assert.equal(under,null,'open sky must remain between the lower deck and the high walkway');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(id,lx=0,ly=0){
 const p=e.parts.find(p=>p.d.id===id);assert(p,'missing part '+id);
 const z=(p.d.d||p.d.r*2||p.d.w||.2)/2-.01;
 const target=new T.Vector3(lx,ly,z).add(new T.Vector3().copy(p.body.translation()));
 // Legacy centered impulse fixture. Screen-space shots use launchAt in visible-routes-test.
 const pivot=new T.Vector3(0,.395,8);
 let shot=solveShot(pivot,target),origin=pivot.clone();
 for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
 const preview=e.preview(origin.toArray(),shot.velocity.toArray(),shot.time,0);assert(preview.actual||preview.dots.length);
 e.fire(e.shots+1,origin.toArray(),shot.velocity.toArray(),0);let hits=0,s;
 for(let i=0;i<450;i++){s=e.step(1/60,0);hits+=s.hits.length;}
 assert(hits>0,'real physical impact');
 return {s,hits};
}
build(false);assert(e.parts.every(p=>p.body.isFixed()||p.body.isSleeping()));for(let i=0;i<180;i++)e.step(1/60,0);assert.equal(e.rate,0);
// No single marble may clear the bridge: towers, roofs, track, walkway and approaches stay short of target.
for(const id of ['towerL-plinth','towerR-roof','girder-0.33','walk-rail-0.2','approachL-base','pier-0','towerL-tierB']){
 build(true);const r=hit(id).s.rate;
 assert(r<level.goal,'single hit on '+id+' should not casually clear the bridge');
}
// Deliberate five-shot route: drop the left tower, the right tower, both approach
// abutments, then break the roadway truss to bring down the remaining span.
const route=['towerL-plinth','towerR-plinth','approachL-base','approachR-base','girder-0.33'];
build(true);const rates=[];
for(const id of route)rates.push(hit(id).s.rate);
assert(assess(level,e.snapshot()).passed,'a deliberate five-shot route reaches goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: five-shot route',rates,'; 63-piece Tower Bridge stable, with twin towers, twin walkways, truss roadway and struts.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}
