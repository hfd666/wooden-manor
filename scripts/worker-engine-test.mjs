import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PhysicsEngine} from '../src/physics-engine.js';
import {GAME} from '../src/physics-config.js';
import {LEVELS} from '../src/model.js';
import {solveShot} from '../src/ballistics.js';
import {progressFor} from '../src/demolition.js';
const e=await PhysicsEngine.create();
// A late timer must retain the unprocessed fixed steps across capped batches.
e.build(0,true);
e.fire(2,[0,1,7],[0,1,-23],0);
const delayed=e.step(.1,0);
assert(delayed.debt>.05,'late timer debt must not be discarded');
for(let i=0;i<12&&e.acc>=GAME.dt-1e-8;i++)e.step(0,0);
assert(Math.abs(e.time+e.acc-.1)<1e-6,'all of the elapsed time is accounted for');
assert(e.acc<GAME.dt+1e-8,'pending whole steps catch up');
console.log('PASS: physics time debt survives a late timer and catches up across batches.');
// Settlement ignores debris that is already scored and moving away, but not
// a still-standing block that can change the outcome.
e.build(0,true);
const loose=e.parts.find(p=>p.d.id==='top-cap-1');
e.release(loose);loose.credit=true;
loose.body.setTranslation({x:6,y:.25,z:0},true);
loose.body.setLinvel({x:1,y:0,z:0},true);
const debrisState=e.snapshot();
assert(!debrisState.stable&&debrisState.structureStable,'outgoing rubble must not block settlement');
loose.credit=false;
assert(!e.snapshot().structureStable,'unscored moving structure must still block settlement');
console.log('PASS: settlement ignores outgoing scored rubble but waits for unscored moving blocks.');

// Exercise precise timing boundaries with real Rapier bodies and a manually
// advanced simulation tick, independent of the machine running the test.
function testBlock(){
  e.build(0,true);
  const i=e.parts.findIndex(p=>p.d.id==='top-cap-1'),p=e.parts[i];
  e.release(p);
  const move=(dx,dy=0)=>p.body.setTranslation({x:p.start.x+dx,y:p.start.y+dy,z:p.start.z},true);
  const observe=tick=>{
    e.tick=tick;e.calcRate();
    const state=e.snapshot();
    assert.equal(state.pendingCount,state.partStates.filter(k=>k===1).length);
    return state.partStates[i];
  };
  return {p,move,observe};
}
const fire=id=>e.fire(id,[0,1,7],[0,0,-23],0);
{
  const {p,move,observe}=testBlock();
  fire(101);move(.31*e.kx);
  assert.equal(observe(1),1);
  fire(102);move(.29*e.kx);
  assert.equal(observe(10),0,'rebound cancels a pending slide');
  move(.31*e.kx);assert.equal(observe(19),1);
  fire(103);assert.equal(observe(72),1,'slow slide must settle for 54 ticks');
  assert.equal(observe(73),2);assert.equal(p.creditShot,2,'late confirmation belongs to second continuous slide');
  move(0);assert.equal(observe(100),2,'a confirmed block is counted once');
}
{
  const {p,move,observe}=testBlock();
  fire(1);move(0,-.51*e.ky);assert.equal(observe(0),1);
  assert.equal(observe(17),1);assert.equal(observe(18),2,'fall confirmed after 0.2 s');
  assert.equal(p.creditShot,1);
}
{
  const {p,observe}=testBlock();
  fire(1);
  const turn=axis=>p.body.setRotation(new T.Quaternion().setFromAxisAngle(axis,Math.PI/2).multiply(new T.Quaternion().copy(p.rot)),true);
  turn(new T.Vector3(0,1,0));assert.equal(observe(0),1);
  assert.equal(observe(18),1,'yaw alone cannot take the fast path');
  turn(new T.Vector3(1,0,0));assert.equal(observe(19),1);
  assert.equal(observe(37),2,'a large tilt can take the fast path');
}
{
  const {p,observe}=testBlock();
  fire(1);
  p.body.setTranslation({x:5,y:p.start.y,z:0},true);
  e.rotateTo(.4);assert.equal(p.credit,false,'rotation never directly awards a block');
  assert.equal(observe(0),1);
  e.rotateTo(.8);assert.equal(observe(9),1);
  assert.equal(observe(18),2,'time outside disk confirms the block');
}
{
  const {p,move}=testBlock();
  fire(1);move(.31*e.kx);
  p.body.sleep();e.bullets.get(1).body.sleep();
  const final=e.snapshot();
  assert(!final.active&&final.pendingCount===0&&p.credit&&final.tenths>0,'last sleeping frame confirms without another step');
}
console.log('PASS: rebound, ownership, settled slide, falling, yaw, tilt, off-platform rotation and final sleep.');

const level={goal:70,par:3,deepShots:4};
const parts=[{weight:45,credit:true,creditShot:1},{weight:25,credit:false,creditShot:3},{weight:30,credit:true,creditShot:4}];
assert.deepEqual(progressFor(parts,100,level),{tenths:750,quickTenths:450,deepTenths:750,passShot:4,rate:75});
parts[1].credit=true;
assert.deepEqual(progressFor(parts,100,level),{tenths:1000,quickTenths:700,deepTenths:1000,passShot:3,rate:100},'a delayed par block can move pass back to par');
assert.deepEqual(progressFor(parts,100,{goal:70,par:3,deepShots:3}),{tenths:1000,quickTenths:700,deepTenths:700,passShot:3,rate:100},'a slow block never counts toward the deep window');
assert.equal(progressFor([{credit:true,weight:99.999,creditShot:1},{credit:false,weight:.001}],100,level).tenths,999);

// Replay a real route with different batch sizes. At equal simulated steps the
// hit IDs, credited parts, first pass and score inputs must be identical.
function replay(mobile){
  const index=4,level=LEVELS[index];
  e.build(index,mobile);
  const route=['towerL-plinth','towerR-plinth','approachL-base','approachR-base'];
  return route.map((id,n)=>{
    const part=e.parts.find(p=>p.d.id===id);
    const target=new T.Vector3(0,0,(part.d.d||part.d.r*2||part.d.w||.2)/2-.01).add(part.body.translation());
    const pivot=new T.Vector3(0,.395,8),origin=pivot.clone();
    let shot=solveShot(pivot,target);
    for(let i=0;i<4;i++){origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);shot=solveShot(origin,target);}
    e.fire(n+11,origin.toArray(),shot.velocity.toArray(),0);
    let state,hits=[];
    // Drain a fixed amount of debt before firing the next marble.
    for(let i=0;i<150;i++){
      state=e.step(1/20,0);hits.push(...state.hits);
      while(e.acc>=GAME.dt){state=e.step(0,0);hits.push(...state.hits);}
      assert.equal(state.shots,n+1);
      assert.equal(state.passShot>0,state.tenths>=level.goal*10);
      assert.equal(state.passShot>0&&state.passShot<=level.par,state.quickTenths>=level.goal*10);
      if(n+1<=level.par)assert.equal(state.quickTenths,state.tenths);
      if(n+1<=level.deepShots)assert.equal(state.deepTenths,state.tenths);
    }
    assert.equal(hits.length,1);assert(e.parts.some(p=>p.d.id===hits[0].partId));
    return [hits[0].partId,state.tenths,state.quickTenths,state.deepTenths,state.passShot,state.partStates];
  });
}
const phone=replay(true);
assert.equal(phone.at(-1)[4],2);
assert(phone.at(-1)[3]>=LEVELS[4].deep*10&&phone.at(-1)[1]>=phone.at(-1)[3]);
assert.deepEqual(replay(false),phone,'identical mobile and desktop physics');
console.log('PASS: same route, impact IDs, per-part progress and first pass on mobile and desktop.');
