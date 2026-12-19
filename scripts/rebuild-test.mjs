import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PhysicsEngine} from '../src/physics-engine.js';
import {solveShot} from '../src/ballistics.js';
import {LEVELS} from '../src/model.js';
const engine=await PhysicsEngine.create();
function fireAt(id,partId,angle){
  const part=engine.parts.find(p=>p.d.id===partId),target=new THREE.Vector3().copy(part.body.translation());
  const pivot=new THREE.Vector3(0,.395,8).applyAxisAngle(new THREE.Vector3(0,1,0),-angle);target.addScaledVector(new THREE.Vector3(pivot.x,0,pivot.z).normalize(),.35);
  let shot=solveShot(pivot,target),origin=pivot.clone();
  for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
  engine.fire(id,origin.toArray(),shot.velocity.toArray(),angle);
}
const initial=engine.build(0,true),pristine=Array.from(initial.poses);
const graph=engine.parts.map(p=>p.dependents.map(q=>q.d.id));
const cache=engine.initialWorlds.get('0:true');assert(cache?.bytes.length>0);
fireAt(1,'blue-band--1-1',0);
let hit=false;
for(let i=0;i<450;i++){const s=engine.step(1/60,0);if(s.hits.length)hit=true;}
assert(hit,'first challenge has real impacts');
assert(engine.rate>0,'initial round is damaged');
const start=performance.now();
const restored=engine.build(0,true,.63),restoreMs=performance.now()-start;
assert.equal(engine.initialWorlds.get('0:true'),cache,'restore used original snapshot, not full resettling');
assert.equal(restored.rate,0);assert.equal(restored.simTime,0);assert.equal(restored.angle,.63);assert.equal(restored.bullets.length,0);
assert.deepEqual(Array.from(restored.poses),pristine,'exact settled construction restored');
assert.deepEqual(engine.parts.map(p=>p.dependents.map(q=>q.d.id)),graph,'support graph restored');
assert(engine.parts.every(p=>!p.credit&&!p.released&&!p.candidate),'damage, claims and release flags reset');
assert.equal(restored.shots,0);assert.equal(restored.tenths,0);assert.equal(restored.quickTenths,0);assert.equal(restored.deepTenths,0);
assert.equal(restored.passShot,0);assert.equal(restored.pendingCount,0);
assert(restored.partStates.every(state=>state===0));
// Verify that restored broadphase/colliders and contacts still work during a shot.
fireAt(2,'blue-band--1-1',.63);hit=false;
for(let i=0;i<450;i++){const s=engine.step(1/60,.63);if(s.hits.length)hit=true;}
assert(hit&&engine.rate>0,'restored physics still produces impacts and scores');
for(let i=1;i<LEVELS.length;i++){
 const first=engine.build(i,true,-.4),second=engine.build(i,true,.8);
 assert.equal(second.angle,.8);assert.equal(second.rate,0);assert.deepEqual(Array.from(second.poses),Array.from(first.poses));
}
assert.equal(engine.initialWorlds.size,Math.min(4,LEVELS.length),'only implemented layouts in the bounded mobile cache');
// Desktop keeps the same support graph, solver and localized release mode.
const firstDesktop=engine.build(0,false),secondDesktop=engine.build(0,false,.2);
assert.deepEqual(Array.from(firstDesktop.poses),Array.from(secondDesktop.poses));
assert.deepEqual(Array.from(secondDesktop.poses),pristine);
assert.deepEqual(engine.parts.map(p=>p.dependents.map(q=>q.d.id)),graph);
assert(engine.localized&&engine.parts.every(p=>!p.released&&p.body.isFixed()));
assert.equal(engine.world.numSolverIterations,4);
assert.equal(secondDesktop.angle,.2);assert(engine.initialWorlds.has('0:false'));assert.equal(engine.initialWorlds.size,Math.min(4,LEVELS.length+1));
console.log('PASS: exact clean physics restore after damage; retained rotation; level 01; desktop/mobile; cached restore '+restoreMs.toFixed(1)+'ms; bounded cache.');
