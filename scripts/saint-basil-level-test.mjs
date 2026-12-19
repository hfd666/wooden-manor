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
const layout=makeLayout(8),level=LEVELS[8],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'圣瓦西里大教堂');assert.equal(level.implemented,true);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,70);
assert.equal(layout.filter(p=>p.shape==='column').length,14);
assert.equal(layout.filter(p=>p.shape==='arcade').length,5);
assert.equal(layout.filter(p=>p.shape==='gable').length,3);
assert.equal(layout.filter(p=>p.shape==='pyramid').length,3);
assert.equal(layout.filter(p=>p.shape==='dome').length,4);
assert.equal(layout.filter(p=>p.shape==='cone').length,3);
assert.equal(layout.filter(p=>p.id.startsWith('arch-')).length,5);
assert.equal(layout.filter(p=>/^col-\d$/.test(p.id)).length,6);
assert.equal(layout.filter(p=>p.id.startsWith('incol-')).length,8);
assert.equal(layout.filter(p=>p.id.startsWith('roof-')).length,3);
assert.equal(layout.filter(p=>/^tower[LR]-/.test(p.id)).length,10);
assert.equal(layout.filter(p=>/^turret[LR]-/.test(p.id)).length,6);
assert.equal(layout.filter(p=>/^[gy]Tower-/.test(p.id)).length,10);
assert.equal(layout.filter(p=>/^tent[LR]-/.test(p.id)).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('ct-')).length,8);
const tall=layout.find(p=>p.id==='towerL-onion'),mid=layout.find(p=>p.id==='gTower-onion'),crown=layout.find(p=>p.id==='ct-cone');
assert(tall&&tall.clad.filter(c=>c.shape==='wedge').length===16,'tall onion is striped with 16 wedge lobes');
assert(mid&&mid.clad.filter(c=>c.shape==='wedge').length===12,'fluted onion is ringed with 12 wedge ribs');
assert(crown&&crown.clad.filter(c=>c.shape==='gable').length===8,'red tent cone wears eight green kokoshnik teeth');
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<2.4));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(8,mobile);
 assert(s.stable&&!s.active&&s.rate===0);
 let maxHorizontal=0,maxTilt=0,maxVertical=0;
 for(const p of e.parts){
  maxHorizontal=Math.max(maxHorizontal,Math.hypot(p.start.x-p.d.p[0],p.start.z-p.d.p[2]));
  maxVertical=Math.max(maxVertical,Math.abs(p.start.y-p.d.p[1]));
  const want=p.d.euler?new T.Quaternion().setFromEuler(new T.Euler(...p.d.euler)):new T.Quaternion().setFromAxisAngle(Y,p.d.yaw||0);
  const got=new T.Quaternion(p.rot.x,p.rot.y,p.rot.z,p.rot.w);
  maxTilt=Math.max(maxTilt,got.angleTo(want));
 }
 assert(maxHorizontal<.13&&maxTilt<.1&&maxVertical<.22,'initial assembly must remain aligned and upright');
 const find=hit=>{const part=e.parts.find(p=>p.colliders.includes(e.world.getCollider(hit.collider.handle)));return part&&part.d.id};
 const front=e.world.castRay(new R.Ray({x:1.33,y:BASE_TOP+.59,z:3},{x:0,y:0,z:-1}),8,true);
 assert(front&&find(front)==='col-4','a red porch column must stand in front of the arcade');
 const door=e.world.castRay(new R.Ray({x:-.81,y:BASE_TOP+.45,z:3},{x:0,y:0,z:-1}),8,true);
 assert(door&&find(door)==='incol-3','a set-back red column must show inside the left arch doorway');
 const cone=e.world.castRay(new R.Ray({x:0,y:BASE_TOP+3.46,z:3},{x:0,y:0,z:-1}),8,true);
 assert(cone&&find(cone)==='ct-cone','the central red tent cone must crown the axis');
 const onion=e.world.castRay(new R.Ray({x:1.63,y:BASE_TOP+2.81,z:3},{x:0,y:0,z:-1}),8,true);
 assert(onion&&find(onion)==='towerR-onion','the red-and-ivory onion dome must sit on the right tall tower');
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
// No single marble may clear the cathedral: towers, arcade, core and crown hold.
for(const id of ['plinth','col-2','arch-C','core','towerL-shaft','gTower-shaft0','turretL-shaft','ct-0','ct-1','ct-tent','ct-cone','roof-L','tentL-roof']){
 build(true);const r=hit(id).s.rate;
 assert(r<level.goal,'single hit on '+id+' should not casually clear the cathedral');
}
// Deliberate five-shot route: crack the central red drum, topple both fluted
// onion towers, bring down the left striped tower, then smash the brick core.
const route=['ct-0','gTower-shaft0','yTower-shaft0','towerL-shaft','core'];
build(true);const rates=[];
for(const id of route)rates.push(hit(id).s.rate);
assert(rates.every((r,i)=>i===0||r>=rates[i-1]),'damage should accumulate across route shots');
assert(assess(level,e.snapshot()).passed,'a deliberate five-shot route reaches goal');
console.log('PASS: five-shot route',rates,'; 70-piece Saint Basil stable, with five-arch arcade, striped and fluted onion domes, green tent turrets and the crowning red cone.');
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}
