export type GamePhase =
  | 'title'
  | 'prologue_intro'
  | 'prologue_battle'
  | 'prologue_twist'
  | 'act1_transition'
  | 'act1_wakeup'
  | 'act1_playing'
  | 'gameover'
  | 'act1_complete';

export type WorldId = 'sanctuary' | 'alba';

export type DeviceKind = 'desktop' | 'tablet' | 'mobile';

export interface GameSettings {
  brightness: number; // 0.6 to 1.8, default 1.05
  musicEnabled: boolean;
  subtitlesEnabled: boolean;
  forceTouchControls: boolean | null; // null = auto detect
}

export interface SubtitleState {
  speaker: 'ARANEL' | 'NADIA' | 'DREVON' | 'NARRADOR' | '';
  text: string;
  accent?: 'crimson' | 'cyan' | 'violet' | 'gold';
}

export interface SaveData {
  version: number;
  savedAt: string;
  phase: 'prologue_battle' | 'act1_playing';
  worldId: WorldId;
  actNumber: number;
  actTitle: string;
  brillanos: number;
  playerHp: number;
  playerMaxHp: number;
  defeatedEnemies: number;
  playerPos: { x: number; z: number };
  settings: GameSettings;
}

export interface CampaignActInfo {
  id: number;
  code: string;
  title: string;
  estimatedHours: string;
  summary: string;
  playable: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  worldId: WorldId;
  paused: boolean;
  playerHp: number;
  playerMaxHp: number;
  stamina: number;
  brillanos: number;
  act1BrillanosTarget: number;
  act1BrillanosCollected: number;
  defeatedEnemies: number;
  act1EnemiesTarget: number;
  act1EnemiesDefeated: number;
  isCrouching: boolean;
  isLockedOn: boolean;
  activeWeapon: 'sword' | 'staff';
  drevonHp: number;
  drevonMaxHp: number;
  showBossBar: boolean;
  nadiaPresent: boolean;
  objectiveTitle: string;
  objectiveDetail: string;
  subtitle: SubtitleState | null;
  blackFadeOpacity: number;
  narrativeOverlayText: string;
  canSkipCinematic: boolean;
  elapsedSeconds: number;
  damageTaken: number;
}

export interface TouchInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward is -1 or +1 normalized cleanly)
  lookX: number; // -1..1
  lookY: number; // -1..1
}

export type ActionButtonName =
  | 'attackSword' // ZR
  | 'attackStaff' // Square
  | 'jump' // X
  | 'crouch' // Circle
  | 'special' // Triangle
  | 'focus'; // ZL
