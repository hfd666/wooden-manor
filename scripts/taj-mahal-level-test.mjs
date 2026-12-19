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
const layout=makeLayout(6),level=LEVELS[6],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'泰姬陵');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,70);
assert.equal(layout.filter(p=>p.shape==='dome').length,7);
assert.equal(layout.filter(p=>p.shape==='column').length,28);
assert.equal(layout.filter(p=>p.id.startsWith('plinth-0-')).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('plinth-1-')).length,4);
assert.equal(layout.filter(p=>/^arcade-[LRC]$/.test(p.id)).length,3);
assert.equal(layout.filter(p=>p.id.startsWith('minTall')).length,20);
assert.equal(layout.filter(p=>p.id.startsWith('minShort')).length,20);
assert.equal(layout.filter(p=>/^chhatri[LR]-/.test(p.id)).length,6);
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.1));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(6,mobile);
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
 // The onion dome crowns the central axis, and both tall minarets stand clear of the plinth edge.
 const crown=e.world.castRay(new R.Ray({x:0,y:BASE_TOP+6,z:0},{x:0,y:-1,z:0}),12,true);
 assert(crown&&e.parts.find(p=>p.colliders.includes(e.world.getCollider(crown.collider.handle))).d.id==='dome','central dome must crown the axis');
 const minaret=e.world.castRay(new R.Ray({x:2.57,y:BASE_TOP+1.25,z:3},{x:0,y:0,z:-1}),8,true);
 assert(minaret,'the front-right minaret must block a ray at its shaft');
 const gap=e.world.castRay(new R.Ray({x:2.22,y:BASE_TOP+.72,z:3},{x:0,y:0,z:-1}),8,true);
 assert.equal(gap,null,'air must stay open between the arcade and the front minaret');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(spec,lx=0,ly=0){
 const [id,ox]=String(spec).split('@');lx=ox!==undefined?Number(ox):lx;
 const p=e.parts.find(p=>p.d.id===id);assert(p,'missing part '+id);
 const q=new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0);
 const depth=(p.d.d||p.d.r*2||p.d.w||.2)/2+.03;
 const target=new T.Vector3(lx,ly,depth-.01).applyQuaternion(q).add(new T.Vector3().copy(p.body.translation()));
 // Legacy centered impulse fixture. Screen-space shots use launchAt in visible-routes-test.
 const pivot=new T.Vector3(0,.395,8);
 let shot=solveShot(pivot,target),origin=pivot.clone();
 for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
 const preview=e.preview(origin.toArray(),shot.velocity.toArray(),shot.time,0);assert(preview.actual||preview.dots.length);
 e.fire(e.shots+1,origin.toArray(),shot.velocity.toArray(),0);let hits=0,s;
 for(let i=0;i<450;i++){s=e.step(1/60,0);hits+=s.hits.length;}
 assert(hits>0,'real physical impact on '+id);
 return {s,hits};
}
build(false);assert(e.parts.every(p=>p.body.isFixed()||p.body.isSleeping()));for(let i=0;i<180;i++)e.step(1/60,0);assert.equal(e.rate,0);
// No single marble may clear the mausoleum: walls, minarets and plinth stay short of target.
for(const id of ['entry','arcade-L','arcade-R','wing-L','wing-R','plinth-1-1','minShortL-base','spire-L','pishtaq','dome','minTallL-base']){
 build(true);const r=hit(id).s.rate;
 assert(r<level.goal,'single hit on '+id+' should not casually clear the mausoleum');
}
// Deliberate five-shot route: open both arcade wings, break the central entry,
// then shear the inner plinth blocks so the whole building settles to the ground.
const route=['arcade-L','arcade-R','entry','plinth-1-0','plinth-1-3'];
build(true);const rates=[];
for(const id of route)rates.push(hit(id).s.rate);
assert(assess(level,e.snapshot()).passed,'a deliberate five-shot route reaches goal');
assert(rates[0]<rates.at(-1),'damage should accumulate across route shots');
console.log('PASS: five-shot route',rates,'; 70-piece Taj Mahal stable, with ribbed onion dome, pishtaq portal, four minarets and twin chhatris.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}
