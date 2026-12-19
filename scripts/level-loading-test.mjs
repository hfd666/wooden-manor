import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LEVELS,LEVEL_PLAN} from '../src/level-catalog.js';
import {loadLevel,loadedLevelIds} from '../src/level-loader.js';
import {makeLayout} from '../src/model.js';
import {levelRows} from '../src/ui/level-picker.js';
assert.deepEqual(loadedLevelIds(),[]);
assert.throws(()=>makeLayout(0),/尚未加载/);
await loadLevel(0);assert.deepEqual(loadedLevelIds(),['arc-triomphe']);
const [fourth,again]=await Promise.all([loadLevel(3),loadLevel(3)]);
assert.deepEqual(loadedLevelIds(),['arc-triomphe','angkor-wat']);
assert.deepEqual(fourth,again);assert.notEqual(fourth,again);
await assert.rejects(loadLevel(10),/尚未开放/);
const rows=levelRows('angkor-wat',level=>level.id==='angkor-wat'?{score:9000}:null);
assert.equal(rows.length,10);assert(rows.every(r=>r.available));
assert.equal(rows[3].score,9000);assert(rows[3].current);assert.equal(rows[9].score,null);assert.equal(rows[0].score,null);
const manifest=JSON.parse(fs.readFileSync('dist/.vite/manifest.json','utf8'));
assert.equal(manifest['index.html'].dynamicImports.length,LEVELS.length);
for(const level of LEVELS)assert(manifest['src/levels/'+level.module+'.js'].isDynamicEntry);
const html=fs.readFileSync('dist/积木庄园.html','utf8');
const data=JSON.parse(html.match(/globalThis\.__manorEmbeddedLevels=(\{[^<]+\})<\/script>/)[1]);
assert.equal(Object.keys(data).length,LEVELS.length);
for(const level of LEVELS){
 const module=await import(data[level.id]);
 assert.equal(typeof module.default,'function');
 assert(module.default(.29).length>0);
}
console.log('PASS: lazy per-level chunks, no preload, locked entries, persisted score list; standalone embedded modules load independently.');
