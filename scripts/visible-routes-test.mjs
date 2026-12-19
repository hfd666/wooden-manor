// Screen-space replay with the fixed game cannon pivot. Earlier level tests
// use the legacy centered impulse fixture; this file proves the same routes
// hold when every shot is launched from the real cannon position through
// launchAt and aimed at front-facing points a player can actually see.
import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PhysicsEngine} from '../src/physics-engine.js';
import {launchAt} from '../src/ballistics.js';
import {assess} from '../src/scoring.js';
import {LEVELS} from '../src/level-catalog.js';

const e=await PhysicsEngine.create();
const Y=new T.Vector3(0,1,0);

function aimPoint(id,dx=0,dy=0){
  const p=e.parts.find(part=>part.d.id===id);
  assert(p,'missing part '+id);
  const z=(p.d.d??p.d.r*2??p.d.w??.2)/2-.01;
  return new T.Vector3(dx,dy,z)
    .applyQuaternion(new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0))
    .add(new T.Vector3().copy(p.body.translation()));
}

function shot(id,dx=0,dy=0){
  const target=aimPoint(id,dx,dy);
  const {origin,velocity,time}=launchAt(target);
  const preview=e.preview(origin.toArray(),velocity.toArray(),time,0);
  assert(preview.actual||preview.dots.length,'visible aim point must have a ballistic preview');
  e.fire(e.shots+1,origin.toArray(),velocity.toArray(),0);
  let hit=null,state;
  for(let i=0;i<450;i++){
    state=e.step(1/60,0);
    if(!hit&&state.hits.length)hit=state.hits[0].partId;
  }
  assert(hit,'marble must physically strike a block');
  return {hit,result:assess(LEVELS[args.index],state)};
}

function replay(index,mode,steps){
  args.index=index;
  e.build(index,mode);
  const history=[];
  for(const [id,dx,dy] of steps){
    const {hit,result}=shot(id,dx,dy);
    history.push({hit,tenths:result.tenths,quickTenths:result.quickTenths,passShot:result.passShot,
      rate:result.rate,score:result.score,stars:result.stars,passed:result.passed,quick:result.quick,deep:result.deep,miracle:result.miracle});
  }
  return history;
}
const args={index:0};

// 05 Tower Bridge: shoot the two tower feet from the real cannon; two shots
// already pass and earn the quick star, then the approaches lift the deep star.
const bridgeSteps=[['towerL-plinth'],['towerR-plinth'],['approachL-base'],['approachR-base'],['girder-0.33']];
const bridgePhone=replay(4,true,bridgeSteps);
const bridgeDesktop=replay(4,false,bridgeSteps);
assert.deepEqual(bridgePhone,bridgeDesktop,'Tower Bridge route must be identical on both physics modes');
assert.equal(bridgePhone[0].passed,false,'one tower foot does not yet clear the bridge');
assert(bridgePhone[0].rate<70);
const bridgePass=bridgePhone[1];
assert(bridgePass.passed&&bridgePass.quick);
assert.equal(bridgePass.passShot,2);
assert.equal(bridgePass.stars,2);
assert.equal(bridgePhone.at(-1).stars,3);
assert.equal(bridgePhone.at(-1).deep,true);
for(let i=1;i<bridgePhone.length;i++){
  assert(bridgePhone[i].tenths>=bridgePhone[i-1].tenths,'confirmed demolition never decreases');
  assert(bridgePhone[i].score>=bridgePhone[i-1].score,'score never decreases with extra shots');
}
for(const row of bridgePhone){
  const expected=row.tenths*7+(row.quick?1500:0)+(row.deep?1500:0);
  assert.equal(row.score,expected,'score is volume points plus independent star bonuses');
}
assert(bridgePhone.at(-1).score===bridgePhone.at(-1).tenths*7+3000);
console.log('PASS: Tower Bridge real-cannon route 05:',bridgePhone.map(r=>r.rate+'%').join(' → '),'stars',bridgePhone.map(r=>r.stars).join(''));

// 02 Parthenon: the fourth architrave from the left at a right offset is the
// established opening. One shot reaches ~70% but must stay below the 75%
// goal; two stair/baseline follow-ups pass within par and then reach deep.
const templeSteps=[['architrave-3',.35,0],['base-tier-2-0',.7,0],['base-tier-2-1',0,0]];
const templePhone=replay(1,true,templeSteps);
const templeDesktop=replay(1,false,templeSteps);
assert.deepEqual(templePhone,templeDesktop,'Parthenon route must be identical on both physics modes');
assert.equal(templePhone[0].hit,'architrave-3');
assert(templePhone[0].rate>=60&&templePhone[0].rate<75&&!templePhone[0].passed,'one visible architrave point cannot clear the 75% goal');
assert.equal(templePhone[0].miracle,false,'one-shot miracle only applies to a passed attempt');
assert(templePhone[1].passed&&templePhone[1].quick);
assert.equal(templePhone[1].passShot,2);
assert.equal(templePhone[1].stars,2);
assert(templePhone[2].deep&&templePhone[2].stars===3,'deep star is earned by continuing after passing');
assert.equal(templePhone[2].passShot,2,'continuing does not take away the quick star');
assert(templePhone[2].score===templePhone[2].tenths*7+3000);
console.log('PASS: Parthenon real-cannon route 02:',templePhone.map(r=>r.rate+'%').join(' → '),'stars',templePhone.map(r=>r.stars).join(''));

// Visible one-shot checks on other architrave points: none may trivially pass.
args.index=1;
for(const [dx] of [[-.35],[.35],[.5]]){
  e.build(1,true);
  const {hit,result}=shot('architrave-3',dx,0);
  assert.equal(hit,'architrave-3');
  assert(result.rate>=60&&result.rate<75&&!result.passed,'architrave offset '+dx+' must remain a non-clearing opening');
}
console.log('PASS: real-cannon visible aim points keep single-shot openings below the 75% goal.');
