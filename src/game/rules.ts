import type {
  Act1ProgressData,
  Act1Tramo,
  BrillanoShopItem,
  BrillanoShopItemId,
  CampaignActInfo,
  DeviceKind,
  GameSettings,
  PlayerUpgrades,
  SaveData,
  WorldId,
} from './types';

export const SAVE_STORAGE_KEY = 'aranel_brillanos_save_v1';
export const SETTINGS_STORAGE_KEY = 'aranel_brillanos_settings_v1';

export const DEFAULT_UPGRADES: PlayerUpgrades = {
  swordLevel: 1,
  staffLevel: 1,
  vitalityLevel: 1,
  agilityLevel: 1,
};

export const MAX_ELIXIRS = 5;
export const ACT1_TOTAL_STAGES = 5;
export const ACT1_TRAMO1_ENEMIES_TARGET = 6;
export const ACT1_TRAMO1_BRILLANOS_TARGET = 6;
export const ACT1_PUZZLE_SWITCHES_TOTAL = 3;

export const DEFAULT_ACT1_PROGRESS: Act1ProgressData = {
  tramo: 1,
  tramo1EnemiesDefeated: 0,
  tramo1BrillanosCollected: 0,
  campVisited: false,
  shopPurchasedInCamp: false,
  puzzleSwitchesActivated: 0,
  ambushWave: 0,
  ambushWave1Cleared: false,
  ambushDefeated: false,
  relicCollected: false,
  nadiaClueFound: false,
};

export interface Act1TramoMeta {
  tramo: Act1Tramo;
  timeBracket: string;
  shortTitle: string;
  objectiveTitle: string;
}

export const ACT1_TRAMO_META: Record<Act1Tramo, Act1TramoMeta> = {
  1: {
    tramo: 1,
    timeBracket: '0:00 – 0:12',
    shortTitle: 'Despertar y Reconocimiento',
    objectiveTitle: 'Etapa 1/5 · Despertar y Reconocimiento',
  },
  2: {
    tramo: 2,
    timeBracket: '0:12 – 0:24',
    shortTitle: 'Campamento y Mejora',
    objectiveTitle: 'Etapa 2/5 · Campamento y Mejora',
  },
  3: {
    tramo: 3,
    timeBracket: '0:24 – 0:38',
    shortTitle: 'Ruinas y Puzle de 3 Cristales',
    objectiveTitle: 'Etapa 3/5 · Ruinas y Puzle de 3 Cristales',
  },
  4: {
    tramo: 4,
    timeBracket: '0:38 – 0:52',
    shortTitle: 'Cañón · Emboscada (2 Oleadas)',
    objectiveTitle: 'Etapa 4/5 · Cañón y Emboscada (2 Oleadas)',
  },
  5: {
    tramo: 5,
    timeBracket: '0:52 – 1:00',
    shortTitle: 'Mirador del Rastro de Nadia',
    objectiveTitle: 'Etapa 5/5 · Mirador del Rastro de Nadia',
  },
};

export interface Act1PlatformSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  topY: number;
  climbable?: boolean;
}

/** Walkable & climbable solid stone platforms spread widely across Etapa 3 (Ruinas del Eco) */
export const ACT1_PLATFORMS: Act1PlatformSpec[] = [
  { id: 'step_1', x: 18.0, z: -2.0, width: 4.8, depth: 4.8, topY: 1.25, climbable: true },
  { id: 'step_2', x: 24.5, z: -13.0, width: 4.8, depth: 4.8, topY: 2.35, climbable: true },
  { id: 'step_3', x: 23.0, z: -26.5, width: 5.4, depth: 5.4, topY: 3.45, climbable: true },
  { id: 'west_step', x: -3.5, z: -31.5, width: 4.6, depth: 4.6, topY: 1.3, climbable: true },
  { id: 'west_ledge', x: -9.5, z: -44.5, width: 5.4, depth: 5.4, topY: 2.4, climbable: true },
  { id: 'ruin_plinth', x: 10.0, z: -58.0, width: 5.6, depth: 5.2, topY: 1.45, climbable: true },
];

export const ACT1_ZONE1_SPAWN = { x: 0.0, z: 202.0 };
export const ACT1_GATE_1_2_POS = { x: -14.0, z: 114.0 };
export const ACT1_CAMP_POS = { x: -24.0, z: 72.0 };
export const ACT1_GATE_2_3_POS = { x: -6.0, z: 32.0 };
export const ACT1_GATE_3_4_POS = { x: 2.0, z: -84.0 };
export const ACT1_AMBUSH_TRIGGER_Z = -104.0;
export const ACT1_GATE_4_5_POS = { x: -2.0, z: -172.0 };
export const ACT1_RELIC_POS = { x: 0.0, z: -202.0 };
export const ACT1_NADIA_CLUE_POS = { x: 0.0, z: -214.0 };
export const ACT1_NORTH_GATE_POS = { x: 0.0, z: -224.0 };

export const ALBA_MIN_Z = -226.0;
export const ALBA_MAX_Z = 212.0;

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  maxY?: number;
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY?: number;
  active?: boolean;
}

export const DREVON_TOTAL_PHASES = 4;

export interface DrevonWaveSpec {
  phase: number;
  title: string;
  enemies: Array<'chaser' | 'ranged' | 'brute'>;
  hpFloorRatio: number; // lowest HP fraction Drevon can reach in this phase before advancing
  shieldBreakReward: number; // bonus Brillano coins dropped when breaking this phase's shield
}

/** 4-Phase Prologue Boss Escalation: player must clear each wave to shatter Drevon's Arcane Shield! */
export const PROLOGUE_BOSS_WAVES: DrevonWaveSpec[] = [
  {
    phase: 1,
    title: 'Fase 1 · Oleada de Exploradores',
    enemies: ['chaser', 'chaser', 'ranged'],
    hpFloorRatio: 0.75,
    shieldBreakReward: 4,
  },
  {
    phase: 2,
    title: 'Fase 2 · Oleada de Hechiceros',
    enemies: ['chaser', 'chaser', 'ranged', 'ranged'],
    hpFloorRatio: 0.5,
    shieldBreakReward: 6,
  },
  {
    phase: 3,
    title: 'Fase 3 · Guardia Dracónida',
    enemies: ['chaser', 'chaser', 'ranged', 'ranged', 'brute'],
    hpFloorRatio: 0.25,
    shieldBreakReward: 8,
  },
  {
    phase: 4,
    title: 'Fase 4 · Último Asalto de Drevon',
    enemies: ['chaser', 'chaser', 'ranged', 'ranged', 'brute', 'brute'],
    hpFloorRatio: 0,
    shieldBreakReward: 10,
  },
];

export const BRILLANO_SHOP_CATALOG: BrillanoShopItem[] = [
  {
    id: 'potion',
    name: 'Poción del Alba',
    description: 'Restaura +45 PS de salud al instante.',
    cost: 10,
    category: 'consumable',
  },
  {
    id: 'elixir',
    name: 'Elixir de Bolsillo',
    description: 'Consumible portátil (+50 PS) usable en combate con Q o el HUD (máx. 5).',
    cost: 14,
    category: 'consumable',
  },
  {
    id: 'sword',
    name: 'Forja de Filo Solar',
    description: 'Aumenta permanentemente el daño de espada (+35% por nivel).',
    cost: 20,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'staff',
    name: 'Prisma del Báculo',
    description: 'Aumenta permanentemente el poder mágico del báculo (+35% por nivel).',
    cost: 20,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'vitality',
    name: 'Amuleto de Vitalidad',
    description: 'Añade +20 PS máximos permanentes y restaura tu salud.',
    cost: 26,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'agility',
    name: 'Botas del Viento',
    description: 'Aumenta +16% la velocidad de carrera y la recuperación de aguante.',
    cost: 18,
    maxLevel: 3,
    category: 'upgrade',
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  brightness: 1.08,
  musicEnabled: true,
  subtitlesEnabled: true,
  forceTouchControls: null,
};

export const CAMPAIGN_ACTS: CampaignActInfo[] = [
  {
    id: 0,
    code: 'Prólogo',
    title: 'El Asalto al Santuario',
    estimatedHours: '1 h',
    summary: 'Aranel y Nadia enfrentan 4 fases contra Drevon y sus oleadas mientras recolectan Brillanos.',
    playable: true,
  },
  {
    id: 1,
    code: 'Acto I',
    title: 'El Despertar del Claro del Alba',
    estimatedHours: '8 h',
    summary: 'Tras el rapto de Nadia, Aranel despierta en el Valle de los Ecos y usa sus Brillanos para fortalecerse.',
    playable: true,
  },
  {
    id: 2,
    code: 'Acto II',
    title: 'Las Mazmorras de Piedra Viva',
    estimatedHours: '9 h',
    summary: 'Templos subterráneos, puzles de luz bicolor y el guardián pétreo de los Brillanos.',
    playable: false,
  },
  {
    id: 3,
    code: 'Acto III',
    title: 'El Barco Volador de los Vientos',
    estimatedHours: '9 h',
    summary: 'Travesía aérea entre islas flotantes y abordajes de la flota dracónida.',
    playable: false,
  },
  {
    id: 4,
    code: 'Acto IV',
    title: 'Los Derrumbes de la Cordillera Roja',
    estimatedHours: '10 h',
    summary: 'Huida entre desprendimientos tectónicos y forja del sello del báculo.',
    playable: false,
  },
  {
    id: 5,
    code: 'Acto V',
    title: 'La Ciudadela Sumergida',
    estimatedHours: '9 h',
    summary: 'Rescate y secretos ancestrales sobre el verdadero origen de los Brillanos.',
    playable: false,
  },
  {
    id: 6,
    code: 'Acto VI',
    title: 'El Asedio del Eclipse Violeta',
    estimatedHours: '9 h',
    summary: 'Alianza de los reinos libres rumbo a la fortaleza volcánica de Drevon.',
    playable: false,
  },
  {
    id: 7,
    code: 'Acto VII',
    title: 'El Trono Dracónido y la Luz Final',
    estimatedHours: '8 h',
    summary: 'Batalla final definitiva contra Drevon para restaurar la paz y los Brillanos del mundo.',
    playable: false,
  },
];

export function isLandscapeOrientation(width: number, height: number): boolean {
  return width >= height;
}

export function detectDeviceProfile(
  width: number,
  height: number,
  maxTouchPoints: number,
  coarsePointer: boolean
): DeviceKind {
  const hasTouch = maxTouchPoints > 0 || coarsePointer;
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  if (!hasTouch) {
    return 'desktop';
  }
  if (minDim <= 520 && maxDim <= 960) {
    return 'mobile';
  }
  if (minDim <= 1024 && maxDim <= 1400) {
    return 'tablet';
  }
  return 'desktop';
}

export function shouldShowTouchControls(
  deviceKind: DeviceKind,
  forceTouchControls: boolean | null
): boolean {
  if (forceTouchControls !== null) {
    return forceTouchControls;
  }
  return deviceKind === 'mobile' || deviceKind === 'tablet';
}

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.brightness;
  return Math.min(1.8, Math.max(0.6, Number(value.toFixed(2))));
}

export function computeExposureFromBrightness(brightness: number): number {
  const b = clampBrightness(brightness);
  // Maps 0.6..1.8 cleanly to ACES Filmic exposure 0.68..1.72
  return Number((0.68 + ((b - 0.6) / 1.2) * 1.04).toFixed(3));
}

/**
 * Piecewise-smooth 5-stage winding canyon cross-section for Act I (El Claro del Alba):
 * Spans ~440 meters (z: +212 -> -226) with sinuous S-curves, side exploration coves,
 * and narrow rocky passes sealed by 4 runic barrier gates.
 */
export function getAlbaCorridorCrossSection(z: number): { centerX: number; halfWidth: number } {
  const controlPoints: Array<[number, number, number]> = [
    // [z, centerX, halfWidth]
    [220, 0, 20],
    [202, 0, 24], // Etapa 1: Claro del Despertar (spawn)
    [172, -10, 28], // Western boulder glen detour
    [146, 6, 28], // Eastern woodland cove detour
    [126, -8, 22], // Camp approach clearing
    [114, -14, 7.2], // Paso 1 -> 2 (Gate 1-2)
    [98, -18, 24], // Etapa 2: Campamento del Mercader
    [72, -18, 26], // Bram's highland camp glade
    [48, -14, 22],
    [32, -6, 7.2], // Paso 2 -> 3 (Gate 2-3)
    [16, 10, 26], // Etapa 3: Ruinas del Eco (entrance)
    [-20, 12, 30], // Wide ruined courtyard + eastern platforms
    [-46, 6, 28], // Western ledge wing & plinth
    [-70, 4, 22],
    [-84, 2, 7.2], // Paso 3 -> 4 (Gate 3-4)
    [-102, -4, 24], // Etapa 4: Cañón de la Emboscada (2 Oleadas)
    [-132, -8, 28], // Broad canyon battle arena
    [-158, -6, 22],
    [-172, -2, 7.2], // Paso 4 -> 5 (Gate 4-5)
    [-190, 0, 20], // Etapa 5: Ascenso al Mirador del Alba
    [-214, 0, 24], // Elevated Mirador del Rastro de Nadia
    [-232, 0, 18],
  ];

  if (z >= controlPoints[0][0]) {
    return { centerX: controlPoints[0][1], halfWidth: controlPoints[0][2] };
  }
  const last = controlPoints[controlPoints.length - 1];
  if (z <= last[0]) {
    return { centerX: last[1], halfWidth: last[2] };
  }

  for (let i = 0; i < controlPoints.length - 1; i++) {
    const [zA, cxA, hwA] = controlPoints[i];
    const [zB, cxB, hwB] = controlPoints[i + 1];
    if (z <= zA && z >= zB) {
      const t = smoothstep(zA, zB, z);
      return {
        centerX: cxA + (cxB - cxA) * t,
        halfWidth: hwA + (hwB - hwA) * t,
      };
    }
  }
  return { centerX: 0, halfWidth: 22 };
}

/** Identifies which physical Act I stage (1..5) a Z coordinate belongs to */
export function getAct1ZoneAtZ(z: number): Act1Tramo {
  if (z > ACT1_GATE_1_2_POS.z) return 1;
  if (z > ACT1_GATE_2_3_POS.z) return 2;
  if (z > ACT1_GATE_3_4_POS.z) return 3;
  if (z > ACT1_GATE_4_5_POS.z) return 4;
  return 5;
}

/** Smooth valley base elevation rising across the 5 stages up to the elevated Stage 5 Mirador (+11m) */
export function getAlbaBaseElevation(z: number): number {
  const stepCamp = smoothstep(120, 96, z) * 2.2;
  const stepRuins = smoothstep(38, 12, z) * 1.8;
  const stepCanyon = smoothstep(-78, -104, z) * 1.8;
  const stepMirador = smoothstep(-168, -206, z) * 5.6;
  return stepCamp + stepRuins + stepCanyon + stepMirador;
}

export function groundHeightAt(x: number, z: number, worldId: WorldId): number {
  const distSq = x * x + z * z;
  const dist = Math.sqrt(distSq);

  if (worldId === 'sanctuary') {
    const clearingBlend = smoothstep(16, 36, dist);
    const undulation =
      Math.sin(x * 0.085) * Math.cos(z * 0.085) * 2.4 +
      Math.sin((x + z) * 0.05) * 1.3;
    const outerRim = smoothstep(38, 66, dist) * 9.5;
    return clearingBlend * (undulation + 0.6) + outerRim;
  }

  // Act I: ~440m 5-stage ascending winding valley framed by steep rocky canyon walls
  const { centerX, halfWidth } = getAlbaCorridorCrossSection(z);
  const lateralExcess = Math.max(0, Math.abs(x - centerX) - halfWidth);
  const southExcess = Math.max(0, z - (ALBA_MAX_Z + 2));
  const northExcess = Math.max(0, ALBA_MIN_Z - 2 - z);
  const cliffFactor = Math.max(lateralExcess, southExcess, northExcess);
  const canyonCliff = smoothstep(0, 15, cliffFactor) * 16.5;

  // Flatten key landmark clearings so spawn, camp, ruin platforms, canyon arena & Mirador sit flush
  const dWake = Math.hypot(x - ACT1_ZONE1_SPAWN.x, z - ACT1_ZONE1_SPAWN.z);
  const dCamp = Math.hypot(x - ACT1_CAMP_POS.x, z - ACT1_CAMP_POS.z);
  const dRuins = Math.hypot(x - 10, z + 26);
  const dCanyon = Math.hypot(x + 8, z + 132);
  const dMirador = Math.hypot(x - ACT1_NADIA_CLUE_POS.x, z - ACT1_NADIA_CLUE_POS.z);
  const flatFactor =
    smoothstep(8, 16, dWake) *
    smoothstep(8, 16, dCamp) *
    smoothstep(14, 26, dRuins) *
    smoothstep(14, 24, dCanyon) *
    smoothstep(10, 18, dMirador);

  const baseElevation = getAlbaBaseElevation(z);
  const gentleUndulation =
    (Math.sin(x * 0.055 + 0.6) * Math.cos(z * 0.042 - 0.3) * 1.05 +
      Math.cos((x - z) * 0.032) * 0.52) *
    flatFactor;
  return baseElevation + Math.max(-0.25, gentleUndulation * 0.6) + canyonCliff;
}

/** Resolves effective walkable surface height including elevated Act I stone platforms */
export function surfaceHeightAt(x: number, z: number, worldId: WorldId, currentFeetY = 999): number {
  let h = groundHeightAt(x, z, worldId);
  if (worldId === 'alba') {
    for (const p of ACT1_PLATFORMS) {
      const halfW = p.width * 0.5 + 0.16;
      const halfD = p.depth * 0.5 + 0.16;
      if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
        const platSurfaceY = groundHeightAt(p.x, p.z, 'alba') + p.topY;
        // Land cleanly on platform top only if feet are above or stepping onto its top rim
        if (currentFeetY >= platSurfaceY - 0.55 && platSurfaceY > h) {
          h = platSurfaceY;
        }
      }
    }
  }
  return h;
}

/**
 * Checks if an airborne hero is right beside a climbable stone platform edge and eligible to mantle up
 * (never triggers on solid tree trunks or boulders).
 */
export function checkPlatformEdgeMantle(
  x: number,
  z: number,
  feetY: number,
  velY: number,
  worldId: WorldId,
  actorRadius = 0.52
): number | null {
  if (worldId !== 'alba' || velY < -8.0) return null;
  for (const p of ACT1_PLATFORMS) {
    if (!p.climbable) continue;
    const platTopY = groundHeightAt(p.x, p.z, 'alba') + p.topY;
    // Eligible when airborne feet are near the upper rim of the climbable stone ledge
    if (feetY >= platTopY - 0.92 && feetY <= platTopY + 0.12) {
      const halfW = p.width * 0.5 + actorRadius + 0.22;
      const halfD = p.depth * 0.5 + actorRadius + 0.22;
      if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
        return platTopY;
      }
    }
  }
  return null;
}

/**
 * Pure XZ solid collision solver with smooth sliding (3 iterative passes):
 * - Circle-vs-Circle (tree trunks, boulders, pillars, shrine, campfire, archway columns)
 * - Circle-vs-AABB (stone platform vertical side walls, merchant counter, locked zone barriers)
 * - Outer cliff / corridor wall clamping
 */
export function resolveSolidCollisionsXZ(
  startX: number,
  startZ: number,
  feetY: number,
  actorRadius: number,
  circles: readonly CircleCollider[],
  boxes: readonly BoxCollider[],
  worldId: WorldId,
  sanctuaryRadius = 29
): { x: number; z: number; collided: boolean } {
  let x = startX;
  let z = startZ;
  let collided = false;

  for (let pass = 0; pass < 3; pass++) {
    // 1. Circle obstacles (tree trunks, boulders, runestones, pillars, campfire)
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      if (c.maxY !== undefined && feetY >= c.maxY - 0.5) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      const minDist = actorRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        collided = true;
        const dist = Math.sqrt(distSq);
        if (dist < 0.0001) {
          x = c.x + minDist;
        } else {
          const push = (minDist - dist) / dist;
          x += dx * push;
          z += dz * push;
        }
      }
    }

    // 2. Axis-aligned solid boxes (platform side walls, camp stall counter, locked zone gates)
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.active === false) continue;
      if (b.topY !== undefined && feetY >= b.topY - 0.52) continue;

      const closestX = Math.max(b.minX, Math.min(b.maxX, x));
      const closestZ = Math.max(b.minZ, Math.min(b.maxZ, z));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < actorRadius * actorRadius) {
        collided = true;
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const push = (actorRadius - dist) / dist;
          x += dx * push;
          z += dz * push;
        } else {
          // Center slipped inside box: push out toward nearest face + actorRadius
          const penLeft = Math.abs(x - b.minX);
          const penRight = Math.abs(b.maxX - x);
          const penFront = Math.abs(z - b.minZ);
          const penBack = Math.abs(b.maxZ - z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) x = b.minX - actorRadius;
          else if (minPen === penRight) x = b.maxX + actorRadius;
          else if (minPen === penFront) z = b.minZ - actorRadius;
          else z = b.maxZ + actorRadius;
        }
      }
    }

    // 3. World perimeter / canyon cliff walls
    if (worldId === 'sanctuary') {
      const maxR = sanctuaryRadius - actorRadius;
      const d = Math.hypot(x, z);
      if (d > maxR && d > 0.0001) {
        collided = true;
        const s = maxR / d;
        x *= s;
        z *= s;
      }
    } else {
      if (z > ALBA_MAX_Z - actorRadius) {
        z = ALBA_MAX_Z - actorRadius;
        collided = true;
      } else if (z < ALBA_MIN_Z + actorRadius) {
        z = ALBA_MIN_Z + actorRadius;
        collided = true;
      }
      const { centerX, halfWidth } = getAlbaCorridorCrossSection(z);
      const maxOffset = Math.max(1.5, halfWidth - actorRadius);
      if (x > centerX + maxOffset) {
        x = centerX + maxOffset;
        collided = true;
      } else if (x < centerX - maxOffset) {
        x = centerX - maxOffset;
        collided = true;
      }
    }
  }

  return { x, z, collided };
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function computeMovementSpeed(
  baseSpeed: number,
  isCrouching: boolean,
  isLockedOn: boolean,
  agilityLevel = 1
): number {
  const agilityMult = 1 + (Math.max(1, agilityLevel) - 1) * 0.16;
  let speed = baseSpeed * agilityMult;
  if (isCrouching) speed *= 0.56;
  if (isLockedOn) speed *= 0.85;
  return speed;
}

export function computeStaminaRegenRate(agilityLevel = 1): number {
  return 16 * (1 + (Math.max(1, agilityLevel) - 1) * 0.22);
}

export function getDrevonWaveSpec(phase: number): DrevonWaveSpec {
  const idx = Math.max(0, Math.min(PROLOGUE_BOSS_WAVES.length - 1, Math.floor(phase) - 1));
  return PROLOGUE_BOSS_WAVES[idx];
}

export interface DrevonDamageResolution {
  appliedDamage: number;
  blockedByShield: boolean;
  nextHp: number;
  nextPhase: number;
  phaseAdvanced: boolean;
  nextShieldActive: boolean;
  triggerTwist: boolean;
}

/**
 * Pure 4-phase Drevon combat resolver:
 * - While Drevon's Arcane Shield is active (enemy wave still alive), all damage is blocked (0 dmg).
 * - Once the wave is cleared, Drevon can be damaged down to his current phase floor (75% -> 50% -> 25% -> 0%).
 * - Reaching a phase floor advances Drevon to the next phase and re-activates his Arcane Shield for the next wave.
 * - Dropping Drevon to <= 0 HP in Phase 4 triggers the Prologue kidnapping twist!
 */
export function resolveDrevonPhaseDamage(
  currentHp: number,
  maxHp: number,
  currentPhase: number,
  shieldActive: boolean,
  incomingDamage: number
): DrevonDamageResolution {
  const safeMax = Math.max(1, maxHp);
  const clampedPhase = Math.max(1, Math.min(DREVON_TOTAL_PHASES, Math.floor(currentPhase)));

  if (shieldActive) {
    return {
      appliedDamage: 0,
      blockedByShield: true,
      nextHp: currentHp,
      nextPhase: clampedPhase,
      phaseAdvanced: false,
      nextShieldActive: true,
      triggerTwist: false,
    };
  }

  const spec = getDrevonWaveSpec(clampedPhase);
  const floorHp = Math.round(safeMax * spec.hpFloorRatio);
  const rawNext = Math.max(floorHp, currentHp - Math.max(0, incomingDamage));
  const appliedDamage = Math.max(0, currentHp - rawNext);

  if (clampedPhase < DREVON_TOTAL_PHASES && rawNext <= floorHp) {
    return {
      appliedDamage,
      blockedByShield: false,
      nextHp: floorHp,
      nextPhase: clampedPhase + 1,
      phaseAdvanced: true,
      nextShieldActive: true,
      triggerTwist: false,
    };
  }

  const triggerTwist = clampedPhase >= DREVON_TOTAL_PHASES && rawNext <= 0;
  return {
    appliedDamage,
    blockedByShield: false,
    nextHp: rawNext,
    nextPhase: clampedPhase,
    phaseAdvanced: false,
    nextShieldActive: false,
    triggerTwist,
  };
}

/** Legacy helper preserved for compatibility: Phase 4 completion triggers Prologue twist */
export function shouldTriggerPrologueTwist(drevonHp: number, drevonMaxHp: number, drevonPhase = DREVON_TOTAL_PHASES): boolean {
  if (drevonMaxHp <= 0) return false;
  return drevonPhase >= DREVON_TOTAL_PHASES && drevonHp <= 0;
}

export function getEnemyBrillanoDropCount(variant: 'chaser' | 'ranged' | 'brute'): number {
  if (variant === 'brute') return 5;
  if (variant === 'ranged') return 3;
  return 2;
}

/**
 * Balanced enemy durability curve so Act I battles reward dodging, sword/staff weaving,
 * positioning, and spending Brillanos at Bram's camp instead of instant 2-hit kills.
 */
export function getGoblinMaxHp(
  variant: 'chaser' | 'ranged' | 'brute',
  worldId: WorldId,
  isBoss = false
): number {
  if (isBoss) return 340;
  if (worldId === 'alba') {
    if (variant === 'brute') return 145;
    if (variant === 'ranged') return 68;
    return 82;
  }
  if (variant === 'brute') return 92;
  if (variant === 'ranged') return 46;
  return 52;
}

export function computeAttackDamage(
  weapon: 'sword' | 'staff' | 'special',
  comboStep: number,
  isCrouching: boolean,
  upgrades: PlayerUpgrades = DEFAULT_UPGRADES
): number {
  const swordMult = 1 + (Math.max(1, upgrades.swordLevel) - 1) * 0.35;
  const staffMult = 1 + (Math.max(1, upgrades.staffLevel) - 1) * 0.35;

  if (weapon === 'special') {
    return Math.round(24 * ((swordMult + staffMult) * 0.5));
  }
  if (weapon === 'staff') {
    return Math.round(14 * staffMult);
  }
  const base = comboStep === 3 ? 19 : 12;
  const boosted = base * swordMult;
  return Math.round(isCrouching ? boosted * 1.15 : boosted);
}

export interface BrillanoPurchaseState {
  brillanos: number;
  elixirs?: number;
  playerHp: number;
  playerMaxHp: number;
  upgrades: PlayerUpgrades;
}

export interface BrillanoPurchaseResult {
  ok: boolean;
  reason?: 'insufficient_funds' | 'max_level' | 'full_health' | 'max_elixirs' | 'unknown_item';
  nextState: BrillanoPurchaseState;
}

/** Pure Brillano currency shop transaction resolver */
export function resolveBrillanoPurchase(
  state: BrillanoPurchaseState,
  itemId: BrillanoShopItemId
): BrillanoPurchaseResult {
  const item = BRILLANO_SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) {
    return { ok: false, reason: 'unknown_item', nextState: state };
  }

  const nextUpgrades: PlayerUpgrades = {
    swordLevel: state.upgrades.swordLevel ?? 1,
    staffLevel: state.upgrades.staffLevel ?? 1,
    vitalityLevel: state.upgrades.vitalityLevel ?? 1,
    agilityLevel: state.upgrades.agilityLevel ?? 1,
  };
  const currentElixirs = Math.max(0, state.elixirs ?? 0);
  const cost = getShopItemCurrentCost(itemId, nextUpgrades);

  if (itemId === 'sword' && nextUpgrades.swordLevel >= (item.maxLevel ?? 3)) {
    return { ok: false, reason: 'max_level', nextState: state };
  }
  if (itemId === 'staff' && nextUpgrades.staffLevel >= (item.maxLevel ?? 3)) {
    return { ok: false, reason: 'max_level', nextState: state };
  }
  if (itemId === 'vitality' && nextUpgrades.vitalityLevel >= (item.maxLevel ?? 3)) {
    return { ok: false, reason: 'max_level', nextState: state };
  }
  if (itemId === 'agility' && nextUpgrades.agilityLevel >= (item.maxLevel ?? 3)) {
    return { ok: false, reason: 'max_level', nextState: state };
  }
  if (itemId === 'potion' && state.playerHp >= state.playerMaxHp) {
    return { ok: false, reason: 'full_health', nextState: state };
  }
  if (itemId === 'elixir' && currentElixirs >= MAX_ELIXIRS) {
    return { ok: false, reason: 'max_elixirs', nextState: state };
  }

  if (state.brillanos < cost) {
    return { ok: false, reason: 'insufficient_funds', nextState: state };
  }

  let nextHp = state.playerHp;
  let nextMaxHp = state.playerMaxHp;
  let nextElixirs = currentElixirs;

  if (itemId === 'potion') {
    nextHp = Math.min(nextMaxHp, nextHp + 45);
  } else if (itemId === 'elixir') {
    nextElixirs = Math.min(MAX_ELIXIRS, currentElixirs + 1);
  } else if (itemId === 'sword') {
    nextUpgrades.swordLevel += 1;
  } else if (itemId === 'staff') {
    nextUpgrades.staffLevel += 1;
  } else if (itemId === 'vitality') {
    nextUpgrades.vitalityLevel += 1;
    nextMaxHp += 20;
    nextHp = nextMaxHp;
  } else if (itemId === 'agility') {
    nextUpgrades.agilityLevel += 1;
  }

  return {
    ok: true,
    nextState: {
      brillanos: state.brillanos - cost,
      elixirs: nextElixirs,
      playerHp: nextHp,
      playerMaxHp: nextMaxHp,
      upgrades: nextUpgrades,
    },
  };
}

export function getShopItemCurrentCost(itemId: BrillanoShopItemId, upgrades: PlayerUpgrades): number {
  const item = BRILLANO_SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) return 0;
  if (itemId === 'sword') return item.cost + (Math.max(1, upgrades.swordLevel ?? 1) - 1) * 14;
  if (itemId === 'staff') return item.cost + (Math.max(1, upgrades.staffLevel ?? 1) - 1) * 14;
  if (itemId === 'vitality') return item.cost + (Math.max(1, upgrades.vitalityLevel ?? 1) - 1) * 16;
  if (itemId === 'agility') return item.cost + (Math.max(1, upgrades.agilityLevel ?? 1) - 1) * 14;
  return item.cost;
}

/** Pure Act I First-Hour 5-Stage chained milestone evaluator */
export function evaluateAct1Tramo(progress: Act1ProgressData): {
  nextTramo: Act1Tramo;
  advanced: boolean;
  hour1Complete: boolean;
} {
  let nextTramo: Act1Tramo = progress.tramo;
  // Etapa 1 -> 2: Clear woodland patrols & gather scattered Brillanos
  if (
    nextTramo === 1 &&
    progress.tramo1EnemiesDefeated >= ACT1_TRAMO1_ENEMIES_TARGET &&
    progress.tramo1BrillanosCollected >= ACT1_TRAMO1_BRILLANOS_TARGET
  ) {
    nextTramo = 2;
  }
  // Etapa 2 -> 3: Visit Bram's camp & purchase at least 1 upgrade or supply
  if (nextTramo === 2 && progress.campVisited && progress.shopPurchasedInCamp) {
    nextTramo = 3;
  }
  // Etapa 3 -> 4: Activate all 3 Echo Crystal switches in the ruins
  if (nextTramo === 3 && progress.puzzleSwitchesActivated >= ACT1_PUZZLE_SWITCHES_TOTAL) {
    nextTramo = 4;
  }
  // Etapa 4 -> 5: Clear BOTH canyon ambush waves (Wave 1 agile goblins + Wave 2 reinforced group & Sentinel Korvak)
  if (nextTramo === 4 && progress.ambushWave1Cleared && progress.ambushDefeated) {
    nextTramo = 5;
  }
  // Etapa 5 -> Complete: Climb to the elevated Mirador & inspect Nadia's clue (with optional relic)
  const hour1Complete = nextTramo === 5 && progress.ambushDefeated && progress.nadiaClueFound;
  return {
    nextTramo,
    advanced: nextTramo !== progress.tramo,
    hour1Complete,
  };
}

export function isAct1ObjectiveComplete(
  brillanosCollected: number,
  brillanosTarget: number,
  enemiesDefeated: number,
  enemiesTarget: number
): boolean {
  return brillanosCollected >= brillanosTarget && enemiesDefeated >= enemiesTarget;
}

export function sanitizeSaveData(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return null;
  const phase = obj.phase === 'act1_playing' ? 'act1_playing' : obj.phase === 'prologue_battle' ? 'prologue_battle' : null;
  const worldId = obj.worldId === 'alba' ? 'alba' : obj.worldId === 'sanctuary' ? 'sanctuary' : null;
  if (!phase || !worldId) return null;

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;
  const settings: GameSettings = {
    brightness: clampBrightness(typeof rawSettings.brightness === 'number' ? rawSettings.brightness : DEFAULT_SETTINGS.brightness),
    musicEnabled: typeof rawSettings.musicEnabled === 'boolean' ? rawSettings.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    subtitlesEnabled: typeof rawSettings.subtitlesEnabled === 'boolean' ? rawSettings.subtitlesEnabled : DEFAULT_SETTINGS.subtitlesEnabled,
    forceTouchControls:
      typeof rawSettings.forceTouchControls === 'boolean' ? rawSettings.forceTouchControls : null,
  };

  const posObj = (obj.playerPos && typeof obj.playerPos === 'object' ? obj.playerPos : {}) as Record<string, unknown>;
  const rawUpg = (obj.upgrades && typeof obj.upgrades === 'object' ? obj.upgrades : {}) as Record<string, unknown>;
  const upgrades: PlayerUpgrades = {
    swordLevel:
      typeof rawUpg.swordLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.swordLevel))) : 1,
    staffLevel:
      typeof rawUpg.staffLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.staffLevel))) : 1,
    vitalityLevel:
      typeof rawUpg.vitalityLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.vitalityLevel))) : 1,
    agilityLevel:
      typeof rawUpg.agilityLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.agilityLevel))) : 1,
  };
  const maxHp =
    typeof obj.playerMaxHp === 'number' && obj.playerMaxHp >= 100
      ? Math.min(200, Math.round(obj.playerMaxHp))
      : 100 + (upgrades.vitalityLevel - 1) * 20;

  const rawA1 = (obj.act1Progress && typeof obj.act1Progress === 'object' ? obj.act1Progress : {}) as Record<
    string,
    unknown
  >;
  const rawTramo =
    typeof rawA1.tramo === 'number' ? Math.max(1, Math.min(ACT1_TOTAL_STAGES, Math.floor(rawA1.tramo))) : 1;
  const act1Progress: Act1ProgressData = {
    tramo: rawTramo as Act1Tramo,
    tramo1EnemiesDefeated:
      typeof rawA1.tramo1EnemiesDefeated === 'number' ? Math.max(0, Math.floor(rawA1.tramo1EnemiesDefeated)) : 0,
    tramo1BrillanosCollected:
      typeof rawA1.tramo1BrillanosCollected === 'number'
        ? Math.max(0, Math.floor(rawA1.tramo1BrillanosCollected))
        : 0,
    campVisited: Boolean(rawA1.campVisited),
    shopPurchasedInCamp: Boolean(rawA1.shopPurchasedInCamp),
    puzzleSwitchesActivated:
      typeof rawA1.puzzleSwitchesActivated === 'number'
        ? Math.max(0, Math.min(ACT1_PUZZLE_SWITCHES_TOTAL, Math.floor(rawA1.puzzleSwitchesActivated)))
        : 0,
    ambushWave:
      typeof rawA1.ambushWave === 'number' ? Math.max(0, Math.min(2, Math.floor(rawA1.ambushWave))) : 0,
    ambushWave1Cleared: Boolean(rawA1.ambushWave1Cleared),
    ambushDefeated: Boolean(rawA1.ambushDefeated),
    relicCollected: Boolean(rawA1.relicCollected),
    nadiaClueFound: Boolean(rawA1.nadiaClueFound),
  };

  return {
    version: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    phase,
    worldId,
    actNumber: typeof obj.actNumber === 'number' ? obj.actNumber : worldId === 'alba' ? 1 : 0,
    actTitle: typeof obj.actTitle === 'string' ? obj.actTitle : worldId === 'alba' ? 'Acto I: El Claro del Alba' : 'Prólogo: El Santuario',
    brillanos: typeof obj.brillanos === 'number' && obj.brillanos >= 0 ? Math.floor(obj.brillanos) : 0,
    elixirs:
      typeof obj.elixirs === 'number' && obj.elixirs >= 0
        ? Math.min(MAX_ELIXIRS, Math.floor(obj.elixirs))
        : 0,
    playerHp: typeof obj.playerHp === 'number' && obj.playerHp > 0 ? Math.min(maxHp, Math.round(obj.playerHp)) : maxHp,
    playerMaxHp: maxHp,
    defeatedEnemies: typeof obj.defeatedEnemies === 'number' && obj.defeatedEnemies >= 0 ? Math.floor(obj.defeatedEnemies) : 0,
    playerPos: {
      x: typeof posObj.x === 'number' && Number.isFinite(posObj.x) ? posObj.x : 0,
      z: typeof posObj.z === 'number' && Number.isFinite(posObj.z) ? posObj.z : 6,
    },
    upgrades,
    drevonPhase:
      typeof obj.drevonPhase === 'number'
        ? Math.max(1, Math.min(DREVON_TOTAL_PHASES, Math.floor(obj.drevonPhase)))
        : 1,
    act1Progress,
    settings,
  };
}

export function serializeSaveData(data: SaveData): string {
  return JSON.stringify(data);
}

export function parseSaveData(json: string | null): SaveData | null {
  if (!json) return null;
  try {
    return sanitizeSaveData(JSON.parse(json));
  } catch {
    return null;
  }
}

export function loadSavedGame(): SaveData | null {
  try {
    return parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistSavedGame(data: SaveData): boolean {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveData(data));
    return true;
  } catch {
    return false;
  }
}

export function loadStoredSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      brightness: clampBrightness(parsed.brightness ?? DEFAULT_SETTINGS.brightness),
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      subtitlesEnabled:
        typeof parsed.subtitlesEnabled === 'boolean' ? parsed.subtitlesEnabled : DEFAULT_SETTINGS.subtitlesEnabled,
      forceTouchControls:
        typeof parsed.forceTouchControls === 'boolean' ? parsed.forceTouchControls : null,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function persistStoredSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore private browsing quota errors
  }
}

export type QualityTier = 'ultra4k' | 'balancedHD' | 'smoothHD';

export interface AdaptiveQualityProfile {
  tier: QualityTier;
  pixelRatio: number;
  maxSpriteSize: number;
  anisotropyCap: number;
  grassCount: number;
  fireflyCount: number;
  enableShadows: boolean;
  shadowMapSize: number;
}

/**
 * Deterministic Adaptive 4K Quality selector:
 * - Desktop with GPU -> Ultra 4K crisp sprites, high pixel ratio, dense wind-swaying grass & soft shadows
 * - Tablet / iPad with GPU -> Balanced HD crisp sprites & smooth 60fps budgets
 * - Mobile or Software WebGL -> Smooth HD preserving identical visual layout and art fidelity
 */
export function resolveAdaptiveQualityProfile(
  deviceKind: DeviceKind,
  isSoftwareGl: boolean,
  rawDevicePixelRatio = 1
): AdaptiveQualityProfile {
  const safeDpr = Number.isFinite(rawDevicePixelRatio) && rawDevicePixelRatio > 0 ? rawDevicePixelRatio : 1;

  if (isSoftwareGl) {
    return {
      tier: 'smoothHD',
      pixelRatio: 1,
      maxSpriteSize: 1024,
      anisotropyCap: 4,
      grassCount: 220,
      fireflyCount: 48,
      enableShadows: false,
      shadowMapSize: 512,
    };
  }

  if (deviceKind === 'desktop') {
    return {
      tier: 'ultra4k',
      pixelRatio: Math.min(safeDpr, 2),
      maxSpriteSize: 2048,
      anisotropyCap: 16,
      grassCount: 520,
      fireflyCount: 110,
      enableShadows: true,
      shadowMapSize: 2048,
    };
  }

  if (deviceKind === 'tablet') {
    return {
      tier: 'balancedHD',
      pixelRatio: Math.min(safeDpr, 1.65),
      maxSpriteSize: 1536,
      anisotropyCap: 8,
      grassCount: 340,
      fireflyCount: 72,
      enableShadows: true,
      shadowMapSize: 1024,
    };
  }

  return {
    tier: 'smoothHD',
    pixelRatio: Math.min(safeDpr, 1.35),
    maxSpriteSize: 1024,
    anisotropyCap: 4,
    grassCount: 240,
    fireflyCount: 52,
    enableShadows: false,
    shadowMapSize: 512,
  };
}

export type ChromaKeyMode = 'magenta' | 'green';

export interface ChromaPixelResult {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Pure per-pixel Chroma-Key + Edge Spill Suppression math for ultra-crisp HD-2D sprite cutouts.
 * Removes outer backgrounds AND enclosed pockets (between legs, branches, wings) with anti-aliased edges.
 */
export function computeChromaKeyPixel(
  r: number,
  g: number,
  b: number,
  mode: ChromaKeyMode
): ChromaPixelResult {
  if (mode === 'magenta') {
    // Pure neon magenta (#FF00FF) has high min(r, b) and near-zero g
    const keyScore = Math.min(r, b) - g;
    if (keyScore >= 96) {
      return { r, g, b, a: 0 };
    }
    if (keyScore > 34) {
      const t = (96 - keyScore) / 62;
      const alpha = Math.round(t * t * 255);
      // Suppress magenta halo spill along semi-transparent edges
      const spill = 1 - t;
      const targetNeutral = Math.min(255, g + 26);
      const nr = Math.round(r * (1 - spill * 0.65) + targetNeutral * (spill * 0.65));
      const nb = Math.round(b * (1 - spill * 0.65) + targetNeutral * (spill * 0.65));
      return { r: nr, g, b: nb, a: alpha };
    }
    return { r, g, b, a: 255 };
  }

  // Green chroma-key (#00FF00) for Drevon (preserves violet-magenta lightning 100% untouched)
  const maxRB = Math.max(r, b);
  const keyScore = g - maxRB;
  if (keyScore >= 86) {
    return { r, g, b, a: 0 };
  }
  if (keyScore > 26) {
    const t = (86 - keyScore) / 60;
    const alpha = Math.round(t * t * 255);
    // Neutralize green fringe spill on dark wing bones & violet lightning edges
    const ng = Math.min(g, Math.round(maxRB + 8 * t));
    return { r, g: ng, b, a: alpha };
  }
  return { r, g, b, a: 255 };
}

export type TouchJoystickZone = 'left' | 'right' | null;

/**
 * Determines which floating virtual joystick activates for a touch-down point:
 * - Touching on top of ANY button or interactive UI control -> null (never activates a joystick)
 * - Touching empty screen space on the LEFT half -> 'left' (movement joystick)
 * - Touching empty screen space on the RIGHT half -> 'right' (camera joystick; never left!)
 */
export function resolveTouchJoystickZone(
  clientX: number,
  viewportWidth: number,
  startedOnInteractiveControl: boolean
): TouchJoystickZone {
  if (startedOnInteractiveControl) return null;
  if (!Number.isFinite(clientX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return null;
  }
  return clientX < viewportWidth * 0.5 ? 'left' : 'right';
}

export interface JoystickVectorResult {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Clamps a floating joystick drag delta to a circular radius with smooth deadzone */
export function computeJoystickVector(
  originX: number,
  originY: number,
  currentX: number,
  currentY: number,
  maxRadius: number,
  deadzone = 0.08
): JoystickVectorResult {
  const safeRadius = Math.max(1, maxRadius);
  let dx = currentX - originX;
  let dy = currentY - originY;
  const dist = Math.hypot(dx, dy);
  if (dist > safeRadius) {
    dx = (dx / dist) * safeRadius;
    dy = (dy / dist) * safeRadius;
  }
  const norm = Math.min(1, dist / safeRadius);
  if (norm < deadzone) {
    return { x: 0, y: 0, dx, dy };
  }
  return {
    x: Number((dx / safeRadius).toFixed(4)),
    y: Number((dy / safeRadius).toFixed(4)),
    dx,
    dy,
  };
}

/** Builds a clean initial save slot immediately upon creating a new game on this device */
export function createInitialNewGameSave(settings: GameSettings): SaveData {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    phase: 'prologue_battle',
    worldId: 'sanctuary',
    actNumber: 0,
    actTitle: 'Prólogo: Asalto al Santuario',
    brillanos: 0,
    elixirs: 0,
    playerHp: 100,
    playerMaxHp: 100,
    defeatedEnemies: 0,
    playerPos: { x: -1.6, z: 5.2 },
    upgrades: { ...DEFAULT_UPGRADES },
    drevonPhase: 1,
    act1Progress: { ...DEFAULT_ACT1_PROGRESS },
    settings: { ...settings },
  };
}


