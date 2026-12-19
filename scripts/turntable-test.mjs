import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {DISK_RADIUS,outsideDisk,keepWorldPose,frameBuilding} from '../src/turntable.js';
import {makeLayout,geometryFor,LEVELS} from '../src/model.js';
await R.init();
const w=new R.World({x:0,y:0,z:0}),up=new T.Vector3(0,1,0);
const mk=(x,z)=>{const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,.2,z).setLinvel(.6,0,-.2).setAngvel({x:.1,y:.3,z:.5}));w.createCollider(R.ColliderDesc.cuboid(.2,.2,.2),b);return b;};
let on=mk(1,0),off=mk(DISK_RADIUS+.6,1);
assert(!outsideDisk(on.translation())&&outsideDisk(off.translation()));
const pose=body=>({p:new T.Vector3().copy(body.translation()),q:new T.Quaternion().copy(body.rotation()),v:new T.Vector3().copy(body.linvel()),a:new T.Vector3().copy(body.angvel())});
let before=pose(off),angle=0;
for(const delta of [.3,.7,-.4,1.1,-.6]){keepWorldPose(off,delta);angle+=delta;let after=pose(off),q=new T.Quaternion().setFromAxisAngle(up,angle);assert(after.p.applyQuaternion(q).distanceTo(before.p)<1e-5);assert(q.clone().multiply(after.q).angleTo(before.q)<.001);assert(after.v.applyQuaternion(q).distanceTo(before.v)<1e-5);assert(after.a.applyQuaternion(q).distanceTo(before.a)<1e-5);}
assert(new T.Vector3().copy(on.translation()).applyAxisAngle(up,angle).distanceTo(new T.Vector3(1,.2,0))>.5);
off.sleep();keepWorldPose(off,.5);assert(off.isSleeping());w.free();
console.log('PASS: outside debris preserves world position, orientation, velocity and sleep state; on-disc blocks rotate.');
for(let l=0;l<LEVELS.length;l++){
 const camera=new T.PerspectiveCamera(39,9/16,.1,100);
 const parts=makeLayout(l).map(d=>{let m=new T.Mesh(geometryFor(d));m.position.set(...d.p);if(d.euler)m.rotation.set(...d.euler);else m.rotation.y=d.yaw||0;return m;});
 frameBuilding(camera,parts);let min=Infinity,max=-Infinity;let p=new T.Vector3();
 for(const m of parts){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(camera).x;min=Math.min(min,x);max=Math.max(max,x);}}
 assert(Math.abs((min+max)/2)<.003,LEVELS[l].name+' is off center');
 assert(min>=-1&&max<=1,LEVELS[l].name+' is horizontally clipped');
 console.log(LEVELS[l].name,'projected center',((min+max)/2).toFixed(4));
 for(const m of parts)m.geometry.dispose();
}
console.log('PASS: all playable building silhouettes are centered without horizontal clipping.');
