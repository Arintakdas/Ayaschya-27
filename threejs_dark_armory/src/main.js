import * as THREE from 'three';
import { createFloatingMask, createArmoredWarrior, createHoodedSentinel } from './characters.js';
import './style.css';

const app = document.querySelector('#app');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050a08);
scene.fog = new THREE.FogExp2(0x07110d, 0.075);
const camera = new THREE.PerspectiveCamera(38, innerWidth/innerHeight, 0.1, 80);
camera.position.set(0, 1.75, 9.8);
camera.lookAt(0, 1.55, 0);
const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:false });
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
app.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bb7a0,0x090d0b,1.25));
const key=new THREE.SpotLight(0xd8e2d0,150,22,Math.PI/5,.65,1.4);
key.position.set(-4,7,7); key.castShadow=true; key.shadow.mapSize.set(2048,2048); scene.add(key);
const green=new THREE.PointLight(0x3e9b50,65,13,2); green.position.set(3,2,1); scene.add(green);
const rim=new THREE.DirectionalLight(0x9fb7a1,2.2); rim.position.set(2,4,-5); scene.add(rim);

const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0x07100c,roughness:.96,metalness:.05}));
floor.rotation.x=-Math.PI/2; floor.position.y=-1.02; floor.receiveShadow=true; scene.add(floor);

const left=createArmoredWarrior(); left.position.set(-2.15,-.55,-1.6); left.rotation.y=.18; left.scale.setScalar(1.02); scene.add(left);
const right=createHoodedSentinel(); right.position.set(2.15,-.55,-1.9); right.rotation.y=-.2; right.scale.setScalar(.94); scene.add(right);
const maskPivot=new THREE.Group(); maskPivot.position.set(0,1.55,1.35); scene.add(maskPivot);
const mask=createFloatingMask(); mask.scale.setScalar(1.02); maskPivot.add(mask);

// Atmospheric green motes drifting through the scene
const particleCount=360, positions=new Float32Array(particleCount*3), speeds=[];
for(let i=0;i<particleCount;i++){
  positions[i*3]=(Math.random()-.5)*13;
  positions[i*3+1]=Math.random()*7-1.2;
  positions[i*3+2]=(Math.random()-.5)*8-1;
  speeds.push(.12+Math.random()*.35);
}
const particleGeo=new THREE.BufferGeometry(); particleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
const particles=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0x8ebc82,size:.025,transparent:true,opacity:.55,depthWrite:false})); scene.add(particles);

const pointer=new THREE.Vector2(0,0), target=new THREE.Vector2(0,0);
addEventListener('pointermove',e=>{target.x=(e.clientX/innerWidth-.5)*2; target.y=(.5-e.clientY/innerHeight)*2;});
addEventListener('pointerleave',()=>target.set(0,0));
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight);});

const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const t=clock.getElapsedTime(), dt=Math.min(clock.getDelta(),.04);
  pointer.lerp(target,.045);
  // Main mask hover and controlled, deliberate rotation
  maskPivot.position.y=1.55+Math.sin(t*1.15)*.105;
  mask.rotation.y=Math.sin(t*.38)*.12+pointer.x*.23;
  mask.rotation.x=-pointer.y*.12+Math.sin(t*.55)*.025;
  mask.rotation.z=Math.sin(t*.7)*.025;
  // The eye line tracks the pointer while keeping a natural constrained movement
  for(const eyeData of mask.userData.eyes){
    eyeData.eye.position.x=eyeData.baseX+pointer.x*.055;
    eyeData.eye.position.y=.02+pointer.y*.035;
    eyeData.pupil.position.x=eyeData.baseX+pointer.x*.075;
    eyeData.pupil.position.y=.02+pointer.y*.045;
  }
  left.position.y=-.55+Math.sin(t*.9)*.025;
  right.position.y=-.55+Math.sin(t*.82+1.4)*.03;
  left.rotation.z=Math.sin(t*.7)*.012;
  right.rotation.z=Math.sin(t*.6+1)*.014;
  left.children[left.children.length-1].rotation.z=Math.sin(t*.8)*.035;
  right.children[right.children.length-1].rotation.z=Math.sin(t*.75+1)*.04;
  camera.position.x=pointer.x*.16;
  camera.position.y=1.75+pointer.y*.08;
  camera.lookAt(pointer.x*.12,1.55+pointer.y*.04,0);
  const p=particleGeo.attributes.position;
  for(let i=0;i<particleCount;i++){
    let y=p.array[i*3+1]+speeds[i]*dt;
    if(y>5.8)y=-1.2;
    p.array[i*3+1]=y;
    p.array[i*3]+=Math.sin(t*.3+i)*.0007;
  }
  p.needsUpdate=true;
  renderer.render(scene,camera);
}
setTimeout(()=>document.querySelector('#loading')?.classList.add('hidden'),700);
animate();
