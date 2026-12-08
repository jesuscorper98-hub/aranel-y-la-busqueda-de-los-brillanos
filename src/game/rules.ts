import type { CampaignActInfo, DeviceKind, GameSettings, SaveData, WorldId } from './types';

export const SAVE_STORAGE_KEY = 'aranel_brillanos_save_v1';
export const SETTINGS_STORAGE_KEY = 'aranel_brillanos_settings_v1';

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
    summary: 'Aranel y Nadia defienden los Brillanos del ataque aéreo de Drevon y sus duendecillos.',
    playable: true,
  },
  {
    id: 1,
    code: 'Acto I',
    title: 'El Despertar del Claro del Alba',
    estimatedHours: '8 h',
    summary: 'Tras el rapto de Nadia, Aranel despierta en el Valle de los Ecos y rastrea los primeros fragmentos.',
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
    summary: 'Batalla final definitiva contra Drevon para restaurar los Brillanos del mundo.',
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

export function shouldTriggerPrologueTwist(drevonHp: number, drevonMaxHp: number): boolean {
  if (drevonMaxHp <= 0) return false;
  return drevonHp / drevonMaxHp <= 0.25;
}

export function computeAttackDamage(
  weapon: 'sword' | 'staff' | 'special',
  comboStep: number,
  isCrouching: boolean
): number {
  if (weapon === 'special') return 28;
  if (weapon === 'staff') return 18;
  const base = comboStep === 3 ? 24 : 15;
  return isCrouching ? Math.round(base * 1.15) : base;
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

  return {
    version: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    phase,
    worldId,
    actNumber: typeof obj.actNumber === 'number' ? obj.actNumber : worldId === 'alba' ? 1 : 0,
    actTitle: typeof obj.actTitle === 'string' ? obj.actTitle : worldId === 'alba' ? 'Acto I: El Claro del Alba' : 'Prólogo: El Santuario',
    brillanos: typeof obj.brillanos === 'number' && obj.brillanos >= 0 ? Math.floor(obj.brillanos) : 0,
    playerHp: typeof obj.playerHp === 'number' && obj.playerHp > 0 ? Math.min(100, Math.round(obj.playerHp)) : 100,
    playerMaxHp: typeof obj.playerMaxHp === 'number' && obj.playerMaxHp > 0 ? Math.round(obj.playerMaxHp) : 100,
    defeatedEnemies: typeof obj.defeatedEnemies === 'number' && obj.defeatedEnemies >= 0 ? Math.floor(obj.defeatedEnemies) : 0,
    playerPos: {
      x: typeof posObj.x === 'number' && Number.isFinite(posObj.x) ? posObj.x : 0,
      z: typeof posObj.z === 'number' && Number.isFinite(posObj.z) ? posObj.z : 6,
    },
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
    settings: { ...settings },
  };
}


