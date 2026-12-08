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
  weaponPivot?: THREE.Group;
  staffPivot?: THREE.Group;
  slashArc?: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
}

export interface DrevonRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  weaponArm: THREE.Group;
  orbMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
}

export interface GoblinRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  telegraphRing: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
}

function addContactShadow(
  parent: THREE.Group,
  textures: ProceduralTextures,
  radius: number
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.025;
  parent.add(shadow);
  return shadow;
}

/**
 * Builds ARANEL:
 * - Crimson Santa-style adventurer hat with fluffy white fur trim, leaning curved crown,
 *   white pom-pom, AND a bold clearly-visible white letter "A" on the front brow (both badge & 3D relief!)
 * - Crimson tunic with royal gold trim, belt & leather boots
 * - Bi-color crystal staff (glowing cyan-blue & gold crystal prongs) in left hand
 * - Fantasy broadsword + luminous slash arc in right hand
 */
export function createAranelRig(textures: ProceduralTextures): HumanoidRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  addContactShadow(root, textures, 0.78);

  const crimsonFabric = new THREE.MeshStandardMaterial({
    color: 0xb91b25,
    roughness: 0.78,
    metalness: 0.05,
  });
  const crimsonHatMat = new THREE.MeshStandardMaterial({
    color: 0xc81d27,
    roughness: 0.72,
    metalness: 0.04,
  });
  const whiteFur = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.92,
    metalness: 0.0,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xe8be58,
    roughness: 0.26,
    metalness: 0.82,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x4c2d1b,
    roughness: 0.84,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b188,
    roughness: 0.7,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.8,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    roughness: 0.2,
    metalness: 0.9,
  });
  const cyanCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x4ce8ff,
    emissive: 0x16a8d6,
    emissiveIntensity: 1.4,
    roughness: 0.14,
    metalness: 0.15,
  });
  const goldCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xffd257,
    emissive: 0xd98a12,
    emissiveIntensity: 1.35,
    roughness: 0.14,
    metalness: 0.2,
  });

  // Legs & leather boots (pivoted at hip y = 0.72)
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.72, 0);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.38, 10),
      new THREE.MeshStandardMaterial({ color: 0x2b2d3b, roughness: 0.85 })
    );
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    leg.add(thigh);

    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.36, 10), leatherMat);
    boot.position.y = -0.52;
    boot.castShadow = true;
    leg.add(boot);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 8, 14), goldTrim);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.35;
    leg.add(cuff);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), leatherMat);
    foot.position.set(0, -0.66, 0.05);
    foot.castShadow = true;
    leg.add(foot);
    return leg;
  };

  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyGroup.add(leftLeg, rightLeg);

  // Tunic torso & flared hem
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.72, 14), crimsonFabric);
  torso.position.y = 1.08;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.3, 14), crimsonFabric);
  tunicSkirt.position.y = 0.68;
  tunicSkirt.castShadow = true;
  bodyGroup.add(tunicSkirt);

  const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.025, 8, 22), goldTrim);
  goldHem.rotation.x = Math.PI / 2;
  goldHem.position.y = 0.54;
  bodyGroup.add(goldHem);

  // Gold shoulder mantle & belt with buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.33, 0.1, 14), leatherMat);
  belt.position.y = 0.82;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), goldTrim);
  buckle.position.set(0, 0.82, 0.32);
  bodyGroup.add(buckle);

  const chestVTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.04), goldTrim);
  chestVTrim.position.set(0, 1.15, 0.27);
  bodyGroup.add(chestVTrim);

  // Head & Iconic Crimson Santa-Style Hat with White Letter "A"
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), skinMat);
  head.position.y = 0.16;
  head.castShadow = true;
  headGroup.add(head);

  // Hair fringe peeking beneath hat
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
  hairBack.position.set(0, 0.18, -0.04);
  headGroup.add(hairBack);

  // Expressive eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  leftEye.position.set(-0.085, 0.17, 0.22);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.085;
  headGroup.add(leftEye, rightEye);

  // HAT GROUP (Crimson Santa-style hat with white fur brim, bent tip, pom-pom, and bold white "A"!)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.31, -0.01);
  headGroup.add(hatGroup);

  // Thick fluffy white fur rim
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.072, 12, 24), whiteFur);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.castShadow = true;
  hatGroup.add(hatBrim);

  // Lower cone of hat
  const hatBase = new THREE.Mesh(new THREE.ConeGeometry(0.265, 0.44, 18), crimsonHatMat);
  hatBase.position.set(0, 0.22, -0.02);
  hatBase.rotation.x = -0.18;
  hatBase.castShadow = true;
  hatGroup.add(hatBase);

  // Bent trailing tail of Santa hat + fluffy white pom-pom
  const hatTail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 14), crimsonHatMat);
  hatTail.position.set(0.05, 0.38, -0.22);
  hatTail.rotation.x = -1.25;
  hatTail.rotation.z = -0.22;
  hatTail.castShadow = true;
  hatGroup.add(hatTail);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), whiteFur);
  pomPom.position.set(0.09, 0.31, -0.39);
  pomPom.castShadow = true;
  hatGroup.add(pomPom);

  // PROMINENT WHITE LETTER "A" ON THE FRONT OF THE HAT (emblem disc + crisp 3D raised letter "A")
  const emblemDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 20),
    new THREE.MeshStandardMaterial({
      map: textures.aranelHatEmblemMap,
      roughness: 0.45,
      metalness: 0.08,
    })
  );
  emblemDisc.position.set(0, 0.16, 0.225);
  emblemDisc.rotation.x = -0.35;
  hatGroup.add(emblemDisc);

  // Sculpted 3D raised white letter "A" strokes right on top for unmistakable silhouette at all distances
  const letterAGroup = new THREE.Group();
  letterAGroup.position.set(0, 0.16, 0.232);
  letterAGroup.rotation.x = -0.35;
  const whiteLetterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const aLeft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.13, 0.018), whiteLetterMat);
  aLeft.position.set(-0.028, 0, 0);
  aLeft.rotation.z = -0.32;
  const aRight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.13, 0.018), whiteLetterMat);
  aRight.position.set(0.028, 0, 0);
  aRight.rotation.z = 0.32;
  const aBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.018), whiteLetterMat);
  aBar.position.set(0, -0.015, 0);
  letterAGroup.add(aLeft, aRight, aBar);
  hatGroup.add(letterAGroup);

  // Left Arm holding the Bi-Color Crystal Staff (Cyan + Gold)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.36, 0);
  bodyGroup.add(leftArm);

  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 10), crimsonFabric);
  lSleeve.position.y = -0.22;
  lSleeve.castShadow = true;
  leftArm.add(lSleeve);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
  lHand.position.y = -0.5;
  leftArm.add(lHand);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0, -0.48, 0.08);
  staffPivot.rotation.x = 0.22;
  leftArm.add(staffPivot);

  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.75, 10), leatherMat);
  staffShaft.position.y = 0.22;
  staffShaft.castShadow = true;
  staffPivot.add(staffShaft);

  const staffCollar = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 14), goldTrim);
  staffCollar.rotation.x = Math.PI / 2;
  staffCollar.position.y = 1.05;
  staffPivot.add(staffCollar);

  // Twin bi-color crystals at top of staff (Cyan-Blue + Golden-Amber)
  const cyanShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanCrystalMat);
  cyanShard.scale.set(0.85, 1.55, 0.85);
  cyanShard.position.set(-0.065, 1.24, 0);
  cyanShard.rotation.z = 0.22;
  staffPivot.add(cyanShard);

  const goldShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldCrystalMat);
  goldShard.scale.set(0.85, 1.55, 0.85);
  goldShard.position.set(0.065, 1.24, 0);
  goldShard.rotation.z = -0.22;
  staffPivot.add(goldShard);

  // Right Arm holding Fantasy Sword + Slash Arc
  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.36, 0);
  bodyGroup.add(rightArm);

  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 10), crimsonFabric);
  rSleeve.position.y = -0.22;
  rSleeve.castShadow = true;
  rightArm.add(rSleeve);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
  rHand.position.y = -0.5;
  rightArm.add(rHand);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.5, 0.08);
  weaponPivot.rotation.x = Math.PI / 2 - 0.15;
  rightArm.add(weaponPivot);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.26, 8), leatherMat);
  weaponPivot.add(hilt);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.065), goldTrim);
  guard.position.y = 0.14;
  weaponPivot.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.92, 0.025), steelMat);
  blade.position.y = 0.62;
  blade.castShadow = true;
  weaponPivot.add(blade);

  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 4), steelMat);
  bladeTip.rotation.y = Math.PI / 4;
  bladeTip.position.y = 1.16;
  weaponPivot.add(bladeTip);

  // Slash arc visual effect (toggled during active sword swing)
  const slashGeo = new THREE.RingGeometry(0.75, 1.55, 18, 1, -Math.PI * 0.4, Math.PI * 0.85);
  slashGeo.rotateX(-Math.PI / 2);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0x7ef2ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.position.set(0, 1.1, 0.35);
  bodyGroup.add(slashArc);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponPivot,
    staffPivot,
    slashArc,
    hitFlashMaterials: [crimsonFabric, crimsonHatMat, skinMat],
  };
}

/**
 * Builds NADIA:
 * - Agile explorer & swordswoman with dark cloak, short black hair, and short sword.
 */
export function createNadiaRig(textures: ProceduralTextures): HumanoidRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  addContactShadow(root, textures, 0.72);

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x1e2536,
    roughness: 0.86,
    metalness: 0.06,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x2c3e52,
    roughness: 0.74,
    metalness: 0.08,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc99c55,
    roughness: 0.34,
    metalness: 0.72,
  });
  const blackHairMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.72,
    metalness: 0.06,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe4b08b,
    roughness: 0.7,
    metalness: 0.0,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd9e3ef,
    roughness: 0.22,
    metalness: 0.88,
  });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.68, 0);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.66, 10), cloakMat);
    mesh.position.y = -0.33;
    mesh.castShadow = true;
    leg.add(mesh);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.26), cloakMat);
    foot.position.set(0, -0.63, 0.04);
    leg.add(foot);
    return leg;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyGroup.add(leftLeg, rightLeg);

  // Fitted dark tunic + flowing dark cloak cape
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.68, 12), tunicMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const shoulderCloak = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.38, 0.34, 14), cloakMat);
  shoulderCloak.position.y = 1.24;
  shoulderCloak.castShadow = true;
  bodyGroup.add(shoulderCloak);

  const capeBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.94, 0.08), cloakMat);
  capeBack.position.set(0, 0.84, -0.22);
  capeBack.rotation.x = 0.14;
  capeBack.castShadow = true;
  bodyGroup.add(capeBack);

  const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), bronzeMat);
  clasp.position.set(0, 1.32, 0.26);
  bodyGroup.add(clasp);

  // Head + Short Black Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 14), skinMat);
  head.position.y = 0.15;
  head.castShadow = true;
  headGroup.add(head);

  // Short black bob hair sculpted with side locks
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    blackHairMat
  );
  hairCap.position.set(0, 0.17, -0.02);
  headGroup.add(hairCap);

  const leftLock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), blackHairMat);
  leftLock.position.set(-0.2, 0.08, 0.02);
  const rightLock = leftLock.clone();
  rightLock.position.x = 0.2;
  const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.14), blackHairMat);
  backHair.position.set(0, 0.08, -0.17);
  headGroup.add(leftLock, rightLock, backHair);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a2c38, roughness: 0.2 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  lEye.position.set(-0.075, 0.16, 0.2);
  const rEye = lEye.clone();
  rEye.position.x = 0.075;
  headGroup.add(lEye, rEye);

  // Arms + Short Sword
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, 1.3, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.48, 10), cloakMat);
  lArmMesh.position.y = -0.22;
  leftArm.add(lArmMesh);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.3, 0);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.48, 10), cloakMat);
  rArmMesh.position.y = -0.22;
  rightArm.add(rArmMesh);
  bodyGroup.add(rightArm);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.46, 0.08);
  weaponPivot.rotation.x = Math.PI / 2 - 0.12;
  rightArm.add(weaponPivot);

  const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.2, 8), bronzeMat);
  const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.05), bronzeMat);
  sGuard.position.y = 0.11;
  const sBlade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.66, 0.02), steelMat);
  sBlade.position.y = 0.45;
  weaponPivot.add(sHilt, sGuard, sBlade);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponPivot,
    hitFlashMaterials: [cloakMat, tunicMat, skinMat],
  };
}

/**
 * Builds DREVON:
 * - Imposing Draconid/Dragon Lord with dark purple scales, curved horns, wide bat-like dragon wings,
 *   dark cape, and crackling violet energy weapon/orb.
 */
export function createDrevonRig(textures: ProceduralTextures): DrevonRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  addContactShadow(root, textures, 1.65);

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x261738,
    roughness: 0.46,
    metalness: 0.34,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x3b215a,
    roughness: 0.3,
    metalness: 0.72,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x170d24,
    roughness: 0.88,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x1c1824,
    roughness: 0.32,
    metalness: 0.45,
  });
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    color: 0x4b1d70,
    emissive: 0x220838,
    emissiveIntensity: 0.65,
    roughness: 0.52,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const violetEnergyMat = new THREE.MeshStandardMaterial({
    color: 0xd978ff,
    emissive: 0x9b2bff,
    emissiveIntensity: 1.8,
    roughness: 0.14,
    metalness: 0.15,
  });

  // Armored draconic legs & tail
  for (const x of [-0.34, 0.34]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 1.05, 10), scaleMat);
    leg.position.set(x, 0.55, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.7, 8), scaleMat);
  tail.position.set(0, 0.75, -0.85);
  tail.rotation.x = -1.2;
  bodyGroup.add(tail);

  // Broad muscular chest + spiked pauldrons
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 1.35, 12), armorMat);
  chest.position.y = 1.65;
  chest.castShadow = true;
  bodyGroup.add(chest);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), violetEnergyMat);
  chestCore.position.set(0, 1.78, 0.56);
  bodyGroup.add(chestCore);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 8), armorMat);
    pauldron.position.set(side * 0.72, 2.18, 0);
    pauldron.rotation.z = -side * 0.65;
    pauldron.castShadow = true;
    bodyGroup.add(pauldron);
  }

  // Flowing dark cape
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.05), capeMat);
  cape.position.set(0, 1.28, -0.52);
  cape.rotation.x = 0.22;
  bodyGroup.add(cape);

  // Draconic Head, Snout, Glowing Violet Eyes & Curved Horns
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.52, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), scaleMat);
  skull.castShadow = true;
  headGroup.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.44), scaleMat);
  snout.position.set(0, -0.05, 0.34);
  headGroup.add(snout);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), violetEnergyMat);
    eye.position.set(side * 0.14, 0.08, 0.28);
    headGroup.add(eye);

    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.78, 8), hornMat);
    hornBase.position.set(side * 0.24, 0.38, -0.14);
    hornBase.rotation.z = -side * 0.45;
    hornBase.rotation.x = -0.5;
    headGroup.add(hornBase);
  }

  // Wide Articulated Bat-Like Dragon Wings
  const makeWing = (side: -1 | 1) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.48, 2.05, -0.32);

    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 2.1, 8), hornMat);
    spar.position.set(side * 0.92, 0.48, -0.15);
    spar.rotation.z = -side * 1.12;
    wing.add(spar);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * 2.05, 0.95);
    shape.lineTo(side * 1.85, -0.45);
    shape.lineTo(side * 1.05, -0.15);
    shape.lineTo(side * 0.55, -0.78);
    shape.lineTo(0, -0.45);
    shape.closePath();

    const membrane = new THREE.Mesh(new THREE.ShapeGeometry(shape), wingMembraneMat);
    membrane.position.z = -0.12;
    membrane.castShadow = true;
    wing.add(membrane);
    return wing;
  };

  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  bodyGroup.add(leftWing, rightWing);

  // Weapon Arm with Violet Energy Greatsword/Halberd
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.75, 1.98, 0.15);
  bodyGroup.add(weaponArm);

  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 10), scaleMat);
  armMesh.position.y = -0.38;
  weaponArm.add(armMesh);

  const halberdShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.4, 8), hornMat);
  halberdShaft.position.set(0, -0.55, 0.45);
  halberdShaft.rotation.x = Math.PI / 2 - 0.35;
  weaponArm.add(halberdShaft);

  const halberdBlade = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), violetEnergyMat);
  halberdBlade.scale.set(0.45, 2.1, 0.85);
  halberdBlade.position.set(0, -0.12, 1.48);
  halberdBlade.rotation.x = Math.PI / 2 - 0.35;
  weaponArm.add(halberdBlade);

  const orbMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), violetEnergyMat);
  orbMesh.position.set(-0.78, 1.72, 0.48);
  bodyGroup.add(orbMesh);

  // Ground slam telegraph ring (hidden until boss charges shockwave)
  const auraGeo = new THREE.RingGeometry(2.6, 3.3, 32);
  auraGeo.rotateX(-Math.PI / 2);
  const auraRing = new THREE.Mesh(
    auraGeo,
    new THREE.MeshBasicMaterial({
      color: 0xc052ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraRing.position.y = 0.08;
  root.add(auraRing);

  return {
    root,
    bodyGroup,
    leftWing,
    rightWing,
    weaponArm,
    orbMesh,
    auraRing,
    hitFlashMaterials: [scaleMat, armorMat],
  };
}

/**
 * Builds agile Duendecillos in 3 distinct visual archetypes:
 * - 'chaser': emerald/olive swarmer with dagger
 * - 'ranged': violet-hooded kiter with energy orb
 * - 'brute': bronze-horned warrior with iron buckler shield & heavy club
 */
export function createGoblinRig(
  variant: 'chaser' | 'ranged' | 'brute',
  textures: ProceduralTextures
): GoblinRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const scaleFactor = variant === 'brute' ? 1.28 : variant === 'ranged' ? 0.96 : 0.9;
  bodyGroup.scale.setScalar(scaleFactor);
  addContactShadow(root, textures, 0.56 * scaleFactor);

  const skinColor = variant === 'brute' ? 0x5c6d3a : variant === 'ranged' ? 0x4e5f52 : 0x55843c;
  const clothColor = variant === 'ranged' ? 0x452263 : variant === 'brute' ? 0x4f3524 : 0x3b2c20;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.05 });
  const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.85, metalness: 0.06 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: variant === 'ranged' ? 0xd966ff : 0xffcc33,
    emissive: variant === 'ranged' ? 0x9922dd : 0xd98000,
    emissiveIntensity: 1.3,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x626a78, roughness: 0.35, metalness: 0.8 });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.42, 0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.42, 8), skinMat);
    m.position.y = -0.21;
    m.castShadow = true;
    leg.add(m);
    return leg;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyGroup.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.48, 10), clothMat);
  torso.position.y = 0.64;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Head + pointy goblin ears
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 0), skinMat);
  head.position.set(0, 1.04, 0.04);
  head.castShadow = true;
  bodyGroup.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), skinMat);
    ear.position.set(side * 0.26, 1.08, 0);
    ear.rotation.z = -side * 1.25;
    bodyGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(side * 0.08, 1.06, 0.21);
    bodyGroup.add(eye);
  }

  if (variant === 'ranged') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 10), clothMat);
    hood.position.set(0, 1.24, -0.02);
    hood.rotation.x = -0.25;
    bodyGroup.add(hood);
  } else if (variant === 'brute') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.16, 10), ironMat);
    helm.position.set(0, 1.18, 0.02);
    bodyGroup.add(helm);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.82, 0);
  const lA = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.38, 8), skinMat);
  lA.position.y = -0.18;
  leftArm.add(lA);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.82, 0);
  const rA = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.38, 8), skinMat);
  rA.position.y = -0.18;
  rightArm.add(rA);
  bodyGroup.add(rightArm);

  if (variant === 'chaser') {
    const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), ironMat);
    dagger.position.set(0, -0.35, 0.18);
    dagger.rotation.x = Math.PI / 2;
    rightArm.add(dagger);
  } else if (variant === 'ranged') {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
    orb.position.set(0, -0.36, 0.14);
    rightArm.add(orb);
  } else {
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), ironMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.08, -0.22, 0.22);
    leftArm.add(shield);

    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.62, 8), clothMat);
    club.position.set(0, -0.36, 0.22);
    club.rotation.x = Math.PI / 2;
    rightArm.add(club);
  }

  const teleGeo = new THREE.RingGeometry(0.58, 0.78, 20);
  teleGeo.rotateX(-Math.PI / 2);
  const telegraphRing = new THREE.Mesh(
    teleGeo,
    new THREE.MeshBasicMaterial({
      color: variant === 'ranged' ? 0xd06bff : 0xff6b45,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.position.y = 0.06;
  root.add(telegraphRing);

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    telegraphRing,
    hitFlashMaterials: [skinMat, clothMat],
  };
}

/**
 * Builds a collectible BRILLANO luminous crystal fragment.
 */
export function createBrillanoMesh(
  textures: ProceduralTextures,
  variant: 'cyan' | 'gold' = 'cyan'
): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, textures, 0.48);

  const primaryColor = variant === 'cyan' ? 0x56f0ff : 0xffd662;
  const emissiveColor = variant === 'cyan' ? 0x1aa8d8 : 0xd98c16;

  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    emissive: emissiveColor,
    emissiveIntensity: 1.5,
    roughness: 0.12,
    metalness: 0.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: variant === 'cyan' ? 0xffd76b : 0x5cecff,
    emissive: variant === 'cyan' ? 0xc27b10 : 0x168db5,
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.25,
  });

  const crystalCluster = new THREE.Group();
  crystalCluster.position.y = 0.85;
  crystalCluster.name = 'crystalCluster';
  group.add(crystalCluster);

  const mainShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), coreMat);
  mainShard.scale.set(0.8, 1.55, 0.8);
  crystalCluster.add(mainShard);

  const sideA = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat);
  sideA.scale.set(0.75, 1.4, 0.75);
  sideA.position.set(0.22, -0.1, 0.08);
  sideA.rotation.z = -0.35;
  crystalCluster.add(sideA);

  const sideB = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), coreMat);
  sideB.scale.set(0.75, 1.3, 0.75);
  sideB.position.set(-0.2, -0.14, -0.06);
  sideB.rotation.z = 0.42;
  crystalCluster.add(sideB);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.022, 8, 20),
    new THREE.MeshBasicMaterial({ color: primaryColor, transparent: true, opacity: 0.65 })
  );
  halo.rotation.x = Math.PI / 2.4;
  crystalCluster.add(halo);

  return group;
}

/**
 * Stylized multi-part fantasy environment props (trees, stone arches, altar, boulders).
 */
export function createStylizedTree(scale = 1, autumnTint = false): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9, metalness: 0.02 });
  const leafDark = new THREE.MeshStandardMaterial({
    color: autumnTint ? 0x3b6e35 : 0x265934,
    roughness: 0.82,
    metalness: 0.02,
  });
  const leafBright = new THREE.MeshStandardMaterial({
    color: autumnTint ? 0x7ca644 : 0x3e8047,
    roughness: 0.78,
    metalness: 0.02,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 2.8, 8), trunkMat);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), leafDark);
  tier1.scale.set(1.1, 0.78, 1.1);
  tier1.position.y = 3.2;
  tier1.castShadow = true;
  tree.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.32, 0), leafBright);
  tier2.scale.set(1.05, 0.82, 1.05);
  tier2.position.set(0.22, 4.35, -0.15);
  tier2.castShadow = true;
  tree.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), leafBright);
  tier3.position.set(-0.18, 5.2, 0.14);
  tree.add(tier3);

  tree.scale.setScalar(scale);
  return tree;
}

export function createAncientArchway(textures: ProceduralTextures): THREE.Group {
  const arch = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneMap,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.12,
    roughness: 0.84,
    metalness: 0.06,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x5beaff,
    emissive: 0x1ea4cc,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.7), stoneMat);
    base.position.set(side * 3.1, 0.45, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    arch.add(base);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 6.4, 1.25), stoneMat);
    pillar.position.set(side * 3.1, 4.0, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    arch.add(pillar);

    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.8, 0.12), runeMat);
    runeStrip.position.set(side * 3.1, 4.1, 0.64);
    arch.add(runeStrip);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.35, 1.55), stoneMat);
  lintel.position.set(0, 7.6, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  arch.add(lintel);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), runeMat);
  crest.position.set(0, 8.95, 0);
  arch.add(crest);

  return arch;
}

export function createBrillanoShrine(textures: ProceduralTextures): THREE.Group {
  const shrine = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneMap,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.08,
    roughness: 0.8,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6be5c,
    roughness: 0.28,
    metalness: 0.82,
  });

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.35, 12), stoneMat);
  step1.position.y = 0.175;
  step1.receiveShadow = true;
  shrine.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.35, 12), stoneMat);
  step2.position.y = 0.52;
  step2.receiveShadow = true;
  shrine.add(step2);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 1.1, 10), stoneMat);
  pedestal.position.y = 1.22;
  pedestal.castShadow = true;
  shrine.add(pedestal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 8, 22), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.76;
  shrine.add(ring);

  return shrine;
}
