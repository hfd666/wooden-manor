import fs from 'node:fs';
import path from 'node:path';
import {LEVELS} from '../src/level-catalog.js';
const manifest=JSON.parse(fs.readFileSync('dist/.vite/manifest.json','utf8'));
const embedded={};
for(const level of LEVELS){
 const chunk=manifest['src/levels/'+level.module+'.js'];
 if(!chunk||chunk.imports?.length||chunk.dynamicImports?.length)throw new Error('Standalone expects a self-contained level chunk: '+level.id);
 embedded[level.id]='data:text/javascript;base64,'+fs.readFileSync(path.join('dist',chunk.file)).toString('base64');
}
let h=fs.readFileSync('dist/index.html','utf8');
h=h.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g,(_,p)=>'<script>globalThis.__manorEmbeddedLevels='+JSON.stringify(embedded)+'</script><script type="module">'+fs.readFileSync(path.join('dist',p),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>')
.replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g,(_,p)=>'<style>'+fs.readFileSync(path.join('dist',p),'utf8')+'</style>');
fs.writeFileSync('dist/积木庄园.html',h);
