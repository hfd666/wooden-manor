import './style.css';
import meadow from '../assets/meadow.jpg';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import PhysicsWorker from './physics-worker.js?worker&inline';
import {geometryFor,BASE_TOP,PALETTE,cladPosition} from './model.js';
import {LEVELS,LEVEL_PLAN,FIRST_LEVEL,levelNumber} from './level-catalog.js';
import {loadLevel,loadedLevelIds} from './level-loader.js';
import {mountGameControls} from './ui/game-controls.js';
import {mountLevelPicker} from './ui/level-picker.js';
import {mountPassDialog,passSummary} from './ui/pass-dialog.js';
import {GAME} from './physics-config.js';
import {solveShot,cannonPivot,launchAt} from './ballistics.js';
import {ImpactFeedback} from './impact-feedback.js';
import {BlockBatch} from './block-batch.js';
import {SnapshotTimeline} from './snapshot-timeline.js';
import {RoundFlow} from './round-flow.js';
import {Records} from './records.js';
import {outsideDisk,frameBuilding} from './turntable.js';
import {buildingEnvelope,fitSafeView,foregroundYOffset} from './scene-framing.js';
import {orbitView,clampView,VIEW_DEFAULT,DRAG_THRESHOLD,forwardTarget,lockForeground,launchBlend} from './view-controls.js';
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), TAU=Math.PI*2, canvas=$('scene');
const IS_TOUCH=matchMedia('(pointer:coarse)').matches;
const MOBILE=IS_TOUCH||/iPhone|iPad|Android/i.test(navigator.userAgent);
const MAX_MOBILE_DPR=2.5,MIN_MOBILE_DPR=1.5,MAX_MOBILE_PIXELS=2600000;
const DPR_STEPS=MOBILE?[MAX_MOBILE_DPR,2,MIN_MOBILE_DPR]:[1.65];let dprStep=0,adaptMs=0,adaptFrames=0;
function targetPixelRatio(w,h){const dpr=devicePixelRatio||1;return MOBILE?Math.max(.75,Math.min(dpr,DPR_STEPS[dprStep],Math.sqrt(MAX_MOBILE_PIXELS/Math.max(1,w*h)))):Math.min(dpr,1.65)}
let resizeQueued=false;function queueResize(){if(resizeQueued)return;resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;if(renderer)resize()})}
const round=new RoundFlow(LEVELS[FIRST_LEVEL]);
let storage;
try{storage=window.localStorage}catch{}
const records=new Records(LEVEL_PLAN,storage);
let checkpoint=null,recordBroken=false,feedback=new ImpactFeedback();
const timeline=new SnapshotTimeline(MOBILE?.045:.035);const pendingHits=[],bulletPool=[],fragmentPool=[];
const up=V(0,1,0);let perfPanel=null,perfFrames=0,perfSince=0,renderCost=0;
let worker,generation=0,nextBullet=0,previewId=0,simStable=true,simActive=false,simAngle=0,lastSync=-Infinity,sentAngle=0,workerSteps=0,physicsDebt=0,latestStable=true,latestBallDanger=false,presentBallDanger=false,latestStructureStable=true,presentStructureStable=true;
let pendingLevel=FIRST_LEVEL,pendingLayout=null,rebuilding=false,sceneReady=false,buildError='';
let blockBatch=null,shadowDirty=true,renderDirty=true,lastShadow=-1,lastRender=-1,lastHud=-1,lastFrameMs=0,physicsMs=0,physicsPeak=0,fxFrag=null,prewarm=null,lastShot=null;const changedParts=[];
const viewCenter=V(),referenceCenter=V(),cannonReferenceInverse=new THREE.Matrix4(),launchCorrection=V();let cannonRig,pristineEnvelope=null,cannonReferencePoints=[],cannonOffsetY=0,viewDistance=18.7;let viewElev=VIEW_DEFAULT,viewTarget=VIEW_DEFAULT,viewAzimuth=-.12,muzzleFlash,flashAt=-100,pingAt=-100,trailGeometry,trailMaterial;const trailDelta=V(),trailBefore=V(),trailUp=V(0,1,0);
let scene,camera,renderer,stage,base,cannon,barrel,axle,turret,trajectory=[],previewShot=null,stageAngle=0,stageTarget=0,lastPreview=0,recoilStart=-100,aimDirty=true,aimMarker,aimPoint,aimItem,aimLocal,shadowCanvas,material,parts=[],projectiles=[],fx=[],worldReady=false,elapsed=0,frame=0,controlPressed=false;
let lastTime=0,totalVolume=0,initialMax=0,levelIndex=FIRST_LEVEL;let audioContext;
const controls=mountGameControls($('game'),{onRetry:()=>restartRound(),onOpenLevels:()=>{if(!worldReady||rebuilding)return;passDialog.clearGuide();records.refresh();picker.open(LEVELS[levelIndex].id);}});
const picker=mountLevelPicker($('game'),{
 getRecord:level=>records.get(level),
 onSelect:index=>{if(index>=0)restartRound(index);},
 onVisibility:open=>{controls.setMenuOpen(open);if(open){down=null;touches.clear();stageTarget=stageAngle;viewTarget=viewElev;}updateHUD();}
});
const passDialog=mountPassDialog($('game'),{
 menuButton:controls.menuButton,
 onVisibility:open=>{controls.setDialogOpen(open);canvas.inert=open;if(open){down=null;touches.clear();stageTarget=stageAngle;viewTarget=viewElev;}updateHUD();},
 onRetry:()=>restartRound(),
 onNext:index=>{if(index===null){records.refresh();picker.open(LEVELS[levelIndex].id);}else restartRound(index);}
});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),qY=a=>new THREE.Quaternion().setFromAxisAngle(V(0,1,0),a);
$('backdrop').style.backgroundImage=`url(${meadow})`;
function seeded(n){return (Math.sin(n*127.13+3.44)*43758.5453)%1+ .5}
function woodTexture(){const W=512,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d'),img=ctx.createImageData(W,H);let seed=1322458;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};for(let y=0;y<H;y++)for(let x=0;x<W;x++){let t=(y+Math.sin(x/97)*9+Math.sin(x/31+y/110)*2.8);let rings=Math.sin(t*.083+Math.sin(t*.036)*2.3)*.5+.5;let fibers=Math.sin(t*1.62+Math.sin(x/21)*1.5)*3.5+Math.sin(t*4.6)*1.7;let knots=0;for(let [kx,ky] of [[120,180],[390,375]]){let dx=(x-kx)/3,dy=y-ky,dist=Math.sqrt(dx*dx+dy*dy);knots+=Math.sin(dist*.76)*Math.exp(-dist/25)*8}let v=Math.round(208+26*rings+fibers*1.15+knots*.65+(rng()-.5)*14);let i=(y*W+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255}ctx.putImageData(img,0,0);for(let i=0;i<120;i++){let yy=rng()*H,xx=rng()*W,dx=20+rng()*100;ctx.beginPath();ctx.moveTo(xx,yy);ctx.bezierCurveTo(xx+dx*.3,yy+rng()*3,xx+dx*.7,yy-rng()*3,xx+dx,yy);ctx.strokeStyle='rgba(60,49,38,.12)';ctx.lineWidth=.5;ctx.stroke()}let tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;return tex}
function dialTexture(){let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d');let g=ctx.createRadialGradient(100,85,10,128,128,128);g.addColorStop(0,'#ffe6b3');g.addColorStop(1,'#ba813e');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);ctx.save();ctx.translate(128,128);ctx.strokeStyle='#704022';ctx.fillStyle='#513123';for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*TAU/12);ctx.fillRect(-2,-102,4,i%3===0?14:9);ctx.restore()}ctx.lineCap='round';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-23,-39);ctx.stroke();ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(55,-49);ctx.stroke();ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();ctx.restore();let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function shadowTexture(){let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(24,35,12,.94)');g.addColorStop(.68,'rgba(24,35,12,.85)');g.addColorStop(.83,'rgba(24,35,12,.26)');g.addColorStop(1,'rgba(24,35,12,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
function initScene(){renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(MOBILE?Math.min(devicePixelRatio||1,MAX_MOBILE_DPR):Math.min(devicePixelRatio||1,1.65));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.97;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;scene=new THREE.Scene();stage=new THREE.Group();scene.add(stage);cannonRig=new THREE.Group();cannonRig.matrixAutoUpdate=false;scene.add(cannonRig);camera=new THREE.PerspectiveCamera(39,9/16,.1,100);
 const env=new RoomEnvironment(),pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.07).texture;env.dispose();pm.dispose();
 scene.add(new THREE.HemisphereLight(0xbcd7ff,0x6a452b,.34));const sun=new THREE.DirectionalLight(0xffe0b0,3.0);sun.position.set(-7.5,8.5,2.2);sun.castShadow=true;sun.shadow.mapSize.set(MOBILE?1536:2048,MOBILE?1536:2048);Object.assign(sun.shadow.camera,{left:-5.6,right:5.6,top:5.5,bottom:-5.5,near:.1,far:24});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00011;sun.shadow.normalBias=.012;sun.shadow.radius=3;scene.add(sun);const fill=new THREE.DirectionalLight(0xc5dcff,.15);fill.position.set(4,4,-5);scene.add(fill);
 material={};let tex=woodTexture();for(let [k,color] of Object.entries(PALETTE)){material[k]=new (MOBILE?THREE.MeshStandardMaterial:THREE.MeshPhysicalMaterial)({color,map:tex,...(MOBILE?{}:{bumpMap:tex,bumpScale:.007,clearcoat:.18,clearcoatRoughness:.42}),roughness:k==='maple'||k==='cream'?(MOBILE?.60:.63):(MOBILE?.54:.57),metalness:0,envMapIntensity:.20})}material.steel=MOBILE?new THREE.MeshStandardMaterial({color:0xdbeeff,metalness:1,roughness:.13,envMapIntensity:1.25}):new THREE.MeshPhysicalMaterial({color:0xdbeeff,metalness:1,roughness:.13,envMapIntensity:1.25});fxFrag=new THREE.BoxGeometry(1,1,1);prewarm=new THREE.Mesh(new THREE.SphereGeometry(GAME.radius,24,16),material.steel);prewarm.position.set(0,-60,0);prewarm.castShadow=true;prewarm.receiveShadow=true;prewarm.visible=false;scene.add(prewarm);material.shade=new THREE.MeshStandardMaterial({color:0x744a2e,roughness:.9,metalness:0});material.black=new THREE.MeshStandardMaterial({color:0x152638,roughness:.8});material.dial=new THREE.MeshStandardMaterial({map:dialTexture(),roughness:.57});material.brass=new THREE.MeshStandardMaterial({color:0xda9d4b,metalness:.55,roughness:.31});
 // The meadow is art-directed background imagery only; the plinth, cannon, blocks and shadows are live 3D geometry.
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(MOBILE?14:28,MOBILE?14:28),new THREE.ShadowMaterial({opacity:.47}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.012;shadow.receiveShadow=true;scene.add(shadow);
 shadowCanvas=shadowTexture();const plateShadow=new THREE.Mesh(new THREE.PlaneGeometry(10.1,10.1),new THREE.MeshBasicMaterial({map:shadowCanvas,transparent:true,opacity:.79,depthWrite:false}));plateShadow.rotation.x=-Math.PI/2;plateShadow.position.set(.22,-.006,-.13);scene.add(plateShadow);
 const markerCanvas=document.createElement('canvas');markerCanvas.width=markerCanvas.height=128;const ctx=markerCanvas.getContext('2d');ctx.strokeStyle='#fff5db';ctx.lineWidth=5;ctx.shadowColor='#cf4a18';ctx.shadowBlur=3;ctx.beginPath();ctx.arc(64,64,38,0,TAU);ctx.stroke();for(let a=0;a<4;a++){ctx.save();ctx.translate(64,64);ctx.rotate(a*Math.PI/2);ctx.beginPath();ctx.moveTo(0,33);ctx.lineTo(0,53);ctx.stroke();ctx.restore()}let markTex=new THREE.CanvasTexture(markerCanvas);aimMarker=new THREE.Sprite(new THREE.SpriteMaterial({map:markTex,transparent:true,depthTest:false,opacity:.95}));aimMarker.scale.set(.46,.46,.46);aimMarker.visible=false;aimMarker.renderOrder=100;scene.add(aimMarker);
 const flashCanvas=document.createElement('canvas');flashCanvas.width=flashCanvas.height=64;const fc=flashCanvas.getContext('2d'),fg=fc.createRadialGradient(32,32,0,32,32,32);fg.addColorStop(0,'#fffde4');fg.addColorStop(.25,'#ffefb8');fg.addColorStop(.55,'rgba(255,176,47,.65)');fg.addColorStop(1,'rgba(255,132,25,0)');fc.fillStyle=fg;fc.fillRect(0,0,64,64);
 muzzleFlash=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(flashCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));muzzleFlash.visible=false;cannonRig.add(muzzleFlash);
 trailGeometry=new THREE.CylinderGeometry(.025,0,1,6);trailMaterial=new THREE.MeshBasicMaterial({color:0xffe6aa,transparent:true,opacity:.65,depthWrite:false});
 resize();window.addEventListener('resize',queueResize);if(window.visualViewport)visualViewport.addEventListener('resize',queueResize);window.addEventListener('orientationchange',queueResize);if(window.ResizeObserver)new ResizeObserver(queueResize).observe($('game'));resetCamera();
}
function mesh(g,m){let x=new THREE.Mesh(g,m);x.castShadow=true;x.receiveShadow=true;return x}
const noticePoint=V();
function positionNotice(){if(!camera||!cannon)return;cannon.updateWorldMatrix(true,true);let top=Infinity;cannon.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const box=g.boundingBox;for(let x of [box.min.x,box.max.x])for(let y of [box.min.y,box.max.y])for(let z of [box.min.z,box.max.z]){noticePoint.set(x,y,z).applyMatrix4(o.matrixWorld).project(camera);top=Math.min(top,(1-noticePoint.y)*.5*canvas.clientHeight)}});let notice=$('notice');notice.style.top=(top-canvas.clientWidth*.027-Math.max(10,canvas.clientHeight*.012))+'px';notice.style.bottom='auto';}
function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const pr=targetPixelRatio(w,h);if(renderer.getPixelRatio()!==pr)renderer.setPixelRatio(pr);renderer.setSize(w,h,false);renderDirty=true;shadowDirty=true;camera.aspect=w/h;camera.updateProjectionMatrix();if(pristineEnvelope)fitBuildingView();else positionNotice()}
function resetCamera(){
 cannonRig.matrix.identity();cannonRig.matrixWorldNeedsUpdate=true;cannonRig.updateMatrixWorld(true);
 frameBuilding(camera,parts.map(p=>p.m));camera.updateMatrixWorld(true);cannonReferenceInverse.copy(camera.matrixWorldInverse);
 viewElev=viewTarget=VIEW_DEFAULT;viewCenter.copy(camera.position).addScaledVector(camera.getWorldDirection(V()),18.7);referenceCenter.copy(viewCenter);viewDistance=18.7;
 const offset=camera.position.clone().sub(viewCenter);viewAzimuth=Math.atan2(offset.x,offset.z);
 if(cannon){
  const dir=camera.getWorldDirection(V());cannon.position.x=camera.position.x+(cannon.position.z-camera.position.z)*dir.x/dir.z;cannon.updateWorldMatrix(true,true);
  cannonReferencePoints=[];
  cannon.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])cannonReferencePoints.push(V(x,y,z).applyMatrix4(o.matrixWorld).applyMatrix4(cannonReferenceInverse));
  });
 }
}
function fitBuildingView(){
 if(!pristineEnvelope||!canvas.clientHeight)return;
 const frame=canvas.getBoundingClientRect(),hud=$('game').querySelector('.hud').getBoundingClientRect(),footer=$('game').querySelector('.game-footer').getBoundingClientRect();
 // Use the actual device bottom inset; keep the full barrel/chassis in view.
 const safeBottom=parseFloat(getComputedStyle($('game')).paddingBottom)||0;
 const footerClearance=Math.max(3,canvas.clientWidth*.009);
 const cannonBottom=Math.min(.955,(footer.top-frame.top-footerClearance)/frame.height,1-(safeBottom+12)/frame.height);
 cannonOffsetY=foregroundYOffset(camera,cannonReferencePoints,cannonBottom);
 updateView(viewElev);positionNotice();
 const notice=$('notice').getBoundingClientRect(),gap=Math.max(6,canvas.clientWidth*.018);
 const top=(hud.bottom-frame.top+gap)/frame.height,bottom=(notice.top-frame.top-gap)/frame.height;
 if(bottom-top<.18)return;
 const fit=fitSafeView(camera,pristineEnvelope,referenceCenter,viewAzimuth,{top,bottom});
 viewCenter.copy(fit.center);viewDistance=fit.distance;updateView(viewElev);positionNotice();
}
function updateView(elev){viewElev=clampView(elev);orbitView(camera,viewCenter,viewAzimuth,viewDistance,viewElev);lockForeground(cannonRig,camera,cannonReferenceInverse,cannonOffsetY);renderDirty=shadowDirty=true;}
function rotateStage(next){const delta=next-stageAngle;if(Math.abs(delta)<1e-7)return;
 const q=qY(-delta),moved=[];for(const p of [...parts,...projectiles])if(p.bullet||p.outside){p.m.position.applyQuaternion(q);p.m.quaternion.premultiply(q);if(!p.bullet)moved.push(p);else if(p.trail){p.trail.position.applyQuaternion(q);p.trail.quaternion.premultiply(q);}}
 for(const f of fx){f.m.position.applyQuaternion(q);f.m.quaternion.premultiply(q);f.v.applyQuaternion(q);}
 stageAngle=next;stage.rotation.y=stageAngle;stage.updateWorldMatrix(true,false);blockBatch?.updateParts(moved);renderDirty=shadowDirty=true;
}
const decorBoxCache=new Map(),plainBoxCache=new Map();
function woodBox(w,h,d,color='maple',rad=.025){const r=Math.min(rad,w/2.25,h/2.25,d/2.25),key=w.toFixed(4)+':'+h.toFixed(4)+':'+d.toFixed(4)+':'+r.toFixed(4);let g=decorBoxCache.get(key);if(!g){g=new RoundedBoxGeometry(w,h,d,2,r);decorBoxCache.set(key,g)}return mesh(g,material[color])}
function cyl(rt,rb,h,color='maple',segments=24){return mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material[color])}
function circleSegment(inner,outer,angle,h){const s=new THREE.Shape();for(let i=0;i<=4;i++){let a=-angle/2+angle*i/4;let x=Math.sin(a)*outer,z=-Math.cos(a)*outer;i?s.lineTo(x,z):s.moveTo(x,z)}for(let i=4;i>=0;i--){let a=-angle/2+angle*i/4;s.lineTo(Math.sin(a)*inner,-Math.cos(a)*inner)}s.closePath();let g=new THREE.ExtrudeGeometry(s,{depth:h-.04,bevelEnabled:true,bevelThickness:.02,bevelSize:.018,bevelSegments:1,steps:1,curveSegments:1});g.rotateX(-Math.PI/2);g.translate(0,.02,0);return g}
function platform(){base=new THREE.Group();stage.add(base);let disk=cyl(3.53,3.57,BASE_TOP-.05,'stone',64);disk.position.y=(BASE_TOP-.05)/2;base.add(disk);for(let i=0;i<18;i++){let p=mesh(circleSegment(3.26,3.91,TAU/18-.010,BASE_TOP),material.stone);p.rotation.y=i*TAU/18;base.add(p)}// ring surface divided into broad planks by real narrow seams
 for(let row=-2;row<=2;row++){let z=row*1.16;let w=2*Math.sqrt(Math.max(0,3.30*3.30-(Math.abs(z)+.54)**2));if(w>0){let plank=woodBox(w,.046,1.12,'maple',.012);plank.position.set(0,BASE_TOP-.022,z);base.add(plank)}}
 const rim=new THREE.Mesh(new THREE.TorusGeometry(3.88,.015,5,64),material.maple);rim.rotation.x=Math.PI/2;rim.position.y=.25;base.add(rim)
}
function gear(r,teeth){let sh=new THREE.Shape();for(let i=0;i<teeth*4;i++){let a=i*TAU/(teeth*4),rr=(i%4===1||i%4===2)?r:r*.79;let x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?sh.lineTo(x,y):sh.moveTo(x,y)}sh.closePath();const hole=new THREE.Path();hole.absarc(0,0,r*.30,0,TAU,true);sh.holes=[hole];return mesh(new THREE.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:1}),material.maple)}
function decorate(p,d){
 // Recessed dark core behind shrunken spandrel faces: the extra visual gap
 // reveals it as a slim shadowed timber joint instead of a painted outline.
 if(d.shape==='spandrel'){
  // Thin dark sheet deep inside the block (never reaching the outer side face,
  // so it can't repaint the elevation when viewed from the side).
  const core=new THREE.Mesh(geometryFor({...d,gap:0,d:.04,outer:d.outer-.03,ro:d.ro+.03},MOBILE),material.shade);
  core.castShadow=false;core.receiveShadow=true;p.add(core);
 }
 if(d.shape==='arcade'){
  // Recessed dark backing: fills neighbouring joint gaps and peeks around
  // the doorway as a slim shadowed timber seam instead of a fused wall.
  const bw=d.backW||d.w+.04,core=new THREE.Mesh(geom({shape:'arcade',w:bw+.037,h:d.h+.024,d:.055,open:Math.max(.08,d.open-.03),jamb:Math.max(.05,d.jamb-.016)}),material.shade);
  core.castShadow=false;core.receiveShadow=true;p.add(core);
 }
 if(d.shape==='gopura'){
  const core=new THREE.Mesh(geom({shape:'gopura',w:d.w+.03,h:d.h+.02,d:.06,open:Math.max(.08,d.open-.035),jamb:Math.max(.05,d.jamb-.02),rise:Math.max(.05,(d.rise||0)-.025)}),material.shade);
  core.castShadow=false;core.receiveShadow=true;p.add(core);
 }
 if(d.seamW){
  // Same idea for box courses: a recessed dark slab keeps the joints between
  // neighbouring blocks and between stacked courses visibly shadowed.
  const core=new THREE.Mesh(geom({shape:'box',w:d.seamW,h:d.h+(d.seamH??.014),d:.045,bevel:.002}),material.shade);
  core.castShadow=false;core.receiveShadow=true;p.add(core);
 }
 if(d.decor==='pediment-shadow'){
  const sh=woodBox(d.shadowW,d.shadowH,.012,'groove',.006);sh.position.set(0,d.shadowDy||0,d.d/2+.006);p.add(sh);
  const gw=d.w-.05,gh=d.h-.05,span=Math.hypot(gw/2,gh),ang=Math.atan2(gh,gw/2);
  for(const side of [-1,1]){const beam=woodBox(span*.86,.05,.03,'cream2',.018);beam.position.set(side*gw*.25-side*Math.sin(ang)*.085,-Math.cos(ang)*.085,d.d/2+.015);beam.rotation.z=side>0?-ang:ang;p.add(beam);}
 }
 if(d.clad)for(const c of d.clad){const t=c.t||.08;
  let b;
  if(c.shape){const gd={...c};delete gd.dx;delete gd.dy;delete gd.dz;delete gd.rotY;delete gd.rotZ;delete gd.plain;delete gd.t;b=new THREE.Mesh(geom(gd),material[c.color||'cream']);if(gd.shape==='arcade'){const back=new THREE.Mesh(geom({shape:'arcade',w:gd.w,h:gd.h,d:.04,open:Math.max(.04,gd.open-.03),jamb:Math.max(.03,gd.jamb-.012)}),material.shade);back.position.z=-gd.d/2+.001;b.add(back);}else if(gd.shape==='rose'){const back=new THREE.Mesh(new THREE.CylinderGeometry(gd.r-.02,gd.r-.02,.016,36),material.shade);back.rotation.x=Math.PI/2;back.position.z=-gd.d/2+.001;b.add(back);}}
  else if(c.plain){const key=c.w.toFixed(4)+':'+c.h.toFixed(4)+':'+t.toFixed(4);let g=plainBoxCache.get(key);if(!g){g=new THREE.BoxGeometry(c.w,c.h,t);plainBoxCache.set(key,g)}b=new THREE.Mesh(g,material[c.color||'shade']);}
  else b=woodBox(c.w,c.h,t,c.color||'cream',c.rad||.02);
  b.position.set(...cladPosition(d,c));if(c.rotY)b.rotation.y=c.rotY;if(c.rotZ)b.rotation.z=c.rotZ;p.add(b);}
 if(d.decor==='pier-panel'){
  // Raised rectangular relief centred on each pier face, matching the sheet.
  const panel=woodBox(.79,.62,.11,'cream',.045);panel.position.set(d.panelDx||0,.02,d.face*(d.d/2+.05));p.add(panel);
 }else if(d.decor==='clock'){let ring=cyl(.258,.258,.045,'dark',36);ring.rotation.x=Math.PI/2;ring.position.set(0,-.065,d.d/2+.02);p.add(ring);let face=mesh(new THREE.CircleGeometry(.225,40),material.dial);face.position.set(0,-.065,d.d/2+.045);p.add(face)}else if(d.decor==='window'){let g=new THREE.Group();let a=woodBox(.048,.47,.065,'cream',.007);a.position.y=.28;g.add(a);let b=woodBox(.53,.053,.065,'cream',.007);b.position.y=.26;g.add(b);g.position.z=d.d/2-.02;p.add(g)}else if(d.decor==='gears'){let a=gear(.21,12);a.position.set(-.13,.36,d.d/2+.025);a.rotation.z=.16;p.add(a);let b=gear(.145,9);b.position.set(.14,.19,d.d/2+.025);b.rotation.z=.2;p.add(b)}else if(d.decor==='dormer'){let little=woodBox(.30,.28,.09,'cream');little.position.set(0,-.10,d.d/2+.027);p.add(little);let window=woodBox(.13,.17,.015,'dark',.006);window.position.set(0,-.10,d.d/2+.082);p.add(window);let roof=mesh(geometryFor({shape:'gable',w:.39,h:.21,d:.18}),material.red);roof.position.set(0,.12,d.d/2+.025);p.add(roof)}}
const geoCache=new Map();function geom(d){const key=[d.shape,d.w,d.h,d.d,d.r,d.ri,d.ro,d.a,d.b,d.side,d.lo,d.hi,d.outer,d.wTop,d.taper,d.bevel,d.slant,d.open,d.jamb,d.rise,d.gable,d.grooves].join(':');if(!geoCache.has(key))geoCache.set(key,geometryFor(d,MOBILE));return geoCache.get(key)}
function makePart(d){let g=geom(d),m=mesh(g,material[d.color]);m.position.set(...d.p);if(d.euler)m.rotation.set(d.euler[0],d.euler[1],d.euler[2]);else m.rotation.y=d.yaw||0;decorate(m,d);stage.add(m);const item={d,m,sleeping:true,outside:false};m.userData.item=item;parts.push(item);return item}
function createCannon(){cannon=new THREE.Group();cannonRig.add(cannon);cannon.position.set(-.48,.005,8.0);cannon.rotation.y=Math.PI;const cs=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.15),new THREE.MeshBasicMaterial({map:shadowCanvas,transparent:true,opacity:.56,depthWrite:false}));cs.rotation.x=-Math.PI/2;cs.position.y=-.002;cannon.add(cs);let chassis=woodBox(.62,.19,.66,'maple',.06);chassis.position.y=.19;cannon.add(chassis);let front=woodBox(.52,.20,.16,'green',.025);front.position.set(0,.24,-.28);cannon.add(front);for(let side of [-1,1]){let wheel=cyl(.19,.19,.13,'blue',28);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.36,.19,0);cannon.add(wheel);let hub=cyl(.087,.087,.15,'maple',22);hub.rotation.z=Math.PI/2;hub.position.set(side*.385,.19,0);cannon.add(hub);let tr=woodBox(.115,.27,.35,'red',.032);tr.position.set(side*.20,.32,0);cannon.add(tr)}
 turret=new THREE.Group();turret.position.set(0,.39,0);cannon.add(turret);axle=new THREE.Group();turret.add(axle);barrel=new THREE.Group();axle.add(barrel);
 // Straight bore. The projectile spawns from the forward muzzle, never from a bowl.
 const outer=.181,inner=.127,L=.62;let pts=[new THREE.Vector2(inner,0),new THREE.Vector2(outer,0),new THREE.Vector2(outer,L-.04),new THREE.Vector2(outer+.015,L-.02),new THREE.Vector2(outer+.015,L),new THREE.Vector2(inner,L),new THREE.Vector2(inner,.035),new THREE.Vector2(inner,0)];let tube=mesh(new THREE.LatheGeometry(pts,32),material.blue);tube.rotation.x=Math.PI/2;tube.position.z=-.10;barrel.add(tube);let muzzle=mesh(new THREE.TorusGeometry(.175,.027,8,32),material.maple);muzzle.position.z=L-.10;barrel.add(muzzle);let back=cyl(.187,.187,.065,'maple');back.rotation.x=Math.PI/2;back.position.z=-.12;barrel.add(back);let dark=mesh(new THREE.CircleGeometry(.126,24),material.black);dark.position.z=-.072;barrel.add(dark);let ring=mesh(new THREE.TorusGeometry(.182,.018,8,28),material.maple);ring.position.z=.04;barrel.add(ring);
}
function recycleBullet(p){p.m.removeFromParent();if(p.trail){p.trail.visible=false;p.trail.removeFromParent();}bulletPool.push(p.m);}
function recycleFragment(p){p.m.removeFromParent();fragmentPool.push(p.m);}
// Only remove round-owned meshes. The disk, cannon, camera, lights and
// uploaded textures live for the entire page session.
function clearBuilding(){
 if(blockBatch){blockBatch.dispose();blockBatch=null;}
 const cached=new Set([...geoCache.values(),...decorBoxCache.values(),...plainBoxCache.values()]);
 for(const p of parts){p.m.traverse(m=>{if(m.isMesh&&!cached.has(m.geometry))m.geometry.dispose()});p.m.removeFromParent();}
 for(const p of projectiles)recycleBullet(p);for(const p of fx)recycleFragment(p);
 parts=[];projectiles=[];fx=[];changedParts.length=0;
}

const posA=V(),posB=V(),rotA=new THREE.Quaternion(),rotB=new THREE.Quaternion(),frameQ=new THREE.Quaternion();
function readPose(data,i,angle,bullet,pos,rot){
 pos.set(data[i],data[i+1],data[i+2]);rot.set(data[i+3],data[i+4],data[i+5],data[i+6]).normalize();
 if(bullet||outsideDisk(pos)){frameQ.setFromAxisAngle(up,angle-stageAngle);pos.applyQuaternion(frameQ);rot.premultiply(frameQ);}
}
function presentPose(p,a,b,i,t,angleA,angleB,instant=false,visualOffset=null){
 readPose(a,i,angleA,p.bullet,posA,rotA);
 if(b!==a||angleA!==angleB){readPose(b,i,angleB,p.bullet,posB,rotB);posA.lerp(posB,t);rotA.slerp(rotB,t);}
 p.outside=outsideDisk(posA);p.sleeping=!!(t<1?a[i+7]:b[i+7]);
 if(visualOffset)posA.add(visualOffset);
 if(!instant&&p.m.position.distanceToSquared(posA)<1e-10&&1-Math.abs(p.m.quaternion.dot(rotA))<1e-9)return;
 p.m.position.copy(posA);p.m.quaternion.copy(rotA);changedParts.push(p);renderDirty=shadowDirty=true;
}
function interpolate(dt){
 const sample=timeline.advance(dt);if(!sample)return;
 const {a,b,t,time}=sample;changedParts.length=0;
 for(let i=0;i<parts.length;i++)presentPose(parts[i],a.poses,b.poses,i*8,t,a.angle,b.angle);
 for(const p of projectiles){
  const aa=a.bullets.find(v=>v.id===p.id),bb=b.bullets.find(v=>v.id===p.id);
  if(aa){p.confirmed=true;p.hit=aa.hit;trailBefore.copy(p.m.position);
   const born=aa.born??(p.launchSim??=a.simTime),blend=p.hit?0:launchBlend(time-born,p.launchDuration);
   launchCorrection.copy(p.launchOffset).applyAxisAngle(up,-stageAngle).multiplyScalar(blend);
   presentPose(p,aa.pose,bb?.pose||aa.pose,0,bb?t:0,a.angle,bb?b.angle:a.angle,false,launchCorrection);updateTrail(p,trailBefore);}
  else if(p.confirmed&&!bb){p.dead=true;recycleBullet(p);renderDirty=shadowDirty=true;}
 }
 projectiles=projectiles.filter(p=>!p.dead);
 if(changedParts.length)blockBatch?.updateParts(changedParts);
 while(pendingHits.length&&pendingHits[0].time<=time+1e-8){const hit=pendingHits.shift(),p=V(...hit.point).applyAxisAngle(up,hit.angle-stageAngle);burst(p);playSound('hit');if(navigator.vibrate)navigator.vibrate(23);}
 for(let i=0;i<parts.length;i++){
   const part=parts[i],state=a.partStates[i];
   if(state===2&&part.state!==2)part.flashUntil=elapsed+.24;
   part.state=state;
 }
 simStable=a.stable&&b.stable;presentStructureStable=a.structureStable&&b.structureStable;presentBallDanger=a.bullets.some(ball=>ball.danger)||b.bullets.some(ball=>ball.danger);
}
function applySnapshot(m,initial=false){
 if(initial){
   // Commit atomically only after the worker has prepared the next layout.
   // Until now the previous scene remains on the canvas.
   clearBuilding();levelIndex=pendingLevel;timeline.reset();round.reset(LEVELS[levelIndex]);checkpoint=null;recordBroken=false;feedback=new ImpactFeedback();
   pendingHits.length=0;lastSync=-Infinity;sentAngle=m.angle;physicsDebt=0;lastShot=null;
   for(const d of pendingLayout)makePart(d);pendingLayout=null;
   aimPoint=null;aimItem=null;aimLocal=null;previewShot=null;hideAim();
   recoilStart=-100;barrel.position.z=0;flashAt=pingAt=-100;muzzleFlash.visible=false;aimDirty=true;
   presentStructureStable=latestStructureStable=m.structureStable;presentBallDanger=latestBallDanger=false;
 }
 simAngle=m.angle;simActive=m.active;latestStable=m.stable;latestStructureStable=m.structureStable;latestBallDanger=m.bullets.some(ball=>ball.danger);
 for(const p of projectiles)if(m.bullets.some(b=>b.id===p.id))p.workerConfirmed=true;
 physicsMs=m.ms;if(m.ms>physicsPeak)physicsPeak=m.ms;workerSteps=m.steps;physicsDebt=m.debt||0;
 for(const hit of m.hits)pendingHits.push({...hit,angle:m.angle,time:hit.simTime??m.simTime});
 timeline.push(m);
 // Confirmation and saving use the authoritative worker frame. The mesh
 // animation alone is delayed for interpolation.
 const previous=round.result;
 if(round.observe(m)){
   const result=round.result;
   feedback.progress(elapsed,previous,result,LEVELS[levelIndex]);
   // Confirmed points and stars are committed immediately; settling only
   // decides when the result card is shown, never whether a gain is saved.
   if(result.score>previous.score || result.stars>previous.stars || result.passShot!==previous.passShot || result.tenths===1000){
     saveCheckpoint({...result,timedOut:false});
   }
 }
 if(initial){
   changedParts.length=0;
   for(let i=0;i<parts.length;i++)presentPose(parts[i],m.poses,m.poses,i*8,0,m.angle,m.angle,true);
   changedParts.length=0;simStable=m.stable;stage.updateMatrixWorld(true);
   blockBatch=new BlockBatch(stage,parts);
   feedback.render(elapsed,parts,blockBatch);
   if(!sceneReady)resetCamera();
   pristineEnvelope=buildingEnvelope(parts.map(p=>p.m));fitBuildingView();
   if(!sceneReady){try{renderer.compile(scene,camera)}catch{}}
   sceneReady=true;rebuilding=false;worldReady=true;lastTime=performance.now();
   $('loading').classList.add('hidden');$('notice').classList.remove('hide');
   updateHUD();lastShadow=-1;renderDirty=shadowDirty=true;
 }
}
function post(type,data={}){worker.postMessage({type,generation,...data});}
async function build(next=levelIndex){
 if(rebuilding||!LEVELS[next])return;
 passDialog.reset();rebuilding=true;worldReady=false;pendingLevel=next;buildError='';previewId++;
 down=null;touches.clear();stageTarget=stageAngle;viewTarget=viewElev;
 if(!base)platform();if(!cannon)createCannon();
 if(!sceneReady)$('loading').classList.remove('hidden');
 else post('pause');
 // Reset the HUD to its default zeros immediately while the next level builds,
 // so the previous round's shots, rate and score never linger on screen.
 round.reset(LEVELS[next]);checkpoint=null;recordBroken=false;feedback=new ImpactFeedback();
 updateHUD();
 try{
   // Fetch only the selected model; both rendering and physics consume the
   // exact same definitions. The persistent renderer and worker are reused.
   pendingLayout=await loadLevel(next);
 }catch(err){
   rebuilding=false;pendingLayout=null;
   if(sceneReady){worldReady=true;buildError='关卡加载失败，请重试';post('resume');updateHUD();}
   else workerError(err.message);
   return;
 }
 ++generation;
 post('build',{level:pendingLevel,layout:pendingLayout,mobile:MOBILE,automatic:true,angle:stageAngle});
}
function hideAim(){if(aimMarker.visible)renderDirty=true;aimMarker.visible=false;}
function clearAim(){hideAim();}
function flightLocked(){return projectiles.some(p=>!p.dead&&!p.hit&&elapsed-p.born<.68)}
function playing(){return worldReady&&!picker.isOpen&&!passDialog.isOpen;}
function fireReady(){return playing()&&round.canFire(elapsed);}
function settlementReady(){return latestStructureStable&&presentStructureStable&&!latestBallDanger&&!presentBallDanger&&!projectiles.some(p=>!p.workerConfirmed);}
function localVector(v){return v.clone().applyAxisAngle(V(0,1,0),-stageAngle)}
function localPosition(v){return stage.worldToLocal(v.clone())}
function pointRay(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,camera);}
function fireAt(e){
 if(!fireReady())return;
 stage.updateMatrixWorld(true);cannon.updateMatrixWorld(true);pointRay(e);
 const pivot=cannonPivot();
 const blocks=raycaster.intersectObjects(parts.map(p=>p.m),false),platformHits=raycaster.intersectObject(base,true);
 const first=[blocks[0],platformHits[0]].filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
 if(!first || !forwardTarget(pivot,first.point))return;
 const target=first.point;
 const shot=launchAt(target),origin=shot.origin;
 if(shot.velocity.z>=0||!Number.isFinite(shot.pitch))return;
 // Aim the visible barrel into the building view, but launch the real marble
 // from the fixed physical cannon. A short presentation correction joins both paths.
 const visualTarget=cannonRig.worldToLocal(target.clone());
 const visualPivot=cannonRig.worldToLocal(turret.getWorldPosition(V()));
 const visualShot=forwardTarget(visualPivot,visualTarget)?solveShot(visualPivot,visualTarget):shot;
 const visualDirection=visualShot.velocity.clone().normalize();
 turret.rotation.y=visualShot.yaw-cannon.rotation.y;axle.rotation.x=-visualShot.pitch;barrel.position.z=0;cannon.updateMatrixWorld(true);
 const visualOrigin=cannonRig.localToWorld(visualPivot.clone().addScaledVector(visualDirection,.66));
 aimMarker.position.copy(target);aimMarker.material.color.set(0xfff5db);aimMarker.visible=true;pingAt=elapsed;
 muzzleFlash.position.copy(visualPivot).addScaledVector(visualDirection,.58);muzzleFlash.scale.setScalar(.52);muzzleFlash.material.opacity=1;muzzleFlash.visible=true;flashAt=elapsed;
 fire(origin,shot.velocity,visualOrigin,shot.time);
}
function updateTrail(p,before){
 const trail=p.trail;if(!trail)return;
 trailDelta.subVectors(p.m.position,before);const length=trailDelta.length();
 if(p.hit){if(trail.visible)renderDirty=true;trail.visible=false;return;}
 if(length<.008)return;
 const size=Math.min(.65,length*2+.12);trailDelta.multiplyScalar(1/length);trail.position.copy(p.m.position).addScaledVector(trailDelta,-size*.5-.05);trail.quaternion.setFromUnitVectors(trailUp,trailDelta);trail.scale.set(1,size,1);trail.visible=true;renderDirty=true;
}
function updateShotEffects(){
 const recoil=-Math.max(0,.16*Math.exp(-(elapsed-recoilStart)*13));if(Math.abs(barrel.position.z-recoil)>.0001){barrel.position.z=recoil;renderDirty=shadowDirty=true;}
 if(muzzleFlash.visible){const t=(elapsed-flashAt)/.10;if(t>=1)muzzleFlash.visible=false;else{muzzleFlash.scale.setScalar(.45+t*.25);muzzleFlash.material.opacity=1-t;}renderDirty=true;}
 if(aimMarker.visible&&elapsed-pingAt>.14)hideAim();
}
function unlockAudio(){try{if(!audioContext)audioContext=new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();}catch{}}
function playSound(kind){try{if(!audioContext)audioContext=new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();let t=audioContext.currentTime;const g=audioContext.createGain();g.gain.setValueAtTime(kind==='shot'?.25:.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.23);g.connect(audioContext.destination);const o=audioContext.createOscillator();o.type='triangle';o.frequency.setValueAtTime(kind==='shot'?170:210,t);o.frequency.exponentialRampToValueAtTime(kind==='shot'?55:88,t+.13);o.connect(g);o.start(t);o.stop(t+.24);let buf=audioContext.createBuffer(1,Math.floor(audioContext.sampleRate*.17),audioContext.sampleRate),v=buf.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*Math.exp(-5*i/v.length);let n=audioContext.createBufferSource(),f=audioContext.createBiquadFilter();n.buffer=buf;f.type='bandpass';f.frequency.value=kind==='shot'?750:1500;n.connect(f);f.connect(g);n.start(t)}catch{}}
function fire(worldOrigin,worldVelocity,visualOrigin,flightTime){
 if(!fireReady()||!round.recordShot(elapsed))return;
 const origin=localPosition(worldOrigin),velocity=localVector(worldVelocity);
 const ball=bulletPool.pop()||mesh(prewarm.geometry,material.steel);ball.quaternion.identity();ball.position.copy(localPosition(visualOrigin));stage.add(ball);
 const trail=ball.userData.trail||(ball.userData.trail=new THREE.Mesh(trailGeometry,trailMaterial));trail.visible=false;stage.add(trail);
 const id=++nextBullet;projectiles.push({m:ball,trail,id,born:elapsed,launchOffset:visualOrigin.clone().sub(worldOrigin),launchDuration:Math.max(.045,flightTime*.8),hit:false,dead:false,bullet:true,outside:true});post('fire',{id,origin:origin.toArray(),velocity:velocity.toArray(),angle:stageAngle});
 simActive=true;simStable=latestStable=latestStructureStable=false;latestBallDanger=true;physicsPeak=0;feedback.onFire();checkpoint=null;recordBroken=false;renderDirty=shadowDirty=true;recoilStart=elapsed;playSound('shot');if(navigator.vibrate)navigator.vibrate(12);updateHUD();
}
function burst(point){for(let i=0;i<(MOBILE?5:14);i++){const m=fragmentPool.pop()||new THREE.Mesh(fxFrag,material.maple);m.quaternion.identity();m.castShadow=false;m.receiveShadow=true;m.scale.set(.028+Math.random()*.04,.018+Math.random()*.025,.025+Math.random()*.035);m.position.copy(point);stage.add(m);fx.push({m,v:V((Math.random()-.5)*4,.7+Math.random()*2.9,(Math.random()-.5)*4),born:elapsed})}}
function updateHUD(){
 const level=LEVELS[levelIndex],best=records.get(level);
 controls.update({level,result:round.result,best,sceneReady,rebuilding,buildError,
   persistent:records.persistent,recordBroken,pendingCount:round.pendingCount,
   settling:round.shots>0&&!round.settled,timedOut:round.timedOut,
   message:feedback.message(elapsed)});
 if(passDialog.isOpen)passDialog.refresh(passSummary(levelIndex,round.result,best,records.persistent));
}
function stable(){return simStable&&latestStable;}
function saveCheckpoint(result){
 checkpoint=result;
 const saved=records.save(LEVELS[levelIndex],checkpoint);
 recordBroken=saved||recordBroken;
 if(saved||picker.isOpen)picker.refresh();
 updateHUD();
}
function saveBeforeLeaving(){
 if(worldReady&&round.shots>0)saveCheckpoint({...round.result,timedOut:!round.settled});
}
function restartRound(next=levelIndex){
 if(rebuilding)return;
 saveBeforeLeaving();
 build(next);
}
function onTurntable(e){let r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);stage.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(parts.map(p=>p.m),false)[0];if(hit)return !outsideDisk(hit.object.userData.item.m.position);const point=raycaster.ray.intersectPlane(new THREE.Plane(V(0,1,0),-BASE_TOP),V());return !!point&&!outsideDisk(point)}
let down=null,touches=new Set();
canvas.addEventListener('pointerdown',e=>{if(!playing()||(e.pointerType==='mouse'&&e.button!==0))return;touches.add(e.pointerId);canvas.setPointerCapture(e.pointerId);if(touches.size===1)down={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,multi:false,drag:false,canRotate:onTurntable(e)};else if(down)down.multi=true});
canvas.addEventListener('pointermove',e=>{if(!playing()||!down||down.id!==e.pointerId||down.multi)return;
 const dx=e.clientX-down.x,dy=e.clientY-down.y;if(!down.drag&&Math.hypot(dx,dy)>=DRAG_THRESHOLD){down.drag=true;clearAim();down.axis=Math.abs(dx)>Math.abs(dy)*1.25?'x':Math.abs(dy)>Math.abs(dx)*1.25?'y':'both';}
 if(down.drag&&down.canRotate){if(down.axis!=='y'&&!flightLocked())stageTarget+=(e.clientX-down.px)*.012;if(down.axis!=='x')viewTarget=clampView(viewTarget+(e.clientY-down.py)*.004);}
 down.px=e.clientX;down.py=e.clientY;
});
canvas.addEventListener('pointerup',e=>{if(playing()&&down&&down.id===e.pointerId&&!down.multi&&!down.drag&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<DRAG_THRESHOLD){fireAt(e);}touches.delete(e.pointerId);if(!touches.size)down=null});
canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);down=null});
window.addEventListener('storage',()=>{records.refresh();updateHUD();picker.refresh();});
window.addEventListener('pointerdown',unlockAudio,{passive:true});window.addEventListener('touchstart',unlockAudio,{passive:true});try{audioContext=new(window.AudioContext||window.webkitAudioContext)()}catch{}
// Browser long-press affordances must not interrupt toy-game interaction.
for(const event of ['contextmenu','selectstart','dragstart'])document.addEventListener(event,e=>e.preventDefault(),{passive:false});
// Block pinch/double-tap page zoom so rapid taps on the toy never rescale the viewport.
for(const event of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(event,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
function animate(time){requestAnimationFrame(animate);const raw=Math.max(0,time-lastTime);lastTime=time;if(!worldReady){
   // A resize can invalidate the canvas while the next building is prepared.
   // Redraw the retained previous scene rather than showing a loading page.
   if(sceneReady&&renderDirty){renderer.render(scene,camera);renderDirty=false;}
   return;
 }lastFrameMs=raw;const dt=Math.min(.08,raw/1000);elapsed+=dt;
 interpolate(dt);
 if(fx.length){renderDirty=true;for(let f of fx){f.v.y-=9.81*dt;f.m.position.addScaledVector(f.v,dt);f.m.rotation.x+=dt*7;f.m.rotation.z+=dt*4;if(elapsed-f.born>1.1){recycleFragment(f);f.dead=true}}fx=fx.filter(f=>!f.dead);}
 if(Math.abs(stageTarget-stageAngle)>.0001)rotateStage(stageAngle+(stageTarget-stageAngle)*(1-Math.exp(-dt*19)));else if(stageTarget!==stageAngle)rotateStage(stageTarget);
 if(Math.abs(stageAngle-sentAngle)>1e-6&&time-lastSync>=25){lastSync=time;sentAngle=stageAngle;post('sync',{angle:stageAngle});}
 if(Math.abs(viewTarget-viewElev)>.0001)updateView(viewElev+(viewTarget-viewElev)*(1-Math.exp(-dt*19)));else if(viewTarget!==viewElev)updateView(viewTarget);
 updateShotEffects();
 if(round.shots>0){
  const result=round.advance(elapsed,settlementReady());
  if(result){
   if(!result.timedOut)feedback.settled(elapsed,result);
   saveCheckpoint(result);
  }
  if(!picker.isOpen&&!down&&round.takePass()){
   passDialog.show(passSummary(levelIndex,round.result,records.get(LEVELS[levelIndex]),records.persistent));
  }
  if(feedback.render(elapsed,parts,blockBatch))renderDirty=true;
 }
 if(time-lastHud>=100){lastHud=time;updateHUD();}
 if(renderDirty){if(shadowDirty&&(time-lastShadow>=(MOBILE?50:16)||lastShadow<0)){renderer.shadowMap.needsUpdate=true;lastShadow=time;shadowDirty=false;}const renderStart=performance.now();renderer.render(scene,camera);renderCost=performance.now()-renderStart;lastRender=time;renderDirty=shadowDirty;perfFrames++;if(MOBILE&&dprStep<DPR_STEPS.length-1){if(raw>0&&raw<160){adaptMs+=raw;adaptFrames++;if(adaptFrames>=40){if(adaptMs/adaptFrames>24){dprStep++;adaptMs=0;adaptFrames=0;resize();}else{adaptMs=0;adaptFrames=0}}}else if(raw>=160){adaptMs=0;adaptFrames=0}}}frame++;if(perfPanel&&time-perfSince>=1000){const fps=perfFrames*1000/Math.max(1,time-perfSince);perfPanel.textContent='绘制 '+fps.toFixed(0)+' FPS | 物理批次 '+physicsMs.toFixed(1)+'ms(峰'+physicsPeak.toFixed(1)+') | 渲染提交 '+renderCost.toFixed(1)+'ms | DPR '+renderer.getPixelRatio().toFixed(1)+' | 缓冲 '+Math.round(timeline.lag*1000)+'ms | 欠步 '+Math.round(physicsDebt*1000)+'ms | Worker';perfFrames=0;perfSince=time;}
}
document.addEventListener('visibilitychange',()=>{
 if(!worker||!worldReady)return;
 if(document.hidden)saveBeforeLeaving();
 post(document.hidden?'pause':'resume');
 lastTime=performance.now();
});
window.addEventListener('pagehide',saveBeforeLeaving);
function workerError(message){rebuilding=false;worldReady=false;$('loading').classList.remove('hidden');$('loading').textContent='加载失败：'+message;}
try{initScene();if(new URLSearchParams(location.search).get('perf')==='1'){perfPanel=document.createElement('div');perfPanel.style.cssText='position:absolute;z-index:9;left:6px;right:6px;top:18%;background:#132a35d9;color:white;font:11px monospace;padding:5px 6px;border-radius:4px;pointer-events:none;text-align:center';$('game').append(perfPanel);perfSince=performance.now();}worker=new PhysicsWorker();worker.onerror=e=>workerError(e.message||'物理线程初始化失败');worker.onmessage=e=>{const m=e.data;if(m.type==='error'){if(m.generation===generation||!m.generation)workerError(m.message);return;}if(m.generation!==generation)return;if(m.type==='built'){applySnapshot(m,true);}else if(m.type==='frame'&&!rebuilding){applySnapshot(m);}};build();lastTime=performance.now();requestAnimationFrame(animate);window.__manor={
 state:()=>({...round.result,rawScore:round.result.score,best:records.get(LEVELS[levelIndex]),checkpoint,
   rating:round.result.stars?String(round.result.stars):null,finished:false,phase:'playing',
   viewElev,canFire:fireReady(),settlementReady:settlementReady(),settled:round.settled,pendingCount:round.pendingCount,
   parts:parts.length,level:levelIndex,number:levelNumber(LEVELS[levelIndex]),rebuilding,
   stageAngle,menuOpen:picker.isOpen,passOpen:passDialog.isOpen,loadedLevels:loadedLevelIds(),stable:stable()}),
 performance:()=>({mobile:MOBILE,thread:'worker',pixelRatio:renderer.getPixelRatio(),frameMs:lastFrameMs,physicsMs,workerSteps,bufferMs:timeline.lag*1000,physicsDebtMs:physicsDebt*1000,underruns:timeline.underruns,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,batches:blockBatch?.batches.length||0}),sceneIdentity:()=>({base:base.uuid,cannon:cannon.uuid,camera:camera.uuid,stage:stage.uuid,scene:scene.uuid}),positions:()=>parts.map(p=>({id:p.d.id,position:p.m.getWorldPosition(V()).toArray(),outside:p.outside,
   screen:p.m.getWorldPosition(V()).project(camera).toArray(),state:p.state||0}))};}catch(err){console.error(err);workerError(err.message)}
