import assert from 'node:assert/strict';
import {assess} from '../src/scoring.js';
import {LEVELS, PLAY_ORDER, FIRST_LEVEL, nextLevelIndex, levelNumber} from '../src/level-catalog.js';

assert.equal(LEVELS[FIRST_LEVEL].id,'tower-bridge');
assert.equal(PLAY_ORDER.length,LEVELS.length);
assert.equal(new Set(PLAY_ORDER).size,LEVELS.length);
let index=FIRST_LEVEL;
for(const [i,level] of PLAY_ORDER.entries()){
  assert.equal(LEVELS[index],level);
  assert.equal(levelNumber(level),i+1);
  index=nextLevelIndex(index);
  assert(level.deep>level.goal&&level.deep<=100&&level.par>0);
  const min=[Infinity,Infinity,Infinity,Infinity],max=[-1,-1,-1,-1];
  for(const early of [true,false]){
    let last=-1;
    for(let t=0;t<=1000;t++){
      const shots=early?level.par:level.par+1;
      const r=assess(level,{shots,tenths:t,quickTenths:early?t:0,passShot:t>=10*level.goal?shots:0});
      assert.equal(r.rate,t/10);
      assert.equal(r.passed,t>=10*level.goal);
      assert(r.score>last && r.score<=10000);
      last=r.score;
      min[r.stars]=Math.min(min[r.stars],r.score);
      max[r.stars]=Math.max(max[r.stars],r.score);
    }
  }
  for(let j=0;j<3;j++)assert(max[j]<min[j+1],level.name);
}
assert.equal(index,null);
const test={goal:75,par:5,deep:85};
function check(shots,tenths,quickTenths,passShot,score,stars){
  const r=assess(test,{shots,tenths,quickTenths,passShot});
  assert.equal(r.score,score);assert.equal(r.stars,stars);
  assert.equal(r.miracle,passShot===1);
}
check(0,0,0,0,0,0);
check(1,711,711,0,4977,0);
check(1,1000,1000,1,10000,3);
check(5,810,810,5,7170,2);
check(6,850,810,5,8950,3);
check(7,850,810,5,8950,3);
check(6,850,749,6,7450,2);
check(30,1000,0,30,8500,2);
console.log('PASS: 20,020 level/score combinations, same-level star ordering, campaign and one-shot achievement.');
