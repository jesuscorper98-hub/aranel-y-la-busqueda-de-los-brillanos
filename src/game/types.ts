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

export type Act1Tramo = 1 | 2 | 3 | 4 | 5;

export interface GameSettings {
  brightness: number; // 0.6 to 1.8, default 1.05
  musicEnabled: boolean;
  subtitlesEnabled: boolean;
  forceTouchControls: boolean | null; // null = auto detect
}

export interface SubtitleState {
  speaker: 'ARANEL' | 'NADIA' | 'DREVON' | 'BRAM' | 'NARRADOR' | '';
  text: string;
  accent?: 'crimson' | 'cyan' | 'violet' | 'gold' | 'emerald';
}

export interface PlayerUpgrades {
  swordLevel: number; // 1..3
  staffLevel: number; // 1..3
  vitalityLevel: number; // 1..3
  agilityLevel: number; // 1..3 (speed & stamina regen)
}

export type BrillanoShopItemId = 'potion' | 'elixir' | 'sword' | 'staff' | 'vitality' | 'agility';

export interface BrillanoShopItem {
  id: BrillanoShopItemId;
  name: string;
  description: string;
  cost: number;
  maxLevel?: number;
  category: 'consumable' | 'upgrade';
}

export interface Act1ProgressData {
  tramo: Act1Tramo;
  tramo1EnemiesDefeated: number;
  tramo1BrillanosCollected: number;
  campVisited: boolean;
  shopPurchasedInCamp: boolean;
  puzzleSwitchesActivated: number; // 0..3
  ambushWave: number; // 0 = not started, 1 = Wave 1 active, 2 = Wave 2 active/complete
  ambushWave1Cleared: boolean;
  ambushDefeated: boolean;
  relicCollected: boolean;
  nadiaClueFound: boolean;
}

export interface SaveData {
  version: number;
  savedAt: string;
  phase: 'prologue_battle' | 'act1_playing';
  worldId: WorldId;
  actNumber: number;
  actTitle: string;
  brillanos: number;
  elixirs?: number;
  playerHp: number;
  playerMaxHp: number;
  defeatedEnemies: number;
  playerPos: { x: number; z: number };
  upgrades?: PlayerUpgrades;
  drevonPhase?: number;
  act1Progress?: Act1ProgressData;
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

export interface InteractPromptState {
  id: 'camp_merchant' | 'nadia_clue' | 'northern_gate';
  label: string;
  hintDesktop: string;
  hintTouch: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  worldId: WorldId;
  paused: boolean;
  playerHp: number;
  playerMaxHp: number;
  stamina: number;
  brillanos: number;
  elixirs: number;
  upgrades: PlayerUpgrades;
  act1Tramo: Act1Tramo;
  act1TramoLabel: string;
  act1Progress: Act1ProgressData;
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
  drevonPhase: number; // 1..4
  drevonTotalPhases: number; // 4
  drevonShieldActive: boolean;
  waveEnemiesRemaining: number;
  waveEnemiesTotal: number;
  showBossBar: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  showMiniBossBar: boolean;
  nadiaPresent: boolean;
  interactPrompt: InteractPromptState | null;
  objectiveTitle: string;
  objectiveDetail: string;
  nextChapterHint: string;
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
  | 'focus' // ZL
  | 'interact'
  | 'useElixir';
