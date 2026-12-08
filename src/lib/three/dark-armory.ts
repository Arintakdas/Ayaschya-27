import * as THREE from 'three';

export interface EyeTrackData {
  eye: THREE.Mesh;
  pupil: THREE.Mesh;
  baseX: number;
}

function createMaterials() {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0x59615e, metalness: 0.88, roughness: 0.27 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x202927, metalness: 0.82, roughness: 0.34 }),
    black: new THREE.MeshStandardMaterial({ color: 0x090e0d, metalness: 0.35, roughness: 0.72 }),
    cloth: new THREE.MeshStandardMaterial({
      color: 0x101b17,
      metalness: 0.12,
      roughness: 0.94,
      side: THREE.DoubleSide,
    }),
    trim: new THREE.MeshStandardMaterial({ color: 0x9a8350, metalness: 0.78, roughness: 0.3 }),
    eye: new THREE.MeshStandardMaterial({
      color: 0x79d66b,
      emissive: 0x3eaa38,
      emissiveIntensity: 2.5,
      roughness: 0.18,
    }),
    leather: new THREE.MeshStandardMaterial({ color: 0x30291e, metalness: 0.2, roughness: 0.8 }),
  };
}

type MatSet = ReturnType<typeof createMaterials>;

function addMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  parent: THREE.Object3D,
  pos: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1]
) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addBox(
  parent: THREE.Object3D,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number]
) {
  return addMesh(new THREE.BoxGeometry(...scale), mat, parent, pos);
}

function addCylinder(
  parent: THREE.Object3D,
  mat: THREE.Material,
  pos: [number, number, number],
  r1: number,
  r2: number,
  h: number,
  seg = 24
) {
  return addMesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, parent, pos);
}

function makeCape(parent: THREE.Object3D, mat: THREE.Material, width = 1.2, length = 2.7) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.quadraticCurveTo(-width * 0.75, -length * 0.45, -width * 0.45, -length);
  shape.quadraticCurveTo(0, -length * 0.82, width * 0.48, -length * 1.02);
  shape.quadraticCurveTo(width * 0.7, -length * 0.35, width / 2, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 24);
  const cape = addMesh(geo, mat, parent, [0, 1.1, -0.38]);
  cape.rotation.x = -0.12;
  cape.castShadow = true;
  return cape;
}

export function createFloatingMask(MAT: MatSet) {
  const root = new THREE.Group();
  addMesh(
    new THREE.SphereGeometry(0.86, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.58),
    MAT.steel,
    root,
    [0, 0.22, 0],
    [1, 0.92, 0.72]
  );
  addMesh(
    new THREE.SphereGeometry(0.76, 40, 24, 0, Math.PI * 2, Math.PI * 0.47, Math.PI * 0.48),
    MAT.darkSteel,
    root,
    [0, -0.18, 0.04],
    [1, 0.9, 0.76]
  );
  addBox(root, MAT.darkSteel, [0, 0.05, 0.64], [1.42, 0.16, 0.18]);
  const cheekL = addMesh(new THREE.ConeGeometry(0.34, 0.85, 4), MAT.steel, root, [-0.55, -0.42, 0.48]);
  cheekL.rotation.z = -0.48;
  cheekL.rotation.x = -0.2;
  const cheekR = addMesh(new THREE.ConeGeometry(0.34, 0.85, 4), MAT.steel, root, [0.55, -0.42, 0.48]);
  cheekR.rotation.z = 0.48;
  cheekR.rotation.x = -0.2;

  addMesh(new THREE.ConeGeometry(0.16, 0.65, 5), MAT.steel, root, [0, -0.28, 0.72], [1, 1, 0.65]);
  addMesh(new THREE.BoxGeometry(1.05, 0.42, 0.22), MAT.darkSteel, root, [0, -0.79, 0.52]);
  addBox(root, MAT.steel, [0, -0.91, 0.62], [0.72, 0.12, 0.12]);

  const eyes: EyeTrackData[] = [];
  for (const x of [-0.31, 0.31]) {
    addMesh(new THREE.SphereGeometry(0.19, 24, 16), MAT.black, root, [x, 0.02, 0.69], [1.35, 0.8, 0.35]);
    const eye = addMesh(
      new THREE.SphereGeometry(0.105, 24, 16),
      MAT.eye,
      root,
      [x, 0.02, 0.755],
      [1.05, 0.78, 0.5]
    );
    const pupil = addMesh(
      new THREE.SphereGeometry(0.045, 16, 12),
      MAT.black,
      root,
      [x, 0.02, 0.8],
      [0.7, 1, 0.5]
    );
    eyes.push({ eye, pupil, baseX: x });
  }

  for (const x of [-0.55, -0.25, 0.25, 0.55]) {
    addMesh(new THREE.SphereGeometry(0.035, 12, 8), MAT.trim, root, [x, 0.69, 0.55]);
  }
  const brow = addMesh(new THREE.TorusGeometry(0.47, 0.025, 8, 48, Math.PI), MAT.trim, root, [0, 0.31, 0.67]);
  brow.rotation.z = Math.PI;
  root.scale.setScalar(0.92);
  return { root, eyes };
}

export function createArmoredWarrior(MAT: MatSet) {
  const root = new THREE.Group();
  addMesh(new THREE.SphereGeometry(1, 32, 24), MAT.darkSteel, root, [0, 1.35, 0], [0.72, 0.94, 0.42]);
  addBox(root, MAT.steel, [0, 1.55, 0.35], [1.1, 0.34, 0.16]);
  for (let i = 0; i < 4; i++) {
    addBox(root, MAT.darkSteel, [0, 1.22 - i * 0.19, 0.39], [0.92, 0.12, 0.11]);
  }
  for (const x of [-0.78, 0.78]) {
    addMesh(new THREE.SphereGeometry(0.48, 24, 18), MAT.steel, root, [x, 1.92, 0], [0.72, 0.55, 0.7]);
    addMesh(new THREE.TorusGeometry(0.34, 0.045, 8, 24), MAT.trim, root, [x, 1.93, 0.26]);
    addCylinder(root, MAT.darkSteel, [x * 1.25, 0.93, 0], 0.2, 0.25, 0.85);
    addMesh(new THREE.SphereGeometry(0.25, 20, 16), MAT.steel, root, [x * 1.25, 0.45, 0.03], [0.8, 1, 0.8]);
  }
  addMesh(new THREE.SphereGeometry(0.47, 32, 24), MAT.black, root, [0, 2.42, 0], [0.9, 1.15, 0.8]);
  const hood = addMesh(
    new THREE.SphereGeometry(0.64, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.7),
    MAT.cloth,
    root,
    [0, 2.45, -0.06],
    [1.12, 1.25, 1]
  );
  hood.rotation.x = -0.18;
  addMesh(new THREE.SphereGeometry(0.28, 24, 18), MAT.black, root, [0, 2.35, 0.48], [0.9, 1, 0.35]);

  for (const x of [-0.52, 0.52]) {
    addCylinder(root, MAT.leather, [x, 1.05, 0], 0.19, 0.15, 0.72);
    addCylinder(root, MAT.steel, [x, 0.72, 0.04], 0.2, 0.16, 0.46);
    addCylinder(root, MAT.black, [x * 0.62, -0.05, 0], 0.23, 0.28, 0.9);
    addBox(root, MAT.steel, [x * 0.62, -0.35, 0.12], [0.32, 0.45, 0.18]);
  }
  addBox(root, MAT.trim, [0, 0.55, 0.42], [0.9, 0.12, 0.12]);
  const cape = makeCape(root, MAT.cloth, 2.1, 3.1);
  return { root, cape };
}

export function createHoodedSentinel(MAT: MatSet) {
  const root = new THREE.Group();
  addMesh(new THREE.SphereGeometry(0.58, 32, 24), MAT.cloth, root, [0, 2.3, 0], [1, 1.35, 0.9]);
  addMesh(new THREE.SphereGeometry(0.38, 24, 18), MAT.black, root, [0, 2.23, 0.42], [0.85, 1, 0.4]);
  addMesh(
    new THREE.SphereGeometry(0.72, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.65),
    MAT.cloth,
    root,
    [0, 2.48, -0.05],
    [1.15, 1.25, 1]
  );
  addMesh(new THREE.SphereGeometry(0.8, 32, 20), MAT.darkSteel, root, [0, 1.35, 0], [0.7, 0.92, 0.42]);
  for (let i = 0; i < 5; i++) {
    addBox(
      root,
      i % 2 ? MAT.darkSteel : MAT.steel,
      [0, 1.62 - i * 0.2, 0.37],
      [1.02 - i * 0.06, 0.12, 0.13]
    );
  }
  for (const x of [-0.72, 0.72]) {
    addMesh(new THREE.SphereGeometry(0.42, 24, 18), MAT.steel, root, [x, 1.85, 0], [0.75, 0.55, 0.75]);
    addCylinder(root, MAT.darkSteel, [x * 1.1, 1.1, 0], 0.17, 0.22, 0.75);
    addBox(root, MAT.steel, [x * 1.1, 0.85, 0.13], [0.24, 0.5, 0.18]);
    addCylinder(root, MAT.black, [x * 0.55, -0.05, 0], 0.2, 0.25, 0.9);
  }
  const cape = makeCape(root, MAT.cloth, 2.3, 3.35);
  return { root, cape };
}

export function createDarkArmoryMaterials() {
  return createMaterials();
}
