import * as THREE from 'three';
// One draw per shared geometry/material pair. Original meshes remain available
// for exact mouse picking and physical transforms, including their decorations.
export class BlockBatch {
  constructor(stage,parts){
    this.stage=stage;this.batches=[];this.inverse=new THREE.Matrix4();this.matrix=new THREE.Matrix4();
    this.lookup=new Map();this.itemMeshes=new Map();this.touched=new Set();
    const grouped=new Map();
    stage.updateMatrixWorld(true);
    for(const p of parts){
      const list=[];
      p.m.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+':'+o.material.uuid;
        if(!grouped.has(key))grouped.set(key,[]);
        grouped.get(key).push(o);list.push(o);
      });
      p.m.visible=false;this.itemMeshes.set(p,list);
    }
    for(const sources of grouped.values()){
      const first=sources[0],m=new THREE.InstancedMesh(first.geometry,first.material,sources.length);
      m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;
      m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      stage.add(m);this.batches.push({m,sources});
      for(let i=0;i<sources.length;i++)this.lookup.set(sources[i],{m,i});
    }
    this.update();
  }
  update(){
    this.stage.updateMatrixWorld(true);
    this.inverse.copy(this.stage.matrixWorld).invert();
    for(const {m,sources} of this.batches){
      for(let i=0;i<sources.length;i++)m.setMatrixAt(i,this.matrix.multiplyMatrices(this.inverse,sources[i].matrixWorld));
      m.instanceMatrix.needsUpdate=true;
    }
  }
  // Refresh only the instance matrices belonging to the parts that moved this frame.
  updateParts(changed){
    if(!changed.length)return;
    this.inverse.copy(this.stage.matrixWorld).invert();
    const touched=this.touched;touched.clear();
    for(const p of changed){
      const list=this.itemMeshes.get(p);if(!list)continue;
      p.m.updateMatrixWorld(true);
      for(const o of list){const e=this.lookup.get(o);if(!e)continue;
        e.m.setMatrixAt(e.i,this.matrix.multiplyMatrices(this.inverse,o.matrixWorld));touched.add(e.m);
      }
    }
    for(const m of touched)m.instanceMatrix.needsUpdate=true;
  }
  tint(part,color){
    for(const source of this.itemMeshes.get(part)){
      const {m,i}=this.lookup.get(source);
      m.setColorAt(i,color);
      m.instanceColor.needsUpdate=true;
    }
  }
  dispose(){for(const {m} of this.batches){this.stage.remove(m);m.dispose();}this.batches=[];this.lookup.clear();this.itemMeshes.clear();this.touched.clear();}
}