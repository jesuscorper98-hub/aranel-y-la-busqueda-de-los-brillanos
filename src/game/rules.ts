import type {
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
};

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
    description: 'Restaura +40 PS de salud al instante.',
    cost: 10,
  },
  {
    id: 'sword',
    name: 'Forja de Filo Solar',
    description: 'Aumenta permanentemente el daño de espada (+35% por nivel).',
    cost: 22,
    maxLevel: 3,
  },
  {
    id: 'staff',
    name: 'Prisma del Báculo',
    description: 'Aumenta permanentemente el poder mágico del báculo (+35% por nivel).',
    cost: 22,
    maxLevel: 3,
  },
  {
    id: 'vitality',
    name: 'Amuleto de Vitalidad',
    description: 'Añade +20 PS máximos permanentes y cura al instante.',
    cost: 30,
    maxLevel: 3,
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

export function groundHeightAt(x: number, z: number, worldId: WorldId): number {
  const distSq = x * x + z * z;
  const dist = Math.sqrt(distSq);

  if (worldId === 'sanctuary') {
    // Flat central sanctuary clearing (radius 18m) transitioning smoothly into rolling hills
    const clearingBlend = smoothstep(16, 36, dist);
    const undulation =
      Math.sin(x * 0.085) * Math.cos(z * 0.085) * 2.4 +
      Math.sin((x + z) * 0.05) * 1.3;
    const outerRim = smoothstep(38, 66, dist) * 9.5;
    return clearingBlend * (undulation + 0.6) + outerRim;
  }

  // Act I: El Claro del Alba — gentle terraced meadow clearing with scenic hills and cliff ring
  const meadowBlend = smoothstep(10, 32, dist);
  const hills =
    Math.sin(x * 0.075 + 0.8) * Math.cos(z * 0.068 - 0.4) * 2.2 +
    Math.cos((x - z) * 0.045) * 1.1;
  const ridge = smoothstep(42, 74, dist) * 11.0;
  // Slight raised shrine plateau to the north (-Z)
  const northDist = Math.hypot(x, z + 22);
  const northPlateau = (1 - smoothstep(4, 11, northDist)) * 1.2;
  return meadowBlend * hills + ridge + northPlateau;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function computeMovementSpeed(baseSpeed: number, isCrouching: boolean, isLockedOn: boolean): number {
  let speed = baseSpeed;
  if (isCrouching) speed *= 0.56;
  if (isLockedOn) speed *= 0.85;
  return speed;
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
    return Math.round(18 * staffMult);
  }
  const base = comboStep === 3 ? 24 : 15;
  const boosted = base * swordMult;
  return Math.round(isCrouching ? boosted * 1.15 : boosted);
}

export interface BrillanoPurchaseState {
  brillanos: number;
  playerHp: number;
  playerMaxHp: number;
  upgrades: PlayerUpgrades;
}

export interface BrillanoPurchaseResult {
  ok: boolean;
  reason?: 'insufficient_funds' | 'max_level' | 'full_health' | 'unknown_item';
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

  const nextUpgrades: PlayerUpgrades = { ...state.upgrades };
  let cost = item.cost;

  if (itemId === 'sword') {
    if (nextUpgrades.swordLevel >= (item.maxLevel ?? 3)) {
      return { ok: false, reason: 'max_level', nextState: state };
    }
    cost = item.cost + (nextUpgrades.swordLevel - 1) * 14;
  } else if (itemId === 'staff') {
    if (nextUpgrades.staffLevel >= (item.maxLevel ?? 3)) {
      return { ok: false, reason: 'max_level', nextState: state };
    }
    cost = item.cost + (nextUpgrades.staffLevel - 1) * 14;
  } else if (itemId === 'vitality') {
    if (nextUpgrades.vitalityLevel >= (item.maxLevel ?? 3)) {
      return { ok: false, reason: 'max_level', nextState: state };
    }
    cost = item.cost + (nextUpgrades.vitalityLevel - 1) * 16;
  } else if (itemId === 'potion' && state.playerHp >= state.playerMaxHp) {
    return { ok: false, reason: 'full_health', nextState: state };
  }

  if (state.brillanos < cost) {
    return { ok: false, reason: 'insufficient_funds', nextState: state };
  }

  let nextHp = state.playerHp;
  let nextMaxHp = state.playerMaxHp;

  if (itemId === 'potion') {
    nextHp = Math.min(nextMaxHp, nextHp + 40);
  } else if (itemId === 'sword') {
    nextUpgrades.swordLevel += 1;
  } else if (itemId === 'staff') {
    nextUpgrades.staffLevel += 1;
  } else if (itemId === 'vitality') {
    nextUpgrades.vitalityLevel += 1;
    nextMaxHp += 20;
    nextHp = Math.min(nextMaxHp, nextHp + 20);
  }

  return {
    ok: true,
    nextState: {
      brillanos: state.brillanos - cost,
      playerHp: nextHp,
      playerMaxHp: nextMaxHp,
      upgrades: nextUpgrades,
    },
  };
}

export function getShopItemCurrentCost(itemId: BrillanoShopItemId, upgrades: PlayerUpgrades): number {
  const item = BRILLANO_SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) return 0;
  if (itemId === 'sword') return item.cost + (Math.max(1, upgrades.swordLevel) - 1) * 14;
  if (itemId === 'staff') return item.cost + (Math.max(1, upgrades.staffLevel) - 1) * 14;
  if (itemId === 'vitality') return item.cost + (Math.max(1, upgrades.vitalityLevel) - 1) * 16;
  return item.cost;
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
  };
  const maxHp =
    typeof obj.playerMaxHp === 'number' && obj.playerMaxHp >= 100
      ? Math.min(200, Math.round(obj.playerMaxHp))
      : 100 + (upgrades.vitalityLevel - 1) * 20;

  return {
    version: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    phase,
    worldId,
    actNumber: typeof obj.actNumber === 'number' ? obj.actNumber : worldId === 'alba' ? 1 : 0,
    actTitle: typeof obj.actTitle === 'string' ? obj.actTitle : worldId === 'alba' ? 'Acto I: El Claro del Alba' : 'Prólogo: El Santuario',
    brillanos: typeof obj.brillanos === 'number' && obj.brillanos >= 0 ? Math.floor(obj.brillanos) : 0,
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
    playerHp: 100,
    playerMaxHp: 100,
    defeatedEnemies: 0,
    playerPos: { x: -1.6, z: 5.2 },
    upgrades: { ...DEFAULT_UPGRADES },
    drevonPhase: 1,
    settings: { ...settings },
  };
}


