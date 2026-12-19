import {PhysicsEngine} from './physics-engine.js';
let engine,generation=0,automatic=false,timer=null,lastTime=0,angle=0,nextTime=0;
const ready=PhysicsEngine.create().then(e=>engine=e);
let pending=Promise.resolve();
const interval=1000/60;
function send(type,state){
  self.postMessage({type,generation,...state},[state.poses.buffer,state.partStates.buffer,...state.bullets.map(b=>b.pose.buffer)]);
}
function stop(){if(timer!==null)clearTimeout(timer);timer=null;}
function fail(err){stop();self.postMessage({type:'error',generation,message:String(err?.message||err)});}
function pump(){
  timer=null;
  try{
    const now=performance.now(),dt=Math.min(.25,Math.max(0,(now-lastTime)/1000));lastTime=now;
    const state=engine.step(dt,angle);send('frame',state);
    if(state.active||state.bullets.length){
      nextTime=Math.max(nextTime+interval,now);
      timer=setTimeout(pump,Math.max(1,nextTime-performance.now()));
    }
  }catch(err){fail(err);}
}
function start(){
  if(timer!==null)return;
  lastTime=performance.now();nextTime=lastTime+interval;
  timer=setTimeout(pump,interval);
}
self.onmessage=e=>{
 const m=e.data;
 pending=pending.then(async()=>{
  await ready;
  if(m.type==='build'){
    stop();generation=m.generation;automatic=!!m.automatic;angle=Number.isFinite(m.angle)?m.angle:0;
    send('built',engine.build(m.level,m.mobile,angle,m.layout));return;
  }
  if(m.generation!==generation)return;
  if(m.type==='tick'&&!automatic)send('frame',engine.step(m.dt,m.angle));
  else if(m.type==='sync'&&automatic){
    angle=m.angle;
    if(timer===null){engine.rotateTo(angle);send('frame',engine.snapshot());}
  }
  else if(m.type==='fire'){
    angle=m.angle;engine.fire(m.id,m.origin,m.velocity,angle);
    if(automatic){send('frame',engine.snapshot());start();}
  }
  else if(m.type==='preview'){
    angle=m.angle;const result=engine.preview(m.origin,m.velocity,m.time,angle);
    self.postMessage({type:'preview',generation,id:m.id,...result});
  }
  else if(m.type==='pause'&&automatic)stop();
  else if(m.type==='resume'&&automatic){
    const state=engine.snapshot();send('frame',state);
    if(state.active||state.bullets.length)start();
  }
 }).catch(fail);
};
