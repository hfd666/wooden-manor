import assert from 'node:assert/strict';
import {roundFeedback,mountGameControls} from '../src/ui/game-controls.js';
import {objectives,formatRate,starLabel} from '../src/ui/objectives.js';
import {assess} from '../src/scoring.js';
import {LEVELS} from '../src/level-catalog.js';

const level=LEVELS[4]; // 伦敦塔桥: goal 70, par 3, deep 85, deepShots 4
assert.equal(level.id,'tower-bridge');
assert.equal(level.goal,70);assert.equal(level.par,3);assert.equal(level.deep,85);assert.equal(level.deepShots,4);

const result=(shots=0,tenths=0,quickTenths=0,deepTenths=tenths,passShot=0)=>
  assess(level,{shots,tenths,quickTenths,deepTenths,passShot});
const base={level,result:result(),sceneReady:true,rebuilding:false,buildError:'',persistent:true,
  recordBroken:false,pendingCount:0,settling:false,timedOut:false,message:''};
const feedback=(over={})=>roundFeedback({...base,...over});

assert.equal(feedback(),'点击积木发射 · 滑动旋转');
assert.equal(feedback({result:result(1,351,351,351,0)}),'再拆 34.9% 过关 · 3 发内通关还剩 2 发');
assert.equal(feedback({result:result(1,351,351,351,0),pendingCount:1}),'积木松动中 · 稳定脱位后计分');
assert.equal(feedback({result:result(3,500,500,500,0),settling:true}),'连锁中 · 等积木落稳再补射');
assert.equal(feedback({result:result(4,500,500,500,0)}),'再拆 20.0% 过关 · 不限发数');
const passedOnly=result(2,701,650,701,2);
assert(passedOnly.passed&&!passedOnly.quick&&!passedOnly.deep);
assert.equal(feedback({result:passedOnly}),'已通关 · 再拆 14.9% 可点亮 4 发内 85%（还剩 2 发）');
const expired=result(5,900,900,840,2);
assert(expired.passed&&expired.quick&&!expired.deep);
assert.equal(feedback({result:expired}),'已通关 · 重试时 4 发内拆到 85% 可获第三颗星');
const deepOnly=result(4,860,0,860,4);
assert(deepOnly.passed&&!deepOnly.quick&&deepOnly.deep);
assert.equal(feedback({result:deepOnly}),'重试时在 3 发内通关可集齐三星');
const threeStars=result(3,860,860,860,2);
assert.equal(threeStars.stars,3);
assert.equal(feedback({result:threeStars}),'三星达成 · 继续拆除可提高得分');
assert.equal(feedback({result:result(6,1000,860,860,2)}),'已全部拆除');
assert.equal(feedback({result:result(2,800,800,800,2),message:'3 发内通关！'}),'3 发内通关！');

const goals=objectives(level,threeStars);
assert.deepEqual(goals.map(g=>g.label),['通关 70%','3 发内 70%','4 发内 85%']);
assert(goals.every(g=>g.lit));
assert.deepEqual(objectives(level,result()),[{label:'通关 70%',lit:false},{label:'3 发内 70%',lit:false},{label:'4 发内 85%',lit:false}]);
assert.equal(formatRate(711),'71.1%');
assert.equal(starLabel(goals[0]),'通关 70%，已获得');
assert.equal(starLabel(objectives(level,result())[0]),'通关 70%，未获得');

// Check controls against a minimal DOM adapter: live updates do not require WebGL.
class Node {
  constructor(){
    this.textContent='';this.attrs=new Map();this.props=new Map();this.classes=new Set();this.events={};
    this.hidden=false;this.disabled=false;this.inert=false;
    this.style={getPropertyValue:k=>this.props.get(k),setProperty:(k,v)=>this.props.set(k,v)};
    this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};
  }
  getAttribute(k){return this.attrs.get(k)}
  setAttribute(k,v){this.attrs.set(k,v)}
  addEventListener(k,v){this.events[k]=v}
  focus(){document.activeElement=this}
}
globalThis.document={createElement:()=>new Node(),activeElement:null};
const nodes=new Map();
let header,footer;
const root={
  append(...els){
    for(const el of els){
      if(el.className==='hud')header=el;
      if(el.className==='game-footer')footer=el;
      for(const match of el.innerHTML.matchAll(/id="([^"]+)"/g))nodes.set('#'+match[1],new Node());
    }
  },
  querySelector:k=>k==='.hud'?header:k==='.game-footer'?footer:nodes.get(k)
};
nodes.set('#notice',new Node());
const ui=mountGameControls(root,{onRetry(){},onOpenLevels(){}});
const el=id=>root.querySelector('#'+id);
const update=(r,extra={})=>ui.update({...base,result:r,settling:false,pendingCount:0,message:'',...extra});

// The HUD exposes three live readings and three independently lit stars.
assert.equal((header.innerHTML.match(/class="score-cell /g)||[]).length,3);
assert(header.innerHTML.indexOf('>发射</span>')>0);
assert(header.innerHTML.indexOf('>发射</span>')<header.innerHTML.indexOf('>已拆</span>'));
assert(header.innerHTML.indexOf('>已拆</span>')<header.innerHTML.indexOf('>本局得分</span>'));
assert(footer.innerHTML.indexOf('id="restart"')<footer.innerHTML.indexOf('id="levelTitle"'));
assert(footer.innerHTML.indexOf('id="levelTitle"')<footer.innerHTML.indexOf('id="switch-build"'));
assert(!nodes.has('#score-progress')&&!nodes.has('#settle'));

update(result());
assert.equal(el('shots').textContent,'0');
assert.equal(el('collapse').textContent,'0');
assert.equal(el('score').textContent,'0');
assert.equal(el('score-label').textContent,'本局得分');
assert.equal(el('levelNo').textContent,'第01关');
assert.equal(el('levelTitle').textContent,'伦敦塔桥');
assert.equal(el('objective-0').textContent,'通关 70%');
assert.equal(el('objective-1').textContent,'3 发内 70%');
assert.equal(el('objective-2').textContent,'4 发内 85%');
assert(!el('objective-0').classes.has('lit')&&!el('objective-1').classes.has('lit')&&!el('objective-2').classes.has('lit'));
assert.equal(el('goal').textContent,'');
assert.equal(el('notice').textContent,'点击积木发射 · 滑动旋转');
assert(el('notice').classes.has('is-guide'));
assert.equal(el('round-status').hidden,true);
assert.equal(el('restart').disabled,false);
assert.equal(el('switch-build').disabled,false);

const opening=result(1,351,351,351,0);
update(opening);
assert.equal(el('shots').textContent,'1');
assert.equal(el('collapse').textContent,'35.1%');
assert.equal(el('score').textContent,'2457');
assert.equal(el('notice').textContent,'再拆 34.9% 过关 · 3 发内通关还剩 2 发');
assert(!el('notice').classes.has('is-guide'));

update(threeStars,{message:'三星达成！'});
assert.equal(el('shots').textContent,'3');
assert.equal(el('collapse').textContent,'86.0%');
assert.equal(el('score').textContent,'9020');
assert.equal(el('goal').textContent,'通关 70%已达成，3 发内 70%已达成，4 发内 85%已达成');
assert(el('objective-0').classes.has('lit')&&el('objective-1').classes.has('lit')&&el('objective-2').classes.has('lit'));
assert.equal(el('objective-2').getAttribute('aria-label'),'4 发内 85%，已获得');
assert.equal(el('notice').textContent,'三星达成！');

update(threeStars,{recordBroken:true,best:{score:9020}});
assert.equal(el('score-label').textContent,'新纪录');
assert(el('score').classes.has('is-record'));

update(passedOnly,{recordBroken:true,persistent:false});
assert.equal(el('score-label').textContent,'本局得分');
assert(!el('score').classes.has('is-record'));
assert.equal(el('goal').textContent,'通关 70%已达成');
assert(el('objective-0').classes.has('lit')&&!el('objective-1').classes.has('lit')&&!el('objective-2').classes.has('lit'));
assert.equal(el('round-status').hidden,false);
assert.equal(el('status-message').textContent,'本次成绩仅在当前页面保留');
assert.equal(el('dismiss-status').hidden,false);
el('dismiss-status').events.click();
assert.equal(el('round-status').hidden,true);

update(passedOnly,{timedOut:true});
assert.equal(el('round-status').hidden,false);
assert.equal(el('status-message').textContent,'仍在落稳 · 暂计 '+passedOnly.score+' 分');
assert.equal(el('dismiss-status').hidden,false);
el('dismiss-status').events.click();
assert.equal(el('round-status').hidden,true);

update(passedOnly,{rebuilding:true});
assert.equal(el('restart').disabled,true);
assert.equal(el('switch-build').disabled,true);
assert.equal(el('status-message').textContent,'正在重建积木…');
assert.equal(el('dismiss-status').hidden,true);
assert.equal(el('round-status').hidden,false);

update(result());
assert.equal(el('score').textContent,'0');
assert.equal(el('shots').textContent,'0');
assert.equal(el('collapse').textContent,'0');
assert.equal(el('goal').textContent,'');

ui.setMenuOpen(true);assert(header.inert&&footer.inert);
ui.setMenuOpen(false);assert(!header.inert&&!footer.inert);
ui.setDialogOpen(true);assert(header.inert&&footer.inert);
ui.setDialogOpen(false);assert(!header.inert&&!footer.inert);

console.log('PASS: new HUD metrics, independent stars, progress guidance, record, timeout, storage warning and inert states.');
