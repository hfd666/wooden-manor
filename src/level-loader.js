import {LEVELS} from './level-catalog.js';
import {registerLevel,makeLayout} from './model.js';
// Each entry emits an independent lazy-loaded JS chunk for web builds.
// Add one entry here when implementing a new level.
const loaders={
 'arc-triomphe':()=>import('./levels/arc-de-triomphe.js'),
 'parthenon':()=>import('./levels/parthenon.js'),
 'colosseum':()=>import('./levels/colosseum.js'),
 'angkor-wat':()=>import('./levels/angkor.js'),
 'tower-bridge':()=>import('./levels/tower-bridge.js'),
 'himeji':()=>import('./levels/himeji.js'),
 'taj-mahal':()=>import('./levels/taj-mahal.js'),
 'neuschwanstein':()=>import('./levels/neuschwanstein.js'),
 'saint-basil':()=>import('./levels/saint-basil.js'),
 'notre-dame':()=>import('./levels/notre-dame.js')
};
const pending=new Map(),loaded=new Set();
export async function loadLevel(index){
 const level=LEVELS[index],loader=level&&loaders[level.id];
 if(!loader)throw new RangeError('关卡尚未开放: '+index);
 if(!pending.has(index)){
  const embedded=globalThis.__manorEmbeddedLevels?.[level.id];
  const request=embedded?import(/* @vite-ignore */ embedded):loader();
  pending.set(index,request.then(module=>{
   registerLevel(index,module.default);loaded.add(index);
  }).catch(error=>{pending.delete(index);throw error;}));
 }
 await pending.get(index);
 return makeLayout(index);
}
export const loadedLevelIds=()=>[...loaded].map(i=>LEVELS[i].id);
