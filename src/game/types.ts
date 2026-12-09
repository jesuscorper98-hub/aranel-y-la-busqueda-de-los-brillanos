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

export type Act1SectorId = 'central' | 'oeste' | 'este' | 'sur' | 'norte';

export type EnemyArchetype = 'scout' | 'shield' | 'lancer';

export interface GameSettings {
  brightness: number; // 0.6 to 1.8, default 1.08
  musicEnabled: boolean;
  subtitlesEnabled: boolean;
  forceTouchControls: boolean | null; // null = auto detect
}

export interface SubtitleState {
  speaker: 'ARANEL' | 'NADIA' | 'DREVON' | 'BRAM' | 'EXPLORADOR' | 'NARRADOR' | '';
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
  // Open 5-Sector Zelda Region progress
  currentSector: Act1SectorId;
  campVisited: boolean;
  shopPurchasedInCamp: boolean;
  explorerTalked: boolean;
  bridgeLowered: boolean;
  westTorchesSolved: boolean;
  westKeyCollected: boolean;
  eastAmbushWave: number; // 0 = not started, 1 = Wave 1, 2 = Wave 2
  eastAmbushWave1Cleared: boolean;
  eastAmbushCleared: boolean;
  eastWalkwayLowered: boolean;
  eastKeyCollected: boolean;
  southRelicsCollected: string[]; // 0..3 relic IDs
  southQuestCompleted: boolean;
  northDoorOpened: boolean;
  northBlocksSolved: boolean;
  northCrystalsSolved: boolean;
  northGuardianDefeated: boolean;
  nadiaClueFound: boolean;
  // Legacy summary counters kept in sync for backwards compatibility
  tramo: Act1Tramo;
  tramo1EnemiesDefeated: number;
  tramo1BrillanosCollected: number;
  puzzleSwitchesActivated: number;
  ambushWave: number;
  ambushWave1Cleared: boolean;
  ambushDefeated: boolean;
  relicCollected: boolean;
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

export type InteractPromptId =
  | 'camp_merchant'
  | 'camp_explorer'
  | 'bridge_mechanism'
  | 'west_key_chest'
  | 'east_walkway_switch'
  | 'east_key_chest'
  | 'north_sealed_door'
  | 'nadia_clue'
  | 'northern_gate';

export interface InteractPromptState {
  id: InteractPromptId;
  label: string;
  hintDesktop: string;
  hintTouch: string;
}

export type MinimapMarkerKind =
  | 'camp'
  | 'explorer'
  | 'bridge'
  | 'key'
  | 'relic'
  | 'gate'
  | 'mirador'
  | 'torch'
  | 'switch'
  | 'enemy';

export interface MinimapMarker {
  id: string;
  x: number;
  z: number;
  kind: MinimapMarkerKind;
  completed?: boolean;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  camYaw: number;
  sector: Act1SectorId;
  sectorLabel: string;
  bridgeLowered: boolean;
  eastWalkwayLowered: boolean;
  northDoorOpened: boolean;
  markers: MinimapMarker[];
}

export interface ActivePuzzleTimer {
  label: string;
  remaining: number;
  total: number;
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
  act1Sector: Act1SectorId;
  act1SectorLabel: string;
  runicKeysCount: number;
  runicKeysTotal: number;
  southRelicsCount: number;
  southRelicsTotal: number;
  mainQuestSummary: string;
  sideQuestSummary: string;
  activePuzzleTimer: ActivePuzzleTimer | null;
  minimap: MinimapSnapshot | null;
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
  moveY: number; // -1..1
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
