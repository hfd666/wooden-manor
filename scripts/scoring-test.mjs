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
  assert(Number.isInteger(level.deepShots)&&level.deepShots>=level.par&&level.deepShots<=10,level.name+' deepShots');
  for(const early of [true,false]){
    let last=-1;
    for(let t=0;t<=1000;t++){
      const shots=early?level.par:level.deepShots+1;
      const r=assess(level,{shots,tenths:t,quickTenths:early?t:0,deepTenths:early?t:0,passShot:t>=10*level.goal?shots:0});
      assert.equal(r.rate,t/10);
      assert.equal(r.passed,t>=10*level.goal);
      assert.equal(r.quick,early&&t>=10*level.goal);
      assert.equal(r.deep,early&&t>=10*level.deep);
      assert.equal(r.stars,Number(r.passed)+Number(r.quick)+Number(r.deep));
      assert.equal(r.score,t*7+(r.quick+r.deep)*1500);
      assert(r.score>last && r.score<=10000);
      last=r.score;
    }
  }
  // A slow clear past the deep-shot window never earns the deep bonus.
  const slow=assess(level,{shots:26,tenths:1000,quickTenths:level.goal*10,deepTenths:level.deep*10-1,passShot:level.par});
  assert.deepEqual([slow.passed,slow.quick,slow.deep,slow.stars,slow.score],[true,true,false,2,8500],level.name+' slow clear stays two stars');
}
assert.equal(index,null);
const test={goal:75,par:5,deep:85,deepShots:6};
function check(shots,tenths,quickTenths,deepTenths,passShot,score,stars){
  const r=assess(test,{shots,tenths,quickTenths,deepTenths,passShot});
  assert.equal(r.score,score);assert.equal(r.stars,stars);
  assert.equal(r.miracle,passShot===1);
}
check(0,0,0,0,0,0,0);
check(1,711,711,711,0,4977,0);
check(1,1000,1000,1000,1,10000,3);
check(5,810,810,810,5,7170,2);
check(5,860,810,849,5,7520,2);
check(5,860,810,850,5,9020,3);
check(6,850,810,810,5,7450,2);
check(6,850,810,850,5,8950,3);
check(6,850,749,850,6,7450,2);
check(30,1000,0,0,30,7000,1);
check(30,1000,810,810,5,8500,2);
check(30,1000,810,850,5,10000,3);
console.log('PASS: 20,020 level/score combinations, deep-shot windows, campaign and one-shot achievement.');
