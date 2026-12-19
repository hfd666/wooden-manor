import {assess} from '../src/scoring.js';
import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {PhysicsEngine} from '../src/physics-engine.js';
import {makeLayout,geometryFor,cladPosition,LEVELS,BASE_TOP,volume} from '../src/model.js';
import {launchAt} from '../src/ballistics.js';
import {outsideDisk} from '../src/turntable.js';
const e=await PhysicsEngine.create();
const layout=makeLayout(9),level=LEVELS[9],Y=new T.Vector3(0,1,0);
assert.equal(level.name,'巴黎圣母院');assert.equal(level.implemented,true);
const byId=id=>layout.find(p=>p.id===id);
assert.equal(new Set(layout.map(p=>p.id)).size,layout.length);
assert.equal(layout.length,53);
assert.equal(layout.filter(p=>p.shape==='box').length,42);
assert.equal(layout.filter(p=>p.shape==='gable').length,5);
assert.equal(layout.filter(p=>p.shape==='trapezoid').length,6);
assert.equal(layout.filter(p=>p.id.startsWith('sill-')).length,3);
assert.equal(layout.filter(p=>p.id.startsWith('rbase-')).length,4);
assert.equal(layout.filter(p=>p.id.startsWith('rblock-')).length,4);
assert.equal(layout.filter(p=>/^aisle[LR](-roof)?$/.test(p.id)).length,4);
assert.equal(layout.filter(p=>/^pier[LR]\d$/.test(p.id)).length,6);
assert.equal(layout.filter(p=>/^pier[LR]\d-cap$/.test(p.id)).length,6);
assert.equal(layout.filter(p=>/^tower[LR]-top$/.test(p.id)).length,2);
assert.equal(layout.filter(p=>/^tower[LR]-cornice$/.test(p.id)).length,2);
assert.equal(layout.filter(p=>p.id.includes('-merlon-')).length,12);
assert.equal(layout.filter(p=>p.id==='roof-C').length,1);
assert.equal(layout.filter(p=>p.id.startsWith('roof-back')).length,2);
const facade=layout.filter(p=>p.id.startsWith('body-'));
const total=layout.reduce((sum,p)=>sum+volume(p),0);
assert.equal(facade.length,6);
assert(Math.abs(facade.reduce((sum,p)=>sum+volume(p),0)-3.02*2.58*1.72*layout.kx**2*layout.ky)<1e-8,
 'the six blocks preserve the original façade volume');
assert(layout.every(p=>volume(p)<total*.12),'no block dominates demolition');
const rose=byId('body-1-1').clad.find(c=>c.shape==='rose');
assert(rose&&rose.petals===8,'the central upper bay carries the eight-petal rose window');
for(let col=0;col<3;col++){
 const door=byId('body-'+col+'-0'),window=byId('body-'+col+'-1');
 assert.equal(door.clad.filter(c=>c.rotZ&&c.color==='slate').length,2);
 assert.equal(door.clad.filter(c=>c.shape==='pointed').length,3);
 assert.equal(window.clad.filter(c=>c.shape==='arcade').length,4);
}
// Validate actual bevel and rotation bounds. Rails, windows and doors must
// follow one host block without spanning the joint to a neighbouring bay.
for(const p of facade)for(const c of p.clad){
 const g=c.shape?geometryFor(c,true):new T.BoxGeometry(c.w,c.h,c.t||.08);
 const mesh=new T.Mesh(g);
 mesh.position.set(...cladPosition(p,c));mesh.rotation.set(0,c.rotY||0,c.rotZ||0);
 const bounds=new T.Box3().setFromObject(mesh);
 assert(bounds.min.y>=-p.h/2&&bounds.max.y<=p.h/2,p.id+' trim spans horizontal joint');
 if(c.rotY){
  assert(bounds.min.z>=-p.d/2&&bounds.max.z<=p.d/2,p.id+' side window exceeds wall depth');
  assert.equal(Math.sign(c.dx),Math.sign(p.p[0]));
 }else assert(bounds.min.x>=-p.w/2&&bounds.max.x<=p.w/2,p.id+' trim spans vertical joint');
 mesh.material.dispose();g.dispose();
}
assert(layout.every(p=>volume(p)>0&&Math.hypot(p.p[0],p.p[2])<3.0));
for(const p of layout){const g=geometryFor(p,true);assert(g.attributes.position.count>0);g.dispose();}
function build(mobile){
 const s=e.build(9,mobile);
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
 const part=id=>e.parts.find(p=>p.d.id===id);
 for(let col=0;col<3;col++){
  const below=part('body-'+col+'-0'),above=part('body-'+col+'-1');
  assert(part('plinth').dependents.includes(below)&&below.dependents.includes(above));
  assert(above.dependents.includes(part(['towerL-top','roof-C','towerR-top'][col])));
  for(const p of [below,above]){
   const wall=e.world.castRay(new R.Ray({x:p.start.x,y:p.start.y,z:3},{x:0,y:0,z:-1}),8,true);
   assert.equal(find(wall),p.d.id,'each bay is a separate solid target');
  }
 }
 const tower=e.world.castRay(new R.Ray({x:1.25,y:BASE_TOP+3.56,z:3},{x:0,y:0,z:-1}),8,true);
 assert(tower&&find(tower)==='towerR-top','the right belfry tower must rise above the rose storey');
 const roof=e.world.castRay(new R.Ray({x:0,y:BASE_TOP+3.13,z:3},{x:0,y:0,z:-1}),8,true);
 assert(roof&&find(roof)==='roof-C','the slate crossing roof must sit between the twin towers');
 const aisle=e.world.castRay(new R.Ray({x:-2.15,y:BASE_TOP+.54,z:3},{x:0,y:0,z:-1}),8,true);
 assert(aisle&&find(aisle)==='aisleL','a side aisle must stand outside the left buttress piers');
 const block=e.world.castRay(new R.Ray({x:.55,y:BASE_TOP+.32,z:3},{x:0,y:0,z:-1}),8,true);
 assert(block&&find(block)==='rblock-2','a red buttress block must sit at the portal pier');
 console.log('stable',mobile?'mobile':'desktop',layout.length,'pieces; horizontal drift',maxHorizontal.toFixed(3),'max tilt',maxTilt.toFixed(3));
 return s;
}
function hit(target,shotNumber){
 const {origin,velocity,time}=launchAt(target);
 const preview=e.preview(origin.toArray(),velocity.toArray(),time,0);
 assert(preview.actual||preview.dots.length);
 e.fire(shotNumber,origin.toArray(),velocity.toArray(),0);
 let first,s;
 for(let i=0;i<450;i++){
  s=e.step(1/60,0);
  first??=s.hits[0];
 }
 assert(first?.partId,'real physical impact');
 return {result:assess(level,s),actual:first.partId};
}
// Both sequences use the same six fixed launch targets. Only the order of
// the two storeys changes. Check what the marble actually hits each time.
function replay(mobile,lowFirst){
 e.build(9,mobile);
 const history=[];
 for(const layer of lowFirst?[0,1]:[1,0])for(const col of [0,2,1]){
  const target=new T.Vector3((col-1)*1.2,layer?2.35:1.05,.684);
  const {result,actual}=hit(target,history.length+1);
  assert.equal(actual,'body-'+col+'-'+layer);
  assert(result.score>=(history.at(-1)?.score||0));
  history.push(result);
 }
 const last=history.at(-1);
 assert(last.passed);
 if(lowFirst){
  assert(last.deep&&last.quick);assert.equal(last.stars,3);assert.equal(last.passShot,3);
  assert(!history[3].deep&&history[4].deep,'bottom-up earns the deep star on shot five');
 }else{
  assert(!last.deep&&!last.quick);assert.equal(last.stars,1);assert.equal(last.passShot,6);
  assert.equal(last.deepTenths,history[4].tenths,'top-down reaches 85% only after the deep window');
 }
 assert(!history[0].passed);
 return history.map(s=>s.rate);
}
for(const mobile of [true,false]){
 build(mobile);
 for(let i=0;i<180;i++)e.step(1/60,0);
 assert.equal(e.rate,0);
}
for(const id of ['plinth','body-1-0','towerL-top','towerR-top','roof-C','aisleL','aisleR','pierL0','rblock-0','roof-backL']){
 e.build(9,true);
 const p=e.parts.find(p=>p.d.id===id);
 const target=new T.Vector3(0,0,p.d.d/2+.02).add(p.body.translation());
 assert(!hit(target,1).result.passed,'single hit on '+id+' must leave other bays intact');
}
for(const lowFirst of [true,false]){
 const mobile=replay(true,lowFirst),desktop=replay(false,lowFirst);
 assert.deepEqual(mobile,desktop);
 console.log('PASS: Notre-Dame 53 independent pieces, both modes,',lowFirst?'bottom-up, three stars':'top-down, one star (deep window expired)',mobile);
}
const fallen=e.parts.find(p=>outsideDisk(p.body.translation()));
if(fallen){const before=new T.Vector3().copy(fallen.body.translation());e.rotateTo(.8);const after=new T.Vector3().copy(fallen.body.translation()).applyAxisAngle(Y,.8);assert(before.distanceTo(after)<1e-4);}
