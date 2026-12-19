import assert from 'node:assert/strict';
import {SnapshotTimeline} from '../src/snapshot-timeline.js';
const timeline=new SnapshotTimeline(.045);
function frame(simTime,active=true){return {simTime,active,bullets:[],x:simTime*23};}
timeline.push(frame(0,false));timeline.advance(0);timeline.push(frame(0));
let prev=0,moving=0,frames=0;
const arrivals=[];
for(let i=1;i<=120;i++){const time=i/60,jitter=[.002,.010,.001,.007][i%4];arrivals.push({at:time+jitter,frame:frame(time,i<120)});}
for(let i=1;i<=264;i++){
 const now=i/120;
 while(arrivals.length&&arrivals[0].at<=now)timeline.push(arrivals.shift().frame);
 const result=timeline.advance(1/120);
 if(result){
   const x=result.a.x+(result.b.x-result.a.x)*result.t;
   assert(x>=prev-1e-8,'presentation cannot reverse');
   assert(x-prev<.24,'no fast-forward discontinuity at 120Hz');
   if(i>15&&i<235){frames++;if(x>prev)moving++;}
   prev=x;
 }
}
assert(Math.abs(prev-46)<1e-7,'final pose reached');
assert(moving/frames>.99,'jitter should not create frozen presentation frames');
assert.equal(timeline.underruns,0);
timeline.reset();timeline.push(frame(0));timeline.push(frame(.05));timeline.advance(.016);
let last=timeline.time;
for(let i=0;i<20;i++){timeline.advance(.016);assert(timeline.time>=last);last=timeline.time;}
assert.equal(timeline.time,.05,'never extrapolate into unseen collisions');
timeline.push(frame(.10,false));for(let i=0;i<10;i++)timeline.advance(.016);
assert.equal(timeline.time,.10,'recover from a delayed packet and finish');
console.log('PASS: simulation-time interpolation under jitter, 120Hz presentation, stalled worker and final pose.');
