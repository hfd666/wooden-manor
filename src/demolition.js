import {Vector3} from 'three';
import {GAME} from './physics-config.js';
import {outsideDisk} from './turntable.js';

// Progress is sampled on fixed simulation steps, never the renderer's clock.
export const SAMPLE_TICKS=Math.round(.1/GAME.dt);
const FALL_TICKS=Math.round(.2/GAME.dt), SETTLED_TICKS=Math.round(.6/GAME.dt);
const minDot=Math.cos(.42/2);
const originalUp=new Vector3(), currentUp=new Vector3();

// A candidate belongs to the shot that displaced it, even if confirmation
// comes after a second marble was launched. Rebounding cancels the claim.
export function observeBlock(p,tick,shots,kx,ky){
  if(p.credit||!p.released||!shots)return false;
  const body=p.body,pos=body.translation(),q=body.rotation(),start=p.start,r=p.rot;
  const drop=start.y-pos.y,slide=Math.hypot(pos.x-start.x,pos.z-start.z);
  const dot=Math.abs(q.x*r.x+q.y*r.y+q.z*r.z+q.w*r.w);
  const outside=outsideDisk(pos);
  if(!outside&&drop<=.20*ky&&slide<=.30*kx&&dot>=minDot){
    p.candidate=null;
    return false;
  }
  const claim=p.candidate??={shot:shots};
  if(!body.isSleeping()){
    const v=body.linvel(),a=body.angvel();
    const slow=Math.hypot(v.x,v.y,v.z)<.02&&Math.hypot(a.x,a.y,a.z)<.05;
    // A spin about the vertical axis alone cannot count as tipping over.
    const tipped=originalUp.set(0,1,0).applyQuaternion(r)
      .dot(currentUp.set(0,1,0).applyQuaternion(q))<.5;
    const falling=outside||drop>.50*ky||tipped;
    claim.slow=slow?(claim.slow??tick):null;
    claim.fall=falling?(claim.fall??tick):null;
    if(!(slow&&tick-claim.slow>=SETTLED_TICKS)&&!(falling&&tick-claim.fall>=FALL_TICKS))return false;
  }
  p.credit=true;
  p.creditShot=claim.shot;
  p.candidate=null;
  return true;
}

// A late confirmation can move the earliest qualifying shot back. Sort only
// when a block is added; memory stays bounded by the number of blocks.
export function progressFor(parts,total,{goal,par,deepShots}){
  const confirmed=parts.filter(p=>p.credit).sort((a,b)=>a.creditShot-b.creditShot);
  let weight=0,tenths=0,quickTenths=0,deepTenths=0,passShot=0;
  for(let i=0;i<confirmed.length;i++){
    const p=confirmed[i];
    weight+=p.weight;
    tenths=i+1===parts.length?1000:Math.min(999,Math.floor(1000*weight/total));
    if(p.creditShot<=par)quickTenths=tenths;
    if(p.creditShot<=deepShots)deepTenths=tenths;
    if(!passShot&&tenths>=goal*10)passShot=p.creditShot;
  }
  return {tenths,quickTenths,deepTenths,passShot,rate:tenths/10};
}
