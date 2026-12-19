import R from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import {makeLayout,collidersFor,volume,BASE_TOP} from './model.js';
import {GAME,blockDensity,blockContact} from './physics-config.js';
import {LEVELS} from './level-catalog.js';
import {SAMPLE_TICKS,observeBlock,progressFor} from './demolition.js';
import {DISK_RADIUS,outsideDisk,keepWorldPose} from './turntable.js';
import {positionAt} from './ballistics.js';
const neutralRotation={x:0,y:0,z:0,w:1};
const up=new THREE.Vector3(0,1,0),v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const POSE_STRIDE=8;
export class PhysicsEngine {
  static async create(){await R.init();return new PhysicsEngine();}
  constructor(){this.world=null;this.queue=null;this.angle=0;this.parts=[];this.bullets=new Map();this.lookup=new Map();this.hits=[];this.time=0;this.acc=0;this.rate=0;this.initialWorlds=new Map();}
  build(level,mobile,angle=0,layout=makeLayout(level)){
    if(!Array.isArray(layout)||!layout.length)throw new Error('缺少关卡模型数据');
    this.kx=layout.kx||1;this.ky=layout.ky||1;this.ks=Math.sqrt(this.kx*this.ky);
    this.world?.free();this.world=null;this.queue?.free();this.queue=new R.EventQueue(true);
    this.parts=[];this.bullets.clear();this.lookup.clear();this.hits=[];this.time=this.acc=this.tick=0;this.angle=angle;
    this.level=LEVELS[level];
    this.shots=this.rate=this.tenths=this.quickTenths=this.deepTenths=this.passShot=this.pendingCount=0;
    // Identical contact graph and solver profile on both platforms. Only
    // scheduling (steps per callback) depends on the display device.
    this.localized=true;this.mobile=!!mobile;this.released=[];this.ballShape=new R.Ball(GAME.radius);
    const key=level+':'+this.mobile,initial=this.initialWorlds.get(key);
    if(initial){
      try{
        this.world=R.World.restoreSnapshot(initial.bytes);
        this.parts=initial.parts.map(p=>({d:p.d,body:this.world.getRigidBody(p.body),weight:p.weight,
          credit:false,colliders:p.colliders.map(h=>this.world.getCollider(h)),dependents:[],
          released:p.released,start:{...p.start},rot:{...p.rot},loadBearing:p.loadBearing}));
        for(let i=0;i<this.parts.length;i++){const p=this.parts[i];p.dependents=initial.parts[i].dependents.map(j=>this.parts[j]);for(const c of p.colliders)this.lookup.set(c.handle,p);}
        this.total=initial.total;return this.snapshot();
      }catch{
        // Never compromise playability if snapshot restoration is unavailable.
        this.world?.free();this.world=null;this.parts=[];this.lookup.clear();this.initialWorlds.delete(key);
      }
    }
    this.world=new R.World({x:0,y:-9.81,z:0});
    const w=this.world;w.timestep=GAME.dt;w.numSolverIterations=24;w.maxCcdSubsteps=1;
    const floor=w.createRigidBody(R.RigidBodyDesc.fixed());
    w.createCollider(R.ColliderDesc.cuboid(30,.2,30).setTranslation(0,-.2,0).setFriction(.8).setRestitution(.15),floor);
    w.createCollider(R.ColliderDesc.cylinder(BASE_TOP/2,DISK_RADIUS).setTranslation(0,BASE_TOP/2,0).setFriction(.94).setRestitution(.04),floor);
    for(const d of layout){
      const q=d.euler?new THREE.Quaternion().setFromEuler(new THREE.Euler(d.euler[0],d.euler[1],d.euler[2])):new THREE.Quaternion().setFromAxisAngle(up,d.yaw||0);
      const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...d.p).setRotation(q).setLinearDamping(.15).setAngularDamping(.26).setCanSleep(true));
      const p={d,body,weight:volume(d),credit:false,colliders:[],dependents:[],released:false};this.parts.push(p);
      for(const c of collidersFor(R,d)) {const col=w.createCollider(c.setDensity(blockDensity(d)).setFriction(blockContact.friction).setRestitution(blockContact.restitution).setContactSkin(blockContact.skin),body);this.lookup.set(col.handle,p);p.colliders.push(col);}
    }
    for(let i=0;i<460;i++){w.step();if(i>90&&this.parts.every(p=>p.body.isSleeping()))break;}
    for(const p of this.parts){p.start=p.body.translation();p.rot=p.body.rotation();}
    this.prepareSupports();
    this.total=this.parts.reduce((sum,p)=>sum+p.weight,0);w.numSolverIterations=4;
    // Save the settled, pristine world (including support graph and original
    // body/collider handles), not a damaged round or an approximation.
    try{
      const indices=new Map(this.parts.map((p,i)=>[p,i]));
      const parts=this.parts.map(p=>({d:p.d,body:p.body.handle,colliders:p.colliders.map(c=>c.handle),
        weight:p.weight,released:p.released,start:{...p.start},rot:{...p.rot},loadBearing:p.loadBearing,
        dependents:p.dependents.map(q=>indices.get(q))}));
      this.initialWorlds.set(key,{bytes:w.takeSnapshot(),parts,total:this.total});
      if(this.initialWorlds.size>4)this.initialWorlds.delete(this.initialWorlds.keys().next().value);
    }catch{}
    return this.snapshot();
  }
  prepareSupports(){
    // Read the real contact graph after settling, while all original colliders
    // and their contact manifolds are still available.
    for(const part of this.parts){
      const supports=new Set();
      for(const collider of part.colliders)this.world.contactPairsWith(collider,other=>{
        const lower=this.lookup.get(other.handle);
        if(!lower||lower===part||lower.start.y>=part.start.y-.025*this.ky||supports.has(lower))return;
        this.world.contactPair(collider,other,manifold=>{
          if(Math.abs(manifold.normal().y)>.55&&manifold.numSolverContacts()>0)supports.add(lower);
        });
      });
      for(const lower of supports)lower.dependents.push(part);
    }
    for(const part of this.parts){
      const stack=new Set();
      const collect=lower=>{for(const upper of lower.dependents){if(stack.has(upper))continue;stack.add(upper);collect(upper);}};
      collect(part);part.loadBearing=stack.size>=12||(stack.size>=5&&part.start.y<BASE_TOP+1.35);
      part.body.setBodyType(R.RigidBodyType.Fixed,false);
    }
  }
  release(part,withSupportedStack=false){
    if(!part||part.released)return;
    if(part.loadBearing){
      // A major support can propagate failure beyond the original contact
      // graph as beams shift. Restore ordinary rigid-body contacts for it.
      this.localized=false;this.world.numSolverIterations=3;
      for(const p of this.parts){if(!p.released){p.released=true;p.body.setBodyType(R.RigidBodyType.Dynamic,false);p.body.sleep();}}
      for(const p of this.released)for(const c of p.colliders)c.setActiveEvents(R.ActiveEvents.NONE);
      return;
    }
    part.released=true;part.body.setBodyType(R.RigidBodyType.Dynamic,true);
    for(const c of part.colliders){c.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS);c.setContactForceEventThreshold(8);}
    this.released.push(part);
    if(withSupportedStack)for(const upper of part.dependents)this.release(upper,true);
  }
  prepareImpacts(){
    for(const bullet of this.bullets.values()){
      if(bullet.body.isSleeping())continue;
      const p=bullet.body.translation(),speed=bullet.body.linvel();
      const delta={x:speed.x*GAME.dt,y:(speed.y-.5*GAME.gravity*GAME.dt)*GAME.dt,z:speed.z*GAME.dt};
      const hit=this.world.castShape(p,neutralRotation,delta,this.ballShape,.006,1,true,undefined,undefined,undefined,bullet.body,c=>!this.lookup.get(c.handle)?.bullet);
      const part=hit&&this.lookup.get(hit.collider.handle);
      if(part&&!part.bullet)this.release(part,true);
    }
    for(const part of this.released){
      if(part.supportLost||part.dependents.length===0)continue;
      const p=part.body.translation(),q=part.body.rotation(),s=part.start,r=part.rot;
      const orientation=Math.abs(q.x*r.x+q.y*r.y+q.z*r.z+q.w*r.w);
      if(Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<.082*this.ks&&orientation>.994)continue;
      part.supportLost=true;
      for(const upper of part.dependents)this.release(upper,true);
    }
  }
  transferImpacts(){
    this.queue.drainContactForceEvents(event=>{
      const a=this.lookup.get(event.collider1()),b=this.lookup.get(event.collider2());
      if(!a||!b||a.bullet||b.bullet||a.released===b.released)return;
      const loose=a.released?a:b,resting=a.released?b:a;
      // Static support pressure must not awaken the rest of the pile.
      if(loose.impactSpeed>1.8&&event.totalForceMagnitude()*GAME.dt>resting.body.mass()*.45)this.release(resting);
    });
  }
  rotateTo(angle){
    const delta=angle-this.angle;if(Math.abs(delta)<1e-7)return;
    let changed=false;
    for(const p of this.parts)if(outsideDisk(p.body.translation())){keepWorldPose(p.body,delta);changed=true;}
    for(const p of this.bullets.values()){keepWorldPose(p.body,delta);changed=true;}
    if(changed)this.world.propagateModifiedBodyPositionsToColliders();
    this.angle=angle;
  }
  fire(id,origin,velocity,angle){
    // Observe the old shot before advancing the counter between two samples.
    if(this.shots)this.calcRate();
    this.shots++;
    this.rotateTo(angle);
    const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...origin).setLinvel(...velocity).setCcdEnabled(true).setLinearDamping(GAME.marbleDamping));
    const col=this.world.createCollider(R.ColliderDesc.ball(GAME.radius).setDensity(GAME.marbleDensity).setRestitution(.18).setFriction(.18).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body);
    const p={id,body,col,born:this.time,bullet:true,hit:false};this.bullets.set(id,p);this.lookup.set(col.handle,p);
  }
  removeExpiredBullets(){
    for(const [id,p] of this.bullets){
      const pos=p.body.translation();
      if(this.time-p.born>4||Math.abs(pos.x)>18||Math.abs(pos.z)>18||pos.y<-2){
        this.lookup.delete(p.col.handle);
        this.world.removeRigidBody(p.body);
        this.bullets.delete(id);
      }
    }
  }
  step(dt,angle){
    this.rotateTo(angle);
    let active=false;
    for(let i=0;i<this.parts.length;i++){const p=this.parts[i];if(p.released&&!p.body.isSleeping()){active=true;break;}}
    if(!active)for(const p of this.bullets.values())if(!p.body.isSleeping()){active=true;break;}
    const start=performance.now();let steps=0;
    const maxSteps=this.mobile?3:4,budget=this.mobile?18:20;
    // Keep ordinary scheduling debt across batches instead of dropping it
    // whenever the worker runs slow. Only bound a long suspension/overload.
    if(active){this.acc=Math.min(this.acc+Math.max(0,dt),.25);
      while(this.acc>=GAME.dt&&steps<maxSteps){
        if(this.localized){
          this.prepareImpacts();
          for(const part of this.released){const speed=part.body.linvel();part.impactSpeed=Math.hypot(speed.x,speed.y,speed.z);}
        }
        this.world.step(this.queue);
        if(this.localized)this.transferImpacts();this.acc-=GAME.dt;this.time+=GAME.dt;steps++;
        this.queue.drainCollisionEvents((a,b,begin)=>{if(!begin)return;const x=this.lookup.get(a),y=this.lookup.get(b),bullet=x?.bullet?x:y?.bullet?y:null,part=bullet===x?y:x;
          if(bullet&&part&&!part.bullet&&!bullet.hit){bullet.hit=true;bullet.body.enableCcd(false);const pos=bullet.body.translation();this.hits.push({id:bullet.id,partId:part.d.id,point:[pos.x,pos.y,pos.z],simTime:this.time});}});
        if(++this.tick%SAMPLE_TICKS===0)this.calcRate();
        // Expiry is a simulation event. Removing a collider at the end of a
        // 3- or 4-step batch would leave a platform-dependent extra contact.
        this.removeExpiredBullets();
        if(performance.now()-start>budget)break;
      }
    }else this.acc=0;
    // Let sleeping marbles remain briefly; age tracks wall time when all bodies sleep.
    if(!active){
      this.time+=Math.max(0,Math.min(dt,.25));
      this.removeExpiredBullets();
    }
    return this.snapshot(performance.now()-start,steps);
  }
  calcRate(){
    let changed=false;
    this.pendingCount=0;
    for(const p of this.parts){
      if(observeBlock(p,this.tick,this.shots,this.kx,this.ky))changed=true;
      if(p.candidate)this.pendingCount++;
    }
    if(changed)Object.assign(this,progressFor(this.parts,this.total,this.level));
  }
  snapshot(ms=0,steps=0){
    const poses=new Float32Array(this.parts.length*POSE_STRIDE);
    let stable=true,structureStable=true,active=false;
    for(let i=0;i<this.parts.length;i++){
      const p=this.parts[i],b=p.body,t=b.translation(),q=b.rotation(),o=i*POSE_STRIDE;
      poses[o]=t.x;poses[o+1]=t.y;poses[o+2]=t.z;poses[o+3]=q.x;poses[o+4]=q.y;poses[o+5]=q.z;poses[o+6]=q.w;
      const rest=b.isFixed()||b.isSleeping();poses[o+7]=rest?1:0;
      if(p.released&&!rest){active=true;const a=b.angvel(),v=b.linvel(),speed=Math.hypot(v.x,v.y,v.z),spin=Math.hypot(a.x,a.y,a.z);
        if(spin>.25||speed>.12)stable=false;
        // An uncredited block can still add score. Already fallen rubble on
        // the ground/outside is only consequential if moving back toward the structure.
        const radial=Math.hypot(t.x,t.z),inward=t.x*v.x+t.z*v.z<-.15;
        const consequential=!p.credit||(radial<DISK_RADIUS+.2&&t.y>BASE_TOP+.35)||(radial<DISK_RADIUS+1&&inward&&speed>.7);
        if(consequential&&(speed>.18||spin>.35))structureStable=false;
      }
    }
    const bullets=[];for(const [id,p] of this.bullets){const b=p.body,t=b.translation(),q=b.rotation(),pose=new Float32Array(POSE_STRIDE);
      pose[0]=t.x;pose[1]=t.y;pose[2]=t.z;pose[3]=q.x;pose[4]=q.y;pose[5]=q.z;pose[6]=q.w;const rest=b.isFixed()||b.isSleeping();pose[7]=rest?1:0;
      const velocity=rest?null:b.linvel();const radial=Math.hypot(t.x,t.z);const danger=!rest&&(!p.hit||(Math.hypot(velocity.x,velocity.y,velocity.z)>.5&&(radial<DISK_RADIUS+.35||radial<DISK_RADIUS+1&&t.x*velocity.x+t.z*velocity.z<0)));bullets.push({id,pose,hit:p.hit,danger,born:p.born});if(!rest)active=true;}
    if(!active)this.calcRate();
    const partStates=Uint8Array.from(this.parts,p=>p.credit?2:p.candidate?1:0);
    const hits=this.hits.splice(0);
    return {poses,bullets,stable,structureStable,active,partStates,shots:this.shots,
      rate:this.rate,tenths:this.tenths,quickTenths:this.quickTenths,deepTenths:this.deepTenths,passShot:this.passShot,pendingCount:this.pendingCount,
      angle:this.angle,ms,steps,hits,simTime:this.time,debt:this.acc};
  }
  preview(origin,velocity,time,angle){
    this.rotateTo(angle);
    const ball=new R.Ball(GAME.radius),q={x:0,y:0,z:0,w:1},dots=[];
    const o=v(...origin),vel=v(...velocity);let prev=o.clone(),actual=null;
    for(let i=1;i<=Math.ceil((time+.12)/.018);i++){
      const at=positionAt(o,vel,i*.018),delta=at.clone().sub(prev);
      const h=this.world.castShape(prev,q,delta,ball,0,1,true,undefined,undefined,undefined,undefined,c=>!this.lookup.get(c.handle)?.bullet);
      if(h){actual={position:prev.clone().addScaledVector(delta,h.time_of_impact).toArray(),id:this.lookup.get(h.collider.handle)?.d.id??null};break;}
      if(i%3===0)dots.push(at.toArray());prev=at;
    }
    return {dots,actual,angle};
  }
}
