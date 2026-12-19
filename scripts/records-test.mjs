import assert from 'node:assert/strict';
import {Records,RECORD_KEY,PREVIOUS_RECORD_KEY,LEGACY_RECORD_KEY} from '../src/records.js';
import {LEVELS} from '../src/level-catalog.js';
const [arch,temple,arena]=LEVELS;
const disk=new Map(),storage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)};
const old=JSON.stringify({[arch.id]:{shots:2,rate:80,score:6400}});
disk.set(LEGACY_RECORD_KEY,old);
const v2=JSON.stringify({[temple.id]:{shots:1,rate:71}});
disk.set(PREVIOUS_RECORD_KEY,v2);
const r=new Records(LEVELS,storage),other=new Records(LEVELS,storage);
const result=(shots,tenths,quickTenths,deepTenths,passShot)=>({shots,tenths,quickTenths,deepTenths,passShot});
assert.equal(RECORD_KEY,'wooden-manor:records:v4');
assert.equal(r.get(arch).legacy.score,5120);assert.equal(r.get(arch).score,0);
assert.equal(r.get(temple).legacy.stars,3);
assert.equal(r.get(arena),null);
// A slow attempt that never passes stays stored as an unpassed best.
assert(r.save(arch,result(4,670,650,670,0)));
assert.equal(r.get(arch).passed,false);assert.equal(r.get(arch).deep,false);assert(r.get(arch).legacy.passed);
// Three stars inside both shot windows: arc deepShots = 4, par = 3.
assert(r.save(arch,result(3,800,800,800,3)));
assert.equal(r.get(arch).score,8600);assert.equal(r.get(arch).stars,3);
// A slower deep clear misses quick and is worth less: not a new best.
assert(!r.save(arch,result(5,900,740,830,4)));
assert.equal(r.get(arch).score,8600);
// A deeper slow clear beats it by score, keeps the earlier pass shot for fewest.
assert(r.save(arch,result(4,900,900,900,2)));
assert.equal(r.get(arch).score,9300);assert.equal(r.get(arch).fewestShots,2);assert.equal(r.get(arch).passShot,2);
assert.equal(r.get(arch).stars,3);
// Same score and pass shot with more shots is not an improvement.
assert(!r.save(arch,result(6,900,900,900,2)));
// Same score and pass shot with fewer total shots does replace the winner.
assert(r.save(arch,result(2,900,900,900,2)));
assert.equal(r.get(arch).shots,2);
// One-shot pass keeps a separate fewest-shots record.
assert(r.save(arch,result(5,930,900,930,1)));
assert.equal(r.get(arch).score,9510);assert.equal(r.get(arch).fewestShots,1);
assert(!r.save(arch,result(1,750,750,750,1)));
assert.equal(r.get(arch).score,9510);
// Slow 100% clear: one star, 7000 points, no deep bonus even at full demolition.
assert(other.save(arena,result(30,1000,500,500,10)));
assert.equal(other.get(arena).score,7000);assert.equal(other.get(arena).stars,1);assert.equal(other.get(arena).deep,false);
assert(!other.save(arch,result(5,901,740,800,4)));
const again=new Records(LEVELS,storage);
assert.equal(again.get(arch).score,9510);assert.equal(again.get(arch).fewestShots,1);
assert.equal(again.get(arena).stars,1);
assert.equal(disk.get(LEGACY_RECORD_KEY),old);assert.equal(disk.get(PREVIOUS_RECORD_KEY),v2);
// Validation: out-of-range values, swapped windows, deep window violations, mismatched pass shot.
for(const bad of [
  result(1,1100,1100,1100,1),        // tenths over 1000
  result(1,800,800,800,2),           // passShot beyond shots
  result(3,800,790,780,2),           // quickTenths above deepTenths
  result(3,800,810,810,2),           // quickTenths above tenths
  result(3,800,800,790,2),           // deepTenths off tenths inside deep window
  result(2,800,800,800,0),           // passed without passShot
  result(3,700,700,650,0),           // deepTenths off tenths inside deep window
  {shots:3,tenths:800,quickTenths:800,passShot:3}, // missing deepTenths
  result(1,800,800,800,3)            // passShot after shots
]) assert(!r.save(temple,bad),JSON.stringify(bad));
// v3 files are no longer read into v4.
disk.set('wooden-manor:records:v3',JSON.stringify({[temple.id]:{version:3,shots:3,tenths:760,quickTenths:760,passShot:3,fewestShots:3}}));
assert.equal(new Records(LEVELS,storage).get(temple).score,0);
disk.set(RECORD_KEY,'bad JSON');
assert.equal(new Records(LEVELS,storage).get(arena),null);
const denied=new Records(LEVELS,{getItem:()=>null,setItem:()=>{throw Error('quota');}});
assert(denied.save(temple,result(1,960,960,960,1)));denied.refresh();
assert(!denied.persistent);assert.equal(denied.get(temple).score,9720);
console.log('PASS: v4 records, deep-shot windows, legacy isolation, best and fewest independent, ties, reload, malformed data, quota.');
