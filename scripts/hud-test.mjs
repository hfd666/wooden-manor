import assert from 'node:assert/strict';
import {roundFeedback,mountGameControls} from '../src/ui/game-controls.js';
import {LEVELS} from '../src/level-catalog.js';
import {scoreFor} from '../src/scoring.js';
const state={level:LEVELS[0],persistent:true,sceneReady:true};
const feedback=(checkpoint,extra={})=>roundFeedback({...state,checkpoint,...extra});
assert.equal(feedback(null).qualified,false);
assert.equal(feedback({score:3300}).goalStatus,'待结算');
assert.equal(feedback(null,{roundBest:{score:4000,rating:'1'}}).qualified,true);
assert.equal(feedback(null,{roundBest:{score:5500,rating:'3'}}).stars,3);
assert.equal(feedback(null,{rebuilding:true}).message,'正在重建积木…');
// Check controls against a minimal DOM adapter: live updates do not require WebGL.
class Node {
 constructor(){this.textContent='';this.attrs=new Map();this.props=new Map();this.classes=new Set();this.events={};this.style={getPropertyValue:k=>this.props.get(k),setProperty:(k,v)=>this.props.set(k,v)};this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};}
 getAttribute(k){return this.attrs.get(k)}
 setAttribute(k,v){this.attrs.set(k,v)}
 addEventListener(k,v){this.events[k]=v}
}
globalThis.document={createElement:()=>new Node()};
const nodes=new Map(),mounted=[];
const root={append(...els){mounted.push(...els);for(const el of els)for(const match of el.innerHTML.matchAll(/id="([^"]+)"/g))nodes.set('#'+match[1],new Node())},querySelector:k=>nodes.get(k)};
const ui=mountGameControls(root,{onRetry(){},onOpenLevels(){}});
const update=(rate,extra={})=>ui.update({...state,rate,shots:2,roundScore:scoreFor(extra.shots??2,rate),best:{score:8000},...feedback(extra.checkpoint,extra),...extra});
update(60);
assert.equal(nodes.get('#score').textContent,'2880');
assert.equal(nodes.get('#target-score').textContent,'3300');
assert.equal(nodes.get('#best-score').textContent,'8000');
assert.equal(nodes.get('#shots').textContent,'02');
assert.equal(nodes.get('#collapse').textContent,'60%');
assert.deepEqual([...mounted[0].innerHTML.matchAll(/<div class="score-cell [^"]+"><span class="metric-label"><i class="metric-icon [^"]+" aria-hidden="true"><\/i>([^<]+)<\/span>/g)].map(m=>m[1]),['发射','拆除率','本局','目标','最高']);
assert(!mounted[0].innerHTML.includes('id="restart"')&&!mounted[0].innerHTML.includes('id="switch-build"'));
assert(mounted[1].innerHTML.indexOf('id="restart"')<mounted[1].innerHTML.indexOf('id="levelTitle"'));
assert(mounted[1].innerHTML.indexOf('id="levelTitle"')<mounted[1].innerHTML.indexOf('id="switch-build"'));
assert(!nodes.has('#score-progress'));
assert(!nodes.has('#settle'));
update(80,{roundBest:{score:5120,rating:'3'},checkpoint:{score:5120},recordBroken:true,best:{score:5120}});
assert.equal(nodes.get('#goal').textContent,'★★★ 已通关');
assert(nodes.get('#best-score').classes.has('is-record'));
update(80,{shots:10,roundScore:5120,roundBest:{score:5120,rating:'3'},best:{score:5120}});
assert.equal(nodes.get('#goal').textContent,'★★★ 已通关','pass remains after continuing');
assert.equal(nodes.get('#score').textContent,'5120','score never decreases even after inefficient shots');
assert.equal(nodes.get('#collapse').textContent,'80%');
update(0,{shots:0,best:{score:5120}});
assert.equal(nodes.get('#score').textContent,'0');
assert.equal(nodes.get('#best-score').textContent,'5120');
assert.equal(nodes.get('#goal').textContent,'');
ui.setMenuOpen(true);assert(mounted[0].inert&&mounted[1].inert);ui.setMenuOpen(false);assert(!mounted[0].inert&&!mounted[1].inert);
console.log('PASS: five metrics in requested order, distinct footer, accessible pass status and live score.');
