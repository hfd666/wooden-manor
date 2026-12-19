// Screen-space replay with the fixed game cannon pivot. Earlier level tests
// use the legacy centered impulse fixture; this file proves the routes hold
// from the real cannon through launchAt, and that every level can reach its
// deep-clear star inside its own deepShots window but not before it.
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
function targetFor(step){
  if(typeof step==='string')return aimPoint(step);
  if(Array.isArray(step))return aimPoint(step[0],step[1]??0,step[2]??0);
  if(step.at)return new T.Vector3(...step.at);
  return aimPoint(step.id,step.dx??0,step.dy??0);
}
function replay(index,mode,steps){
  e.build(index,mode);
  const history=[];
  for(const step of steps){
    const target=targetFor(step);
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
    const result=assess(LEVELS[index],state);
    history.push({hit,tenths:result.tenths,quickTenths:result.quickTenths,deepTenths:result.deepTenths,passShot:result.passShot,
      rate:result.rate,score:result.score,stars:result.stars,passed:result.passed,quick:result.quick,deep:result.deep,miracle:result.miracle});
  }
  return history;
}

// Every shot must keep the score formula, the two shot windows and the exact
// shot where each star first turns on. Final shot must hold all three stars.
function verifyRoute(index,steps,{passAt,deepAt}){
  const level=LEVELS[index],rows=replay(index,false,steps);
  assert.equal(rows.length,steps.length);
  for(let i=0;i<rows.length;i++){
    const r=rows[i],n=i+1;
    if(i)assert(r.tenths>=rows[i-1].tenths,'confirmed demolition never decreases');
    assert.equal(r.passed,n>=passAt,level.id+' pass at shot '+passAt);
    assert.equal(r.quick,n>=passAt,level.id+' quick star at shot '+passAt);
    assert.equal(r.deep,n>=deepAt,level.id+' deep star at shot '+deepAt);
    assert.equal(r.stars,Number(r.passed)+Number(r.quick)+Number(r.deep));
    assert.equal(r.score,r.tenths*7+(r.quick?1500:0)+(r.deep?1500:0));
    if(n<=level.par)assert.equal(r.quickTenths,r.tenths,'quick window closes exactly at par');
    if(n<=level.deepShots)assert.equal(r.deepTenths,r.tenths,'deep window closes exactly at deepShots');
    assert(r.deepTenths>=r.quickTenths&&r.deepTenths<=r.tenths);
    if(n>level.deepShots)assert.equal(r.deepTenths,rows[level.deepShots-1].deepTenths,'deep window freezes after deepShots');
  }
  assert.equal(rows.at(-1).stars,3);
  assert(rows.at(-1).score===rows.at(-1).tenths*7+3000);
  const stars=rows.map(r=>r.stars).join('');
  console.log('PASS: real-cannon route',String(index).padStart(2,'0'),level.id,'P'+level.par+'/D'+level.deepShots,'H'+level.deep+':',
    rows.map(r=>r.rate+'%').join(' → '),'stars',stars);
  return rows;
}

// 01 Arc de Triomphe: the third shot passes inside par, the fourth lifts deep.
verifyRoute(0,[['green-band--1-1'],['green-band-1-1'],['blue-band-1-1'],['springer-1-1']],{passAt:3,deepAt:4});

// 02 Parthenon: the fourth architrave from the left at a right offset is the
// opening. One shot stays below the 75% goal; three shots reach the 80% deep
// line inside its three-shot window. Both physics modes must match.
const templeSteps=[['architrave-3',.35,0],['base-tier-2-0',.7,0],['base-tier-2-1',0,0]];
const templePhone=replay(1,true,templeSteps),templeDesktop=replay(1,false,templeSteps);
assert.deepEqual(templePhone,templeDesktop,'Parthenon route must be identical on both physics modes');
assert.equal(templePhone[0].hit,'architrave-3');
assert(templePhone[0].rate>=60&&templePhone[0].rate<75&&!templePhone[0].passed,'one visible architrave point cannot clear the 75% goal');
assert.equal(templePhone[0].miracle,false,'one-shot miracle only applies to a passed attempt');
assert(templePhone[1].passed&&templePhone[1].quick&&!templePhone[1].deep);
assert.equal(templePhone[1].passShot,2);
assert(templePhone[2].deep&&templePhone[2].stars===3,'deep star lands on shot three');
assert.equal(templePhone[2].passShot,2,'continuing does not take away the quick star');
verifyRoute(1,templeSteps,{passAt:2,deepAt:3});
for(const [dx] of [[-.35],[.35],[.5]]){
  e.build(1,true);
  const {origin,velocity,time}=launchAt(aimPoint('architrave-3',dx,0));
  e.fire(1,origin.toArray(),velocity.toArray(),0);
  let hit=null,state;
  for(let i=0;i<450;i++){state=e.step(1/60,0);if(!hit&&state.hits.length)hit=state.hits[0].partId;}
  const result=assess(LEVELS[1],state);
  assert.equal(hit,'architrave-3');
  assert(result.rate>=60&&result.rate<75&&!result.passed,'architrave offset '+dx+' must remain a non-clearing opening');
}
console.log('PASS: real-cannon visible aim points keep single-shot openings below the 75% goal.');

// 03 Colosseum: four tier shots pass inside par, the fifth collapses the deep line.
verifyRoute(2,[['tier1-4',.42],['tier1-12',.42],['tier1-8',.42],['tier1-0',.42],['tier1-6']],{passAt:4,deepAt:5});

// 04 Angkor Wat: five shots pass inside par, the sixth tower roof pushes deep.
verifyRoute(3,[['base-t1-in-1'],['base-t1-out-1'],['base-t1-in--1'],['base-t1-out--1'],['base-core-r'],['towerC-3']],{passAt:5,deepAt:6});

// 05 Tower Bridge: both tower feet pass on shot two, the approaches reach 90%
// on shot four (the deep window). Phone and desktop must agree.
const bridgeSteps=[['towerL-plinth'],['towerR-plinth'],['approachL-base'],['approachR-base'],['girder-0.33']];
const bridgePhone=replay(4,true,bridgeSteps),bridgeDesktop=replay(4,false,bridgeSteps);
assert.deepEqual(bridgePhone,bridgeDesktop,'Tower Bridge route must be identical on both physics modes');
assert.equal(bridgePhone[0].passed,false,'one tower foot does not yet clear the bridge');
assert(bridgePhone[0].rate<70);
assert(bridgePhone[1].passed&&bridgePhone[1].quick&&!bridgePhone[1].deep);
assert.equal(bridgePhone[1].passShot,2);
assert.equal(bridgePhone[1].stars,2);
assert(!bridgePhone[2].deep,'81.4% is still below the 85% deep line');
assert(bridgePhone[3].deep&&bridgePhone[3].stars===3,'shot four reaches the deep line inside its window');
assert.equal(bridgePhone.at(-1).stars,3);
verifyRoute(4,bridgeSteps,{passAt:2,deepAt:4});

// 06 Himeji Castle: the fifth shot lifts the deep star inside its window.
verifyRoute(5,['base-row2-1','keep-1-eave','turretL-wallA','turretR-wallA','base-row1-0'],{passAt:4,deepAt:5});

// 07 Taj Mahal: the third shot passes inside par, the fifth reaches 85%+.
verifyRoute(6,['arcade-L','arcade-R','entry','plinth-1-0','plinth-1-3'],{passAt:3,deepAt:5});

// 08 Neuschwanstein: the shifted loggia beam falls on the fifth shot, carrying
// pass, quick and deep together inside the five-shot window.
verifyRoute(7,['plinth-0','plinth-3','terrace','loggia-beam','gable-0'],{passAt:5,deepAt:5});

// 09 Saint Basil: five shots pass and reach deep together on shot five.
verifyRoute(8,['ct-0','gTower-shaft0','yTower-shaft0','towerL-shaft','core'],{passAt:5,deepAt:5});

// 10 Notre-Dame: three lower bays pass inside par; the upper bays reach the
// 85% deep line on shot five, the last shot of the deep window.
verifyRoute(9,[
  {at:[-1.2,1.05,.684]},{at:[1.2,1.05,.684]},{at:[0,1.05,.684]},
  {at:[-1.2,2.35,.684]},{at:[1.2,2.35,.684]},{at:[0,2.35,.684]}
],{passAt:3,deepAt:5});
