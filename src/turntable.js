import * as THREE from 'three';
export const DISK_RADIUS=3.91;
const up=new THREE.Vector3(0,1,0);
export function outsideDisk(p){return Math.hypot(p.x,p.z)>DISK_RADIUS}
// Physics remains in the rotating table frame. Change the frame of outside
// bodies by the opposite angle, preserving their world pose and velocity.
export function keepWorldPose(body, delta){
  const q=new THREE.Quaternion().setFromAxisAngle(up,-delta);
  const map=v=>new THREE.Vector3(v.x,v.y,v.z).applyQuaternion(q);
  const pos=map(body.translation()),rotation=q.clone().multiply(new THREE.Quaternion().copy(body.rotation()));
  const sleeping=body.isSleeping(),velocity=map(body.linvel()),angular=map(body.angvel());
  body.setTranslation(pos,false);body.setRotation(rotation,false);
  body.setLinvel(velocity,false);body.setAngvel(angular,false);
  if(sleeping)body.sleep();
}
// Center the actual projected geometry, rather than using one fixed x offset.
export function frameBuilding(camera, meshes, angle=-.12){
  const dist=18.7,elev=.235,target=new THREE.Vector3(0,1.30,.50);
  const offset=new THREE.Vector3(Math.sin(angle)*dist*Math.cos(elev),Math.sin(elev)*dist,Math.cos(angle)*dist*Math.cos(elev));
  const point=new THREE.Vector3();
  function place(){camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld(true);}
  place();
  if(!meshes.length)return;
  const samples=[];
  for(const mesh of meshes){mesh.updateWorldMatrix(true,true);mesh.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++)samples.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));});}
  for(let i=0;i<4;i++){let min=Infinity,max=-Infinity;for(const p of samples){const x=point.copy(p).project(camera).x;min=Math.min(min,x);max=Math.max(max,x);}const center=(min+max)/2;if(Math.abs(center)<.001)break;target.x+=center*dist*Math.tan(camera.fov*Math.PI/360)*camera.aspect;place();}
}
