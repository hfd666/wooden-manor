import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PhysicsEngine} from '../src/physics-engine.js';
import {solveShot} from '../src/ballistics.js';
import {RoundFlow,SHOT_INTERVAL} from '../src/round-flow.js';
const engine=await PhysicsEngine.create(),round=new RoundFlow({goal:75,par:3,deep:80,deepShots:4});
engine.build(0,true);
const part=engine.parts.find(p=>p.d.id==='top-cap-1'),target=new THREE.Vector3().copy(part.body.translation());target.z+=part.d.d/2-.01;
const pivot=new THREE.Vector3(0,.395,8),origin=pivot.clone();
let shot=solveShot(pivot,target);
for(let i=0;i<3;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
let peak=0,firstHit=-1,seen=new Set(),final=null;
for(let i=0;i<600;i++){
 const now=i/60;
 if(round.shots<4&&round.canFire(now)){
   assert(round.recordShot(now));engine.fire(round.shots,origin.toArray(),shot.velocity.toArray(),0);
 }
 const state=engine.step(1/60,0);
 peak=Math.max(peak,state.bullets.length);
 for(const b of state.bullets)seen.add(b.id);
 if(state.hits.length&&firstHit<0)firstHit=now;
 round.observe(state);
 const checkpoint=round.advance(now,state.structureStable&&!state.bullets.some(b=>b.danger));if(checkpoint&&checkpoint.shots===4){final=state;break;}
}
assert.equal(seen.size,4,'four marbles fired');
assert(peak>=2,'next shot begins before previous marble disappears');
assert(firstHit>=SHOT_INTERVAL,'shots overlap before initial collision');
assert(final&&round.canFire(10),'automatic settlement completes without ending the round');
assert(!round.lastResult.timedOut,'normal physical settlement must finish before fallback');
console.log('PASS: four overlapping shots, peak marbles',peak,'first hit',firstHit.toFixed(2),'s, final collapse',final.rate+'%');
