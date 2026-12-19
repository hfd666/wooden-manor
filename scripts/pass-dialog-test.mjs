import assert from 'node:assert/strict';
import {mountPassDialog,passSummary} from '../src/ui/pass-dialog.js';
import {LEVELS} from '../src/level-catalog.js';
const peak={shots:1,rate:60,score:3600};
assert.equal(passSummary(0,{shots:1,rate:50,score:2500},null),null);
const first=passSummary(0,peak,{score:5100});
assert.deepEqual(first,{name:'凯旋门',number:1,score:3600,target:3300,shots:1,rate:60,best:5100,stars:1,next:1});
const last=passSummary(LEVELS.length-1,{shots:1,rate:90,score:8100},null);assert.equal(last.next,null);
class Node{
 constructor(rect={left:20,top:100,width:300,height:350}){this.rect=rect;this.classes=new Set();this.events={};this.children=new Map();this.attrs=new Map();this.classList={add:(...k)=>k.forEach(x=>this.classes.add(x)),remove:(...k)=>k.forEach(x=>this.classes.delete(x)),contains:k=>this.classes.has(k)};}
 set className(s){this.classes=new Set(s.split(' '))}
 querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k)}
 addEventListener(k,cb){this.events[k]=cb} focus(){document.activeElement=this}
 setAttribute(k,v){this.attrs.set(k,v)} removeAttribute(k){this.attrs.delete(k)}
 getBoundingClientRect(){return this.rect}
}
globalThis.document={createElement:()=>new Node(),activeElement:null};
let overlay,frames,complete;
const menuButton=new Node({left:300,top:700,width:70,height:30}),visibility=[],selected=[];
const dialog=mountPassDialog({append:n=>overlay=n},{menuButton,onVisibility:v=>visibility.push(v),onNext:v=>selected.push(v)});
const panel=overlay.querySelector('.pass-panel'),node=id=>overlay.querySelector('#pass-'+id);
panel.animate=(f,options)=>{frames=f;assert.equal(options.duration,480);return {finished:new Promise(resolve=>complete=resolve),cancel(){}};};
assert(overlay.innerHTML.includes('发射次数越少、拆除率越高'));
assert(overlay.innerHTML.includes('得分就越高。'));
assert(dialog.show(first));assert(!dialog.show(first));assert(dialog.isOpen);
assert.equal(node('score').textContent,3600);assert.equal(node('best').textContent,5100);
dialog.refresh(passSummary(0,{shots:1,rate:80,score:6400},{score:6400}));
assert.equal(node('score').textContent,6400);
node('continue').events.click();assert(!dialog.isOpen);assert(overlay.classList.contains('flying'));
assert.equal(document.activeElement,menuButton);
assert.equal(frames.at(-1).transform,'translate(165px,440px) scale(0.08571428571428572)');
complete();await Promise.resolve();assert(overlay.classList.contains('hidden'));assert(menuButton.classList.contains('level-guide'));
assert.deepEqual(visibility,[true,false]);assert.deepEqual(selected,[]);
dialog.reset();assert(!menuButton.classList.contains('level-guide'));
assert(dialog.show(first));node('next').events.click();assert.deepEqual(selected,[1]);assert(!dialog.isOpen);
assert(dialog.show(last));assert.equal(node('next').textContent,'选择关卡');node('next').events.click();assert.deepEqual(selected,[1,null]);
console.log('PASS: achievement stats, shrinking flight to actual menu center, nonblocking continuation, next and final-level navigation.');
