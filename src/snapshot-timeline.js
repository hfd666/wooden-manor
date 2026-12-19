// Presentation uses the simulation clock, never the arrival interval of a packet.
// A small jitter buffer interpolates real physics snapshots without extrapolating
// through collisions. If the worker falls behind, slow slightly rather than jump.
export class SnapshotTimeline {
  constructor(delay=.045){this.delay=delay;this.reset();}
  reset(){this.frames=[];this.time=0;this.started=false;this.revision=0;this.drawn=-1;this.underruns=0;this.lag=0;}
  push(frame){
    const last=this.frames.at(-1);
    if(last&&frame.simTime<last.simTime-1e-8)return;
    if(!last){this.time=frame.simTime;this.frames.push(frame);}
    else if(Math.abs(frame.simTime-last.simTime)<1e-8)this.frames[this.frames.length-1]=frame;
    else this.frames.push(frame);
    this.revision++;
  }
  advance(dt){
    const latest=this.frames.at(-1);if(!latest)return null;
    const running=latest.active||latest.bullets.length>0;
    let lag=Math.max(0,latest.simTime-this.time),previous=this.time;
    if(!this.started&&(lag>=this.delay||!running))this.started=true;
    if(this.started){
      const speed=running?Math.max(.85,Math.min(1.15,1+(lag-this.delay)*3)):1.15;
      const next=this.time+Math.min(.1,Math.max(0,dt))*speed;
      if(running&&next>latest.simTime&&lag>1e-8)this.underruns++;
      this.time=Math.min(latest.simTime,next);
      if(running&&lag<1e-8)this.started=false;
    }
    if(!running&&this.time>=latest.simTime-1e-8)this.started=false;
    this.lag=Math.max(0,latest.simTime-this.time);
    // Retain exactly the predecessor of the presentation time and every
    // not-yet-presented snapshot. Late packets cannot rewind the animation.
    while(this.frames.length>1&&this.frames[1].simTime<=this.time+1e-8)this.frames.shift();
    if(Math.abs(this.time-previous)<1e-9&&this.drawn===this.revision)return null;
    this.drawn=this.revision;
    const a=this.frames[0],b=this.frames[1]||a;
    const span=b.simTime-a.simTime;
    return {a,b,t:span>1e-8?Math.max(0,Math.min(1,(this.time-a.simTime)/span)):0,time:this.time};
  }
}
