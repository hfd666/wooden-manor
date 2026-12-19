import './test-level-setup.mjs';
import fs from 'node:fs';
import {makeLayout} from '../src/model.js';
import vm from 'node:vm';
import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
const manifest=JSON.parse(fs.readFileSync('dist/.vite/manifest.json','utf8'));
const file=manifest['index.html'].file.split('/').at(-1);
const js=fs.readFileSync('dist/assets/'+file,'utf8');
// Vite worker?inline serializes the IIFE as a JS string for its Blob constructor.
// Execute that exact artifact on a real independent Node thread.
const match=/[\w$]+='\(function\(\)\{/.exec(js);assert(match,'inline worker string missing');
const start=match.index+match[0].indexOf("'");let end=start+1;
for(;end<js.length;end++){if(js[end]==='\\'){end++;continue;}if(js[end]==="'")break;}
const code=vm.runInNewContext(js.slice(start,end+1));
assert(code.includes('postMessage'));
const wrapper=`const {parentPort}=require('node:worker_threads');global.self=global;self.postMessage=(m,t)=>parentPort.postMessage(m,t);parentPort.on('message',data=>self.onmessage({data}));\n`+code;
const worker=new Worker(wrapper,{eval:true});
function send(data,type){return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{cleanup();reject(Error('worker timeout '+type))},20000);function cleanup(){clearTimeout(timeout);worker.off('message',on);worker.off('error',fail)}function fail(err){cleanup();reject(err)}function on(m){if(m.type==='error')return fail(Error(m.message));if(m.type===type){cleanup();resolve(m)}}worker.on('message',on);worker.on('error',fail);worker.postMessage({generation:1,...data,...(data.type==='build'?{layout:makeLayout(data.level)}:{})});});}
try{
 const s=await send({type:'build',level:0,mobile:true},'built');assert.equal(s.poses.length,makeLayout(0).length*8);assert(s.stable);
 const preview=await send({type:'preview',id:7,origin:[0,1,7],velocity:[0,1,-23],time:.4,angle:0},'preview');assert.equal(preview.id,7);
 worker.postMessage({type:'fire',generation:1,id:1,origin:[0,1,7],velocity:[0,1,-23],angle:0});
 const next=await send({type:'tick',dt:.033,angle:0},'frame');assert(next.bullets.length===1&&next.steps>0);
 const reset=await send({type:'build',level:0,mobile:true,angle:.73},'built');assert.equal(reset.poses.length,makeLayout(0).length*8);assert(!reset.bullets.length);assert.equal(reset.angle,.73);
 // Production mode schedules itself; no main-thread tick messages are sent.
 const auto=await send({type:'build',level:0,mobile:true,automatic:true},'built');
 assert.equal(auto.simTime,0);assert.deepEqual(Array.from(auto.poses),Array.from(s.poses),'cached worker layout restored exactly');
 const frames=await new Promise((resolve,reject)=>{
   const list=[],timeout=setTimeout(()=>{cleanup();reject(Error('autonomous worker timeout'));},5000);
   function cleanup(){clearTimeout(timeout);worker.off('message',on);worker.off('error',fail);}
   function fail(err){cleanup();reject(err);}
   function on(m){
     if(m.type==='error')return fail(Error(m.message));
     if(m.type!=='frame')return;
     list.push(m);
     if(m.simTime>=.5){cleanup();resolve(list);}
   }
   worker.on('message',on);worker.on('error',fail);
   worker.postMessage({generation:1,type:'fire',id:2,origin:[0,1,7],velocity:[0,1,-23],angle:0});
 });
 assert(frames.length>=10,'autonomous snapshots continue without render callbacks');
 assert(frames.every((f,i)=>i===0||f.simTime>=frames[i-1].simTime),'simulation timestamps advance monotonically');
 assert(frames.some(f=>f.steps>0));
 assert(frames.at(-1).simTime>=.5);
 await send({type:'build',level:0,mobile:true,automatic:true},'built');
 const other=await send({type:'build',level:3,mobile:true,angle:.21},'built');assert.equal(other.poses.length,makeLayout(3).length*8);assert.equal(other.angle,.21);
 console.log('PASS: production inline worker manual and autonomous clocks, build/preview/fire/reset verified.');
}finally{await worker.terminate();}
