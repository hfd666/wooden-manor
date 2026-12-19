import * as THREE from 'three';
import {GAME} from './physics-config.js';
// The preview and physics projectile share precisely the same initial velocity.
export function solveShot(origin,target,speed=GAME.speed){const d=target.clone().sub(origin),horizontal=Math.hypot(d.x,d.z),g=GAME.gravity,s2=speed*speed;const discriminant=s2*s2-g*(g*horizontal*horizontal+2*d.y*s2);let pitch;if(horizontal<1e-5)pitch=d.y>0?Math.PI/2:-Math.PI/2;else if(discriminant<0)pitch=Math.atan2(d.y,horizontal);else pitch=Math.atan((s2-Math.sqrt(discriminant))/(g*horizontal));const yaw=Math.atan2(d.x,d.z),velocity=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch)*speed,Math.sin(pitch)*speed,Math.cos(yaw)*Math.cos(pitch)*speed);return {yaw,pitch,velocity,time:horizontal/Math.max(.01,speed*Math.cos(pitch))}}
export function positionAt(origin,velocity,t){ // small damping is incorporated into the calculation for accurate short flights
 const g=GAME.gravity,k=GAME.marbleDamping;if(k<1e-6)return origin.clone().addScaledVector(velocity,t).add(new THREE.Vector3(0,-.5*g*t*t,0));const a=(1-Math.exp(-k*t))/k;return origin.clone().addScaledVector(velocity,a).add(new THREE.Vector3(0,-g*(t-a)/k,0));}

// Freeze the calibrated launch position. Framing and screen dimensions can
// move the displayed cannon, but must not change the physical launch vector.
export const cannonPivot = () => new THREE.Vector3(-.8809231828670698,.395,8);
export function launchAt(target){
 const pivot=cannonPivot(), origin=pivot.clone();
 let shot=solveShot(pivot,target);
 for(let i=0;i<4;i++){
   origin.copy(pivot).addScaledVector(shot.velocity.clone().normalize(),.66);
   shot=solveShot(origin,target);
 }
 return {origin,...shot};
}
