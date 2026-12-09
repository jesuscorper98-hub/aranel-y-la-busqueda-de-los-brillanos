import type {
  Act1ProgressData,
  Act1SectorId,
  Act1Tramo,
  BrillanoShopItem,
  BrillanoShopItemId,
  CampaignActInfo,
  DeviceKind,
  EnemyArchetype,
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

export const ACT1_RUNIC_KEYS_TOTAL = 2;
export const ACT1_SOUTH_RELICS_TOTAL = 3;
export const ACT1_WEST_TORCHES_TOTAL = 3;
export const ACT1_WEST_TORCH_DURATION = 24.0; // Tight classic Zelda countdown (seconds)
export const ACT1_SIDE_QUEST_REWARD_BRILLANOS = 120;

export const ACT1_SECTOR_LABELS: Record<Act1SectorId, string> = {
  central: 'Sector Central · El Claro y Campamento',
  oeste: 'Sector Oeste · Arboleda Profunda',
  este: 'Sector Este · Cantera y Plataformas',
  sur: 'Sector Sur · Ruinas Bajas',
  norte: 'Sector Norte · Santuario y Mirador',
};

export const ACT1_SECTOR_SHORT: Record<Act1SectorId, string> = {
  central: 'Claro Central',
  oeste: 'Arboleda Oeste',
  este: 'Cantera Este',
  sur: 'Ruinas Sur',
  norte: 'Santuario Norte',
};

export const DEFAULT_ACT1_PROGRESS: Act1ProgressData = {
  currentSector: 'central',
  campVisited: false,
  shopPurchasedInCamp: false,
  explorerTalked: false,
  bridgeLowered: false,
  westTorchesSolved: false,
  westKeyCollected: false,
  eastAmbushWave: 0,
  eastAmbushWave1Cleared: false,
  eastAmbushCleared: false,
  eastWalkwayLowered: false,
  eastKeyCollected: false,
  southRelicsCollected: [],
  southQuestCompleted: false,
  northDoorOpened: false,
  northBlocksSolved: false,
  northCrystalsSolved: false,
  northGuardianDefeated: false,
  nadiaClueFound: false,
  tramo: 1,
  tramo1EnemiesDefeated: 0,
  tramo1BrillanosCollected: 0,
  puzzleSwitchesActivated: 0,
  ambushWave: 0,
  ambushWave1Cleared: false,
  ambushDefeated: false,
  relicCollected: false,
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
    timeBracket: 'Campamento',
    shortTitle: 'El Claro y Campamento',
    objectiveTitle: 'Acto I · Región del Claro del Alba',
  },
  2: {
    tramo: 2,
    timeBracket: 'Exploración',
    shortTitle: 'Búsqueda de Llaves Rúnicas',
    objectiveTitle: 'Acto I · En busca de las 2 Llaves Rúnicas',
  },
  3: {
    tramo: 3,
    timeBracket: 'Puente Norte',
    shortTitle: 'Mecanismo del Puente y Llaves',
    objectiveTitle: 'Acto I · Rumbo a la Puerta Sellada',
  },
  4: {
    tramo: 4,
    timeBracket: 'Santuario',
    shortTitle: 'Santuario de Prueba',
    objectiveTitle: 'Acto I · Santuario de Prueba',
  },
  5: {
    tramo: 5,
    timeBracket: 'Mirador',
    shortTitle: 'Mirador de Nadia',
    objectiveTitle: 'Acto I · Mirador de Nadia',
  },
};

// ==================== OPEN 5-SECTOR HUB-AND-SPOKE COORDINATES (~300m x 292m) ====================

export const ACT1_ZONE1_SPAWN = { x: 0.0, z: 18.0 };
export const ACT1_CAMP_POS = { x: -16.0, z: 2.0 }; // Bram el Mercader
export const ACT1_EXPLORER_POS = { x: 14.0, z: 6.0 }; // Explorador Herido (Misión Principal + Secundaria)
export const ACT1_BRIDGE_LEVER_POS = { x: -7.5, z: -31.5 }; // Mecanismo del puente levadizo norte
export const ACT1_NORTH_BRIDGE_POS = { x: 0.0, z: -45.5 }; // Puente norte sobre el abismo

// Sector Oeste (Arboleda Profunda — Llave Rúnica 1)
export const ACT1_WEST_TORCHES: Array<{ id: string; x: number; z: number }> = [
  { id: 'torch_ne', x: -74.0, z: -22.0 },
  { id: 'torch_s', x: -98.0, z: 22.0 },
  { id: 'torch_w', x: -120.0, z: -2.0 },
];
export const ACT1_WEST_SEAL_POS = { x: -129.0, z: -22.0 };
export const ACT1_WEST_KEY_CHEST_POS = { x: -140.0, z: -22.0 };

// Sector Este (Cantera y Plataformas — Llave Rúnica 2)
export const ACT1_EAST_AMBUSH_TRIGGER_X = 82.0;
export const ACT1_EAST_WALKWAY_SWITCH_POS = { x: 112.0, z: -18.0 };
export const ACT1_EAST_WALKWAY_POS = { x: 125.0, z: -18.0 };
export const ACT1_EAST_KEY_CHEST_POS = { x: 142.0, z: -18.0 };

// Sector Sur (Ruinas Bajas — Misión Secundaria 3 Reliquias Perdidas)
export const ACT1_SOUTH_RELICS: Array<{ id: string; name: string; x: number; z: number }> = [
  { id: 'relic_west', name: 'Reliquia del Musgo', x: -34.0, z: 82.0 },
  { id: 'relic_east', name: 'Reliquia del Sol Caído', x: 34.0, z: 88.0 },
  { id: 'relic_south', name: 'Reliquia del Altar Hundido', x: 0.0, z: 118.0 },
];

// Sector Norte (Puerta Sellada, Santuario de Prueba & Mirador de Nadia)
export const ACT1_NORTH_DOOR_POS = { x: 0.0, z: -72.0 };
export const ACT1_NORTH_BLOCKS_INITIAL: Array<{ id: string; x: number; z: number }> = [
  { id: 'block_w', x: -9.5, z: -86.0 },
  { id: 'block_e', x: 9.5, z: -86.0 },
];
export const ACT1_NORTH_PLATES: Array<{ id: string; x: number; z: number }> = [
  { id: 'plate_w', x: -9.5, z: -98.0 },
  { id: 'plate_e', x: 9.5, z: -98.0 },
];
export const ACT1_NORTH_CRYSTALS: Array<{ id: string; x: number; z: number }> = [
  { id: 'north_crystal_w', x: -22.0, z: -112.0 },
  { id: 'north_crystal_e', x: 22.0, z: -112.0 },
];
export const ACT1_NORTH_INNER_GATE_POS = { x: 0.0, z: -124.0 };
export const ACT1_RELIC_POS = { x: 0.0, z: -140.0 };
export const ACT1_NADIA_CLUE_POS = { x: 0.0, z: -150.0 };
export const ACT1_NORTH_GATE_POS = { x: 0.0, z: -160.0 };

export const ALBA_MIN_X = -152.0;
export const ALBA_MAX_X = 154.0;
export const ALBA_MIN_Z = -166.0;
export const ALBA_MAX_Z = 132.0;

export interface Act1PlatformSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  topY: number;
  climbable?: boolean;
}

/** Elevated climbable stone platforms in Sector Este (Cantera y Plataformas) + Sanctuary overlook */
export const ACT1_PLATFORMS: Act1PlatformSpec[] = [
  { id: 'quarry_step_1', x: 64.0, z: 14.0, width: 5.4, depth: 5.4, topY: 1.35, climbable: true },
  { id: 'quarry_step_2', x: 74.0, z: 24.0, width: 5.6, depth: 5.6, topY: 2.5, climbable: true },
  { id: 'quarry_step_3', x: 86.0, z: 26.0, width: 6.2, depth: 5.8, topY: 3.6, climbable: true },
  { id: 'quarry_north_1', x: 76.0, z: -20.0, width: 5.2, depth: 5.2, topY: 1.4, climbable: true },
  { id: 'quarry_north_2', x: 90.0, z: -24.0, width: 5.8, depth: 5.8, topY: 2.55, climbable: true },
  { id: 'quarry_high_switch', x: 108.0, z: -18.0, width: 7.4, depth: 7.4, topY: 1.3, climbable: true },
];

export interface WalkableZoneRect {
  id: string;
  sector: Act1SectorId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  requiresBridge?: boolean;
  requiresEastWalkway?: boolean;
}

/** Interconnected 2D walkable footprints of the 5-Sector Zelda Region (overlapping seams = zero snagging!) */
export const ALBA_WALKABLE_ZONES: WalkableZoneRect[] = [
  // Sector Central (El Claro y el Campamento)
  { id: 'central_hub', sector: 'central', minX: -36, maxX: 36, minZ: -36, maxZ: 36 },
  // West Path & Sector Oeste (Arboleda Profunda)
  { id: 'west_pass', sector: 'oeste', minX: -58, maxX: -32, minZ: -11, maxZ: 11 },
  { id: 'west_grove', sector: 'oeste', minX: -148, maxX: -52, minZ: -44, maxZ: 44 },
  // East Path & Sector Este (Cantera y Plataformas)
  { id: 'east_pass', sector: 'este', minX: 32, maxX: 58, minZ: -11, maxZ: 11 },
  { id: 'east_quarry', sector: 'este', minX: 52, maxX: 118, minZ: -42, maxZ: 42 },
  {
    id: 'east_walkway',
    sector: 'este',
    minX: 115,
    maxX: 135,
    minZ: -22.5,
    maxZ: -13.5,
    requiresEastWalkway: true,
  },
  { id: 'east_key_island', sector: 'este', minX: 132, maxX: 150, minZ: -30, maxZ: -6 },
  // South Path & Sector Sur (Ruinas Bajas · 3 Reliquias)
  { id: 'south_pass', sector: 'sur', minX: -12, maxX: 12, minZ: 32, maxZ: 58 },
  { id: 'south_ruins', sector: 'sur', minX: -50, maxX: 50, minZ: 52, maxZ: 128 },
  // Northern Drawbridge (over Chasm) & Sector Norte (Puerta Sellada, Santuario de Prueba, Mirador)
  {
    id: 'north_bridge',
    sector: 'norte',
    minX: -5.5,
    maxX: 5.5,
    minZ: -58,
    maxZ: -33,
    requiresBridge: true,
  },
  { id: 'north_gate_court', sector: 'norte', minX: -24, maxX: 24, minZ: -75, maxZ: -54 },
  { id: 'north_sanctuary', sector: 'norte', minX: -28, maxX: 28, minZ: -126, maxZ: -71 },
  { id: 'north_mirador', sector: 'norte', minX: -22, maxX: 22, minZ: -164, maxZ: -122 },
];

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

export interface AlbaWorldConstraintState {
  bridgeLowered: boolean;
  eastWalkwayLowered: boolean;
}

export const DREVON_TOTAL_PHASES = 4;

export interface DrevonWaveSpec {
  phase: number;
  title: string;
  enemies: Array<'chaser' | 'ranged' | 'brute'>;
  hpFloorRatio: number;
  shieldBreakReward: number;
}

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
    cost: 12,
    category: 'consumable',
  },
  {
    id: 'elixir',
    name: 'Elixir de Bolsillo',
    description: 'Consumible portátil (+55 PS) usable en combate con Q o el HUD (máx. 5).',
    cost: 18,
    category: 'consumable',
  },
  {
    id: 'sword',
    name: 'Forja de Filo Solar',
    description: 'Aumenta permanentemente el daño de espada (+35% por nivel).',
    cost: 28,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'staff',
    name: 'Prisma del Báculo',
    description: 'Aumenta permanentemente el poder mágico del báculo (+35% por nivel).',
    cost: 28,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'vitality',
    name: 'Amuleto de Vitalidad',
    description: 'Añade +25 PS máximos permanentes y restaura tu salud al máximo.',
    cost: 34,
    maxLevel: 3,
    category: 'upgrade',
  },
  {
    id: 'agility',
    name: 'Botas del Viento',
    description: 'Aumenta +16% la velocidad de carrera y la recuperación de aguante.',
    cost: 24,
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
    title: 'El Claro del Alba · Región Abierta',
    estimatedHours: '8 h',
    summary:
      'Explora los 5 sectores del valle, consigue las 2 Llaves Rúnicas, baja el puente, supera el Santuario de Prueba y halla el rastro de Nadia.',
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

  if (!hasTouch) return 'desktop';
  if (minDim <= 520 && maxDim <= 960) return 'mobile';
  if (minDim <= 1024 && maxDim <= 1400) return 'tablet';
  return 'desktop';
}

export function shouldShowTouchControls(
  deviceKind: DeviceKind,
  forceTouchControls: boolean | null
): boolean {
  if (forceTouchControls !== null) return forceTouchControls;
  return deviceKind === 'mobile' || deviceKind === 'tablet';
}

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.brightness;
  return Math.min(1.8, Math.max(0.6, Number(value.toFixed(2))));
}

export function computeExposureFromBrightness(brightness: number): number {
  const b = clampBrightness(brightness);
  return Number((0.68 + ((b - 0.6) / 1.2) * 1.04).toFixed(3));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Identifies which of the 5 Zelda sectors an (x, z) world coordinate belongs to */
export function getAct1SectorAt(x: number, z: number): Act1SectorId {
  if (z <= -37.0) return 'norte';
  if (z >= 37.0) return 'sur';
  if (x <= -37.0) return 'oeste';
  if (x >= 37.0) return 'este';
  return 'central';
}

/** Signed distance outside a rectangle (0 if inside, >0 outside) */
function rectOutsideDistance(x: number, z: number, r: WalkableZoneRect, inset = 0): number {
  const minX = r.minX + inset;
  const maxX = r.maxX - inset;
  const minZ = r.minZ + inset;
  const maxZ = r.maxZ - inset;
  const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
  const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
  return Math.hypot(dx, dz);
}

/** Distance outside the union of all walkable 5-sector footprints (used for terrain cliff carving) */
export function getAlbaCliffDistance(x: number, z: number): number {
  let minD = Infinity;
  for (let i = 0; i < ALBA_WALKABLE_ZONES.length; i++) {
    const r = ALBA_WALKABLE_ZONES[i];
    // Chasms stay carved deep underneath the drawbridges!
    if (r.requiresBridge || r.requiresEastWalkway) continue;
    const d = rectOutsideDistance(x, z, r, 0);
    if (d < minD) minD = d;
  }
  return minD;
}

/** Smooth biome-specific base elevation across the 5 sectors */
export function getAlbaBaseElevation(x: number, z: number): number {
  // East Quarry rises gently toward its upper rocky mesa (+2.4m) and key island (+2.6m)
  const eastRise = smoothstep(38, 108, x) * 2.4;
  // West Deep Grove dips softly into a mossy woodland hollow (-0.5m)
  const westDip = smoothstep(-42, -96, x) * -0.5;
  // South Sunken Ruins descend down stone steps (-1.8m)
  const southDip = smoothstep(36, 62, z) * -1.8;
  // North Sanctuary rises (+2.2m), then ascends grandly to Nadia's Mirador (+10.5m!)
  const northSanctuaryRise = smoothstep(-48, -66, z) * 2.2;
  const miradorAscent = smoothstep(-122, -148, z) * 8.3;
  return eastRise + westDip + southDip + northSanctuaryRise + miradorAscent;
}

export function groundHeightAt(x: number, z: number, worldId: WorldId): number {
  if (worldId === 'sanctuary') {
    const dist = Math.hypot(x, z);
    const clearingBlend = smoothstep(16, 36, dist);
    const undulation =
      Math.sin(x * 0.085) * Math.cos(z * 0.085) * 2.4 +
      Math.sin((x + z) * 0.05) * 1.3;
    const outerRim = smoothstep(38, 66, dist) * 9.5;
    return clearingBlend * (undulation + 0.6) + outerRim;
  }

  // Deep dramatic chasms beneath the Northern Drawbridge and Eastern Quarry Walkway
  const inNorthChasm = z < -36 && z > -54 && Math.abs(x) < 28;
  const inEastChasm = x > 118 && x < 132 && z > -34 && z < -2;

  const baseElevation = getAlbaBaseElevation(x, z);

  if (inNorthChasm) {
    const depthFactor = Math.sin(((z + 54) / 18) * Math.PI);
    const sideWalls = smoothstep(14, 28, Math.abs(x)) * 14.0;
    return baseElevation - depthFactor * 7.8 + sideWalls;
  }
  if (inEastChasm) {
    const depthFactor = Math.sin(((x - 118) / 14) * Math.PI);
    const sideWalls = smoothstep(11, 22, Math.abs(z + 18)) * 12.0;
    return baseElevation - depthFactor * 6.5 + sideWalls;
  }

  const cliffDist = getAlbaCliffDistance(x, z);
  const canyonCliff = smoothstep(0, 15, cliffDist) * 16.0;

  // Flatten key landmarks so camp, NPCs, bridges, puzzles, sanctuary & Mirador sit crisp & flush
  const dCentral = Math.hypot(x, z);
  const dWestChest = Math.hypot(x - ACT1_WEST_KEY_CHEST_POS.x, z - ACT1_WEST_KEY_CHEST_POS.z);
  const dEastPlateau = Math.hypot(x - 96, z);
  const dSanctuary = Math.hypot(x, z + 98);
  const dMirador = Math.hypot(x - ACT1_NADIA_CLUE_POS.x, z - ACT1_NADIA_CLUE_POS.z);

  const flatFactor =
    smoothstep(18, 30, dCentral) *
    smoothstep(8, 16, dWestChest) *
    smoothstep(14, 24, dEastPlateau) *
    smoothstep(24, 34, dSanctuary) *
    smoothstep(12, 20, dMirador);

  const gentleUndulation =
    (Math.sin(x * 0.048 + 0.5) * Math.cos(z * 0.046 - 0.3) * 0.85 +
      Math.cos((x - z) * 0.031) * 0.45) *
    flatFactor;

  return baseElevation + gentleUndulation * 0.55 + canyonCliff;
}

/** Resolves effective walkable surface height including elevated platforms and lowered solid bridges */
export function surfaceHeightAt(
  x: number,
  z: number,
  worldId: WorldId,
  currentFeetY = 999,
  constraints: AlbaWorldConstraintState = { bridgeLowered: false, eastWalkwayLowered: false }
): number {
  let h = groundHeightAt(x, z, worldId);
  if (worldId !== 'alba') return h;

  // Solid Northern Drawbridge deck height (interpolates smoothly from Central 0m -> North +1.8m)
  if (constraints.bridgeLowered && x >= -5.6 && x <= 5.6 && z >= -56.5 && z <= -35.0) {
    const t = Math.max(0, Math.min(1, (-35.5 - z) / 20.0));
    const bridgeY = 0.25 + t * 1.65;
    if (bridgeY > h) h = bridgeY;
  }

  // Solid Eastern Quarry Drawbridge Walkway deck height
  if (constraints.eastWalkwayLowered && x >= 116.5 && x <= 133.5 && z >= -22.2 && z <= -13.8) {
    const deckY = 2.65;
    if (deckY > h) h = deckY;
  }

  // Elevated climbable quarry platforms
  for (let i = 0; i < ACT1_PLATFORMS.length; i++) {
    const p = ACT1_PLATFORMS[i];
    const halfW = p.width * 0.5 + 0.16;
    const halfD = p.depth * 0.5 + 0.16;
    if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
      const platSurfaceY = groundHeightAt(p.x, p.z, 'alba') + p.topY;
      if (currentFeetY >= platSurfaceY - 0.55 && platSurfaceY > h) {
        h = platSurfaceY;
      }
    }
  }
  return h;
}

/** Checks if an airborne hero is right beside a climbable stone platform edge and eligible to mantle up */
export function checkPlatformEdgeMantle(
  x: number,
  z: number,
  feetY: number,
  velY: number,
  worldId: WorldId,
  actorRadius = 0.52
): number | null {
  if (worldId !== 'alba' || velY < -8.0) return null;
  for (let i = 0; i < ACT1_PLATFORMS.length; i++) {
    const p = ACT1_PLATFORMS[i];
    if (!p.climbable) continue;
    const platTopY = groundHeightAt(p.x, p.z, 'alba') + p.topY;
    if (feetY >= platTopY - 0.95 && feetY <= platTopY + 0.14) {
      const halfW = p.width * 0.5 + actorRadius + 0.24;
      const halfD = p.depth * 0.5 + actorRadius + 0.24;
      if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
        return platTopY;
      }
    }
  }
  return null;
}

/** Clamps an actor smoothly inside the union of currently active 5-sector walkable zones */
export function clampToAlbaWalkableRegion(
  x: number,
  z: number,
  actorRadius: number,
  constraints: AlbaWorldConstraintState
): { x: number; z: number; clamped: boolean } {
  let bestDistSq = Infinity;
  let bestX = x;
  let bestZ = z;

  for (let i = 0; i < ALBA_WALKABLE_ZONES.length; i++) {
    const r = ALBA_WALKABLE_ZONES[i];
    if (r.requiresBridge && !constraints.bridgeLowered) continue;
    if (r.requiresEastWalkway && !constraints.eastWalkwayLowered) continue;

    const minX = r.minX + actorRadius;
    const maxX = r.maxX - actorRadius;
    const minZ = r.minZ + actorRadius;
    const maxZ = r.maxZ - actorRadius;
    if (minX > maxX || minZ > maxZ) continue;

    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return { x, z, clamped: false };
    }

    const cx = Math.max(minX, Math.min(maxX, x));
    const cz = Math.max(minZ, Math.min(maxZ, z));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  return { x: bestX, z: bestZ, clamped: true };
}

/**
 * Pure XZ solid collision solver with smooth sliding (3 iterative passes):
 * - Circle-vs-Circle (tree trunks, boulders, pillars, torches, camp structures, runestones)
 * - Circle-vs-AABB (platforms, sealed doors, barrier gates, pushable runic blocks, temple walls)
 * - World perimeter / 5-sector walkable cliff & chasm clamping
 */
export function resolveSolidCollisionsXZ(
  startX: number,
  startZ: number,
  feetY: number,
  actorRadius: number,
  circles: readonly CircleCollider[],
  boxes: readonly BoxCollider[],
  worldId: WorldId,
  sanctuaryRadius = 29,
  constraints: AlbaWorldConstraintState = { bridgeLowered: false, eastWalkwayLowered: false }
): { x: number; z: number; collided: boolean } {
  let x = startX;
  let z = startZ;
  let collided = false;

  for (let pass = 0; pass < 3; pass++) {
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
      const clamped = clampToAlbaWalkableRegion(x, z, actorRadius, constraints);
      if (clamped.clamped) {
        x = clamped.x;
        z = clamped.z;
        collided = true;
      }
    }
  }

  return { x, z, collided };
}

// ==================== TACTICAL ENEMY ARCHETYPE & CLASSIC ZELDA COMBAT MATH ====================

/**
 * Determines whether an incoming attack from (attackerX, attackerZ) is strictly blocked
 * by a Shielded Sentinel's heavy iron shield:
 * - Blocks frontal attacks within a ~138° cone while Sentinel is guarding/approaching/winding up.
 * - Vulnerable from flanks/back (dot <= 0.35) OR during post-swing 'recover' vulnerability window!
 */
export function isAttackBlockedByShield(
  attackerX: number,
  attackerZ: number,
  targetX: number,
  targetZ: number,
  targetYaw: number,
  targetState: string,
  attackKind: 'sword' | 'staff' | 'special'
): { blocked: boolean; guardBroken: boolean } {
  if (targetState === 'recover' || targetState === 'ko' || targetState === 'stunned') {
    return { blocked: false, guardBroken: false };
  }
  const dx = attackerX - targetX;
  const dz = attackerZ - targetZ;
  const len = Math.hypot(dx, dz);
  if (len < 0.001) return { blocked: false, guardBroken: false };

  const forwardX = Math.sin(targetYaw);
  const forwardZ = Math.cos(targetYaw);
  const facingDot = (dx * forwardX + dz * forwardZ) / len;

  // Classic Zelda strict frontal shield block (~138° arc in front)
  if (facingDot > 0.35) {
    if (attackKind === 'special') {
      // Charged Whirlwind breaks guard stance and staggers the Sentinel!
      return { blocked: false, guardBroken: true };
    }
    return { blocked: true, guardBroken: false };
  }
  return { blocked: false, guardBroken: false };
}

export function getTacticalEnemyMaxHp(
  archetype: EnemyArchetype,
  sector: Act1SectorId,
  isElite = false
): number {
  // Challenging classic Zelda scaling: North Sanctuary & Quarry hit noticeably harder & last longer!
  const sectorMult =
    sector === 'norte' ? 1.45 : sector === 'este' ? 1.18 : sector === 'sur' ? 1.12 : 1.0;
  if (isElite) return Math.round(360 * (sector === 'norte' ? 1.15 : 1.0));
  const base = archetype === 'shield' ? 135 : archetype === 'lancer' ? 92 : 76;
  return Math.round(base * sectorMult);
}

export function getTacticalEnemyDamage(
  archetype: EnemyArchetype,
  sector: Act1SectorId,
  isElite = false
): number {
  const sectorBonus = sector === 'norte' ? 6 : sector === 'este' ? 3 : sector === 'sur' ? 2 : 0;
  if (isElite) return 26 + sectorBonus;
  if (archetype === 'shield') return 19 + sectorBonus;
  if (archetype === 'lancer') return 16 + sectorBonus;
  return 12 + sectorBonus;
}

export function getTacticalEnemyBrillanoDrop(archetype: EnemyArchetype, isElite = false): number {
  if (isElite) return 24;
  if (archetype === 'shield') return 7;
  if (archetype === 'lancer') return 5;
  return 3;
}

// ==================== PUZZLES & QUEST EVALUATORS ====================

export interface WestTorchTimerState {
  litIds: string[];
  remaining: number;
  solved: boolean;
}

/** Pure West Forest timed 3-torch puzzle tick & light resolver */
export function advanceWestTorchPuzzle(
  state: WestTorchTimerState,
  dt: number,
  newlyLitId?: string
): { next: WestTorchTimerState; justSolved: boolean; justExpired: boolean } {
  if (state.solved) {
    return { next: state, justSolved: false, justExpired: false };
  }
  const litSet = new Set(state.litIds);
  let remaining = state.remaining;

  if (newlyLitId) {
    if (litSet.size === 0) {
      remaining = ACT1_WEST_TORCH_DURATION;
    }
    litSet.add(newlyLitId);
    if (litSet.size >= ACT1_WEST_TORCHES_TOTAL) {
      return {
        next: { litIds: Array.from(litSet), remaining: 0, solved: true },
        justSolved: true,
        justExpired: false,
      };
    }
  }

  if (litSet.size > 0 && dt > 0) {
    remaining -= dt;
    if (remaining <= 0) {
      return {
        next: { litIds: [], remaining: 0, solved: false },
        justSolved: false,
        justExpired: true,
      };
    }
  }

  return {
    next: { litIds: Array.from(litSet), remaining, solved: false },
    justSolved: false,
    justExpired: false,
  };
}

/** Evaluates whether each sanctuary pressure plate has a pushable runic block seated within snap radius */
export function evaluatePressurePlates(
  blocks: ReadonlyArray<{ x: number; z: number }>,
  plates: ReadonlyArray<{ x: number; z: number }>,
  snapRadius = 1.45
): { plateStates: boolean[]; allSolved: boolean } {
  const plateStates = plates.map((plate) =>
    blocks.some((b) => Math.hypot(b.x - plate.x, b.z - plate.z) <= snapRadius)
  );
  return {
    plateStates,
    allSolved: plateStates.length > 0 && plateStates.every(Boolean),
  };
}

/** Counts Runic Keys collected across Sector Oeste & Sector Este (0..2) */
export function getRunicKeyCount(progress: Act1ProgressData): number {
  return (progress.westKeyCollected ? 1 : 0) + (progress.eastKeyCollected ? 1 : 0);
}

/** Checks if Aranel can unseal the North Sector Sealed Door (requires 2/2 Runic Keys) */
export function canOpenNorthSealedDoor(progress: Act1ProgressData): boolean {
  return getRunicKeyCount(progress) >= ACT1_RUNIC_KEYS_TOTAL;
}

/** Checks if the North Sanctuary Trial Chamber inner gate is solved */
export function isNorthSanctuaryTrialComplete(progress: Act1ProgressData): boolean {
  return progress.northBlocksSolved && progress.northCrystalsSolved && progress.northGuardianDefeated;
}

/** Projects a world (x, z) point into circular minimap SVG coordinates rotated by camera yaw */
export function projectToCircularMinimap(
  targetX: number,
  targetZ: number,
  playerX: number,
  playerZ: number,
  camYaw: number,
  worldRange = 135,
  mapRadiusPx = 44
): { x: number; y: number; clamped: boolean } {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  // Rotate relative vector by +camYaw so camera forward (-sin, -cos) maps to minimap UP (0, -1)
  const cos = Math.cos(camYaw);
  const sin = Math.sin(camYaw);
  const rx = dx * cos - dz * sin;
  const rz = dx * sin + dz * cos;

  const scale = mapRadiusPx / Math.max(1, worldRange);
  let mx = rx * scale;
  let my = rz * scale;
  const dist = Math.hypot(mx, my);
  const maxR = mapRadiusPx - 4;
  let clamped = false;
  if (dist > maxR && dist > 0.001) {
    mx = (mx / dist) * maxR;
    my = (my / dist) * maxR;
    clamped = true;
  }
  return { x: Number(mx.toFixed(2)), y: Number(my.toFixed(2)), clamped };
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

export function shouldTriggerPrologueTwist(
  drevonHp: number,
  drevonMaxHp: number,
  drevonPhase = DREVON_TOTAL_PHASES
): boolean {
  if (drevonMaxHp <= 0) return false;
  return drevonPhase >= DREVON_TOTAL_PHASES && drevonHp <= 0;
}

export function getEnemyBrillanoDropCount(variant: 'chaser' | 'ranged' | 'brute'): number {
  if (variant === 'brute') return 5;
  if (variant === 'ranged') return 3;
  return 2;
}

export function getGoblinMaxHp(
  variant: 'chaser' | 'ranged' | 'brute',
  worldId: WorldId,
  isBoss = false
): number {
  if (isBoss) return 360;
  if (worldId === 'alba') {
    if (variant === 'brute') return 145;
    if (variant === 'ranged') return 88;
    return 80;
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
    return Math.round(28 * ((swordMult + staffMult) * 0.5));
  }
  if (weapon === 'staff') {
    return Math.round(15 * staffMult);
  }
  const base = comboStep === 3 ? 21 : 13;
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
    nextMaxHp += 25;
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
  if (itemId === 'sword') return item.cost + (Math.max(1, upgrades.swordLevel ?? 1) - 1) * 20;
  if (itemId === 'staff') return item.cost + (Math.max(1, upgrades.staffLevel ?? 1) - 1) * 20;
  if (itemId === 'vitality') return item.cost + (Math.max(1, upgrades.vitalityLevel ?? 1) - 1) * 24;
  if (itemId === 'agility') return item.cost + (Math.max(1, upgrades.agilityLevel ?? 1) - 1) * 18;
  return item.cost;
}

/** Open-world Act I milestone & completion evaluator */
export function evaluateAct1RegionProgress(progress: Act1ProgressData): {
  nextTramo: Act1Tramo;
  advanced: boolean;
  regionComplete: boolean;
} {
  const keys = getRunicKeyCount(progress);
  let nextTramo: Act1Tramo = 1;
  if (progress.explorerTalked || progress.campVisited || keys > 0 || progress.bridgeLowered) {
    nextTramo = 2;
  }
  if (keys >= ACT1_RUNIC_KEYS_TOTAL && progress.bridgeLowered) {
    nextTramo = 3;
  }
  if (progress.northDoorOpened) {
    nextTramo = 4;
  }
  if (isNorthSanctuaryTrialComplete(progress)) {
    nextTramo = 5;
  }
  const regionComplete = nextTramo === 5 && progress.nadiaClueFound;
  return {
    nextTramo,
    advanced: nextTramo > progress.tramo,
    regionComplete,
  };
}

export function sanitizeSaveData(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return null;
  const phase =
    obj.phase === 'act1_playing' ? 'act1_playing' : obj.phase === 'prologue_battle' ? 'prologue_battle' : null;
  const worldId = obj.worldId === 'alba' ? 'alba' : obj.worldId === 'sanctuary' ? 'sanctuary' : null;
  if (!phase || !worldId) return null;

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<
    string,
    unknown
  >;
  const settings: GameSettings = {
    brightness: clampBrightness(
      typeof rawSettings.brightness === 'number' ? rawSettings.brightness : DEFAULT_SETTINGS.brightness
    ),
    musicEnabled:
      typeof rawSettings.musicEnabled === 'boolean' ? rawSettings.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    subtitlesEnabled:
      typeof rawSettings.subtitlesEnabled === 'boolean'
        ? rawSettings.subtitlesEnabled
        : DEFAULT_SETTINGS.subtitlesEnabled,
    forceTouchControls:
      typeof rawSettings.forceTouchControls === 'boolean' ? rawSettings.forceTouchControls : null,
  };

  const posObj = (obj.playerPos && typeof obj.playerPos === 'object' ? obj.playerPos : {}) as Record<
    string,
    unknown
  >;
  const rawUpg = (obj.upgrades && typeof obj.upgrades === 'object' ? obj.upgrades : {}) as Record<
    string,
    unknown
  >;
  const upgrades: PlayerUpgrades = {
    swordLevel:
      typeof rawUpg.swordLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.swordLevel))) : 1,
    staffLevel:
      typeof rawUpg.staffLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(rawUpg.staffLevel))) : 1,
    vitalityLevel:
      typeof rawUpg.vitalityLevel === 'number'
        ? Math.max(1, Math.min(3, Math.floor(rawUpg.vitalityLevel)))
        : 1,
    agilityLevel:
      typeof rawUpg.agilityLevel === 'number'
        ? Math.max(1, Math.min(3, Math.floor(rawUpg.agilityLevel)))
        : 1,
  };
  const maxHp =
    typeof obj.playerMaxHp === 'number' && obj.playerMaxHp >= 100
      ? Math.min(220, Math.round(obj.playerMaxHp))
      : 100 + (upgrades.vitalityLevel - 1) * 25;

  const rawA1 = (obj.act1Progress && typeof obj.act1Progress === 'object' ? obj.act1Progress : {}) as Record<
    string,
    unknown
  >;
  const validSectors: Act1SectorId[] = ['central', 'oeste', 'este', 'sur', 'norte'];
  const parsedSector =
    typeof rawA1.currentSector === 'string' && validSectors.includes(rawA1.currentSector as Act1SectorId)
      ? (rawA1.currentSector as Act1SectorId)
      : 'central';
  const rawRelics = Array.isArray(rawA1.southRelicsCollected)
    ? rawA1.southRelicsCollected.filter((id): id is string => typeof id === 'string')
    : [];

  const act1Progress: Act1ProgressData = {
    currentSector: parsedSector,
    campVisited: Boolean(rawA1.campVisited),
    shopPurchasedInCamp: Boolean(rawA1.shopPurchasedInCamp),
    explorerTalked: Boolean(rawA1.explorerTalked),
    bridgeLowered: Boolean(rawA1.bridgeLowered),
    westTorchesSolved: Boolean(rawA1.westTorchesSolved),
    westKeyCollected: Boolean(rawA1.westKeyCollected),
    eastAmbushWave:
      typeof rawA1.eastAmbushWave === 'number'
        ? Math.max(0, Math.min(2, Math.floor(rawA1.eastAmbushWave)))
        : 0,
    eastAmbushWave1Cleared: Boolean(rawA1.eastAmbushWave1Cleared),
    eastAmbushCleared: Boolean(rawA1.eastAmbushCleared),
    eastWalkwayLowered: Boolean(rawA1.eastWalkwayLowered),
    eastKeyCollected: Boolean(rawA1.eastKeyCollected),
    southRelicsCollected: Array.from(new Set(rawRelics)).slice(0, ACT1_SOUTH_RELICS_TOTAL),
    southQuestCompleted: Boolean(rawA1.southQuestCompleted),
    northDoorOpened: Boolean(rawA1.northDoorOpened),
    northBlocksSolved: Boolean(rawA1.northBlocksSolved),
    northCrystalsSolved: Boolean(rawA1.northCrystalsSolved),
    northGuardianDefeated: Boolean(rawA1.northGuardianDefeated),
    nadiaClueFound: Boolean(rawA1.nadiaClueFound),
    tramo:
      typeof rawA1.tramo === 'number'
        ? (Math.max(1, Math.min(ACT1_TOTAL_STAGES, Math.floor(rawA1.tramo))) as Act1Tramo)
        : 1,
    tramo1EnemiesDefeated:
      typeof rawA1.tramo1EnemiesDefeated === 'number' ? Math.max(0, Math.floor(rawA1.tramo1EnemiesDefeated)) : 0,
    tramo1BrillanosCollected:
      typeof rawA1.tramo1BrillanosCollected === 'number'
        ? Math.max(0, Math.floor(rawA1.tramo1BrillanosCollected))
        : 0,
    puzzleSwitchesActivated:
      typeof rawA1.puzzleSwitchesActivated === 'number'
        ? Math.max(0, Math.min(ACT1_PUZZLE_SWITCHES_TOTAL, Math.floor(rawA1.puzzleSwitchesActivated)))
        : 0,
    ambushWave:
      typeof rawA1.ambushWave === 'number' ? Math.max(0, Math.min(2, Math.floor(rawA1.ambushWave))) : 0,
    ambushWave1Cleared: Boolean(rawA1.ambushWave1Cleared),
    ambushDefeated: Boolean(rawA1.ambushDefeated),
    relicCollected: Boolean(rawA1.relicCollected),
  };

  // Safe migration if loading an older Act I corridor save outside the new 5-sector bounds
  let px = typeof posObj.x === 'number' && Number.isFinite(posObj.x) ? posObj.x : ACT1_ZONE1_SPAWN.x;
  let pz = typeof posObj.z === 'number' && Number.isFinite(posObj.z) ? posObj.z : ACT1_ZONE1_SPAWN.z;
  if (worldId === 'alba') {
    const check = clampToAlbaWalkableRegion(px, pz, 0.55, {
      bridgeLowered: act1Progress.bridgeLowered,
      eastWalkwayLowered: act1Progress.eastWalkwayLowered,
    });
    if (check.clamped && Math.hypot(px - check.x, pz - check.z) > 12) {
      px = ACT1_ZONE1_SPAWN.x;
      pz = ACT1_ZONE1_SPAWN.z;
    } else {
      px = check.x;
      pz = check.z;
    }
  }

  return {
    version: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    phase,
    worldId,
    actNumber: typeof obj.actNumber === 'number' ? obj.actNumber : worldId === 'alba' ? 1 : 0,
    actTitle:
      typeof obj.actTitle === 'string'
        ? obj.actTitle
        : worldId === 'alba'
        ? 'Acto I: El Claro del Alba'
        : 'Prólogo: El Santuario',
    brillanos: typeof obj.brillanos === 'number' && obj.brillanos >= 0 ? Math.floor(obj.brillanos) : 0,
    elixirs:
      typeof obj.elixirs === 'number' && obj.elixirs >= 0
        ? Math.min(MAX_ELIXIRS, Math.floor(obj.elixirs))
        : 0,
    playerHp:
      typeof obj.playerHp === 'number' && obj.playerHp > 0 ? Math.min(maxHp, Math.round(obj.playerHp)) : maxHp,
    playerMaxHp: maxHp,
    defeatedEnemies:
      typeof obj.defeatedEnemies === 'number' && obj.defeatedEnemies >= 0
        ? Math.floor(obj.defeatedEnemies)
        : 0,
    playerPos: { x: px, z: pz },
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
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      subtitlesEnabled:
        typeof parsed.subtitlesEnabled === 'boolean'
          ? parsed.subtitlesEnabled
          : DEFAULT_SETTINGS.subtitlesEnabled,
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

export function computeChromaKeyPixel(
  r: number,
  g: number,
  b: number,
  mode: ChromaKeyMode
): ChromaPixelResult {
  if (mode === 'magenta') {
    const keyScore = Math.min(r, b) - g;
    if (keyScore >= 96) return { r, g, b, a: 0 };
    if (keyScore > 34) {
      const t = (96 - keyScore) / 62;
      const alpha = Math.round(t * t * 255);
      const spill = 1 - t;
      const targetNeutral = Math.min(255, g + 26);
      const nr = Math.round(r * (1 - spill * 0.65) + targetNeutral * (spill * 0.65));
      const nb = Math.round(b * (1 - spill * 0.65) + targetNeutral * (spill * 0.65));
      return { r: nr, g, b: nb, a: alpha };
    }
    return { r, g, b, a: 255 };
  }

  const maxRB = Math.max(r, b);
  const keyScore = g - maxRB;
  if (keyScore >= 86) return { r, g, b, a: 0 };
  if (keyScore > 26) {
    const t = (86 - keyScore) / 60;
    const alpha = Math.round(t * t * 255);
    const ng = Math.min(g, Math.round(maxRB + 8 * t));
    return { r, g: ng, b, a: alpha };
  }
  return { r, g, b, a: 255 };
}

export type TouchJoystickZone = 'left' | 'right' | null;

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
    act1Progress: { ...DEFAULT_ACT1_PROGRESS, southRelicsCollected: [] },
    settings: { ...settings },
  };
}
