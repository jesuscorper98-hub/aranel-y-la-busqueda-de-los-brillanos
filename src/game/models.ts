import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export interface HumanoidRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee?: THREE.Group;
  rightKnee?: THREE.Group;
  hatTailPivot?: THREE.Group;
  swordPivot: THREE.Group;
  staffPivot?: THREE.Group;
  capePivot?: THREE.Group;
  staffCrystal?: THREE.Mesh;
  slashArc?: THREE.Mesh;
  baseEmissiveIntensity: number;
  materials: THREE.Material[];
  hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial>;
}

export interface DrevonRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailPivot: THREE.Group;
  staffPivot: THREE.Group;
  weaponArm: THREE.Group;
  orbMesh: THREE.Mesh;
  lightningGroup: THREE.Group;
  auraRing: THREE.Mesh;
  shieldDome: THREE.Mesh;
  shieldRing: THREE.Mesh;
  baseEmissiveIntensity: number;
  materials: THREE.Material[];
  hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial>;
}

export interface GoblinRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee?: THREE.Group;
  rightKnee?: THREE.Group;
  telegraphRing: THREE.Mesh;
  telegraphLine?: THREE.Mesh;
  shieldMesh?: THREE.Group;
  baseEmissiveIntensity: number;
  materials: THREE.Material[];
  hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial>;
}

export interface Backdrop3DRef {
  group: THREE.Group;
  clouds: THREE.Group[];
}

/** Shared Zelda Breath-of-the-Wild smooth cel-shaded toon material helper */
function makeToonMat(
  textures: ProceduralTextures,
  opts: {
    color: number;
    map?: THREE.Texture;
    emissive?: number;
    emissiveIntensity?: number;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
    alphaTest?: number;
    fog?: boolean;
  }
): THREE.MeshToonMaterial {
  const params: THREE.MeshToonMaterialParameters = {
    color: opts.color,
    gradientMap: textures.toonGradientMap,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    alphaTest: opts.alphaTest ?? 0,
    fog: opts.fog ?? true,
  };
  if (opts.map) {
    params.map = opts.map;
  }
  return new THREE.MeshToonMaterial(params);
}

/** Builds a smoothly tapered organic curved tube along a 3D spline (zero rigid cylinders!) */
function createTaperedCurveGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusStart: number,
  radiusEnd: number,
  tubularSegments = 20,
  radialSegments = 12,
  power = 1
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const V = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const t = Math.pow(u, power);
    const radius = Math.max(0.004, THREE.MathUtils.lerp(radiusStart, radiusEnd, t));

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      V.x = P.x + radius * (cos * N.x + sin * B.x);
      V.y = P.y + radius * (cos * N.y + sin * B.y);
      V.z = P.z + radius * (cos * N.z + sin * B.z);
      positions.push(V.x, V.y, V.z);
      uvs.push(v, u);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smooth sculpted organic canopy puff geometry (gentle billows, zero sharp facets) */
function createOrganicPuffGeometry(radius: number, seed: number, flattenY = 0.78): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 22, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      Math.sin(x * 2.1 + seed) * 0.09 +
      Math.cos(y * 2.4 - seed * 1.3) * 0.07 +
      Math.sin(z * 2.2 + seed * 0.8) * 0.09;
    pos.setXYZ(i, x * n, y * n * flattenY, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Soft grounded ambient-occlusion shadow disc so every 3D actor & prop sits firmly on the terrain */
export function createContactShadow(radius: number, textures: ProceduralTextures, opacity = 0.72): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.035;
  mesh.renderOrder = 1;
  return mesh;
}

/** Helper to sculpt a smooth tapered cuffed adventurer boot + articulated thigh & knee joint */
function buildArticulatedLeg(
  textures: ProceduralTextures,
  pantsColor: number,
  bootColor: number,
  cuffColor: number,
  bootHeight = 0.34
): { hip: THREE.Group; knee: THREE.Group } {
  const hip = new THREE.Group();

  const pantsMat = makeToonMat(textures, { color: pantsColor });
  const bootMat = makeToonMat(textures, { color: bootColor });
  const cuffMat = makeToonMat(textures, { color: cuffColor });
  const soleMat = makeToonMat(textures, { color: 0x261812 });

  // Upper thigh from hip (y=0) to knee (y=-0.36)
  const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 8, 16), pantsMat);
  thigh.position.y = -0.18;
  thigh.castShadow = true;
  hip.add(thigh);

  // Articulated knee pivot for natural jumping tuck, crouch bend, and springy stand-up!
  const knee = new THREE.Group();
  knee.position.set(0, -0.35, 0);
  hip.add(knee);

  const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), pantsMat);
  knee.add(kneeJoint);

  // Sculpted cuffed leather boot shaft below knee
  const bootProfile = [
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.076, bootHeight * 0.45),
    new THREE.Vector2(0.092, bootHeight * 0.85),
    new THREE.Vector2(0.104, bootHeight),
  ];
  const bootShaft = new THREE.Mesh(new THREE.LatheGeometry(bootProfile, 18), bootMat);
  bootShaft.position.y = -0.33;
  bootShaft.castShadow = true;
  knee.add(bootShaft);

  // Folded leather boot cuff
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.025, 10, 18), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = -0.33 + bootHeight;
  knee.add(cuff);

  // Rounded adventurer boot toe & sole
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 8, 14), bootMat);
  foot.rotation.x = Math.PI / 2;
  foot.position.set(0, -0.33, 0.065);
  foot.castShadow = true;
  knee.add(foot);

  const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.145, 6, 12), soleMat);
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1, 0.35, 1);
  sole.position.set(0, -0.38, 0.065);
  knee.add(sole);

  return { hip, knee };
}

/**
 * ARANEL THE ELF — True Articulated Cel-Shaded 3D Hero (Zelda Breath of the Wild style)
 * Faithful to user reference: crimson winter fur-trimmed coat, red Santa-elf hat with embroidered 'A'
 * & white pom-pom, golden layered bangs, expressive emerald eyes, pointed elf ears, warm carved wooden
 * staff with glowing orange-cyan crystal, and gold-hilted elf sword!
 */
export function createAranelRig(textures: ProceduralTextures): HumanoidRig {
  const root = new THREE.Group();
  root.add(createContactShadow(0.76, textures, 0.74));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatMat = makeToonMat(textures, { color: 0xffffff, map: textures.aranelCoatMap });
  const hatMat = makeToonMat(textures, { color: 0xc4202b });
  const furMat = makeToonMat(textures, { color: 0xf9f4ea, map: textures.furTrimMap });
  const skinMat = makeToonMat(textures, { color: 0xebb992 });
  const faceMat = makeToonMat(textures, { color: 0xffffff, map: textures.aranelFaceMap });
  const hairMat = makeToonMat(textures, { color: 0xd5ab48 });
  const leatherMat = makeToonMat(textures, { color: 0x6d4226 });
  const beltMat = makeToonMat(textures, { color: 0x51301c });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c862,
    roughness: 0.24,
    metalness: 0.84,
  });
  const greenShirtMat = makeToonMat(textures, { color: 0x2f6c36 });
  // Warm chestnut-gold carved wood so Aranel's twisted staff gleams cleanly in 3D instead of turning dark!
  const woodMat = makeToonMat(textures, {
    color: 0xb67b48,
    map: textures.barkMap,
    emissive: 0x3b2210,
    emissiveIntensity: 0.24,
  });

  const hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial> = [
    coatMat,
    hatMat,
    furMat,
    skinMat,
    faceMat,
    hairMat,
    leatherMat,
  ];

  // --- Articulated Legs with real Knee Pivots (hip pivot at y = 0.76 so soles rest flush at y = 0) ---
  const leftLegRig = buildArticulatedLeg(textures, 0x2a3c2c, 0x6c4024, 0x885434, 0.34);
  const leftLeg = leftLegRig.hip;
  const leftKnee = leftLegRig.knee;
  leftLeg.position.set(-0.145, 0.76, 0);
  const rightLegRig = buildArticulatedLeg(textures, 0x2a3c2c, 0x6c4024, 0x885434, 0.34);
  const rightLeg = rightLegRig.hip;
  const rightKnee = rightLegRig.knee;
  rightLeg.position.set(0.145, 0.76, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // --- Sculpted Flared Crimson Winter Velvet Coat (LatheGeometry, zero boxy chest!) ---
  const coatProfile = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.26, 0.78),
    new THREE.Vector2(0.23, 0.92),
    new THREE.Vector2(0.13, 0.98),
  ];
  const coatMesh = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 26), coatMat);
  coatMesh.position.y = 0.54;
  coatMesh.scale.set(1.06, 1, 0.88);
  coatMesh.castShadow = true;
  coatMesh.receiveShadow = true;
  bodyGroup.add(coatMesh);

  // Subtle green undershirt V-collar visible inside the winter coat neckline
  const collarInner = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.12, 16), greenShirtMat);
  collarInner.position.set(0, 1.48, 0.02);
  bodyGroup.add(collarInner);

  // Fluffy white fur hem, collar & vertical coat trim
  const bottomFur = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.055, 12, 28), furMat);
  bottomFur.rotation.x = Math.PI / 2;
  bottomFur.scale.set(1.06, 0.88, 1);
  bottomFur.position.y = 0.56;
  bodyGroup.add(bottomFur);

  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.062, 12, 24), furMat);
  collarFur.rotation.x = Math.PI / 2 + 0.14;
  collarFur.scale.set(1.12, 0.95, 1);
  collarFur.position.set(0, 1.46, 0.02);
  bodyGroup.add(collarFur);

  const frontTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.78, 8, 14), furMat);
  frontTrim.position.set(0, 0.98, 0.22);
  bodyGroup.add(frontTrim);

  // Leather adventurer belt, gold buckle & two hip pouches
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.036, 10, 24), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.9, 1);
  belt.position.y = 1.04;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.035), goldMat);
  buckle.position.set(0, 1.04, 0.235);
  bodyGroup.add(buckle);

  for (const sx of [-1, 1]) {
    const pouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.06, 6, 12), leatherMat);
    pouch.scale.set(1.15, 1.0, 0.72);
    pouch.position.set(sx * 0.17, 0.96, 0.19);
    pouch.rotation.z = sx * -0.14;
    bodyGroup.add(pouch);
  }

  // --- Expressive Sculpted Elf Head + Golden Bangs + Pointed Ears + Red 'A' Elf Hat ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0.01);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 14), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  // Smooth oval painted face sphere (rotated -PI/2 so painted face center u=0.5 faces +z!)
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.265, 32, 24), faceMat);
  headSphere.scale.set(0.94, 1.04, 0.96);
  headSphere.position.y = 0.23;
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Subtle sculpted 3D elf nose tip for natural depth in profile & 3/4 angles
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
  nose.scale.set(0.85, 0.78, 1.15);
  nose.position.set(0, 0.205, 0.252);
  headGroup.add(nose);

  // Sculpted pointed elf ears sweeping cleanly outward from temples
  const earCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.095, 0.025, -0.02),
    new THREE.Vector3(0.195, 0.085, -0.055),
  ]);
  const earGeo = createTaperedCurveGeometry(earCurve, 0.044, 0.008, 12, 10, 0.9);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(sx * 0.22, 0.22, -0.01);
    ear.scale.set(sx, 0.85, 0.65);
    headGroup.add(ear);
  }

  // Golden-blonde swept hair locks framing brow & back (lifted high so big emerald eyes shine clearly!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.276, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCap.position.set(0, 0.28, -0.025);
  hairCap.rotation.x = -0.4;
  headGroup.add(hairCap);

  // Layered sculpted golden bangs along temples & upper brow (clear of eyes)
  const bangSpecs: Array<[number, number, number, number, number]> = [
    [-0.18, 0.37, 0.16, 0.38, 0.46],
    [-0.08, 0.41, 0.19, 0.18, 0.16],
    [0.08, 0.41, 0.19, -0.18, -0.16],
    [0.18, 0.37, 0.16, -0.38, -0.46],
    [-0.23, 0.27, 0.05, 0.16, 0.52],
    [0.23, 0.27, 0.05, -0.16, -0.52],
    [-0.19, 0.18, -0.12, 0.2, 0.85],
    [0.19, 0.18, -0.12, -0.2, -0.85],
  ];
  for (const [bx, by, bz, rz, ry] of bangSpecs) {
    const lockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0, -0.02, 0.022),
      new THREE.Vector3(bx < 0 ? -0.04 : 0.04, -0.085, 0.008),
    ]);
    const lock = new THREE.Mesh(createTaperedCurveGeometry(lockCurve, 0.044, 0.012, 8, 8), hairMat);
    lock.position.set(bx, by, bz);
    lock.rotation.set(0, ry, rz);
    headGroup.add(lock);
  }

  // Signature Red Winter Elf Hat with fluffy white fur brim, articulated bouncing tail + pom-pom + white 'A'
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.068, 12, 28), furMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.22;
  hatBrim.position.set(0, 0.42, -0.015);
  headGroup.add(hatBrim);

  const hatTailPivot = new THREE.Group();
  hatTailPivot.position.set(0, 0.41, -0.015);
  headGroup.add(hatTailPivot);

  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.04, 0.24, -0.025),
    new THREE.Vector3(-0.18, 0.34, -0.085),
    new THREE.Vector3(-0.34, 0.18, -0.135),
    new THREE.Vector3(-0.40, 0.0, -0.125),
  ]);
  const hatMesh = new THREE.Mesh(createTaperedCurveGeometry(hatCurve, 0.255, 0.038, 22, 18, 0.85), hatMat);
  hatMesh.castShadow = true;
  hatTailPivot.add(hatMesh);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 14), furMat);
  pomPom.position.set(-0.41, -0.03, -0.125);
  hatTailPivot.add(pomPom);

  // Subtle gold trim buttons along Aranel's crimson velvet coat front
  for (let b = 0; b < 3; b++) {
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), goldMat);
    stud.position.set(0.068, 1.32 - b * 0.14, 0.225);
    bodyGroup.add(stud);
  }

  // Curved white serif 'A' emblem stitched smoothly on the front of Aranel's red hat
  const hatLetterMat = new THREE.MeshBasicMaterial({
    map: textures.aranelHatLetterMap,
    transparent: true,
    alphaTest: 0.15,
    depthWrite: false,
  });
  const letterGeo = new THREE.CylinderGeometry(0.23, 0.245, 0.19, 16, 1, true, -0.45, 0.9);
  const letterMesh = new THREE.Mesh(letterGeo, hatLetterMat);
  letterMesh.position.set(0, 0.555, 0.015);
  letterMesh.rotation.x = -0.14;
  headGroup.add(letterMesh);

  // --- Articulated Arms + Gnarled Crystal Staff (Left) & Elf Sword (Right) ---
  const buildArm = (isLeft: boolean): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(isLeft ? -0.31 : 0.31, 1.38, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 14), coatMat);
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.26, 8, 14), coatMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const wristFur = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 10, 16), furMat);
    wristFur.rotation.x = Math.PI / 2;
    wristFur.position.y = -0.32;
    arm.add(wristFur);

    const glove = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.16, 8, 14), leatherMat);
    glove.position.y = -0.44;
    arm.add(glove);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), leatherMat);
    hand.position.y = -0.54;
    arm.add(hand);

    return arm;
  };

  // Left arm holds Aranel's iconic gnarled wooden staff tall and proud beside him!
  const leftArm = buildArm(true);
  leftArm.rotation.z = 0.22;
  bodyGroup.add(leftArm);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(-0.05, -0.52, 0.08);
  staffPivot.rotation.set(0.14, 0, -0.18); // tall heroic vertical staff pose showing the glowing crystal clearly!
  leftArm.add(staffPivot);

  // Intertwined double-helix gnarled wooden staff shaft
  const shaftCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.035, -0.32, 0.025),
    new THREE.Vector3(-0.035, 0.16, -0.025),
    new THREE.Vector3(0.03, 0.62, 0.02),
    new THREE.Vector3(0, 0.96, 0),
  ]);
  const shaftCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(-0.032, -0.32, -0.022),
    new THREE.Vector3(0.032, 0.16, 0.022),
    new THREE.Vector3(-0.026, 0.62, -0.018),
    new THREE.Vector3(0, 0.96, 0),
  ]);
  staffPivot.add(new THREE.Mesh(createTaperedCurveGeometry(shaftCurveA, 0.034, 0.028, 20, 10), woodMat));
  staffPivot.add(new THREE.Mesh(createTaperedCurveGeometry(shaftCurveB, 0.028, 0.024, 20, 10), woodMat));

  // Curved wooden prongs cradling the glowing dual-tone crystal
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.94, 0),
      new THREE.Vector3(Math.cos(a) * 0.11, 1.08, Math.sin(a) * 0.11),
      new THREE.Vector3(Math.cos(a) * 0.075, 1.24, Math.sin(a) * 0.075),
    ]);
    staffPivot.add(new THREE.Mesh(createTaperedCurveGeometry(prongCurve, 0.026, 0.01, 10, 8), woodMat));
  }

  // Radiant bi-color Brillano crystal (amber-orange top + glowing cyan bottom!)
  const crystalTopMat = new THREE.MeshStandardMaterial({
    color: 0xffc648,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.65,
    roughness: 0.14,
    metalness: 0.2,
  });
  const crystalBotMat = new THREE.MeshStandardMaterial({
    color: 0x56ecff,
    emissive: 0x16b8ff,
    emissiveIntensity: 1.5,
    roughness: 0.14,
    metalness: 0.2,
  });
  const staffCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 6), crystalTopMat);
  staffCrystal.position.y = 1.23;
  staffPivot.add(staffCrystal);

  const staffCrystalBot = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.19, 6), crystalBotMat);
  staffCrystalBot.rotation.x = Math.PI;
  staffCrystalBot.position.y = 1.02;
  staffPivot.add(staffCrystalBot);

  const crystalHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  crystalHalo.position.y = 1.14;
  staffPivot.add(crystalHalo);

  // Right arm holds Aranel's radiant elf sword angled heroically outward so the full blade reads cleanly!
  const rightArm = buildArm(false);
  rightArm.rotation.z = -0.22;
  bodyGroup.add(rightArm);

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.04, -0.52, 0.08);
  swordPivot.rotation.set(Math.PI * 0.26, 0, -0.45);
  rightArm.add(swordPivot);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eff8,
    roughness: 0.22,
    metalness: 0.88,
  });
  const hiltGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.22, 10), leatherMat);
  swordPivot.add(hiltGrip);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), goldMat);
  pommel.position.y = -0.12;
  swordPivot.add(pommel);
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.055), goldMat);
  crossguard.position.y = 0.11;
  swordPivot.add(crossguard);
  const guardGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.036, 0),
    new THREE.MeshBasicMaterial({ color: 0x5ef0ff })
  );
  guardGem.position.set(0, 0.11, 0.032);
  swordPivot.add(guardGem);

  // Tapered beveled elf sword blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.042, 0);
  bladeShape.lineTo(0.042, 0);
  bladeShape.lineTo(0.03, 0.72);
  bladeShape.lineTo(0, 0.9);
  bladeShape.lineTo(-0.03, 0.72);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0.13, -0.008);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  // Luminous 3D melee slash arc rendered during active sword combos
  const slashGeo = new THREE.RingGeometry(0.65, 1.78, 28, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffe48a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.set(0, 1.05, 0.65);
  bodyGroup.add(slashArc);

  root.scale.setScalar(1.06);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    hatTailPivot,
    swordPivot,
    staffPivot,
    staffCrystal,
    slashArc,
    baseEmissiveIntensity: 0,
    materials: hitFlashMaterials,
    hitFlashMaterials,
  };
}

/**
 * NADIA — True Articulated Cel-Shaded 3D Companion
 * Faithful to user reference: tousled dark-brown layered hair bob, expressive hazel-amber eyes,
 * billowing hooded charcoal-brown adventurer cloak with bronze brooch, fitted leather tunic with
 * crossbody strap & hip pouch, wrapped leather gauntlets, tall boots, and steel broadsword!
 */
export function createNadiaRig(textures: ProceduralTextures): HumanoidRig {
  const root = new THREE.Group();
  root.add(createContactShadow(0.8, textures, 0.74));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const cloakMat = makeToonMat(textures, {
    color: 0xffffff,
    map: textures.nadiaCloakMap,
    side: THREE.DoubleSide,
  });
  const tunicMat = makeToonMat(textures, { color: 0x453b3a });
  const sleeveMat = makeToonMat(textures, { color: 0x4b4648 });
  const leatherMat = makeToonMat(textures, { color: 0x6a4128 });
  const hairMat = makeToonMat(textures, { color: 0x261d1c });
  const skinMat = makeToonMat(textures, { color: 0xe3ac86 });
  const faceMat = makeToonMat(textures, { color: 0xffffff, map: textures.nadiaFaceMap });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc29b58,
    roughness: 0.34,
    metalness: 0.75,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.24,
    metalness: 0.85,
  });

  const hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial> = [
    cloakMat,
    tunicMat,
    leatherMat,
    hairMat,
    skinMat,
    faceMat,
  ];

  // Articulated legs + tall cuffed brown leather riding boots with real knee pivots
  const leftLegRig = buildArticulatedLeg(textures, 0x353330, 0x74472b, 0x8e5b3a, 0.39);
  const leftLeg = leftLegRig.hip;
  const leftKnee = leftLegRig.knee;
  leftLeg.position.set(-0.135, 0.78, 0);
  const rightLegRig = buildArticulatedLeg(textures, 0x353330, 0x74472b, 0x8e5b3a, 0.39);
  const rightLeg = rightLegRig.hip;
  const rightKnee = rightLegRig.knee;
  rightLeg.position.set(0.135, 0.78, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // Sculpted fitted adventurer tunic & flared skirt (LatheGeometry)
  const tunicProfile = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.185, 0.46),
    new THREE.Vector2(0.225, 0.74),
    new THREE.Vector2(0.195, 0.88),
    new THREE.Vector2(0.11, 0.95),
  ];
  const tunicMesh = new THREE.Mesh(new THREE.LatheGeometry(tunicProfile, 24), tunicMat);
  tunicMesh.position.y = 0.56;
  tunicMesh.scale.set(1.0, 1, 0.84);
  tunicMesh.castShadow = true;
  bodyGroup.add(tunicMesh);

  // Leather belt, crossbody chest strap & hip pouch
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.032, 10, 22), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.02, 0.86, 1);
  belt.position.y = 1.03;
  bodyGroup.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.03), bronzeMat);
  beltBuckle.position.set(0, 1.03, 0.195);
  bodyGroup.add(beltBuckle);

  const chestStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 1.44, 0.08),
    new THREE.Vector3(0.04, 1.24, 0.205),
    new THREE.Vector3(-0.15, 1.02, 0.14),
  ]);
  bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(chestStrapCurve, 12, 0.025, 8, false), leatherMat));

  const hipPouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.065, 6, 12), leatherMat);
  hipPouch.scale.set(1.15, 1, 0.72);
  hipPouch.position.set(-0.15, 0.96, 0.165);
  bodyGroup.add(hipPouch);

  // Draped hooded cloak cowl gathered softly around shoulders + bronze circular clasp
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.078, 12, 24), cloakMat);
  cowl.rotation.x = Math.PI / 2 + 0.16;
  cowl.scale.set(1.16, 0.94, 1);
  cowl.position.set(0, 1.45, -0.02);
  bodyGroup.add(cowl);

  const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), cloakMat);
  hoodBack.scale.set(1.15, 0.72, 0.9);
  hoodBack.position.set(0, 1.44, -0.18);
  bodyGroup.add(hoodBack);

  const brooch = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.024, 16), bronzeMat);
  brooch.rotation.x = Math.PI / 2;
  brooch.position.set(0, 1.43, 0.215);
  bodyGroup.add(brooch);

  const broochGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.028, 0),
    new THREE.MeshBasicMaterial({ color: 0x62f2ff })
  );
  broochGem.position.set(0, 1.43, 0.232);
  bodyGroup.add(broochGem);

  // Organic wind-swept hooded cloak OPEN IN FRONT with graceful asymmetrical curve (matching reference!)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.45, -0.12);
  bodyGroup.add(capePivot);

  const cloakGeo = new THREE.PlaneGeometry(1.42, 1.3, 18, 12);
  const cPos = cloakGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const t = (0.65 - y) / 1.3; // 0 at shoulders, 1 at bottom hem
    const u = x / 0.71; // -1..1
    // Gentle organic S-curve taper & graceful breeze sweep to Nadia's left (+x)
    const spread = 0.32 + Math.pow(t, 0.85) * 0.78;
    const breezeShift = t * t * 0.24;
    const sx = x * spread + breezeShift;
    // Wrap softly around back of shoulders at top, billow smoothly with gentle soft cloth waves at bottom
    const wrapZ = Math.cos(u * Math.PI * 0.48) * 0.14 * (1 - t * 0.45);
    const billowZ = -t * 0.34 - t * t * 0.18 + Math.sin(u * Math.PI * 2.2 + t * 1.4) * 0.065 * t;
    // Slightly scalloped natural bottom hem
    const hemLift = t > 0.85 ? Math.sin(u * Math.PI * 2.5) * 0.04 * ((t - 0.85) / 0.15) : 0;
    cPos.setXYZ(i, sx, y - 0.63 + hemLift, billowZ - wrapZ);
  }
  cloakGeo.computeVertexNormals();
  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.castShadow = true;
  capePivot.add(cloakMesh);

  // --- Sculpted Head + Expressive Hazel-Amber Eyes + Voluminous Windswept Dark-Brown Layered Bob ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0.01);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.088, 0.14, 14), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 24), faceMat);
  headSphere.scale.set(0.92, 1.03, 0.95);
  headSphere.position.y = 0.225;
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Subtle sculpted 3D nose tip for natural anime/Pixar depth
  const nNose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), skinMat);
  nNose.scale.set(0.8, 0.75, 1.15);
  nNose.position.set(0, 0.20, 0.238);
  headGroup.add(nNose);

  // Full sculpted layered dark-espresso bob volume shell (replaces thin splayed sticks!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.278, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCrown.scale.set(1.06, 1.0, 1.08);
  hairCrown.position.set(0, 0.26, -0.045);
  hairCrown.rotation.x = -0.45;
  headGroup.add(hairCrown);

  // Lush sculpted back-of-head bob mass curving softly inward at the nape
  const hairBackBob = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 16), hairMat);
  hairBackBob.scale.set(1.12, 0.92, 0.72);
  hairBackBob.position.set(0, 0.15, -0.14);
  headGroup.add(hairBackBob);

  // Soft wide layered windswept ribbon-locks curling gently around cheeks & shoulders (not spiky sticks!)
  const nadiaLockSpecs: Array<[number, number, number, number, number]> = [
    [-0.22, 0.28, 0.06, -0.05, 0.14],
    [-0.25, 0.24, -0.04, -0.09, 0.06],
    [0.22, 0.28, 0.06, 0.05, 0.14],
    [0.25, 0.24, -0.04, 0.09, 0.06],
    [-0.18, 0.22, -0.16, -0.08, -0.04],
    [0.18, 0.22, -0.16, 0.08, -0.04],
  ];
  for (const [lx, ly, lz, flareX, curveZ] of nadiaLockSpecs) {
    const lockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0),
      new THREE.Vector3(flareX * 0.85, -0.07, curveZ * 0.4),
      new THREE.Vector3(flareX * 1.45, -0.22, curveZ * 0.15 - 0.03),
    ]);
    const lock = new THREE.Mesh(createTaperedCurveGeometry(lockCurve, 0.072, 0.022, 10, 10), hairMat);
    lock.scale.set(0.85, 1, 1.25);
    lock.position.set(lx, ly, lz);
    headGroup.add(lock);
  }
  // Swept side-parted lush fringe arching high and clear of Nadia's big hazel-amber eyes!
  const fringeLeft = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.44, 0.12),
    new THREE.Vector3(-0.15, 0.41, 0.18),
    new THREE.Vector3(-0.24, 0.28, 0.11),
  ]);
  headGroup.add(new THREE.Mesh(createTaperedCurveGeometry(fringeLeft, 0.058, 0.022, 10, 10), hairMat));
  const fringeRight = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.44, 0.13),
    new THREE.Vector3(0.11, 0.41, 0.20),
    new THREE.Vector3(0.24, 0.29, 0.12),
  ]);
  headGroup.add(new THREE.Mesh(createTaperedCurveGeometry(fringeRight, 0.064, 0.022, 12, 10), hairMat));

  // --- Articulated Arms + Wrapped Leather Bracers + Steel Broadsword ---
  const buildNadiaArm = (isLeft: boolean): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(isLeft ? -0.27 : 0.27, 1.38, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), sleeveMat);
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.22, 8, 12), sleeveMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    arm.add(upper);

    const bracer = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.2, 8, 12), leatherMat);
    bracer.position.y = -0.37;
    arm.add(bracer);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), leatherMat);
    hand.position.y = -0.5;
    arm.add(hand);

    return arm;
  };

  const leftArm = buildNadiaArm(true);
  leftArm.rotation.z = 0.18;
  const rightArm = buildNadiaArm(false);
  rightArm.rotation.z = -0.22;
  bodyGroup.add(leftArm, rightArm);

  // Nadia's steel adventurer sword angled cleanly outward across her stance (matching reference painting!)
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.02, -0.5, 0.08);
  swordPivot.rotation.set(Math.PI * 0.24, 0, 0.58);
  rightArm.add(swordPivot);

  swordPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 10), leatherMat));
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, 0.048), bronzeMat);
  guard.position.y = 0.10;
  swordPivot.add(guard);

  const nBladeShape = new THREE.Shape();
  nBladeShape.moveTo(-0.04, 0);
  nBladeShape.lineTo(0.04, 0);
  nBladeShape.lineTo(0.028, 0.66);
  nBladeShape.lineTo(0, 0.84);
  nBladeShape.lineTo(-0.028, 0.66);
  nBladeShape.closePath();
  const nBladeGeo = new THREE.ExtrudeGeometry(nBladeShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelSize: 0.007,
    bevelThickness: 0.007,
    bevelSegments: 2,
  });
  nBladeGeo.translate(0, 0.12, -0.0075);
  const nBlade = new THREE.Mesh(nBladeGeo, bladeMat);
  nBlade.castShadow = true;
  swordPivot.add(nBlade);

  root.scale.setScalar(1.06);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    swordPivot,
    capePivot,
    baseEmissiveIntensity: 0,
    materials: hitFlashMaterials,
    hitFlashMaterials,
  };
}

/**
 * DREVON THE DRAGON WARLORD — True Articulated Cel-Shaded 3D Boss
 * Faithful to user reference: crimson-plum scaled draconid snout with golden eyes, swept crimson
 * head-crest, curved obsidian horns, forged dark gunmetal & gold winged warplate with blazing
 * amber chest gem, beating veined crimson dragon wings, tattered crimson war-cape, sweeping scaly
 * tail, and crackling violet-lightning golden trident!
 */
export function createDrevonRig(textures: ProceduralTextures): DrevonRig {
  const root = new THREE.Group();
  root.add(createContactShadow(1.36, textures, 0.68));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const scaleMat = makeToonMat(textures, { color: 0xffffff, map: textures.dragonScaleMap });
  const crestMat = makeToonMat(textures, { color: 0xb5242e });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.drevonArmorMap,
    roughness: 0.34,
    metalness: 0.68,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    roughness: 0.24,
    metalness: 0.88,
  });
  const hornMat = makeToonMat(textures, { color: 0x3b353e });
  const wingMembraneMat = makeToonMat(textures, {
    color: 0xffffff,
    map: textures.dragonWingMap,
    side: THREE.DoubleSide,
  });
  const capeMat = makeToonMat(textures, { color: 0x8e1e26, side: THREE.DoubleSide });
  const chestGemMat = new THREE.MeshStandardMaterial({
    color: 0xffa624,
    emissive: 0xff5a08,
    emissiveIntensity: 1.9,
    roughness: 0.14,
    metalness: 0.2,
  });
  const lightningMat = new THREE.MeshBasicMaterial({
    color: 0xd978ff,
    transparent: true,
    opacity: 0.88,
  });

  const hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial> = [
    scaleMat,
    crestMat,
    armorMat,
    wingMembraneMat,
    capeMat,
  ];

  // --- Muscular Armored Draconid Legs & Clawed Dragon Feet ---
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.34, 1.15, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 8, 16), scaleMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    leg.add(thigh);

    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.56, 16), armorMat);
    greave.position.y = -0.72;
    greave.castShadow = true;
    leg.add(greave);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), armorMat);
    kneeCap.scale.set(1, 1.15, 0.85);
    kneeCap.position.set(0, -0.48, 0.08);
    leg.add(kneeCap);

    // 3-clawed draconid foot grounded at y = 0
    const footBase = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), scaleMat);
    footBase.scale.set(1.1, 0.55, 1.3);
    footBase.position.set(0, -1.06, 0.08);
    leg.add(footBase);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.2, 8), hornMat);
      claw.rotation.x = Math.PI * 0.44;
      claw.position.set(c * 0.09, -1.1, 0.26);
      leg.add(claw);
    }

    bodyGroup.add(leg);
  }

  // --- Sculpted Warplate Torso + Blazing Amber Chest Crystal + Winged Pauldrons ---
  const chestProfile = [
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.46, 0.72),
    new THREE.Vector2(0.54, 1.02),
    new THREE.Vector2(0.42, 1.24),
    new THREE.Vector2(0.24, 1.32),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(chestProfile, 24), armorMat);
  torso.position.y = 1.06;
  torso.scale.set(1.08, 1, 0.82);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Fiery glowing diamond crystal mounted in gold bezel on center breastplate
  const chestBezel = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), goldMat);
  chestBezel.scale.set(0.9, 1.25, 0.45);
  chestBezel.position.set(0, 1.94, 0.44);
  bodyGroup.add(chestBezel);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), chestGemMat);
  chestGem.scale.set(0.85, 1.2, 0.52);
  chestGem.position.set(0, 1.94, 0.48);
  bodyGroup.add(chestGem);

  // Layered armored war-belt, golden buckle & hip tassets
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 10, 24), makeToonMat(textures, { color: 0x56321e }));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.08, 0.86, 1);
  belt.position.y = 1.36;
  bodyGroup.add(belt);

  for (const sx of [-1, 1]) {
    // Winged layered steel & gold pauldrons
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      armorMat
    );
    pauldron.position.set(sx * 0.64, 2.24, 0);
    pauldron.rotation.z = sx * -0.46;
    pauldron.castShadow = true;
    bodyGroup.add(pauldron);

    const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 8, 18), goldMat);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = sx * 0.46;
    pauldronTrim.position.set(sx * 0.64, 2.15, 0);
    bodyGroup.add(pauldronTrim);

    // Armored hip tasset plates
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.08), armorMat);
    tasset.position.set(sx * 0.34, 1.12, 0.24);
    tasset.rotation.set(-0.18, sx * 0.24, sx * -0.14);
    bodyGroup.add(tasset);
  }

  // Tattered crimson war-cape flowing behind Drevon
  const capeGeo = new THREE.PlaneGeometry(1.48, 1.78, 10, 8);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const t = (0.89 - y) / 1.78;
    cp.setXYZ(i, x * (0.62 + t * 0.65), y, -0.18 * t + Math.sin(x * 4.2) * 0.07 * t);
  }
  capeGeo.computeVertexNormals();
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 1.44, -0.36);
  cape.rotation.x = 0.14;
  bodyGroup.add(cape);

  // --- Sculpted Sweeping Scaly Dragon Tail ---
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.12, -0.34);
  bodyGroup.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, -0.34, -0.62),
    new THREE.Vector3(0.76, -0.58, -1.05),
    new THREE.Vector3(1.22, -0.42, -1.22),
  ]);
  const tailMesh = new THREE.Mesh(createTaperedCurveGeometry(tailCurve, 0.24, 0.04, 20, 12, 0.85), scaleMat);
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  for (let s = 1; s <= 6; s++) {
    const pt = tailCurve.getPointAt(s / 7);
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 6), crestMat);
    ridge.position.set(pt.x, pt.y + 0.12, pt.z);
    ridge.rotation.x = -0.5;
    tailPivot.add(ridge);
  }

  // --- Sculpted Fierce Horned Dragon Head (`headGroup`) — slightly larger & fiercer like reference! ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.40, 0.10);
  headGroup.scale.setScalar(1.16);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.34, 16), scaleMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  // Cranium + tapered reptilian dragon snout + lower jaw + gleaming white dragon fangs
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), scaleMat);
  skull.scale.set(0.96, 0.94, 1.15);
  skull.position.set(0, 0.34, 0.06);
  skull.castShadow = true;
  headGroup.add(skull);

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.34, 10, 18), scaleMat);
  snout.rotation.x = Math.PI / 2 + 0.08;
  snout.scale.set(1.06, 1, 0.78);
  snout.position.set(0, 0.28, 0.38);
  headGroup.add(snout);

  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.148, 0.25, 8, 14), scaleMat);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(0.95, 1, 0.62);
  lowerJaw.position.set(0, 0.155, 0.34);
  headGroup.add(lowerJaw);

  const fangMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  for (const sx of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 6), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.13, 0.195, 0.44);
    headGroup.add(fang);
  }

  // Fierce glowing golden-amber dragon eyes + sculpted brow ridges
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc82e });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x160a08 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 12), eyeGlowMat);
    eye.scale.set(0.88, 0.76, 0.88);
    eye.position.set(sx * 0.21, 0.38, 0.31);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), pupilMat);
    pupil.scale.set(0.42, 1.0, 0.65);
    pupil.position.set(sx * 0.228, 0.38, 0.375);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 10), scaleMat);
    brow.rotation.set(0.25, sx * 0.35, sx * -0.45);
    brow.position.set(sx * 0.21, 0.47, 0.30);
    headGroup.add(brow);

    // Curved dark obsidian dragon horns sweeping proudly upward & back
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.17, 0.56, 0.04),
      new THREE.Vector3(sx * 0.33, 0.85, -0.16),
      new THREE.Vector3(sx * 0.44, 1.06, -0.42),
    ]);
    headGroup.add(new THREE.Mesh(createTaperedCurveGeometry(hornCurve, 0.095, 0.015, 16, 10), hornMat));

    // Swept crimson cheek & ear frills (2 layered spikes per side)
    for (let f = 0; f < 2; f++) {
      const frill = new THREE.Mesh(new THREE.ConeGeometry(0.072 - f * 0.012, 0.38 - f * 0.06, 8), crestMat);
      frill.rotation.set(-0.95 - f * 0.2, 0, sx * (-0.52 - f * 0.18));
      frill.position.set(sx * 0.34, 0.38 - f * 0.12, -0.12 - f * 0.05);
      headGroup.add(frill);
    }
  }

  // Swept fiery crimson crown crest spikes along top of Drevon's head
  for (let c = 0; c < 5; c++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.082 - c * 0.008, 0.38 - c * 0.03, 8), crestMat);
    spike.position.set(0, 0.66 - c * 0.065, 0.05 - c * 0.13);
    spike.rotation.x = -0.65 - c * 0.14;
    headGroup.add(spike);
  }

  // --- Articulated Sweeping Crimson Dragon Wings (`leftWing`, `rightWing`) ---
  const buildDragonWing = (isLeft: boolean): THREE.Group => {
    const sx = isLeft ? -1 : 1;
    const wing = new THREE.Group();
    wing.position.set(sx * 0.36, 2.08, -0.26);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sx * 0.72, 0.68, -0.12),
      new THREE.Vector3(sx * 1.42, 0.86, -0.05),
      new THREE.Vector3(sx * 1.98, 0.22, 0.08),
    ]);
    wing.add(new THREE.Mesh(createTaperedCurveGeometry(armCurve, 0.088, 0.025, 16, 10), scaleMat));

    // Wing top bone claw
    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 8), hornMat);
    thumbClaw.position.set(sx * 1.36, 0.96, -0.04);
    thumbClaw.rotation.z = sx * -0.25;
    wing.add(thumbClaw);

    // Sculpted scalloped bat-dragon membrane wing shape
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(sx * 0.72, 0.72, sx * 1.42, 0.84);
    wingShape.quadraticCurveTo(sx * 1.85, 0.56, sx * 2.02, -0.05);
    wingShape.quadraticCurveTo(sx * 1.56, -0.45, sx * 1.32, -0.88);
    wingShape.quadraticCurveTo(sx * 0.92, -0.58, sx * 0.64, -0.96);
    wingShape.quadraticCurveTo(sx * 0.34, -0.62, 0, -0.82);
    wingShape.closePath();

    const wingGeo = new THREE.ShapeGeometry(wingShape, 14);
    // Gentle 3D camber curve across the membrane so wings never look flat
    const wp = wingGeo.attributes.position;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i);
      const y = wp.getY(i);
      const camber = -Math.sin(Math.min(1, Math.abs(x) / 2.0) * Math.PI) * 0.22;
      wp.setZ(i, camber - y * 0.05);
    }
    wingGeo.computeVertexNormals();
    const membrane = new THREE.Mesh(wingGeo, wingMembraneMat);
    membrane.castShadow = true;
    wing.add(membrane);

    // Sculpted dragon wing finger ribs radiating cleanly down to the scalloped tips
    const ribTargets: Array<[number, number]> = [
      [1.32, -0.84],
      [0.64, -0.92],
      [1.92, -0.08],
    ];
    for (const [rx, ry] of ribTargets) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 1.38, 0.82, -0.05),
        new THREE.Vector3(sx * ((1.38 + rx) * 0.52), (0.82 + ry) * 0.48, -0.14),
        new THREE.Vector3(sx * rx, ry, -0.02),
      ]);
      wing.add(new THREE.Mesh(createTaperedCurveGeometry(ribCurve, 0.036, 0.012, 10, 6), hornMat));
    }

    return wing;
  };

  const leftWing = buildDragonWing(true);
  const rightWing = buildDragonWing(false);
  bodyGroup.add(leftWing, rightWing);

  // --- Articulated Arms + Crackling Golden-Violet Trident (`weaponArm` / `staffPivot`) ---
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.68, 2.12, 0.04);
  leftArm.rotation.z = 0.2;
  leftArm.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 8, 14), scaleMat));
  const leftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.34, 14), armorMat);
  leftBracer.position.y = -0.34;
  leftArm.add(leftBracer);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), scaleMat);
  leftHand.position.y = -0.56;
  leftArm.add(leftHand);
  bodyGroup.add(leftArm);

  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.68, 2.12, 0.04);
  weaponArm.rotation.z = -0.18;
  bodyGroup.add(weaponArm);

  weaponArm.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 8, 14), scaleMat));
  const rightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.34, 14), armorMat);
  rightBracer.position.y = -0.34;
  weaponArm.add(rightBracer);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), scaleMat);
  rightHand.position.y = -0.56;
  weaponArm.add(rightHand);

  // Ornate Golden Trident crackling with animated violet arcane lightning!
  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.05, -0.54, 0.14);
  staffPivot.rotation.x = Math.PI * 0.08;
  weaponArm.add(staffPivot);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 3.1, 14), goldMat);
  shaft.position.y = 0.42;
  shaft.castShadow = true;
  staffPivot.add(shaft);

  // Center golden spearhead & curved twin outer trident prongs
  const centerBlade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.72, 6), goldMat);
  centerBlade.position.y = 2.28;
  staffPivot.add(centerBlade);

  const tridentCrown = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.1), goldMat);
  tridentCrown.position.y = 1.88;
  staffPivot.add(tridentCrown);

  for (const sx of [-1, 1]) {
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.24, 1.88, 0),
      new THREE.Vector3(sx * 0.34, 2.16, 0),
      new THREE.Vector3(sx * 0.22, 2.48, 0),
    ]);
    staffPivot.add(new THREE.Mesh(createTaperedCurveGeometry(prongCurve, 0.058, 0.012, 12, 8), goldMat));
  }

  // Animated crackling violet lightning spirals around the trident!
  const lightningGroup = new THREE.Group();
  staffPivot.add(lightningGroup);
  for (let l = 0; l < 2; l++) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const ang = t * Math.PI * 5 + l * Math.PI;
      const rad = 0.12 + Math.sin(t * Math.PI) * 0.18;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.35 + t * 2.15, Math.sin(ang) * rad));
    }
    const arcGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.024, 6, false);
    lightningGroup.add(new THREE.Mesh(arcGeo, lightningMat));
  }

  const orbMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.17, 0),
    new THREE.MeshBasicMaterial({
      color: 0xe688ff,
      transparent: true,
      opacity: 0.78,
    })
  );
  orbMesh.position.y = 2.02;
  staffPivot.add(orbMesh);

  // Ground telegraph shockwave ring (visible during Drevon's slam windup)
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 2.85, 36),
    new THREE.MeshBasicMaterial({
      color: 0xc85cff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  auraRing.visible = false;
  root.add(auraRing);

  // Shimmering Arcane Invulnerability Shield Dome (active while Drevon's enemy wave stands!)
  const shieldDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 2),
    new THREE.MeshBasicMaterial({
      color: 0xb95cff,
      transparent: true,
      opacity: 0.24,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  shieldDome.position.set(0, 1.75, 0);
  shieldDome.visible = false;
  bodyGroup.add(shieldDome);

  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.22, 0.055, 10, 40),
    new THREE.MeshBasicMaterial({
      color: 0x62f2ff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.set(0, 1.75, 0);
  shieldRing.visible = false;
  bodyGroup.add(shieldRing);

  root.scale.setScalar(0.95);

  return {
    root,
    bodyGroup,
    headGroup,
    leftWing,
    rightWing,
    tailPivot,
    staffPivot,
    weaponArm,
    orbMesh,
    lightningGroup,
    auraRing,
    shieldDome,
    shieldRing,
    baseEmissiveIntensity: 0,
    materials: hitFlashMaterials,
    hitFlashMaterials,
  };
}

/**
 * DUENDECILLO (Zelda Bokoblin-style Forest Goblin) — Articulated Cel-Shaded 3D Enemy
 */
export function createGoblinRig(
  variant: 'chaser' | 'ranged' | 'brute',
  textures: ProceduralTextures,
  tacticalArchetype?: 'scout' | 'shield' | 'lancer'
): GoblinRig {
  const root = new THREE.Group();
  const isShield = tacticalArchetype === 'shield';
  const isLancer = tacticalArchetype === 'lancer';
  const scale = isShield ? 1.32 : variant === 'brute' ? 1.28 : isLancer ? 1.06 : variant === 'ranged' ? 0.94 : 1.0;
  root.scale.setScalar(scale);
  root.add(createContactShadow(isShield ? 0.78 : 0.62, textures, 0.72));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinHex = variant === 'brute' ? 0x9e5842 : variant === 'ranged' ? 0x5c689c : 0x628c46;
  const tunicHex = variant === 'brute' ? 0x4e2d24 : variant === 'ranged' ? 0x3b2a5a : 0x5d432c;

  const skinMat = makeToonMat(textures, { color: skinHex });
  const tunicMat = makeToonMat(textures, { color: tunicHex });
  const woodMat = makeToonMat(textures, { color: 0x5e3b22, map: textures.barkMap });
  const eyeMat = new THREE.MeshBasicMaterial({ color: variant === 'ranged' ? 0xd87eff : 0xffd23a });
  const hitFlashMaterials: Array<THREE.MeshToonMaterial | THREE.MeshStandardMaterial> = [skinMat, tunicMat];

  // Articulated hunched goblin legs with real knees for lively bounding sprint
  const leftLegRig = buildArticulatedLeg(textures, skinHex, 0x483122, 0x62442e, 0.24);
  const leftLeg = leftLegRig.hip;
  const leftKnee = leftLegRig.knee;
  leftLeg.scale.setScalar(0.82);
  leftLeg.position.set(-0.16, 0.60, 0);
  const rightLegRig = buildArticulatedLeg(textures, skinHex, 0x483122, 0x62442e, 0.24);
  const rightLeg = rightLegRig.hip;
  const rightKnee = rightLegRig.knee;
  rightLeg.scale.setScalar(0.82);
  rightLeg.position.set(0.16, 0.60, 0);
  bodyGroup.add(leftLeg, rightLeg);

  const beltMat = makeToonMat(textures, { color: 0x3b2416 });
  const boneMat = makeToonMat(textures, { color: 0xeae0c8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x5c6472, roughness: 0.4, metalness: 0.72 });
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xfff8e8 });

  // Sculpted hunched Bokoblin torso + ragged leather vest & stitched belt
  const torsoProfile = [
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.25, 0.44),
    new THREE.Vector2(0.16, 0.58),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 18), tunicMat);
  torso.position.set(0, 0.52, 0);
  torso.scale.set(1.12, 1.0, 0.94);
  torso.rotation.x = 0.14; // predatory forward hunch!
  torso.castShadow = true;
  bodyGroup.add(torso);

  const gBelt = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18), beltMat);
  gBelt.rotation.x = Math.PI / 2;
  gBelt.position.set(0, 0.66, 0.02);
  bodyGroup.add(gBelt);

  // Archetype-specific shoulder gear & headgear (makes Scouts, Mystics, and Brutes pop!)
  const pauldron = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    variant === 'brute' ? ironMat : boneMat
  );
  pauldron.position.set(-0.26, 1.02, 0.03);
  pauldron.rotation.z = 0.45;
  bodyGroup.add(pauldron);

  if (variant === 'brute') {
    const pauldronR = pauldron.clone();
    pauldronR.position.set(0.26, 1.02, 0.03);
    pauldronR.rotation.z = -0.45;
    bodyGroup.add(pauldronR);
  }

  // Expressive goblin head with snout, mischievous fang grin, huge swept ears & fierce glowing eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), skinMat);
  head.scale.set(1.12, 0.94, 1.02);
  head.position.set(0, 1.24, 0.08);
  head.castShadow = true;
  bodyGroup.add(head);

  // Protruding goblin snout + tiny white fangs
  const gSnout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
  gSnout.scale.set(1.25, 0.72, 1.05);
  gSnout.position.set(0, 1.18, 0.29);
  bodyGroup.add(gSnout);

  for (const sx of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 6), fangMat);
    fang.position.set(sx * 0.075, 1.16, 0.35);
    bodyGroup.add(fang);
  }

  // Archetype headgear: Iron horned helmet (Brute), Mystic hood + violet gem (Ranged), Bokoblin horn-crest (Chaser)
  if (variant === 'brute') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), ironMat);
    helm.position.set(0, 1.27, 0.08);
    bodyGroup.add(helm);
    for (const sx of [-1, 1]) {
      const hHorn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 7), boneMat);
      hHorn.position.set(sx * 0.23, 1.44, 0.08);
      hHorn.rotation.z = sx * -0.58;
      bodyGroup.add(hHorn);
    }
  } else if (variant === 'ranged') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.56, 12), tunicMat);
    hood.position.set(0, 1.56, -0.02);
    hood.rotation.x = -0.35;
    bodyGroup.add(hood);
    const hoodGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.052, 0),
      new THREE.MeshBasicMaterial({ color: 0xe688ff })
    );
    hoodGem.position.set(0, 1.42, 0.29);
    bodyGroup.add(hoodGem);
  } else {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.028, 8, 18), makeToonMat(textures, { color: 0xa6262e }));
    headband.rotation.x = Math.PI / 2 - 0.14;
    headband.position.set(0, 1.36, 0.08);
    bodyGroup.add(headband);
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.44, 0.05),
      new THREE.Vector3(0, 1.62, -0.06),
      new THREE.Vector3(0, 1.72, -0.22),
    ]);
    bodyGroup.add(new THREE.Mesh(createTaperedCurveGeometry(hornCurve, 0.065, 0.014, 10, 8), boneMat));
  }

  const earCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.16, 0.05, -0.02),
    new THREE.Vector3(0.35, 0.14, -0.08),
  ]);
  const earGeo = createTaperedCurveGeometry(earCurve, 0.064, 0.012, 10, 8);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(sx * 0.21, 1.26, 0.04);
    ear.scale.set(sx, 0.88, 0.68);
    bodyGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), eyeMat);
    eye.position.set(sx * 0.105, 1.27, 0.285);
    bodyGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), beltMat);
    pupil.position.set(sx * 0.11, 1.27, 0.33);
    bodyGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.1, 4, 8), skinMat);
    brow.rotation.z = sx * -0.45;
    brow.position.set(sx * 0.105, 1.33, 0.28);
    bodyGroup.add(brow);
  }

  // Articulated arms + spiked wooden war-club / violet rune caster staff
  const makeGoblinArm = (isLeft: boolean): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(isLeft ? -0.31 : 0.31, 1.02, 0.02);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 6, 12), skinMat);
    limb.position.y = -0.18;
    limb.castShadow = true;
    arm.add(limb);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.12, 10), beltMat);
    wrap.position.y = -0.32;
    arm.add(wrap);
    return arm;
  };
  const leftArm = makeGoblinArm(true);
  const rightArm = makeGoblinArm(false);
  bodyGroup.add(leftArm, rightArm);

  let shieldMesh: THREE.Group | undefined;
  let telegraphLine: THREE.Mesh | undefined;

  if (isShield) {
    // Heavy iron & bronze tower shield mounted on left arm for Centinela con Escudo
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.08, -0.22, 0.36);
    shieldGroup.rotation.y = 0.25;

    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x3a424e,
      roughness: 0.38,
      metalness: 0.82,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd8a846,
      roughness: 0.3,
      metalness: 0.78,
    });
    const shieldBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.02, 0.1), plateMat);
    shieldBody.castShadow = true;
    shieldGroup.add(shieldBody);

    const borderTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.13), trimMat);
    borderTop.position.y = 0.49;
    shieldGroup.add(borderTop);

    const borderBot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.13), trimMat);
    borderBot.position.y = -0.49;
    shieldGroup.add(borderBot);

    const bossEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trimMat);
    bossEmblem.scale.set(1, 1.3, 0.55);
    bossEmblem.position.set(0, 0.04, 0.06);
    shieldGroup.add(bossEmblem);

    leftArm.add(shieldGroup);
    shieldMesh = shieldGroup;

    // War mace on right arm
    const maceShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.95, 8), woodMat);
    maceShaft.position.set(0, -0.14, 0.26);
    maceShaft.rotation.x = Math.PI * 0.36;
    rightArm.add(maceShaft);
    const maceHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), plateMat);
    maceHead.position.set(0, 0.18, 0.56);
    rightArm.add(maceHead);
  } else if (isLancer) {
    // Dark runic spear + glowing violet ground telegraph line
    const spearShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.85, 8), woodMat);
    spearShaft.position.set(0, -0.12, 0.42);
    spearShaft.rotation.x = Math.PI * 0.44;
    rightArm.add(spearShaft);
    const spearTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.42, 6),
      new THREE.MeshStandardMaterial({
        color: 0xd068ff,
        emissive: 0x9e34ff,
        emissiveIntensity: 1.35,
        roughness: 0.2,
        metalness: 0.5,
      })
    );
    spearTip.rotation.x = Math.PI * 0.44;
    spearTip.position.set(0, 0.06, 1.34);
    rightArm.add(spearTip);

    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xff3b78,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    telegraphLine = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 9.6), lineMat);
    telegraphLine.rotation.x = -Math.PI / 2;
    telegraphLine.position.set(0, 0.08, 5.2);
    telegraphLine.visible = false;
    root.add(telegraphLine);
  } else if (variant === 'ranged') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.15, 8), woodMat);
    staff.position.set(0, -0.20, 0.24);
    staff.rotation.x = Math.PI * 0.35;
    rightArm.add(staff);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      new THREE.MeshBasicMaterial({ color: 0xe284ff })
    );
    orb.position.set(0, 0.22, 0.62);
    rightArm.add(orb);
  } else {
    const clubCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.38, 0.05),
      new THREE.Vector3(0, -0.16, 0.36),
      new THREE.Vector3(0, 0.06, 0.66),
    ]);
    const club = new THREE.Mesh(createTaperedCurveGeometry(clubCurve, 0.036, 0.11, 10, 8), woodMat);
    club.castShadow = true;
    rightArm.add(club);
    for (let sp = 0; sp < 3; sp++) {
      const a = (sp / 3) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 6), boneMat);
      spike.position.set(Math.cos(a) * 0.095, 0.02, 0.58 + Math.sin(a) * 0.06);
      spike.rotation.z = -Math.cos(a) * 1.1;
      rightArm.add(spike);
    }
  }

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.78, 22),
    new THREE.MeshBasicMaterial({
      color: isShield ? 0xffb236 : 0xff5a36,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.06;
  telegraphRing.visible = false;
  root.add(telegraphRing);

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    telegraphRing,
    telegraphLine,
    shieldMesh,
    baseEmissiveIntensity: 0,
    materials: hitFlashMaterials,
    hitFlashMaterials,
  };
}

/** Luminous faceted Brillano coin-crystal currency collectible with dual-tone magical glow */
export function createBrillanoMesh(colorMode: 'cyan' | 'gold' = 'cyan'): THREE.Group {
  const group = new THREE.Group();

  const cluster = new THREE.Group();
  cluster.name = 'crystalCluster';
  cluster.position.y = 0.85;
  group.add(cluster);

  const lowerMat = new THREE.MeshStandardMaterial({
    color: colorMode === 'cyan' ? 0x45e8ff : 0xffcf4a,
    emissive: colorMode === 'cyan' ? 0x10a4ff : 0xff9810,
    emissiveIntensity: 1.55,
    roughness: 0.14,
    metalness: 0.28,
  });
  const upperMat = new THREE.MeshStandardMaterial({
    color: colorMode === 'cyan' ? 0xffe47a : 0xffd257,
    emissive: colorMode === 'cyan' ? 0xffa624 : 0xff9e18,
    emissiveIntensity: 1.85,
    roughness: 0.12,
    metalness: 0.36,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf7d26a,
    roughness: 0.2,
    metalness: 0.88,
  });

  const lower = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 6), lowerMat);
  lower.rotation.x = Math.PI;
  lower.position.y = -0.17;
  cluster.add(lower);

  const upper = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 6), upperMat);
  upper.position.y = 0.21;
  cluster.add(upper);

  // Gleaming golden currency medallion ring framing the Brillano crystal
  const coinRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 24), rimMat);
  cluster.add(coinRim);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.018, 8, 24),
    new THREE.MeshBasicMaterial({
      color: colorMode === 'cyan' ? 0x7ef2ff : 0xffe07d,
      transparent: true,
      opacity: 0.52,
    })
  );
  auraRing.rotation.x = Math.PI / 2;
  cluster.add(auraRing);

  return group;
}

/**
 * TRUE 3D SCULPTED ZELDA BREATH-OF-THE-WILD ANCIENT OAK TREE:
 * Smooth twisting gnarled 3D trunk with flared mossy roots, branching limbs, and
 * lush volumetric cel-shaded 3D cloud-canopy clusters — ZERO flat 2D billboards!
 */
export function createNaturalTree(
  textures: ProceduralTextures,
  scale = 1,
  variant: 'emerald' | 'golden' = 'emerald',
  seed = 1
): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(2.55 * scale, textures, 0.55));

  const barkMat = makeToonMat(textures, { color: 0x8b6242, map: textures.barkMap });
  const deepCanopyMat = makeToonMat(textures, {
    color: variant === 'golden' ? 0xb8a03c : 0x3b7232,
    map: textures.canopyMap,
  });
  const midCanopyMat = makeToonMat(textures, {
    color: variant === 'golden' ? 0xd9bc48 : 0x5a9c3e,
    map: textures.canopyMap,
  });
  const sunlitCanopyMat = makeToonMat(textures, {
    color: variant === 'golden' ? 0xf6db68 : 0x88c44e,
    map: textures.canopyMap,
  });

  // Curved organic main trunk
  const leanX = Math.sin(seed * 1.9) * 0.28;
  const leanZ = Math.cos(seed * 2.3) * 0.28;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0),
    new THREE.Vector3(leanX * 0.4, 1.35, leanZ * 0.4),
    new THREE.Vector3(leanX, 2.85, leanZ),
    new THREE.Vector3(leanX * 0.7, 4.15, leanZ * 0.8),
  ]);
  const trunk = new THREE.Mesh(createTaperedCurveGeometry(trunkCurve, 0.58, 0.24, 14, 12, 0.78), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // 4 organic flared surface roots gripping the ground
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + seed * 0.7;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.24, 0.62, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.76, 0.16, Math.sin(a) * 0.76),
      new THREE.Vector3(Math.cos(a) * 1.25, -0.08, Math.sin(a) * 1.25),
    ]);
    group.add(new THREE.Mesh(createTaperedCurveGeometry(rootCurve, 0.22, 0.055, 8, 8), barkMat));
  }

  // 4 twisting 3D boughs reaching outward into the volumetric foliage crown
  const boughTips: THREE.Vector3[] = [new THREE.Vector3(leanX * 0.7, 4.75, leanZ * 0.8)];
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + seed * 1.1;
    const tip = new THREE.Vector3(
      leanX + Math.cos(a) * (1.75 + (b % 2) * 0.45),
      4.1 + (b % 2) * 0.55,
      leanZ + Math.sin(a) * (1.75 + (b % 2) * 0.45)
    );
    boughTips.push(tip);

    const boughCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(leanX * 0.75, 2.75 + (b % 2) * 0.35, leanZ * 0.75),
      new THREE.Vector3(leanX + Math.cos(a) * 0.95, 3.6 + (b % 2) * 0.3, leanZ + Math.sin(a) * 0.95),
      tip,
    ]);
    const bough = new THREE.Mesh(createTaperedCurveGeometry(boughCurve, 0.2, 0.08, 10, 8), barkMat);
    bough.castShadow = true;
    group.add(bough);
  }

  // Volumetric cel-shaded 3D BotW canopy cloud clusters (darker underside, emerald mid, sunlit crown!)
  boughTips.forEach((tip, idx) => {
    const rad = idx === 0 ? 1.92 : 1.38 + (idx % 2) * 0.28;
    const mat = idx === 0 ? sunlitCanopyMat : idx % 2 === 0 ? midCanopyMat : deepCanopyMat;
    const puff = new THREE.Mesh(createOrganicPuffGeometry(rad, seed * 7 + idx * 3, 0.72), mat);
    puff.position.copy(tip).add(new THREE.Vector3(0, idx === 0 ? 0.55 : 0.2, 0));
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);

    // Sunlit upper highlight foliage mound on each main bough
    const crownCap = new THREE.Mesh(createOrganicPuffGeometry(rad * 0.72, seed * 11 + idx, 0.65), sunlitCanopyMat);
    crownCap.position.copy(tip).add(new THREE.Vector3(0.18, idx === 0 ? 1.2 : 0.78, 0.12));
    group.add(crownCap);
  });

  group.scale.setScalar(scale);
  return group;
}

/** Lush 3D painterly fern/wildflower cluster with sculpted botanical leaves */
export function createLushFoliagePatch(
  textures: ProceduralTextures,
  variant: 'sanctuary' | 'alba' = 'sanctuary',
  scale = 1,
  seed = 1
): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(0.84, textures, 0.45));

  const leafMat = makeToonMat(textures, {
    map: textures.foliageCardMap,
    color: variant === 'sanctuary' ? 0x629b44 : 0x9ab84e,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
  });

  const planeGeo = new THREE.PlaneGeometry(1.38, 1.02);
  planeGeo.translate(0, 0.38, 0);
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(planeGeo, leafMat);
    card.rotation.y = (i / 4) * Math.PI + seed * 0.9;
    card.rotation.x = 0.16;
    group.add(card);
  }

  const blossomMat = new THREE.MeshBasicMaterial({
    color: variant === 'sanctuary' ? 0x7af6ff : 0xffe885,
  });
  for (let f = 0; f < 4; f++) {
    const fa = f * 1.65 + seed;
    const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), blossomMat);
    dot.position.set(Math.cos(fa) * 0.48, 0.28 + (f % 2) * 0.16, Math.sin(fa) * 0.48);
    group.add(dot);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * ANCIENT MOSSY SANCTUARY ARCHWAY — carved vaulted stonework, mossy ivy, glowing cyan keystone & lanterns
 */
export function createAncientArchway(textures: ProceduralTextures): THREE.Group {
  const arch = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8cdb8,
    map: textures.stoneMap,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.09,
    roughness: 0.86,
  });
  const vineMat = makeToonMat(textures, { color: 0x35682a });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262426, roughness: 0.45, metalness: 0.75 });
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffcc6a });
  const cyanRuneMat = new THREE.MeshBasicMaterial({ color: 0x62f4ff });

  const pillarSpan = 3.75;
  const pillarH = 4.35;

  for (const sx of [-1, 1]) {
    const sh = createContactShadow(1.45, textures, 0.65);
    sh.position.set(sx * pillarSpan, 0.04, 0);
    arch.add(sh);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.62, 1.6), stoneMat);
    plinth.position.set(sx * pillarSpan, 0.31, 0);
    arch.add(plinth);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, pillarH, 18), stoneMat);
    shaft.position.set(sx * pillarSpan, 0.62 + pillarH * 0.5, 0);
    shaft.castShadow = true;
    arch.add(shaft);

    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.58, 0.52, 18), stoneMat);
    capital.position.set(sx * pillarSpan, 0.62 + pillarH + 0.22, 0);
    arch.add(capital);

    // Warm wrought-iron hanging lantern
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), ironMat);
    bracket.position.set(sx * (pillarSpan - 0.68), 3.45, 0.38);
    arch.add(bracket);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), ironMat);
    chain.position.set(sx * (pillarSpan - 0.96), 3.22, 0.38);
    arch.add(chain);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 8), lanternGlowMat);
    lanternGlass.position.set(sx * (pillarSpan - 0.96), 2.88, 0.38);
    arch.add(lanternGlass);

    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), ironMat);
    lanternCap.position.set(sx * (pillarSpan - 0.96), 3.08, 0.38);
    arch.add(lanternCap);
  }

  const archTorus = new THREE.Mesh(new THREE.TorusGeometry(pillarSpan, 0.5, 14, 34, Math.PI), stoneMat);
  archTorus.position.set(0, 0.62 + pillarH + 0.22, 0);
  archTorus.castShadow = true;
  arch.add(archTorus);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), cyanRuneMat);
  keystone.scale.set(0.72, 1.35, 0.55);
  keystone.position.set(0, 0.62 + pillarH + 0.22 + pillarSpan - 0.05, 0.44);
  arch.add(keystone);

  // Sculpted 3D hanging mossy ivy vines & foliage tufts draping over archway
  const ivyLeafMat = makeToonMat(textures, {
    map: textures.foliageCardMap,
    color: 0x5c8f3e,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
  });
  const ivyCardGeo = new THREE.PlaneGeometry(0.95, 0.85);
  for (let v = 0; v < 7; v++) {
    const a = 0.24 + (v / 6) * (Math.PI - 0.48);
    const vx = Math.cos(a) * pillarSpan;
    const vy = 0.62 + pillarH + 0.22 + Math.sin(a) * pillarSpan;
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(vx, vy + 0.2, 0.44),
      new THREE.Vector3(vx + Math.sin(v * 2) * 0.18, vy - 0.4, 0.48),
      new THREE.Vector3(vx - Math.cos(v * 2) * 0.14, vy - 0.9 - (v % 3) * 0.22, 0.42),
    ]);
    arch.add(new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 8, 0.036, 5, false), vineMat));

    const leafCluster = new THREE.Mesh(ivyCardGeo, ivyLeafMat);
    leafCluster.position.set(vx, vy - 0.15, 0.52);
    leafCluster.rotation.z = (v - 3) * 0.22;
    arch.add(leafCluster);
  }

  return arch;
}

/** Central circular mossy carved Brillano Shrine pedestal */
export function createBrillanoShrine(textures: ProceduralTextures): THREE.Group {
  const shrine = new THREE.Group();
  shrine.add(createContactShadow(3.7, textures, 0.52));

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8cdb8,
    map: textures.stoneMap,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.06,
    roughness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe2b858,
    roughness: 0.28,
    metalness: 0.78,
  });

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.65, 0.28, 32), stoneMat);
  step1.position.y = 0.14;
  step1.receiveShadow = true;
  shrine.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.7, 0.28, 28), stoneMat);
  step2.position.y = 0.42;
  step2.receiveShadow = true;
  shrine.add(step2);

  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.32, 0.96, 24), stoneMat);
  altar.position.y = 1.04;
  altar.castShadow = true;
  shrine.add(altar);

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 10, 32), goldMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 1.5;
  shrine.add(goldRing);

  return shrine;
}

/** Natural sculpted mossy boulder */
export function createOrganicBoulder(textures: ProceduralTextures, scale = 1, seed = 1): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(1.1 * scale, textures, 0.56));

  const geo = new THREE.IcosahedronGeometry(1.0, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wobble =
      0.86 +
      Math.sin(x * 2.6 + seed) * 0.12 +
      Math.cos(y * 3.0 - seed) * 0.1 +
      Math.sin(z * 2.4 + seed * 1.6) * 0.12;
    pos.setXYZ(i, x * wobble * 1.24, y * wobble * 0.66, z * wobble * 1.12);
  }
  geo.computeVertexNormals();

  const mat = makeToonMat(textures, {
    color: 0x6f7f6c,
    map: textures.stoneMap,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.3 * scale;
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}

/** Standing ancient valley runestone with luminous carved cyan spiral glyphs */
export function createStandingRunestone(textures: ProceduralTextures, scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(0.92 * scale, textures, 0.58));

  const profile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.56, 0.04),
    new THREE.Vector2(0.52, 0.72),
    new THREE.Vector2(0.42, 1.56),
    new THREE.Vector2(0.24, 1.98),
    new THREE.Vector2(0.01, 2.12),
  ];
  const geo = new THREE.LatheGeometry(profile, 20);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xbac2c6,
    map: textures.runestoneMap,
    emissive: 0x4af4ff,
    emissiveMap: textures.runestoneEmissiveMap,
    emissiveIntensity: 1.55,
    roughness: 0.86,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(1.0 * scale, 1.0 * scale, 0.58 * scale);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

/**
 * TRUE 3D FAIRYTALE HIGHLAND CASTLE (inspired by Hyrule Castle & Drevon's reference fortress)
 * Multi-towered 3D keep perched prominently on a sculpted rocky highland crag with royal blue
 * conical spires and warm glowing amber windows — real 3D parallax as you orbit the camera!
 */
function createFairytaleCastle3D(textures: ProceduralTextures): THREE.Group {
  const castle = new THREE.Group();

  const wallMat = makeToonMat(textures, {
    color: 0xe8ddc6,
    map: textures.stoneMap,
    emissive: 0x3b3024,
    emissiveIntensity: 0.24,
    fog: false,
  });
  const roofMat = makeToonMat(textures, {
    color: 0x325b94,
    emissive: 0x16294a,
    emissiveIntensity: 0.25,
    fog: false,
  });
  const rockMat = makeToonMat(textures, {
    color: 0x5c6876,
    emissive: 0x1b2230,
    emissiveIntensity: 0.2,
    fog: false,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c85c,
    roughness: 0.25,
    metalness: 0.85,
    fog: false,
  });
  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffd878, fog: false });

  // Sculpted rocky highland crag supporting the castle
  const crag = new THREE.Mesh(createOrganicPuffGeometry(11.5, 41, 0.72), rockMat);
  crag.scale.set(1.45, 0.95, 1.15);
  crag.position.y = -3.4;
  castle.add(crag);

  // Outer stone curtain wall & central keep bastion
  const bastion = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 10.2, 6.6, 12), wallMat);
  bastion.position.y = 2.6;
  castle.add(bastion);

  const centralKeep = new THREE.Mesh(new THREE.BoxGeometry(7.6, 11.2, 6.4), wallMat);
  centralKeep.position.y = 8.6;
  castle.add(centralKeep);

  const addTower = (tx: number, tz: number, radius: number, height: number, roofH: number) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 1.06, height, 14), wallMat);
    tower.position.set(tx, height * 0.5 + 2.4, tz);
    castle.add(tower);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.38, roofH, 14), roofMat);
    roof.position.set(tx, height + 2.4 + roofH * 0.5, tz);
    castle.add(roof);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1.8, 6), goldMat);
    finial.position.set(tx, height + 2.4 + roofH + 0.85, tz);
    castle.add(finial);

    for (let w = 0; w < 2; w++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.55), windowGlow);
      win.position.set(tx, height * (0.58 + w * 0.24) + 2.4, tz + radius * 1.03);
      castle.add(win);
    }
  };

  addTower(0, 0, 2.75, 19.0, 8.8);
  addTower(-5.6, 1.8, 2.0, 13.5, 6.2);
  addTower(5.8, 1.4, 2.15, 14.4, 6.6);
  addTower(-3.6, -3.2, 1.8, 15.6, 6.4);
  addTower(3.8, -2.8, 1.9, 15.0, 6.2);
  addTower(-8.4, -0.4, 1.45, 10.6, 4.8);
  addTower(8.5, -0.2, 1.5, 11.2, 5.0);

  return castle;
}

/**
 * TRUE 3D ZELDA BREATH-OF-THE-WILD WORLD BACKDROP:
 * - Atmospheric golden-hour / morning sky dome with radiant glowing sun
 * - Craggy, faceted true 3D sculpted snow-capped alpine peaks (ridged multifractal crests — zero bald cones!)
 * - True 3D Fairytale Highland Castle framed cleanly off-center on a dramatic highland ridge
 * - Warm sunlit 3D volumetric Zelda clouds drifting across the sky
 */
export function createBotw3dWorldBackdrop(
  theme: 'sanctuary' | 'alba',
  textures: ProceduralTextures
): Backdrop3DRef {
  const group = new THREE.Group();

  // 1. Atmospheric Zelda Sky Dome Shader (vibrant twilight sapphire -> warm rose-gold sunset horizon)
  const skyGeo = new THREE.SphereGeometry(180, 36, 22);
  const uniforms =
    theme === 'sanctuary'
      ? {
          topColor: { value: new THREE.Color(0x183466) },
          midColor: { value: new THREE.Color(0x5286c4) },
          horizonColor: { value: new THREE.Color(0xffc478) },
          sunDir: { value: new THREE.Vector3(-0.22, 0.18, -0.95).normalize() },
        }
      : {
          topColor: { value: new THREE.Color(0x1e6ec4) },
          midColor: { value: new THREE.Color(0x76c2f4) },
          horizonColor: { value: new THREE.Color(0xffe6aa) },
          sunDir: { value: new THREE.Vector3(0.45, 0.34, -0.82).normalize() },
        };

  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.05, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.68, h));
        float sunAmt = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.86, 0.56) * pow(sunAmt, 10.0) * 0.56;
        col += vec3(1.0, 0.97, 0.84) * smoothstep(0.996, 0.9994, sunAmt) * 0.88;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. True 3D Sculpted Craggy Zelda Alpine Mountain Range (sharp ridged peaks, glacial faces & snow crests!)
  const ringSegs = 128;
  const radSegs = 18;
  const innerR = 46;
  const outerR = 148;
  const mPositions: number[] = [];
  const mColors: number[] = [];
  const mIndices: number[] = [];

  const foothillCol = new THREE.Color(theme === 'sanctuary' ? 0x3b6c3e : 0x5c9440);
  const forestCol = new THREE.Color(theme === 'sanctuary' ? 0x2f535a : 0x3f7056);
  const alpineRockCol = new THREE.Color(theme === 'sanctuary' ? 0x4f6188 : 0x627a9e);
  const sunlitRockCol = new THREE.Color(theme === 'sanctuary' ? 0xd99b6a : 0xd2b898);
  const snowCol = new THREE.Color(theme === 'sanctuary' ? 0xfff6e6 : 0xffffff);
  const tmpCol = new THREE.Color();

  for (let r = 0; r <= radSegs; r++) {
    const rt = r / radSegs;
    const radius = THREE.MathUtils.lerp(innerR, outerR, rt);
    // Sharper mountain silhouette ridge spine peaking at rt ~ 0.55
    const ridgeSpine = Math.pow(Math.max(0, 1 - Math.abs(rt - 0.54) * 2.05), 1.25);

    for (let s = 0; s <= ringSegs; s++) {
      const ang = (s / ringSegs) * Math.PI * 2;
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius;

      // Ridged multifractal alpine crags (sharp triangular peaks & jagged glacial arêtes!)
      const r1 = 1 - Math.abs(Math.sin(ang * 5.0 + 0.65));
      const r2 = 1 - Math.abs(Math.sin(ang * 11.0 - 1.1 + rt * 2.6));
      const r3 = 1 - Math.abs(Math.cos(ang * 19.0 + rt * 5.2));
      const cragNoise = Math.pow(r1, 1.7) * 18.0 + Math.pow(r2, 2.0) * 9.5 + Math.pow(r3, 2.2) * 4.2;

      // Majestic twin alpine summits framing the right horizon + secondary ridge on left
      const heroPeakRightA = Math.exp(-Math.pow(ang + 1.16, 2) * 14.0) * 27.0;
      const heroPeakRightB = Math.exp(-Math.pow(ang + 0.88, 2) * 16.0) * 19.0;
      const heroPeakFarLeft = Math.exp(-Math.pow(ang + 2.38, 2) * 9.0) * 22.0;

      const y = -2.2 + ridgeSpine * (6.5 + cragNoise + heroPeakRightA + heroPeakRightB + heroPeakFarLeft);
      mPositions.push(x, y, z);

      // Sharp altitude & ridgeline snow/rock blending
      const snowLine = 17.5 + Math.sin(ang * 13.0) * 2.2;
      if (y < 6.8) {
        tmpCol.copy(foothillCol).lerp(forestCol, Math.max(0, y / 6.8));
      } else if (y < snowLine - 2.0) {
        const rockMix = (y - 6.8) / (snowLine - 8.8);
        const sunFacing = Math.max(0, Math.sin(ang * 11.0 + 0.4));
        tmpCol.copy(forestCol).lerp(sunFacing > 0.45 ? sunlitRockCol : alpineRockCol, rockMix);
      } else if (y < snowLine + 4.0) {
        const snowMix = (y - (snowLine - 2.0)) / 6.0;
        tmpCol.copy(alpineRockCol).lerp(snowCol, snowMix * snowMix);
      } else {
        tmpCol.copy(snowCol);
      }
      mColors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  const stride = ringSegs + 1;
  for (let r = 0; r < radSegs; r++) {
    for (let s = 0; s < ringSegs; s++) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + (s + 1);
      const d = r * stride + (s + 1);
      mIndices.push(a, d, b, b, d, c);
    }
  }

  const mountainGeo = new THREE.BufferGeometry();
  mountainGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPositions, 3));
  mountainGeo.setAttribute('color', new THREE.Float32BufferAttribute(mColors, 3));
  mountainGeo.setIndex(mIndices);
  mountainGeo.computeVertexNormals();

  const mountainMat = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: textures.toonGradientMap,
    emissive: new THREE.Color(theme === 'sanctuary' ? 0x1e2840 : 0x263848),
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mountainMesh = new THREE.Mesh(mountainGeo, mountainMat);
  group.add(mountainMesh);

  // 3. True 3D Fairytale Highland Castle framed cleanly to the left of the sky title (no overlap!)
  const castle = createFairytaleCastle3D(textures);
  if (theme === 'sanctuary') {
    castle.position.set(-34, 11.5, -70);
    castle.rotation.y = 0.42;
    castle.scale.setScalar(0.88);
  } else {
    castle.position.set(28, 13.5, -70);
    castle.rotation.y = -0.42;
    castle.scale.setScalar(0.92);
  }
  group.add(castle);

  // 4. Warm Luminous 3D Volumetric Stylized Drifting Zelda Clouds (soft painted sunset clusters)
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshToonMaterial({
    color: theme === 'sanctuary' ? 0xfff2dc : 0xffffff,
    emissive: new THREE.Color(theme === 'sanctuary' ? 0xffb87a : 0xaad6ff),
    emissiveIntensity: 0.54,
    gradientMap: textures.toonGradientMap,
    fog: false,
  });

  for (let c = 0; c < 14; c++) {
    const cloud = new THREE.Group();
    const ang = (c / 14) * Math.PI * 2 + 0.45;
    const dist = 86 + (c % 3) * 18;
    cloud.position.set(Math.cos(ang) * dist, 23 + (c % 3) * 4.5, Math.sin(ang) * dist);
    cloud.rotation.y = -ang;

    const puffs = 5 + (c % 2);
    for (let p = 0; p < puffs; p++) {
      const r = 2.8 + (p === 1 || p === 2 ? 2.0 : 0.4);
      const puff = new THREE.Mesh(createOrganicPuffGeometry(r, c * 13 + p, 0.42), cloudMat);
      puff.position.set((p - (puffs - 1) * 0.5) * 3.5, (p % 2) * 0.65, (p % 3 - 1) * 0.85);
      cloud.add(puff);
    }
    group.add(cloud);
    clouds.push(cloud);
  }

  return { group, clouds };
}

export interface MerchantCampRef {
  group: THREE.Group;
  flameGroup: THREE.Group;
  beaconMesh: THREE.Mesh;
  npcGroup: THREE.Group;
}

/**
 * ACT I TRAMO 2: Campamento de Bram el Mercader (hoguera, tienda, puesto de Brillanos y NPC mercader)
 */
export function createMerchantCamp(textures: ProceduralTextures): MerchantCampRef {
  const group = new THREE.Group();
  group.add(createContactShadow(4.8, textures, 0.42));

  const woodMat = makeToonMat(textures, { color: 0x6b472b, map: textures.barkMap });
  const clothMat = makeToonMat(textures, { color: 0x2f6b56 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xebc25c, roughness: 0.3, metalness: 0.72 });
  const stoneMat = makeToonMat(textures, { color: 0x9fa8a0, map: textures.stoneMap });
  const cloakMat = makeToonMat(textures, { color: 0x26546e });
  const skinMat = makeToonMat(textures, { color: 0xefc29c });
  const beardMat = makeToonMat(textures, { color: 0xd9d2c4 });

  // 1. Timber-frame merchant awning & supply stall
  for (const [px, pz] of [
    [-2.4, -1.5],
    [2.4, -1.5],
    [-2.4, 1.3],
    [2.4, 1.3],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10), woodMat);
    post.position.set(px, 1.55, pz);
    post.castShadow = true;
    group.add(post);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.24, 3.4), clothMat);
  roof.position.set(0, 3.15, -0.1);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  group.add(roof);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 0.14), trimGoldMat);
  goldTrim.position.set(0, 2.94, 1.58);
  group.add(goldTrim);

  // Counter desk with display Brillano gems
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.95), woodMat);
  counter.position.set(0, 0.52, 0.8);
  counter.castShadow = true;
  counter.receiveShadow = true;
  group.add(counter);

  for (let i = -1; i <= 1; i++) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: i === 0 ? 0x5ef0ff : 0xffd257,
        emissive: i === 0 ? 0x16a8ff : 0xff9b1a,
        emissiveIntensity: 1.4,
        roughness: 0.18,
      })
    );
    gem.position.set(i * 0.72, 1.24, 0.8);
    group.add(gem);
  }

  // 2. Campfire stone ring + warm flickering flames
  const fireX = 3.2;
  const fireZ = 2.1;
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), stoneMat);
    rock.scale.set(1.1, 0.65, 1.0);
    rock.position.set(fireX + Math.cos(a) * 0.78, 0.14, fireZ + Math.sin(a) * 0.78);
    group.add(rock);
  }
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.1, 8), woodMat);
  log1.rotation.z = Math.PI / 2;
  log1.rotation.y = 0.4;
  log1.position.set(fireX, 0.14, fireZ);
  group.add(log1);
  const log2 = log1.clone();
  log2.rotation.y = -0.7;
  group.add(log2);

  const flameGroup = new THREE.Group();
  flameGroup.position.set(fireX, 0.25, fireZ);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.05, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8024, transparent: true, opacity: 0.86 })
  );
  outerFlame.position.y = 0.45;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.68, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe678 })
  );
  innerFlame.position.y = 0.34;
  flameGroup.add(outerFlame, innerFlame);
  group.add(flameGroup);

  const campLight = new THREE.PointLight(0xffaa44, 14, 16, 1.8);
  campLight.position.set(fireX, 1.6, fireZ);
  group.add(campLight);

  // 3. Bram el Mercader (friendly cel-shaded 3D traveler NPC behind counter)
  const npcGroup = new THREE.Group();
  npcGroup.position.set(0, 0, -0.2);
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 1.25, 16), cloakMat);
  robe.position.y = 0.68;
  robe.castShadow = true;
  npcGroup.add(robe);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), skinMat);
  head.position.y = 1.54;
  npcGroup.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 10), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.35, 0.16);
  npcGroup.add(beard);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 16), woodMat);
  hatBrim.position.y = 1.72;
  npcGroup.add(hatBrim);
  const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.46, 12), cloakMat);
  hatTop.position.set(0, 1.94, -0.04);
  hatTop.rotation.x = -0.18;
  npcGroup.add(hatTop);

  // Floating golden shop marker crystal above Bram
  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  beaconMesh.position.set(0, 2.75, 0);
  npcGroup.add(beaconMesh);
  group.add(npcGroup);

  return { group, flameGroup, beaconMesh, npcGroup };
}

/** Walkable elevated carved stone ruin platform for Act I Tramo 3 traversal */
export function createStonePlatform(
  textures: ProceduralTextures,
  width: number,
  depth: number,
  topY: number
): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd2c9b4,
    map: textures.stoneMap,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.08,
    roughness: 0.86,
  });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0x5eeeff });

  const bodyH = topY + 1.4;
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.32, bodyH, depth - 0.32), stoneMat);
  pillar.position.y = topY - bodyH * 0.5 - 0.16;
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  group.add(pillar);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, depth), stoneMat);
  cap.position.y = topY - 0.17;
  cap.castShadow = true;
  cap.receiveShadow = true;
  group.add(cap);

  const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.06, depth + 0.04), trimMat);
  runeStrip.position.y = topY - 0.36;
  group.add(runeStrip);

  return group;
}

/** Destructible wooden crate or ancient clay urn hiding Brillanos */
export function createDestructibleProp(
  textures: ProceduralTextures,
  kind: 'crate' | 'urn'
): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(0.72, textures, 0.52));

  if (kind === 'crate') {
    const woodMat = makeToonMat(textures, { color: 0x8f5e34, map: textures.barkMap });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xe6be5c, roughness: 0.35, metalness: 0.72 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), woodMat);
    box.position.y = 0.52;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 1.08), bandMat);
    band1.position.y = 0.28;
    const band2 = band1.clone();
    band2.position.y = 0.78;
    group.add(band1, band2);
  } else {
    const clayMat = makeToonMat(textures, { color: 0xa86b42, map: textures.stoneMap });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x62f2ff });
    const profile = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.32, 0.06),
      new THREE.Vector2(0.48, 0.45),
      new THREE.Vector2(0.42, 0.85),
      new THREE.Vector2(0.24, 1.04),
      new THREE.Vector2(0.32, 1.18),
    ];
    const urn = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), clayMat);
    urn.castShadow = true;
    group.add(urn);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 20), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.56;
    group.add(ring);
  }

  return group;
}

export interface CrystalSwitchRef {
  group: THREE.Group;
  crystalMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

/** Interactive Crystal Switch Pillar for Act I Tramo 3 Echo Puzzle */
export function createCrystalSwitchPillar(textures: ProceduralTextures): CrystalSwitchRef {
  const group = new THREE.Group();
  group.add(createContactShadow(0.95, textures, 0.55));

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xbcb8ac,
    map: textures.stoneMap,
    roughness: 0.85,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 1.35, 14), stoneMat);
  base.position.y = 0.675;
  base.castShadow = true;
  group.add(base);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xff9a3c,
    emissive: 0xcc5210,
    emissiveIntensity: 1.1,
    roughness: 0.16,
    metalness: 0.25,
  });
  const crystalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), crystalMat);
  crystalMesh.scale.set(0.82, 1.35, 0.82);
  crystalMesh.position.y = 2.02;
  crystalMesh.castShadow = true;
  group.add(crystalMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffb854,
    transparent: true,
    opacity: 0.72,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 8, 24), ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 1.98;
  group.add(ringMesh);

  return { group, crystalMesh, ringMesh, crystalMat, ringMat };
}

/** Tramo 3 Reward: Torn piece of Nadia's cloak glowing with cyan runic dust */
export function createNadiaClueMesh(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const cloakMat = makeToonMat(textures, { color: 0x262430, side: THREE.DoubleSide });
  const broochMat = new THREE.MeshStandardMaterial({ color: 0xe2b858, roughness: 0.28, metalness: 0.82 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x5ef0ff, transparent: true, opacity: 0.75 });

  // Carved low stone marker
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.74, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: 0xc8c0ae, map: textures.stoneMap, roughness: 0.86 })
  );
  plinth.position.y = 0.21;
  group.add(plinth);

  // Draped torn cloak cloth + Nadia's bronze-cyan brooch
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.78, 4, 4), cloakMat);
  cloth.rotation.set(-0.62, 0.35, 0.18);
  cloth.position.set(0, 0.74, 0);
  group.add(cloth);

  const brooch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 14), broochMat);
  brooch.rotation.x = Math.PI / 2;
  brooch.position.set(0, 0.92, 0.14);
  group.add(brooch);

  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 3.8, 12, 1, true), glowMat);
  beacon.position.y = 2.0;
  beacon.name = 'clueBeam';
  group.add(beacon);

  return group;
}

/** Tramo 4 Climax: Highlighted Brillano Relic unsealing the northern path */
export function createHighlightedBrillanoRelic(): THREE.Group {
  const group = new THREE.Group();
  const core = createBrillanoMesh('gold');
  core.scale.setScalar(1.85);
  group.add(core);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.048, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x62f2ff, transparent: true, opacity: 0.82 })
  );
  outerRing.position.y = 1.55;
  outerRing.name = 'relicOuterRing';
  group.add(outerRing);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.55, 5.2, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.28, depthWrite: false })
  );
  beam.position.y = 2.7;
  group.add(beam);

  return group;
}

export interface ZoneBarrierGateRef {
  group: THREE.Group;
  barrierWall: THREE.Group;
  sealCrystal: THREE.Mesh;
}

/**
 * Physical Zone Gate sealing the rocky passes between Act I's 4 Zones:
 * - Two solid carved mossy stone pylons flanking the pass
 * - Shimmering translucent runic barrier wall + floating lock crystal that shatters when unlocked
 */
export function createZoneBarrierGate(
  textures: ProceduralTextures,
  spanWidth = 14.5,
  accentHex = 0xffa838
): ZoneBarrierGateRef {
  const group = new THREE.Group();
  const stoneMat = makeToonMat(textures, { color: 0x9aa49a, map: textures.stoneMap });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  const halfSpan = spanWidth * 0.5;
  for (const side of [-1, 1]) {
    const px = side * halfSpan;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 2.1), stoneMat);
    base.position.set(px, 0.55, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 4.6, 12), stoneMat);
    pillar.position.set(px, 2.9, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), trimMat);
    cap.position.set(px, 5.65, 0);
    group.add(cap);
  }

  // Translucent energy barrier wall + runic crossbars + central lock crystal
  const barrierWall = new THREE.Group();
  const wallMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(spanWidth - 1.2, 3.8), wallMat);
  sheet.position.y = 2.0;
  barrierWall.add(sheet);

  for (const barY of [0.95, 2.05, 3.15]) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, spanWidth - 1.2, 8),
      trimMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.y = barY;
    barrierWall.add(bar);
  }

  const sealCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: accentHex,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    })
  );
  sealCrystal.position.set(0, 2.35, 0);
  barrierWall.add(sealCrystal);

  group.add(barrierWall);
  return { group, barrierWall, sealCrystal };
}

export interface InjuredExplorerRef {
  group: THREE.Group;
  beaconMesh: THREE.Mesh;
}

/** Central Camp NPC: Wounded scout seated beside lantern & pack, offering Main + Side Quests */
export function createInjuredExplorerNpc(textures: ProceduralTextures): InjuredExplorerRef {
  const group = new THREE.Group();
  group.add(createContactShadow(1.65, textures, 0.52));

  const stoneMat = makeToonMat(textures, { color: 0x8d9288, map: textures.stoneMap });
  const cloakMat = makeToonMat(textures, { color: 0x2c6454 });
  const leatherMat = makeToonMat(textures, { color: 0x6b4528, map: textures.barkMap });
  const skinMat = makeToonMat(textures, { color: 0xf2ccb0 });
  const bandageMat = makeToonMat(textures, { color: 0xf4eee0 });

  // Stone boulder the explorer rests against
  const seatRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), stoneMat);
  seatRock.scale.set(1.25, 0.75, 1.0);
  seatRock.position.set(0, 0.42, -0.48);
  seatRock.castShadow = true;
  group.add(seatRock);

  // Seated legs + wrapped bandage on right shin
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 6, 10), leatherMat);
  legL.rotation.set(Math.PI * 0.42, 0.25, 0);
  legL.position.set(-0.22, 0.22, 0.32);
  group.add(legL);

  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 6, 10), leatherMat);
  legR.rotation.set(Math.PI * 0.45, -0.22, 0);
  legR.position.set(0.22, 0.22, 0.34);
  group.add(legR);

  const bandage = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 10), bandageMat);
  bandage.rotation.x = Math.PI * 0.45;
  bandage.position.set(0.24, 0.24, 0.42);
  group.add(bandage);

  // Ranger torso + traveler hood + head
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.68, 14), cloakMat);
  torso.position.set(0, 0.62, -0.05);
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.set(0, 1.12, -0.02);
  group.add(head);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    cloakMat
  );
  hood.position.set(0, 1.15, -0.04);
  group.add(hood);

  // Explorer backpack + warm brass campfire lantern beside him
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.28), leatherMat);
  pack.position.set(0.74, 0.28, -0.18);
  pack.rotation.y = -0.35;
  pack.castShadow = true;
  group.add(pack);

  const lanternBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c462e, roughness: 0.45, metalness: 0.7 })
  );
  lanternBase.position.set(-0.74, 0.08, 0.36);
  group.add(lanternBase);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: 0xffa632,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  lanternGlass.position.set(-0.74, 0.28, 0.36);
  group.add(lanternGlass);

  // Floating emerald-gold quest beacon overhead
  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0x38e59b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );
  beaconMesh.position.set(0, 2.1, 0);
  group.add(beaconMesh);

  return { group, beaconMesh };
}

export interface DrawbridgeMechanismRef {
  group: THREE.Group;
  wheelMesh: THREE.Group;
  indicatorMat: THREE.MeshStandardMaterial;
}

/** Mechanical runic crank pedestal that lowers the Northern Drawbridge or East Quarry Walkway */
export function createDrawbridgeMechanism(textures: ProceduralTextures): DrawbridgeMechanismRef {
  const group = new THREE.Group();
  group.add(createContactShadow(1.1, textures, 0.55));

  const stoneMat = makeToonMat(textures, { color: 0x9b9f96, map: textures.stoneMap });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.42, metalness: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.15), stoneMat);
  base.position.y = 0.525;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 12), ironMat);
  housing.rotation.z = Math.PI / 2;
  housing.position.set(0, 1.32, 0);
  group.add(housing);

  const wheelMesh = new THREE.Group();
  wheelMesh.position.set(0, 1.32, 0.48);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 8, 18), ironMat);
  wheelMesh.add(rim);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.96, 8), ironMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    wheelMesh.add(spoke);
  }
  group.add(wheelMesh);

  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xff9a38,
    emissive: 0xff6218,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), indicatorMat);
  gem.position.set(0, 1.98, 0);
  group.add(gem);

  return { group, wheelMesh, indicatorMat };
}

export interface DrawbridgeDeckRef {
  hingeGroup: THREE.Group;
  deckGroup: THREE.Group;
}

/** Hinged timber-and-iron drawbridge deck extending along -Z from its hinge pivot */
export function createDrawbridgeDeck(
  textures: ProceduralTextures,
  width = 11.4,
  length = 20.5
): DrawbridgeDeckRef {
  const hingeGroup = new THREE.Group();
  const deckGroup = new THREE.Group();
  hingeGroup.add(deckGroup);

  const woodMat = makeToonMat(textures, { color: 0x7c5432, map: textures.barkMap });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x454d58, roughness: 0.45, metalness: 0.8 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x58e4ff,
    emissive: 0x26b4e8,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // Main wooden deck slab extending from z=0 to z=-length
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.52, length), woodMat);
  slab.position.set(0, -0.22, -length * 0.5);
  slab.castShadow = true;
  slab.receiveShadow = true;
  deckGroup.add(slab);

  // Heavy side iron rails + carved posts
  for (const sx of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, length), ironMat);
    beam.position.set(sx * (width * 0.5 - 0.24), 0.16, -length * 0.5);
    beam.castShadow = true;
    deckGroup.add(beam);

    for (let p = 0; p < 4; p++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.25, 0.36), ironMat);
      post.position.set(sx * (width * 0.5 - 0.24), 0.52, -2.5 - p * ((length - 5) / 3));
      deckGroup.add(post);
    }
  }

  // Cross iron straps + runic centerline strip
  const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, length - 1.5), runeMat);
  runeStrip.position.set(0, 0.06, -length * 0.5);
  deckGroup.add(runeStrip);

  return { hingeGroup, deckGroup };
}

export interface RunicTorchBrazierRef {
  group: THREE.Group;
  flameGroup: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
}

/** West Deep Grove timed puzzle: carved stone torch brazier with toggleable radiant flame */
export function createRunicTorchBrazier(textures: ProceduralTextures): RunicTorchBrazierRef {
  const group = new THREE.Group();
  group.add(createContactShadow(0.95, textures, 0.55));

  const stoneMat = makeToonMat(textures, { color: 0x869084, map: textures.stoneMap });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f464e, roughness: 0.45, metalness: 0.78 });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.35, 10), stoneMat);
  ped.position.y = 0.675;
  ped.castShadow = true;
  group.add(ped);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.38, 0.42, 12), ironMat);
  bowl.position.y = 1.52;
  bowl.castShadow = true;
  group.add(bowl);

  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b261c, emissive: 0x441608, emissiveIntensity: 0.45 })
  );
  coals.position.y = 1.66;
  group.add(coals);

  const flameGroup = new THREE.Group();
  flameGroup.position.y = 1.78;
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 1.25, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9a28, transparent: true, opacity: 0.9 })
  );
  outerFlame.position.y = 0.56;
  flameGroup.add(outerFlame);
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.85, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff08a })
  );
  innerFlame.position.y = 0.42;
  flameGroup.add(innerFlame);
  flameGroup.visible = false;
  group.add(flameGroup);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff8a30,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.94, 20), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  return { group, flameGroup, ringMat };
}

export interface RunicChestRef {
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowMesh: THREE.Mesh;
}

/** Ornate Zelda treasure chest holding a Runic Key */
export function createRunicChest(textures: ProceduralTextures): RunicChestRef {
  const group = new THREE.Group();
  group.add(createContactShadow(1.35, textures, 0.58));

  const woodMat = makeToonMat(textures, { color: 0x6f4324, map: textures.barkMap });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b444, roughness: 0.28, metalness: 0.82 });
  const cyanGemMat = new THREE.MeshStandardMaterial({
    color: 0x62f2ff,
    emissive: 0x26c6ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.88, 1.12), woodMat);
  body.position.y = 0.44;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  for (const sx of [-0.72, 0.72]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 1.18), goldMat);
    band.position.set(sx, 0.45, 0);
    group.add(band);
  }

  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.08), goldMat);
  lockPlate.position.set(0, 0.66, 0.58);
  group.add(lockPlate);

  const lockGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), cyanGemMat);
  lockGem.position.set(0, 0.66, 0.64);
  group.add(lockGem);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.88, -0.56);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.76, 12, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.56);
  lid.castShadow = true;
  lidPivot.add(lid);
  group.add(lidPivot);

  const glowMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.52, 4.2, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6ef2ff, transparent: true, opacity: 0.34, depthWrite: false })
  );
  glowMesh.position.y = 2.4;
  group.add(glowMesh);

  return { group, lidPivot, glowMesh };
}

/** Cracked quarry boulder with golden Brillano seams (destructible in East Sector) */
export function createCrackedBoulder(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(1.35, textures, 0.56));

  const rockMat = makeToonMat(textures, { color: 0x7c7468, map: textures.stoneMap });
  const veinMat = new THREE.MeshStandardMaterial({
    color: 0xffd652,
    emissive: 0xff9a1a,
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });

  const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), rockMat);
  mainRock.scale.set(1.08, 0.92, 1.0);
  mainRock.position.y = 0.88;
  mainRock.castShadow = true;
  mainRock.receiveShadow = true;
  group.add(mainRock);

  for (let i = 0; i < 3; i++) {
    const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), veinMat);
    const ang = i * 2.1 + 0.4;
    vein.scale.set(0.55, 1.45, 0.55);
    vein.position.set(Math.cos(ang) * 0.82, 0.96 + (i % 2) * 0.22, Math.sin(ang) * 0.82);
    vein.rotation.set(0.3, ang, 0.45);
    group.add(vein);
  }

  return group;
}

export interface LostRelicPedestalRef {
  group: THREE.Group;
  relicMesh: THREE.Group;
}

/** South Sunken Ruins side-quest collectible: mossy stone plinth + spinning emerald-gold relic */
export function createLostRelicPedestal(textures: ProceduralTextures): LostRelicPedestalRef {
  const group = new THREE.Group();
  group.add(createContactShadow(1.05, textures, 0.52));

  const stoneMat = makeToonMat(textures, { color: 0x7f8e7e, map: textures.stoneMap });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.76, 12), stoneMat);
  plinth.position.y = 0.38;
  plinth.castShadow = true;
  group.add(plinth);

  const relicMesh = new THREE.Group();
  relicMesh.position.y = 1.48;
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c84c,
    emissive: 0xc28014,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.82,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x4cf4b4,
    emissive: 0x18c882,
    emissiveIntensity: 1.4,
    roughness: 0.16,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 8, 18), goldMat);
  relicMesh.add(ring);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), gemMat);
  relicMesh.add(core);
  group.add(relicMesh);

  return { group, relicMesh };
}

export interface SealedRunicDoorRef {
  group: THREE.Group;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  socket1Mat: THREE.MeshStandardMaterial;
  socket2Mat: THREE.MeshStandardMaterial;
}

/** Monumental Northern Ruins Sealed Door requiring 2 Runic Keys */
export function createSealedRunicDoor(textures: ProceduralTextures): SealedRunicDoorRef {
  const group = new THREE.Group();
  const stoneMat = makeToonMat(textures, { color: 0x8c928c, map: textures.stoneMap });
  const darkStoneMat = makeToonMat(textures, { color: 0x5c646c, map: textures.stoneMap });

  // Heavy flanking temple piers + lintel
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.6, 2.8), stoneMat);
    pier.position.set(sx * 5.8, 3.8, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.2, 3.2), stoneMat);
  lintel.position.set(0, 7.8, 0);
  lintel.castShadow = true;
  group.add(lintel);

  // Twin sliding heavy stone door leaves
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(4.1, 6.6, 1.4), darkStoneMat);
  leftDoor.position.set(-2.05, 3.3, 0);
  leftDoor.castShadow = true;
  group.add(leftDoor);

  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(4.1, 6.6, 1.4), darkStoneMat);
  rightDoor.position.set(2.05, 3.3, 0);
  rightDoor.castShadow = true;
  group.add(rightDoor);

  // Two keyhole rune sockets on lintel (glow bright cyan once keys are collected)
  const socket1Mat = new THREE.MeshStandardMaterial({
    color: 0x3b4450,
    emissive: 0x101820,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  const socket2Mat = socket1Mat.clone();
  const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), socket1Mat);
  s1.position.set(-2.2, 7.8, 1.75);
  group.add(s1);
  const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), socket2Mat);
  s2.position.set(2.2, 7.8, 1.75);
  group.add(s2);

  return { group, leftDoor, rightDoor, socket1Mat, socket2Mat };
}

export interface PushableRunicBlockRef {
  group: THREE.Group;
  runeMat: THREE.MeshStandardMaterial;
}

/** North Sanctuary Trial pushable stone block (2.1m cube with bronze handles & glowing runes) */
export function createPushableRunicBlock(textures: ProceduralTextures): PushableRunicBlockRef {
  const group = new THREE.Group();
  const stoneMat = makeToonMat(textures, { color: 0x76828a, map: textures.stoneMap });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc29242, roughness: 0.35, metalness: 0.78 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xffb848,
    emissive: 0xd87a16,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), stoneMat);
  cube.position.y = 1.05;
  cube.castShadow = true;
  cube.receiveShadow = true;
  group.add(cube);

  // Bronze corner trim & top glowing runic inlay
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), bronzeMat);
  topTrim.position.y = 2.04;
  group.add(topTrim);

  const runeCore = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 1.15), runeMat);
  runeCore.position.y = 2.14;
  group.add(runeCore);

  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.18), bronzeMat);
    handle.position.set(Math.sin(ang) * 1.08, 1.05, Math.cos(ang) * 1.08);
    handle.rotation.y = ang;
    group.add(handle);
  }

  return { group, runeMat };
}

export interface PressurePlateRef {
  group: THREE.Group;
  plateMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

/** Recessed floor switch plate for pushable blocks in North Sanctuary */
export function createPressurePlate(textures: ProceduralTextures): PressurePlateRef {
  const group = new THREE.Group();
  const frameMat = makeToonMat(textures, { color: 0x646b68, map: textures.stoneMap });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x8ea0a8,
    roughness: 0.55,
    metalness: 0.35,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 3.0), frameMat);
  frame.position.y = 0.09;
  frame.receiveShadow = true;
  group.add(frame);

  const plateMesh = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.22, 2.45), plateMat);
  plateMesh.position.y = 0.2;
  plateMesh.receiveShadow = true;
  group.add(plateMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffa638,
    transparent: true,
    opacity: 0.85,
  });
  const border = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.06, 8, 24), ringMat);
  border.rotation.x = Math.PI / 2;
  border.position.y = 0.24;
  group.add(border);

  return { group, plateMesh, ringMat };
}



