import * as THREE from 'three';

const MAT = {
  steel: new THREE.MeshStandardMaterial({ color:0x59615e, metalness:.88, roughness:.27 }),
  darkSteel: new THREE.MeshStandardMaterial({ color:0x202927, metalness:.82, roughness:.34 }),
  black: new THREE.MeshStandardMaterial({ color:0x090e0d, metalness:.35, roughness:.72 }),
  cloth: new THREE.MeshStandardMaterial({ color:0x101b17, metalness:.12, roughness:.94, side:THREE.DoubleSide }),
  trim: new THREE.MeshStandardMaterial({ color:0x9a8350, metalness:.78, roughness:.3 }),
  eye: new THREE.MeshStandardMaterial({ color:0x79d66b, emissive:0x3eaa38, emissiveIntensity:2.5, roughness:.18 }),
  leather: new THREE.MeshStandardMaterial({ color:0x30291e, metalness:.2, roughness:.8 })
};
const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
function mesh(geo, mat, parent, pos=[0,0,0], scale=[1,1,1]) {
  const m = new THREE.Mesh(geo,mat); m.position.set(...pos); m.scale.set(...scale); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function box(parent, mat, pos, scale, bevel=.08) {
  const g = new THREE.BoxGeometry(...scale); return mesh(g,mat,parent,pos);
}
function cylinder(parent, mat, pos, r1,r2,h, seg=24) {
  return mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat,parent,pos);
}
function makeCape(parent, width=1.2, length=2.7) {
  const shape = new THREE.Shape();
  shape.moveTo(-width/2,0); shape.quadraticCurveTo(-width*.75,-length*.45,-width*.45,-length);
  shape.quadraticCurveTo(0,-length*.82,width*.48,-length*1.02);
  shape.quadraticCurveTo(width*.7,-length*.35,width/2,0); shape.closePath();
  const geo = new THREE.ShapeGeometry(shape,24);
  const cape = mesh(geo,MAT.cloth,parent,[0,1.1,-.38]); cape.rotation.x=-.12; cape.castShadow=true;
  return cape;
}
export function createFloatingMask() {
  const root = new THREE.Group();
  // Domed helmet and face plate
  mesh(new THREE.SphereGeometry(.86,48,32,0,Math.PI*2,0,Math.PI*.58),MAT.steel,root,[0,.22,0],[1,.92,.72]);
  mesh(new THREE.SphereGeometry(.76,40,24,0,Math.PI*2,Math.PI*.47,Math.PI*.48),MAT.darkSteel,root,[0,-.18,.04],[1,.9,.76]);
  // Brow ridge and cheek guards
  box(root,MAT.darkSteel,[0,.05,.64],[1.42,.16,.18]);
  const cheekL=mesh(new THREE.ConeGeometry(.34,.85,4),MAT.steel,root,[-.55,-.42,.48]); cheekL.rotation.z=-.48; cheekL.rotation.x=-.2;
  const cheekR=mesh(new THREE.ConeGeometry(.34,.85,4),MAT.steel,root,[.55,-.42,.48]); cheekR.rotation.z=.48; cheekR.rotation.x=-.2;
  // Nose bridge and lower jaw
  mesh(new THREE.ConeGeometry(.16,.65,5),MAT.steel,root,[0,-.28,.72],[1,1,.65]);
  mesh(new THREE.BoxGeometry(1.05,.42,.22),MAT.darkSteel,root,[0,-.79,.52]);
  box(root,MAT.steel,[0,-.91,.62],[.72,.12,.12]);
  // Eye sockets, luminous eyeballs and pupils
  const eyes=[];
  for (const x of [-.31,.31]) {
    mesh(new THREE.SphereGeometry(.19,24,16),MAT.black,root,[x,.02,.69],[1.35,.8,.35]);
    const eye=mesh(new THREE.SphereGeometry(.105,24,16),MAT.eye,root,[x,.02,.755],[1.05,.78,.5]);
    const pupil=mesh(new THREE.SphereGeometry(.045,16,12),MAT.black,root,[x,.02,.80],[.7,1,.5]);
    eyes.push({eye,pupil,baseX:x});
  }
  // Rivets and engraved forehead bands
  for (const x of [-.55,-.25,.25,.55]) mesh(new THREE.SphereGeometry(.035,12,8),MAT.trim,root,[x,.69,.55]);
  const brow=mesh(new THREE.TorusGeometry(.47,.025,8,48,Math.PI),MAT.trim,root,[0,.31,.67]); brow.rotation.z=Math.PI;
  root.scale.setScalar(.92);
  root.userData.eyes=eyes;
  return root;
}
export function createArmoredWarrior() {
  const root=new THREE.Group();
  const torso=mesh(new THREE.SphereGeometry(1,32,24),MAT.darkSteel,root,[0,1.35,0],[.72,.94,.42]);
  box(root,MAT.steel,[0,1.55,.35],[1.1,.34,.16]);
  for(let i=0;i<4;i++) box(root,MAT.darkSteel,[0,1.22-i*.19,.39],[.92,.12,.11]);
  // shoulder pauldrons
  for(const x of [-.78,.78]) {
    mesh(new THREE.SphereGeometry(.48,24,18),MAT.steel,root,[x,1.92,0],[.72,.55,.7]);
    mesh(new THREE.TorusGeometry(.34,.045,8,24),MAT.trim,root,[x,1.93,.26]);
    cylinder(root,MAT.darkSteel,[x*1.25,.93,0],.2,.25,.85);
    mesh(new THREE.SphereGeometry(.25,20,16),MAT.steel,root,[x*1.25,.45,.03],[.8,1,.8]);
  }
  // hood/head
  mesh(new THREE.SphereGeometry(.47,32,24),MAT.black,root,[0,2.42,0],[.9,1.15,.8]);
  const hood=mesh(new THREE.SphereGeometry(.64,32,24,0,Math.PI*2,0,Math.PI*.7),MAT.cloth,root,[0,2.45,-.06],[1.12,1.25,1]);
  hood.rotation.x=-.18;
  mesh(new THREE.SphereGeometry(.28,24,18),MAT.black,root,[0,2.35,.48],[.9,1,.35]);
  // arms, bracers, legs
  for(const x of [-.52,.52]) {
    cylinder(root,MAT.leather,[x,1.05,0],.19,.15,.72);
    cylinder(root,MAT.steel,[x,.72,.04],.2,.16,.46);
    cylinder(root,MAT.black,[x*.62,-.05,0],.23,.28,.9);
    box(root,MAT.steel,[x*.62,-.35,.12],[.32,.45,.18]);
  }
  box(root,MAT.trim,[0,.55,.42],[.9,.12,.12]);
  makeCape(root,2.1,3.1);
  return root;
}
export function createHoodedSentinel() {
  const root=new THREE.Group();
  // More slender, layered silhouette
  mesh(new THREE.SphereGeometry(.58,32,24),MAT.cloth,root,[0,2.3,0],[1,1.35,.9]);
  mesh(new THREE.SphereGeometry(.38,24,18),MAT.black,root,[0,2.23,.42],[.85,1,.4]);
  mesh(new THREE.SphereGeometry(.72,32,24,0,Math.PI*2,0,Math.PI*.65),MAT.cloth,root,[0,2.48,-.05],[1.15,1.25,1]);
  mesh(new THREE.SphereGeometry(.8,32,20),MAT.darkSteel,root,[0,1.35,0],[.7,.92,.42]);
  for(let i=0;i<5;i++) box(root,i%2?MAT.darkSteel:MAT.steel,[0,1.62-i*.2,.37],[1.02-i*.06,.12,.13]);
  for(const x of [-.72,.72]) {
    mesh(new THREE.SphereGeometry(.42,24,18),MAT.steel,root,[x,1.85,0],[.75,.55,.75]);
    cylinder(root,MAT.darkSteel,[x*1.1,1.1,0],.17,.22,.75);
    box(root,MAT.steel,[x*1.1,.85,.13],[.24,.5,.18]);
    cylinder(root,MAT.black,[x*.55,-.05,0],.2,.25,.9);
  }
  makeCape(root,2.3,3.35);
  return root;
}
