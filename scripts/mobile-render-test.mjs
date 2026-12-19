import './test-level-setup.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BlockBatch} from '../src/block-batch.js';
import {makeLayout,geometryFor,LEVELS} from '../src/model.js';
const triangles=g=>(g.index?.count??g.attributes.position.count)/3;
for(let l=0;l<LEVELS.length;l++){
 const stage=new THREE.Group(),geo=new Map(),mats=new Map(),parts=[];
 let originalTris=0,mobileTris=0;
 for(let d of makeLayout(l)){
  const key=[d.shape,d.w,d.h,d.d,d.r,d.ri,d.ro,d.a,d.b,d.side,d.lo,d.hi,d.outer,d.wTop,d.taper,d.bevel,d.slant,d.open,d.jamb,d.rise,d.gable].join(':');
  if(!geo.has(key))geo.set(key,geometryFor(d,true));
  if(!mats.has(d.color))mats.set(d.color,new THREE.MeshStandardMaterial());
  const g=geo.get(key),full=geometryFor(d);originalTris+=triangles(full);mobileTris+=triangles(g);full.dispose();
  const m=new THREE.Mesh(g,mats.get(d.color));m.position.set(...d.p);if(d.euler)m.rotation.set(...d.euler);else m.rotation.y=d.yaw||0;stage.add(m);parts.push({m});
 }
 const batch=new BlockBatch(stage,parts);assert(batch.batches.length<parts.length);
 assert(mobileTris<originalTris*.8);
 const p=parts[0].m,source=batch.batches.find(b=>b.sources.includes(p)),index=source.sources.indexOf(p),matrix=new THREE.Matrix4();
 p.position.x+=.3;stage.rotation.y=.9;batch.update();source.m.getMatrixAt(index,matrix);
 assert(new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(p.position)<1e-5);
 // Invisible picking proxies still work with Three.js Raycaster.
 const point=p.getWorldPosition(new THREE.Vector3()),ray=new THREE.Raycaster(point.clone().add(new THREE.Vector3(0,5,0)),new THREE.Vector3(0,-1,0));
 assert(ray.intersectObject(p,false).length>0);
 console.log(LEVELS[l].name,'block draws',parts.length,'->',batch.batches.length,'triangles',originalTris,'->',mobileTris);
 batch.dispose();for(const g of geo.values())g.dispose();for(const m of mats.values())m.dispose();
}
