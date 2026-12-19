import {assess} from './scoring.js';

export const SHOT_INTERVAL=.22;
export const SETTLE_QUIET=.35;
export const SETTLE_MAX_WAIT=8;

// Physical confirmations can arrive out of order relative to user input.
// Keep the live trigger count but never attribute credits on the render clock.
export class RoundFlow {
  constructor(level){this.reset(level);}
  reset(level=this.level){
    this.level=level;
    this.lastFire=-Infinity;
    this.result=assess(level);
    this.passShown=false;
    this.lastResult=null;
    this.lastCheckpointAt=-Infinity;
    this.pendingCount=0;
    this.quietSince=null;
    this.settled=false;
  }
  get shots(){return this.result.shots;}
  get timedOut(){return !!this.lastResult?.timedOut && !this.settled;}
  canFire(now){return now-this.lastFire>=SHOT_INTERVAL-1e-8;}
  recordShot(now){
    if(!this.canFire(now))return false;
    this.result={...this.result,shots:this.shots+1};
    this.lastFire=now;
    this.quietSince=null;
    this.settled=false;
    this.lastResult=null;
    return true;
  }
  observe({tenths,quickTenths,deepTenths,passShot,pendingCount}){
    const old=this.result;
    this.pendingCount=pendingCount;
    if(tenths===old.tenths&&quickTenths===old.quickTenths&&deepTenths===old.deepTenths&&passShot===old.passShot)return false;
    this.result=assess(this.level,{shots:old.shots,tenths,quickTenths,deepTenths,passShot});
    this.quietSince=null;
    this.settled=false;
    return true;
  }
  advance(now,ready){
    if(!this.shots)return null;
    if(ready && !this.pendingCount)this.quietSince??=now;
    else this.quietSince=null;
    this.settled=this.quietSince!==null && now-this.quietSince>=SETTLE_QUIET-1e-8;
    const timedOut=!this.settled && now-this.lastFire>=SETTLE_MAX_WAIT;
    if(!this.settled&&!timedOut)return null;
    if(timedOut && now-this.lastCheckpointAt<SETTLE_QUIET)return null;
    const last=this.lastResult;
    if(last?.source===this.result && (!last.timedOut||timedOut))return null;
    this.lastCheckpointAt=now;
    this.lastResult={source:this.result,timedOut};
    return {...this.result,timedOut};
  }
  takePass(){
    if(this.passShown||!this.result.passed||!this.settled)return false;
    this.passShown=true;
    return true;
  }
}
