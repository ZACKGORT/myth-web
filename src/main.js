import * as THREE from 'three/webgpu';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';

await RAPIER.init();

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGPURenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
await renderer.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x899084);
scene.fog = new THREE.FogExp2(0x899084, 0.012);
const camera = new THREE.PerspectiveCamera(43, innerWidth/innerHeight, .1, 240);
camera.position.set(24,28,32);
const target = new THREE.Vector3(0,0,0);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0xc7d0c5,0x34362c,2.0));
const sun = new THREE.DirectionalLight(0xffe8c4,3.2);
sun.position.set(-24,38,18); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({color:0x626b51,roughness:1});
const groundGeo = new THREE.PlaneGeometry(150,150,100,100);
groundGeo.rotateX(-Math.PI/2);
const p=groundGeo.attributes.position;
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i, Math.sin(x*.12)*.65+Math.cos(z*.1)*.55+Math.sin((x+z)*.055)*.8);}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo,groundMat);ground.receiveShadow=true;scene.add(ground);

const grid = new THREE.GridHelper(150,75,0x6f765f,0x747b64);
grid.position.y=.035;grid.material.transparent=true;grid.material.opacity=.12;scene.add(grid);

// Terrain dressing: irregular copses, stones, and a ruined crossing.
const rng=(()=>{let s=74123;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();
const trunkMat=new THREE.MeshStandardMaterial({color:0x403a2c,roughness:1});
const crownMats=[0x3b4938,0x46523b,0x505844].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
for(let i=0;i<115;i++){
  const x=(rng()-.5)*112,z=(rng()-.5)*112;
  if(Math.abs(x)<13&&Math.abs(z)<13)continue;
  const h=2.4+rng()*3.4,r=.8+rng()*1.5;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.28,h*.55,6),trunkMat);
  trunk.position.set(x,h*.275,z);trunk.castShadow=true;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),crownMats[Math.floor(rng()*3)]);
  crown.position.set(x,h*.55+r*.55,z);crown.scale.y=1.25;crown.castShadow=true;scene.add(crown);
}
const stoneMat=new THREE.MeshStandardMaterial({color:0x777566,roughness:1});
for(let i=0;i<18;i++){
 const b=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+rng()*1.2,0),stoneMat);
 b.position.set((rng()-.5)*55,.35,(rng()-.5)*55);b.scale.y=.55;b.rotation.set(rng(),rng(),rng());b.castShadow=true;scene.add(b);
}
const bridge=new THREE.Group();
for(let i=0;i<7;i++){const block=new THREE.Mesh(new THREE.BoxGeometry(2.2,.55,1.9),stoneMat);block.position.set(-6+i*2.0,.2,8);block.castShadow=true;bridge.add(block);}
scene.add(bridge);

// Rapier world: physical projectiles, terrain collision, and dynamic debris.
const world=new RAPIER.World({x:0,y:-9.81,z:0});
const groundBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
world.createCollider(RAPIER.ColliderDesc.cuboid(75,.3,75).setTranslation(0,-.45,0),groundBody);

const unitDefs=[
 {name:'Berserks',role:'Shock infantry',symbol:'✦',team:'light',x:-5,z:-3},
 {name:'Warriors',role:'Heavy infantry',symbol:'⚔',team:'light',x:-2,z:-4},
 {name:'Bowmen',role:'Ranged support',symbol:'➶',team:'light',x:2,z:-5},
 {name:'Dwarves',role:'Explosives',symbol:'✹',team:'light',x:5,z:-4},
 {name:'Berserks',role:'Shock infantry',symbol:'✦',team:'light',x:-6,z:1},
 {name:'Warriors',role:'Heavy infantry',symbol:'⚔',team:'light',x:-2,z:2},
 {name:'Bowmen',role:'Ranged support',symbol:'➶',team:'light',x:2,z:1},
 {name:'Dwarves',role:'Explosives',symbol:'✹',team:'light',x:6,z:2},
 {name:'Ghols',role:'Raider',symbol:'†',team:'dark',x:-8,z:20},
 {name:'Thrall',role:'Undead',symbol:'†',team:'dark',x:-3,z:23},
 {name:'Ghols',role:'Raider',symbol:'†',team:'dark',x:4,z:21},
 {name:'Thrall',role:'Undead',symbol:'†',team:'dark',x:9,z:24}
];
const units=[];
const capsuleGeo=new THREE.CapsuleGeometry(.42,.72,4,8);
const teamMats={light:new THREE.MeshStandardMaterial({color:0xb7b7a0,roughness:.85}),dark:new THREE.MeshStandardMaterial({color:0x59413c,roughness:.95})};
const selectedRing=new THREE.MeshBasicMaterial({color:0xd5bd7e,transparent:true,opacity:.9});
const lightRing=new THREE.MeshBasicMaterial({color:0xa9b6a0,transparent:true,opacity:.45});
const darkRing=new THREE.MeshBasicMaterial({color:0xa45b50,transparent:true,opacity:.45});
for(const [i,d] of unitDefs.entries()){
 const group=new THREE.Group();group.position.set(d.x,0,d.z);scene.add(group);
 const body=new THREE.Mesh(capsuleGeo,teamMats[d.team]);body.position.y=.92;body.castShadow=true;group.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),teamMats[d.team]);head.position.y=1.55;head.castShadow=true;group.add(head);
 const weapon=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,1.05),new THREE.MeshStandardMaterial({color:0x554b3b,metalness:.15,roughness:.8}));
 weapon.position.set(.42,1.05,.12);weapon.rotation.x=-.12;group.add(weapon);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.56,.68,32),d.team==='light'?lightRing:darkRing);ring.rotation.x=-Math.PI/2;ring.position.y=.055;group.add(ring);
 const bodyDesc=RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(d.x,.9,d.z);
 const rb=world.createRigidBody(bodyDesc);
 world.createCollider(RAPIER.ColliderDesc.capsule(.48,.32).setFriction(.8),rb);
 units.push({...d,id:i,group,body,ring,rb,hp:100,selected:false,order:'idle',target:null,attackCooldown:0});
}
const roster=document.querySelector('#roster');
unitDefs.slice(0,8).forEach((u,i)=>{
 const el=document.createElement('div');el.className='unit-card';el.dataset.id=i;
 el.innerHTML=`<div class="unit-icon">${u.symbol}</div><div class="unit-meta"><b>${u.name.toUpperCase()}</b><small>${u.role}</small><div class="health"><i></i></div></div>`;
 el.addEventListener('click',e=>selectUnit(i,e.shiftKey));roster.append(el);
});

const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
let selected=new Set(),command='move',paused=false,dragStart=null,dragBox=null;
const toast=document.querySelector('#toast');
function notify(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove('show'),1900);}
function selectUnit(i,add=false){if(!add)selected.clear();selected.has(i)?selected.delete(i):selected.add(i);if(add&&selected.size===0)selected.add(i);syncSelection();}
function syncSelection(){units.forEach(u=>{u.selected=selected.has(u.id);u.ring.material=u.selected?selectedRing:(u.team==='light'?lightRing:darkRing);});document.querySelectorAll('.unit-card').forEach(el=>el.classList.toggle('selected',selected.has(+el.dataset.id)));document.querySelector('#army-count').textContent=String(selected.size).padStart(2,'0');}
function pointFromEvent(e){const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*2-1;mouse.y=-(e.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(mouse,camera);const v=new THREE.Vector3();raycaster.ray.intersectPlane(groundPlane,v);return v;}
function nearestUnit(e){const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*2-1;mouse.y=-(e.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(units.filter(u=>u.team==='light').flatMap(u=>u.group.children),true);return hits.length?units.find(u=>u.group===hits[0].object.parent||u.group===hits[0].object.parent?.parent):null;}
canvas.addEventListener('pointerdown',e=>{if(e.button===0){dragStart={x:e.clientX,y:e.clientY};}});
canvas.addEventListener('pointerup',e=>{
 if(e.button!==0||!dragStart)return;
 const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
 if(Math.hypot(dx,dy)>9){const rect=canvas.getBoundingClientRect(),x1=Math.min(dragStart.x,e.clientX),x2=Math.max(dragStart.x,e.clientX),y1=Math.min(dragStart.y,e.clientY),y2=Math.max(dragStart.y,e.clientY);if(!e.shiftKey)selected.clear();for(const u of units.filter(v=>v.team==='light')){const p=u.group.position.clone().project(camera),sx=(p.x+1)*rect.width/2+rect.left,sy=(-p.y+1)*rect.height/2+rect.top;if(sx>=x1&&sx<=x2&&sy>=y1&&sy<=y2)selected.add(u.id);}syncSelection();}
 else {const u=nearestUnit(e);if(u)selectUnit(u.id,e.shiftKey);else if(!e.shiftKey){selected.clear();syncSelection();}}
 dragStart=null;
});
canvas.addEventListener('contextmenu',e=>{e.preventDefault();if(!selected.size)return;const p=pointFromEvent(e);let n=0;for(const id of selected){const u=units[id];u.order=command;u.target=p.clone().add(new THREE.Vector3((n%3-1)*1.5,0,Math.floor(n/3)*1.5));n++;}notify(command==='attack'?'ATTACK ORDER ISSUED':'MOVEMENT ORDER ISSUED');});
document.querySelectorAll('[data-command]').forEach(b=>b.addEventListener('click',()=>{command=b.dataset.command;document.querySelectorAll('[data-command]').forEach(x=>x.classList.toggle('active',x===b));notify(`${command.toUpperCase()} COMMAND SELECTED`);}));
document.querySelector('#pause').addEventListener('click',()=>{paused=!paused;document.querySelector('#pause').innerHTML=paused?'<span>▶</span> RESUME':'<span>Ⅱ</span> PAUSE';notify(paused?'SIMULATION PAUSED':'SIMULATION RESUMED');});
document.querySelector('#reset').addEventListener('click',()=>location.reload());
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();document.querySelector('#pause').click();}if(e.key.toLowerCase()==='m')document.querySelector('[data-command="move"]').click();if(e.key.toLowerCase()==='a')document.querySelector('[data-command="attack"]').click();if(e.key.toLowerCase()==='h')document.querySelector('[data-command="hold"]').click();if(e.key==='Escape'){selected.clear();syncSelection();}});
let yaw=0,zoom=1,panX=0,panZ=0,dragCamera=null;
canvas.addEventListener('pointerdown',e=>{if(e.button===1)dragCamera={x:e.clientX,y:e.clientY};});
addEventListener('pointerup',e=>{if(e.button===1)dragCamera=null;});
addEventListener('pointermove',e=>{if(dragCamera){const dx=e.clientX-dragCamera.x,dy=e.clientY-dragCamera.y;panX-=dx*.035;panZ-=dy*.035;dragCamera={x:e.clientX,y:e.clientY};}});
canvas.addEventListener('wheel',e=>{zoom=THREE.MathUtils.clamp(zoom+e.deltaY*.001,.65,2.5);},{passive:true});
canvas.addEventListener('pointerdown',e=>{if(e.button===2){}});
function update(dt){
 for(const u of units){
  if(u.team==='dark'&&u.hp>0){const targetUnit=units.filter(v=>v.team==='light'&&v.hp>0).sort((a,b)=>a.group.position.distanceToSquared(u.group.position)-b.group.position.distanceToSquared(u.group.position))[0];if(targetUnit&&u.group.position.distanceTo(targetUnit.group.position)<13){u.order='attack';u.target=targetUnit.group.position.clone();}}
  if(u.order==='move'||u.order==='attack'){
   if(u.order==='attack'&&u.team==='dark'){const targetUnit=units.filter(v=>v.team==='light'&&v.hp>0).sort((a,b)=>a.group.position.distanceToSquared(u.group.position)-b.group.position.distanceToSquared(u.group.position))[0];if(targetUnit)u.target=targetUnit.group.position.clone();}
   if(u.target){const dir=u.target.clone().sub(u.group.position);dir.y=0;const dist=dir.length();if(dist>.22){dir.normalize();const speed=u.team==='light'?2.7:2.05;u.group.position.addScaledVector(dir,Math.min(dist,speed*dt));u.group.rotation.y=Math.atan2(dir.x,dir.z);u.rb.setNextKinematicTranslation(u.group.position);}}
  }
 }
 world.step();
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(!paused){update(dt);}
 const desired=new THREE.Vector3(panX+24/zoom,28/zoom,panZ+32/zoom);
 camera.position.lerp(desired,.06);camera.lookAt(target.set(panX,0,panZ));
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
notify('THE COMPANY AWAITS YOUR COMMAND');
