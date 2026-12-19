import assert from 'node:assert/strict';
import {mountPassDialog,passSummary} from '../src/ui/pass-dialog.js';
import {assess} from '../src/scoring.js';
import {LEVELS} from '../src/level-catalog.js';

// 伦敦塔桥: goal 70, par 3, deep 85; first in the play order, next is 泰姬陵.
const tower=LEVELS[4];
const target=id=>LEVELS.findIndex(level=>level.id===id);
assert.equal(tower.name,'伦敦塔桥');
assert.equal(LEVELS[8].id,'saint-basil');

const clearedOnly=assess(tower,{shots:1,tenths:400,quickTenths:400,deepTenths:400,passShot:0});
assert.equal(passSummary(4,clearedOnly,null),null,'an unpassed attempt never opens the pass dialog');

// A one-shot clear earns the quick star, still misses deep, and is tagged as a miracle.
const quickOne=assess(tower,{shots:1,tenths:751,quickTenths:751,deepTenths:751,passShot:1});
const close=passSummary(4,quickOne,{score:7000},true);
assert.equal(close.name,'伦敦塔桥');
assert.equal(close.number,1);
assert.equal(close.score,6757);
assert.equal(close.rate,75.1);
assert.equal(close.stars,2);
assert.equal(close.quick,true);
assert.equal(close.deep,false);
assert.equal(close.miracle,true);
assert.equal(close.breakdown,'拆除 5257 · 3 发内 70% +1500');
assert.equal(close.rule,'再拆 9.9% 可点亮 4 发内 85% 并加 1500 分（还剩 3 发）');
assert.equal(close.action,'继续拆到 85%');
assert.equal(close.best,7000);
assert.equal(close.persistent,true);
assert.equal(close.next,target('taj-mahal'));
assert.deepEqual(close.goals.map(g=>g.label),['通关 75%','3 发内 75%','4 发内 75%']);
assert.deepEqual(close.goals.map(g=>g.lit),[true,true,false]);

// Deep first but missed the par window: retry is the only path to three stars.
const deepSlow=assess(tower,{shots:4,tenths:860,quickTenths:690,deepTenths:860,passShot:4});
const slowSummary=passSummary(4,deepSlow,{score:100},true);
assert.equal(slowSummary.score,7520);
assert.equal(slowSummary.stars,2);
assert.equal(slowSummary.quick,false);
assert.equal(slowSummary.deep,true);
assert.equal(slowSummary.miracle,false);
assert.equal(slowSummary.breakdown,'拆除 6020 · 4 发内 85% +1500');
assert.equal(slowSummary.rule,'重试时 3 发内通关可集齐三星');
assert.equal(slowSummary.action,'重试 · 3 发内通关');
assert.equal(slowSummary.best,7520);

const three=assess(tower,{shots:3,tenths:850,quickTenths:700,deepTenths:850,passShot:2});
const fullSummary=passSummary(4,three,null);
assert.equal(fullSummary.score,8950);
assert.equal(fullSummary.stars,3);
assert.equal(fullSummary.action,'再挑战');
assert.equal(fullSummary.rule,'三星达成 · 继续拆除还能提高得分');
assert.equal(fullSummary.breakdown,'拆除 5950 · 3 发内 70% +1500 · 4 发内 85% +1500');

const perfect=assess(tower,{shots:2,tenths:1000,quickTenths:1000,deepTenths:1000,passShot:1});
const perfectSummary=passSummary(4,perfect,null);
assert.equal(perfectSummary.score,10000);
assert.equal(perfectSummary.stars,3);
assert.equal(perfectSummary.rule,'全部拆除 · 满分达成');
assert.equal(perfectSummary.miracle,true);

const lastLevel=LEVELS[8];
const last=passSummary(8,assess(lastLevel,{shots:2,tenths:900,quickTenths:900,deepTenths:900,passShot:2}),null);
assert.equal(last.next,null,'the final stop loops back to the level picker');
const notStored=passSummary(4,quickOne,{score:7000},false);
assert.equal(notStored.persistent,false);

// A slow 100% clear that passed early keeps quick but misses deep after the shot window.
const slowFull=assess(tower,{shots:26,tenths:1000,quickTenths:751,deepTenths:814,passShot:2});
const slowFullSummary=passSummary(4,slowFull,{score:8000},true);
assert.equal(slowFullSummary.score,8500);
assert.equal(slowFullSummary.stars,2);
assert.equal(slowFullSummary.breakdown,'拆除 7000 · 3 发内 70% +1500');
assert.equal(slowFullSummary.rule,'重试时 4 发内拆到 85% 可获第三颗星并加 1500 分');
assert.equal(slowFullSummary.action,'重试挑战');
assert.equal(slowFullSummary.best,8500);
// Passed late without quick and after the deep window: retry for the quick star.
const slowLate=assess(tower,{shots:6,tenths:900,quickTenths:600,deepTenths:600,passShot:6});
const slowLateSummary=passSummary(4,slowLate,{score:100},true);
assert.equal(slowLateSummary.score,6300);
assert.equal(slowLateSummary.stars,1);
assert.equal(slowLateSummary.rule,'重试时 3 发内通关并拆到 85% 可集齐三星');
assert.equal(slowLateSummary.action,'重试 · 3 发内通关');

class Node {
  constructor(rect={left:20,top:100,width:300,height:350}){
    this.rect=rect;this.classes=new Set();this.events={};this.children=new Map();this.attrs=new Map();
    this._text='';this.hidden=false;this.inert=false;
    this.classList={add:(...k)=>k.forEach(x=>this.classes.add(x)),remove:(...k)=>k.forEach(x=>this.classes.delete(x)),contains:k=>this.classes.has(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};
  }
  get textContent(){return this._text}
  set textContent(v){this._text=String(v)}
  set className(s){this.classes=new Set(s.split(' '))}
  querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k)}
  addEventListener(k,cb){this.events[k]=cb}
  focus(){document.activeElement=this}
  getAttribute(k){return this.attrs.get(k)}
  setAttribute(k,v){this.attrs.set(k,v)}
  removeAttribute(k){this.attrs.delete(k)}
  getBoundingClientRect(){return this.rect}
}
globalThis.document={createElement:()=>new Node(),activeElement:null};
let overlay,frames,complete;
const menuButton=new Node({left:300,top:700,width:70,height:30});
const visibility=[],selected=[],retried=[];
const dialog=mountPassDialog({append:n=>overlay=n},{
  menuButton,
  onVisibility:v=>visibility.push(v),
  onNext:v=>selected.push(v),
  onRetry:()=>retried.push(1)
});
const panel=overlay.querySelector('.pass-panel'),node=id=>overlay.querySelector('#pass-'+id);
panel.animate=(f,options)=>{
  frames=f;assert.equal(options.duration,480);
  return {finished:new Promise(resolve=>complete=resolve),cancel(){}};
};
assert(overlay.innerHTML.includes('role="dialog"'));
assert(overlay.innerHTML.includes('id="pass-continue"'));
assert(overlay.innerHTML.includes('id="pass-next"'));
assert(overlay.innerHTML.includes('id="pass-close"'));
assert(overlay.innerHTML.includes('id="pass-storage"'));

assert(dialog.show(close));
assert(!dialog.show(close));
assert(dialog.isOpen);
assert.equal(node('name').textContent,'第01关 · 伦敦塔桥');
assert.equal(node('title').textContent,'一击奇迹');
assert.equal(node('score').textContent,'6757');
assert.equal(node('target').textContent,'拆除 5257 · 3 发内 70% +1500');
assert.equal(node('best').textContent,'7000');
assert.equal(node('shots').textContent,'1 次');
assert.equal(node('rate').textContent,'75.1%');
assert.equal(node('rule').textContent,'再拆 9.9% 可点亮 4 发内 85% 并加 1500 分（还剩 3 发）');
assert.equal(node('continue').textContent,'继续拆到 85%');
assert.equal(node('next').textContent,'下一关');
assert.equal(node('next').getAttribute('data-next'),'1');
assert.equal(node('storage').hidden,true);
assert.equal(node('objective-0').textContent,'通关 75%');
assert.equal(node('objective-1').textContent,'3 发内 75%');
assert.equal(node('objective-2').textContent,'4 发内 75%');
assert(node('objective-0').classes.has('lit')&&node('objective-1').classes.has('lit')&&!node('objective-2').classes.has('lit'));
assert.equal((node('stars').innerHTML.match(/is-lit/g)||[]).length,2);
assert.equal((node('stars').innerHTML.match(/is-dim/g)||[]).length,1);

// Refreshing an open card swaps the title, stars, rule and primary action.
dialog.refresh(slowSummary);
assert.equal(node('title').textContent,'挑战成功');
assert.equal(node('score').textContent,'7520');
assert.equal(node('target').textContent,'拆除 6020 · 4 发内 85% +1500');
assert.equal(node('rule').textContent,'重试时 3 发内通关可集齐三星');
assert.equal(node('continue').textContent,'重试 · 3 发内通关');
assert.equal((node('stars').innerHTML.match(/is-lit/g)||[]).length,2);
assert(node('objective-1').classList.contains('lit')===false);
assert(node('objective-2').classes.has('lit'));

// When deep clear is still missing the primary action returns to the intact
// building (flying card animation) and never restarts the round.
dialog.refresh(close);
node('continue').events.click();
assert(dialog.isOpen,'card stays modal while it flies away');
assert(overlay.classList.contains('flying'));
assert(panel.inert);
assert.equal(frames.at(-1).transform,'translate(165px,440px) scale(0.08571428571428572)');
assert.deepEqual(retried,[]);
complete();
await Promise.resolve();
assert(!dialog.isOpen);
assert(overlay.classList.contains('hidden'));
assert(menuButton.classList.contains('level-guide'));
assert.equal(document.activeElement,menuButton);
assert.deepEqual(visibility,[true,false]);
assert.deepEqual(selected,[]);

dialog.reset();
assert(!menuButton.classList.contains('level-guide'));

// After the deep star is already held, the primary action starts a fresh attempt.
assert(dialog.show(slowSummary));
node('continue').events.click();
assert.deepEqual(retried,[1]);
assert(!dialog.isOpen);
assert(overlay.classList.contains('hidden'));

// Three-star cards also offer a fresh challenge and keep the close button.
assert(dialog.show(fullSummary));
assert.equal(node('title').textContent,'拆解大师');
assert.equal(node('continue').textContent,'再挑战');
assert.equal(node('rule').textContent,'三星达成 · 继续拆除还能提高得分');
node('next').events.click();
assert.deepEqual(selected,[target('taj-mahal')]);
assert(!dialog.isOpen);

// Final stop: next button becomes the level picker and returns null.
assert(dialog.show(last));
assert.equal(node('next').textContent,'选择关卡');
assert.equal(node('next').getAttribute('data-next'),'0');
node('next').events.click();
assert.deepEqual(selected,[target('taj-mahal'),null]);

// The slow full-clear card explains the expired deep window and marks the retry action as a restart.
assert(dialog.show(slowFullSummary));
assert.equal(node('title').textContent,'挑战成功');
assert.equal(node('score').textContent,'8500');
assert.equal(node('target').textContent,'拆除 7000 · 3 发内 70% +1500');
assert.equal(node('rule').textContent,'重试时 4 发内拆到 85% 可获第三颗星并加 1500 分');
assert.equal(node('continue').textContent,'重试挑战');
node('continue').events.click();
assert.deepEqual(retried,[1,1]);
assert(!dialog.isOpen);

// A failed storage write is disclosed inside the card.
assert(dialog.show(notStored));
assert.equal(node('storage').hidden,false);
assert.equal(node('storage').textContent,'本次成绩仅在当前页面保留');

console.log('PASS: new pass summary, three independent goals, dynamic primary action, storage notice, flight to menu, next and final-level navigation.');
