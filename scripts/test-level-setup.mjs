import {LEVELS} from '../src/level-catalog.js';
import {loadLevel} from '../src/level-loader.js';
await Promise.all(LEVELS.map((_,i)=>loadLevel(i)));
