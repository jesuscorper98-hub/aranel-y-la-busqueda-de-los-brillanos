import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  createAncientArchway,
  createAranelRig,
  createBotw3dWorldBackdrop,
  createBrillanoMesh,
  createBrillanoShrine,
  createCrackedBoulder,
  createCrystalSwitchPillar,
  createDestructibleProp,
  createDrawbridgeDeck,
  createDrawbridgeMechanism,
  createDrevonRig,
  createGoblinRig,
  createHighlightedBrillanoRelic,
  createInjuredExplorerNpc,
  createLostRelicPedestal,
  createLushFoliagePatch,
  createMerchantCamp,
  createNadiaClueMesh,
  createNadiaRig,
  createNaturalTree,
  createOrganicBoulder,
  createPressurePlate,
  createPushableRunicBlock,
  createRunicChest,
  createRunicTorchBrazier,
  createSealedRunicDoor,
  createStandingRunestone,
  createStonePlatform,
  createZoneBarrierGate,
  type CrystalSwitchRef,
  type DrawbridgeDeckRef,
  type DrawbridgeMechanismRef,
  type DrevonRig,
  type GoblinRig,
  type HumanoidRig,
  type InjuredExplorerRef,
  type LostRelicPedestalRef,
  type MerchantCampRef,
  type PressurePlateRef,
  type PushableRunicBlockRef,
  type RunicChestRef,
  type RunicTorchBrazierRef,
  type SealedRunicDoorRef,
  type ZoneBarrierGateRef,
} from './models';
import {
  ACT1_BRIDGE_LEVER_POS,
  ACT1_CAMP_POS,
  ACT1_EAST_AMBUSH_TRIGGER_X,
  ACT1_EAST_KEY_CHEST_POS,
  ACT1_EAST_WALKWAY_SWITCH_POS,
  ACT1_EXPLORER_POS,
  ACT1_NADIA_CLUE_POS,
  ACT1_NORTH_BLOCKS_INITIAL,
  ACT1_NORTH_CRYSTALS,
  ACT1_NORTH_DOOR_POS,
  ACT1_NORTH_GATE_POS,
  ACT1_NORTH_INNER_GATE_POS,
  ACT1_NORTH_PLATES,
  ACT1_PLATFORMS,
  ACT1_RELIC_POS,
  ACT1_RUNIC_KEYS_TOTAL,
  ACT1_SECTOR_LABELS,
  ACT1_SECTOR_SHORT,
  ACT1_SOUTH_RELICS,
  ACT1_SOUTH_RELICS_TOTAL,
  ACT1_TRAMO1_BRILLANOS_TARGET,
  ACT1_TRAMO1_ENEMIES_TARGET,
  ACT1_WEST_KEY_CHEST_POS,
  ACT1_WEST_SEAL_POS,
  ACT1_WEST_TORCHES,
  ACT1_WEST_TORCH_DURATION,
  ACT1_ZONE1_SPAWN,
  ALBA_WALKABLE_ZONES,
  DEFAULT_ACT1_PROGRESS,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  DREVON_TOTAL_PHASES,
  advanceWestTorchPuzzle,
  canOpenNorthSealedDoor,
  checkPlatformEdgeMantle,
  computeAttackDamage,
  computeExposureFromBrightness,
  computeMovementSpeed,
  computeStaminaRegenRate,
  detectDeviceProfile,
  evaluateAct1RegionProgress,
  evaluatePressurePlates,
  getAct1SectorAt,
  getAlbaBaseElevation,
  getDrevonWaveSpec,
  getEnemyBrillanoDropCount,
  getGoblinMaxHp,
  getRunicKeyCount,
  getTacticalEnemyBrillanoDrop,
  getTacticalEnemyDamage,
  getTacticalEnemyMaxHp,
  groundHeightAt,
  isAttackBlockedByShield,
  isNorthSanctuaryTrialComplete,
  resolveAdaptiveQualityProfile,
  resolveBrillanoPurchase,
  resolveDrevonPhaseDamage,
  resolveSolidCollisionsXZ,
  surfaceHeightAt,
  type AdaptiveQualityProfile,
  type AlbaWorldConstraintState,
  type BoxCollider,
  type CircleCollider,
} from './rules';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import type {
  Act1ProgressData,
  Act1SectorId,
  Act1Tramo,
  ActionButtonName,
  ActivePuzzleTimer,
  BrillanoShopItemId,
  EnemyArchetype,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InteractPromptState,
  MinimapMarker,
  MinimapSnapshot,
  PlayerUpgrades,
  SaveData,
  SubtitleState,
  TouchInputState,
  WorldId,
} from './types';

interface GoblinEntity {
  id: number;
  variant: 'chaser' | 'ranged' | 'brute';
  archetype?: EnemyArchetype;
  sector?: Act1SectorId;
  tag?: 'patrol' | 'east_ambush' | 'north_guardian' | 'chief';
  isBoss?: boolean;
  rig: GoblinRig;
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'approach' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  hitFlash: number;
  koTimer: number;
  gaitPhase: number;
  chargeDir?: THREE.Vector3;
  chargeAction?: 'bolt' | 'spear_charge';
}

interface DestructibleEntity {
  id: number;
  kind: 'crate' | 'urn' | 'cracked_rock';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  destroyed: boolean;
  dropCount: number;
}

interface CrystalSwitchEntity {
  id: number;
  key: string;
  ref: CrystalSwitchRef;
  pos: THREE.Vector3;
  activated: boolean;
}

interface BrillanoEntity {
  id: number;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  collected: boolean;
  phaseOffset: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  life: number;
}

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 84;
const PLAYABLE_RADIUS_SANCTUARY = 29;

// Reusable scratch math objects (Zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onAutoSave?: (save: SaveData) => void;
  private onRequestOpenShop?: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private quality: AdaptiveQualityProfile;
  private audio: GameAudio;
  private isSoftwareGl: boolean;
  private clouds3D: THREE.Group[] = [];
  private staffCastAnimTimer = 0;
  private crouchBlend = 0;
  private standUpTimer = 0;
  private landTimer = 0;
  private autoSaveAcc = 0;
  private windTimeUniform = { value: 0 };
  private firefliesMesh: THREE.InstancedMesh | null = null;
  private fireflySeeds: { x: number; y: number; z: number; phase: number; amp: number }[] = [];

  // Lights
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // World containers
  private worldGroup = new THREE.Group();
  private sanctuaryWorld = new THREE.Group();
  private albaWorld = new THREE.Group();
  private actorGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  // Act I 5-Sector Zelda Region landmark refs & dynamic mechanisms
  private merchantCampRef: MerchantCampRef | null = null;
  private injuredExplorerRef: InjuredExplorerRef | null = null;
  private northBridgeLeverRef: DrawbridgeMechanismRef | null = null;
  private northDrawbridgeRef: DrawbridgeDeckRef | null = null;
  private eastWalkwaySwitchRef: DrawbridgeMechanismRef | null = null;
  private eastWalkwayDeckRef: DrawbridgeDeckRef | null = null;
  private westTorches: Array<{ id: string; ref: RunicTorchBrazierRef; pos: THREE.Vector3; lit: boolean }> = [];
  private westTorchTimer = 0;
  private westSealGateRef: ZoneBarrierGateRef | null = null;
  private westSealBox: BoxCollider | null = null;
  private westKeyChestRef: RunicChestRef | null = null;
  private eastKeyChestRef: RunicChestRef | null = null;
  private southRelics: Array<{ id: string; ref: LostRelicPedestalRef; pos: THREE.Vector3; collected: boolean }> = [];
  private northSealedDoorRef: SealedRunicDoorRef | null = null;
  private northDoorBox: BoxCollider | null = null;
  private northInnerGateRef: ZoneBarrierGateRef | null = null;
  private northInnerGateBox: BoxCollider | null = null;
  private pushBlocks: Array<{ id: string; ref: PushableRunicBlockRef; pos: THREE.Vector3; locked: boolean }> = [];
  private pressurePlates: Array<{ id: string; ref: PressurePlateRef; pos: THREE.Vector3; active: boolean }> = [];
  private nadiaClueMesh: THREE.Group | null = null;
  private highlightedRelicMesh: THREE.Group | null = null;
  private destructibles: DestructibleEntity[] = [];
  private crystalSwitches: CrystalSwitchEntity[] = [];
  private eastAmbushSpawned = false;
  private northGuardiansSpawned = false;
  private albaBackdropGroup: THREE.Group | null = null;
  private sanctuaryCircles: CircleCollider[] = [];
  private sanctuaryBoxes: BoxCollider[] = [];
  private albaCircles: CircleCollider[] = [];
  private albaBoxes: BoxCollider[] = [];
  private announcedSectors = new Set<Act1SectorId>();
  private lastSector: Act1SectorId = 'central';
  private shieldDeflectHintShown = false;
  private lastPlayerCollided = false;

  // Main characters
  private aranel: HumanoidRig;
  private nadia: HumanoidRig;
  private drevon: DrevonRig;

  // Pooled particles
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Dynamic entities
  private goblins: GoblinEntity[] = [];
  private brillanos: BrillanoEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private nextEntityId = 1;

  // State machine
  private phase: GamePhase = 'title';
  private worldId: WorldId = 'sanctuary';
  private paused = false;
  private orientationBlocked = false;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 7);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private playerHp = 100;
  private playerMaxHp = 100;
  private stamina = 100;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private isCrouching = false;
  private isLockedOn = false;
  private activeWeapon: 'sword' | 'staff' = 'sword';
  private attackState: 'none' | 'windup' | 'active' | 'recover' = 'none';
  private attackTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private attackHitSet = new Set<number>();
  private staffCooldown = 0;
  private specialCooldown = 0;
  private playerHitFlash = 0;
  private playerInvuln = 0;
  private playerSquash = new THREE.Vector3(1, 1, 1);
  private playerGait = 0;
  private playerTurnBank = 0;
  private prevPlayerYaw = Math.PI;
  private upgrades: PlayerUpgrades = { ...DEFAULT_UPGRADES };

  // Nadia companion state
  private nadiaPos = new THREE.Vector3(-2.6, 0, 5.5);
  private nadiaYaw = Math.PI * 0.85;
  private nadiaPresent = true;
  private nadiaAttackTimer = 0;
  private nadiaGait = 0;
  private nadiaBanterTimer = 6;

  // Drevon 4-phase boss state (Arcane Shield blocks damage until wave enemies are defeated!)
  private drevonPos = new THREE.Vector3(0, 4.2, -10.5);
  private drevonYaw = 0;
  private drevonHp = 320;
  private drevonMaxHp = 320;
  private drevonPhase = 1;
  private drevonShieldActive = true;
  private waveEnemiesTotal = 3;
  private shieldWarningCooldown = 0;
  private drevonPresent = true;
  private drevonState: 'hover' | 'telegraph_slam' | 'slam' | 'bolt' | 'recover' = 'hover';
  private drevonStateTimer = 2.2;
  private drevonHitFlash = 0;
  private drevonHoverBase = new THREE.Vector3(0, 2.2, -6);

  // Progression & currency stats
  private brillanosCount = 0;
  private elixirsCount = 0;
  private act1Progress: Act1ProgressData = { ...DEFAULT_ACT1_PROGRESS };
  private interactPrompt: InteractPromptState | null = null;
  private act1BrillanosCollected = 0;
  private act1BrillanosTarget = ACT1_TRAMO1_BRILLANOS_TARGET;
  private defeatedEnemies = 0;
  private act1EnemiesDefeated = 0;
  private act1EnemiesTarget = ACT1_TRAMO1_ENEMIES_TARGET;
  private elapsedSeconds = 0;
  private damageTaken = 0;

  // Cinematics & subtitles
  private cinematicTimer = 0;
  private subtitle: SubtitleState | null = null;
  private subtitleTimeout = 0;
  private blackFadeOpacity = 0;
  private narrativeOverlayText = '';

  // Camera rig
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 8.4;
  private camCurrentPos = new THREE.Vector3(0, 5, 16);
  private camCurrentLook = new THREE.Vector3(0, 1.5, 0);
  private trauma = 0;
  private hitstopTimer = 0;

  // Input state
  private keys = new Set<string>();
  private touchInput: TouchInputState = { moveX: 0, moveY: 0, lookX: 0, lookY: 0 };
  private isMouseDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastTimeMs = performance.now();
  private hudEmitAcc = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onAutoSave?: (save: SaveData) => void,
    onRequestOpenShop?: () => void
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onAutoSave = onAutoSave;
    this.onRequestOpenShop = onRequestOpenShop;
    this.isSoftwareGl = detectSoftwareWebGL();
    const deviceKind = detectDeviceProfile(
      window.innerWidth,
      window.innerHeight,
      navigator.maxTouchPoints ?? 0,
      window.matchMedia?.('(pointer: coarse)').matches ?? false
    );
    this.quality = resolveAdaptiveQualityProfile(deviceKind, this.isSoftwareGl, window.devicePixelRatio || 1);
    this.audio = new GameAudio();
    this.audio.setEnabled(this.settings.musicEnabled);

    // Renderer setup using Adaptive 4K quality profile
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = computeExposureFromBrightness(this.settings.brightness);
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.shadowMap.enabled = this.quality.enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 200);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x233858);
    this.scene.fog = new THREE.FogExp2(0x526a86, 0.0072);

    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.15, 420);

    // Mandatory studio PBR environment reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Balanced warm sunset key + cool twilight sky fill & rim lighting (BoTW vibrant palette)
    this.hemiLight = new THREE.HemisphereLight(0x98ccff, 0x35582e, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdea4, 1.85);
    this.sunLight.position.set(18, 24, 24);
    this.sunLight.castShadow = this.quality.enableShadows;
    this.sunLight.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x88c0ff, 0.92);
    this.rimLight.position.set(-20, 15, -24);
    this.scene.add(this.rimLight);

    // Procedural Zelda cel-shading & PBR surface textures
    const maxAniso = Math.min(this.quality.anisotropyCap, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createProceduralTextures(maxAniso);

    // Build both outdoor true-3D Zelda highland worlds
    this.scene.add(this.worldGroup, this.actorGroup, this.fxGroup);
    this.buildSanctuaryWorld();
    this.buildAlbaWorld();
    this.buildAmbientFireflies();
    this.worldGroup.add(this.sanctuaryWorld, this.albaWorld);
    this.albaWorld.visible = false;

    // Build primary articulated cel-shaded 3D characters
    this.aranel = createAranelRig(this.textures);
    this.nadia = createNadiaRig(this.textures);
    this.drevon = createDrevonRig(this.textures);
    this.actorGroup.add(this.aranel.root, this.nadia.root, this.drevon.root);

    // Build pooled particle InstancedMesh
    const pGeo = new THREE.OctahedronGeometry(0.14, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.fxGroup.add(this.particleMesh);

    // Stage initial Title Screen diorama
    this.enterTitleScene();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input & resize listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.emitHud();
    this.lastTimeMs = performance.now();
    // Immediate synchronous first paint so canvas is never blank on initial load or ?autostart=1
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private buildTerrainMesh(worldId: WorldId): THREE.Mesh {
    const geo =
      worldId === 'alba'
        ? new THREE.PlaneGeometry(340, 340, 86, 86)
        : new THREE.PlaneGeometry(160, 160, 52, 52);
    geo.rotateX(-Math.PI / 2);
    if (worldId === 'alba') {
      // Span x ∈ [-170, +170], z ∈ [-186, +154] covering all 5 interconnected sectors cleanly
      geo.translate(0, 0, -16);
    }
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeightAt(x, z, worldId));
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: worldId === 'sanctuary' ? this.textures.grassSanctuaryMap : this.textures.grassAlbaMap,
      bumpMap: this.textures.grassBumpMap,
      bumpScale: 0.08,
      roughness: 0.9,
      metalness: 0.02,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildGrassField(worldId: WorldId, parent: THREE.Group): void {
    // Breath-of-the-Wild GPU wind-swaying instanced painterly botanical meadow tufts (zero spiky low-poly cones!)
    const tuftGeo = new THREE.PlaneGeometry(0.95, 0.56);
    tuftGeo.translate(0, 0.24, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      map: this.textures.foliageCardMap,
      color: worldId === 'sanctuary' ? 0x629644 : 0x94b84a,
      emissive: new THREE.Color(worldId === 'sanctuary' ? 0x162a10 : 0x263612),
      emissiveIntensity: 0.24,
      alphaTest: 0.34,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this.windTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float bend = clamp(position.y / 0.56, 0.0, 1.0);
          float phase = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.35;
          transformed.x += sin(uWindTime * 2.0 + phase) * 0.12 * bend * bend;
          transformed.z += cos(uWindTime * 1.6 + phase * 1.2) * 0.08 * bend * bend;`
        );
    };

    const count = worldId === 'alba' ? Math.round(this.quality.grassCount * 1.8) : this.quality.grassCount;
    const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
    inst.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let i = 0; i < count; i++) {
      let x = 0;
      let z = 0;
      if (worldId === 'sanctuary') {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const dist = 10.2 + Math.sqrt((i + 1) / count) * 28.5;
        x = Math.cos(ang) * dist;
        z = Math.sin(ang) * dist;
      } else {
        // Scatter lush meadow tufts across all 5 open-world sectors
        const grassZones = ALBA_WALKABLE_ZONES.filter(
          (zRect) => zRect.id !== 'north_drawbridge' && zRect.id !== 'east_walkway' && zRect.id !== 'north_sanctuary'
        );
        const zone = grassZones[i % grassZones.length];
        const h1 = Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1;
        const h2 = Math.abs(Math.sin(i * 78.233 + 3.7) * 43758.5453) % 1;
        x = zone.minX + 2.2 + h1 * Math.max(2, zone.maxX - zone.minX - 4.4);
        z = zone.minZ + 2.2 + h2 * Math.max(2, zone.maxZ - zone.minZ - 4.4);
      }
      const y = groundHeightAt(x, z, worldId);

      dummy.position.set(x, y - 0.06, z);
      dummy.rotation.set(0.12, (i * 1.73) % (Math.PI * 2), 0);
      const s = 0.72 + ((i * 17) % 10) * 0.065;
      dummy.scale.set(s * 1.15, s * 0.88, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      col.setHSL(
        worldId === 'sanctuary' ? 0.275 + (i % 5) * 0.012 : 0.225 + (i % 5) * 0.014,
        0.42,
        0.36 + (i % 4) * 0.045
      );
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
  }

  private buildAmbientFireflies(): void {
    const count = this.quality.fireflyCount;
    const geo = new THREE.OctahedronGeometry(0.08, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.frustumCulled = false;
    const col = new THREE.Color();

    this.fireflySeeds = [];
    for (let i = 0; i < count; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const dist = 2.5 + Math.sqrt((i + 1) / count) * 24;
      this.fireflySeeds.push({
        x: Math.cos(ang) * dist,
        y: 0.75 + (i % 7) * 0.55,
        z: Math.sin(ang) * dist - 2.5,
        phase: i * 1.37,
        amp: 0.45 + (i % 4) * 0.2,
      });
      col.setHex(i % 3 === 0 ? 0x76f4ff : 0xffe484);
      inst.setColorAt(i, col);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.firefliesMesh = inst;
    this.fxGroup.add(inst);
  }

  private updateAmbientFireflies(time: number): void {
    if (!this.firefliesMesh) return;
    const baseX = this.worldId === 'alba' ? this.playerPos.x : 0;
    const baseZ = this.worldId === 'alba' ? this.playerPos.z : 0;
    for (let i = 0; i < this.fireflySeeds.length; i++) {
      const f = this.fireflySeeds[i];
      const px = baseX + f.x + Math.sin(time * 0.55 + f.phase) * f.amp;
      const py = f.y + Math.sin(time * 1.25 + f.phase * 1.3) * 0.45;
      const pz = baseZ + f.z + Math.cos(time * 0.48 + f.phase) * f.amp;
      const pulse = 0.65 + 0.45 * Math.sin(time * 2.8 + f.phase);
      _mat4.compose(_v1.set(px, py, pz), _quat.identity(), _scaleVec.setScalar(pulse));
      this.firefliesMesh.setMatrixAt(i, _mat4);
    }
    this.firefliesMesh.instanceMatrix.needsUpdate = true;
  }

  private buildSanctuaryWorld(): void {
    this.sanctuaryCircles = [];
    this.sanctuaryBoxes = [];

    // True 3D Zelda Breath-of-the-Wild alpine mountains, fairytale castle, sky dome & volumetric clouds
    const backdrop = createBotw3dWorldBackdrop('sanctuary', this.textures);
    this.sanctuaryWorld.add(backdrop.group);
    this.clouds3D.push(...backdrop.clouds);
    this.sanctuaryWorld.add(this.buildTerrainMesh('sanctuary'));

    // Natural Voronoi mossy flagstones feathered seamlessly into the meadow grass
    const cobbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.cobbleMap,
      bumpMap: this.textures.cobbleBumpMap,
      bumpScale: 0.14,
      alphaMap: this.textures.cobbleAlphaMap,
      transparent: true,
      roughness: 0.88,
      depthWrite: false,
    });
    const plazaGeo = new THREE.PlaneGeometry(25, 25);
    plazaGeo.rotateX(-Math.PI / 2);
    const plaza = new THREE.Mesh(plazaGeo, cobbleMat);
    plaza.position.y = 0.02;
    plaza.receiveShadow = true;
    this.sanctuaryWorld.add(plaza);

    // Ornate weathered stone Brillanos Shrine Altar (SOLID)
    const shrine = createBrillanoShrine(this.textures);
    shrine.position.set(0, groundHeightAt(0, -1.8, 'sanctuary'), -1.8);
    this.sanctuaryWorld.add(shrine);
    this.sanctuaryCircles.push({ id: 'sanctuary_shrine', x: 0, z: -1.8, radius: 2.35 });

    // Curved Romanesque/Gothic Mossy Stone Archway with solid columns
    const arch = createAncientArchway(this.textures);
    arch.position.set(0, groundHeightAt(0, -15.5, 'sanctuary'), -15.5);
    this.sanctuaryWorld.add(arch);
    this.sanctuaryCircles.push(
      { id: 'sanctuary_arch_l', x: -4.2, z: -15.5, radius: 1.15 },
      { id: 'sanctuary_arch_r', x: 4.2, z: -15.5, radius: 1.15 }
    );

    // Warm golden lantern point light beneath the archway + soft cyan shrine glow (budget: 2 lights)
    const archWarmGlow = new THREE.PointLight(0xffb454, 18, 24, 1.8);
    archWarmGlow.position.set(0, 4.4, -14.2);
    this.sanctuaryWorld.add(archWarmGlow);

    const shrineCyanGlow = new THREE.PointLight(0x58e8ff, 12, 16, 1.8);
    shrineCyanGlow.position.set(0, 2.2, -1.8);
    this.sanctuaryWorld.add(shrineCyanGlow);

    // Glowing cyan standing runestones flanking the sanctuary clearing (SOLID)
    const runestonePositions: [number, number, number][] = [
      [-8.8, -4.5, 0.45],
      [9.2, -5.2, -0.5],
      [-7.4, 6.2, 0.8],
      [8.0, 5.4, -0.75],
    ];
    runestonePositions.forEach(([rx, rz, ry], idx) => {
      const rune = createStandingRunestone(this.textures, 0.94);
      rune.position.set(rx, groundHeightAt(rx, rz, 'sanctuary'), rz);
      rune.rotation.y = ry;
      this.sanctuaryWorld.add(rune);
      this.sanctuaryCircles.push({ id: `sanctuary_rune_${idx}`, x: rx, z: rz, radius: 0.72 });
    });

    // Lush painterly fern & glowing wildflower patches framing the edge of the flagstones
    const shrubRing: [number, number, number][] = [
      [-6.5, -2.5, 1.2],
      [6.8, -2.8, 1.1],
      [-5.6, 5.2, 0.95],
      [5.9, 4.8, 1.05],
      [-10.2, 1.4, 1.3],
      [10.4, 0.8, 1.25],
      [-4.8, -13.2, 1.35],
      [5.0, -13.4, 1.3],
    ];
    shrubRing.forEach(([sx, sz, sc], idx) => {
      const patch = createLushFoliagePatch(this.textures, 'sanctuary', sc, idx + 1);
      patch.position.set(sx, groundHeightAt(sx, sz, 'sanctuary'), sz);
      this.sanctuaryWorld.add(patch);
    });

    // Lush Breath-of-the-Wild botanical illustrated oak trees & mossy boulders (ALL SOLID)
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(normAng + Math.PI / 2) < 0.48) continue;

      const dist = 19.5 + (i % 3) * 6.5;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const treeScale = 0.9 + (i % 4) * 0.14;
      const tree = createNaturalTree(this.textures, treeScale, 'emerald', i + 1);
      tree.position.set(x, groundHeightAt(x, z, 'sanctuary'), z);
      this.sanctuaryWorld.add(tree);
      this.sanctuaryCircles.push({ id: `sanctuary_tree_${i}`, x, z, radius: 0.85 * treeScale });

      if (i % 2 === 0) {
        const bx = Math.cos(ang + 0.08) * (dist - 4.4);
        const bz = Math.sin(ang + 0.08) * (dist - 4.4);
        const bScale = 0.95 + (i % 3) * 0.32;
        const boulder = createOrganicBoulder(this.textures, bScale, i + 3);
        boulder.position.set(bx, groundHeightAt(bx, bz, 'sanctuary'), bz);
        boulder.rotation.set(0.08, i, 0.06);
        this.sanctuaryWorld.add(boulder);
        this.sanctuaryCircles.push({ id: `sanctuary_boulder_${i}`, x: bx, z: bz, radius: 1.15 * bScale });
      }
    }

    this.buildGrassField('sanctuary', this.sanctuaryWorld);
  }

  private getAlbaConstraints(): AlbaWorldConstraintState {
    return {
      bridgeLowered: this.act1Progress.bridgeLowered,
      eastWalkwayLowered: this.act1Progress.eastWalkwayLowered,
    };
  }

  private buildAlbaWorld(): void {
    this.albaCircles = [];
    this.albaBoxes = [];
    this.westTorches = [];
    this.southRelics = [];
    this.pushBlocks = [];
    this.pressurePlates = [];
    this.westSealGateRef = null;
    this.westSealBox = null;
    this.northDoorBox = null;
    this.northInnerGateBox = null;

    // True 3D Zelda golden-dawn mountains, highland castle & volumetric clouds
    const backdrop = createBotw3dWorldBackdrop('alba', this.textures);
    this.albaBackdropGroup = backdrop.group;
    this.albaWorld.add(backdrop.group);
    this.clouds3D.push(...backdrop.clouds);
    this.albaWorld.add(this.buildTerrainMesh('alba'));

    // Mossy flagstone road helper connecting all 5 sectors from the Central Hub
    const cobbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.cobbleMap,
      bumpMap: this.textures.cobbleBumpMap,
      bumpScale: 0.14,
      alphaMap: this.textures.cobbleAlphaMap,
      transparent: true,
      roughness: 0.88,
      depthWrite: false,
    });
    const slabGeo = new THREE.PlaneGeometry(5.6, 5.6);
    slabGeo.rotateX(-Math.PI / 2);
    let slabIdx = 0;
    const addRoadSlab = (x: number, z: number, scale = 1.0) => {
      const slab = new THREE.Mesh(slabGeo, cobbleMat);
      slab.scale.setScalar(scale);
      slab.position.set(x, groundHeightAt(x, z, 'alba') + 0.04, z);
      slab.rotation.y = slabIdx * 0.52;
      slab.receiveShadow = true;
      this.albaWorld.add(slab);
      slabIdx++;
    };

    // Central plaza + radiating flagstone roads to all 4 cardinal sectors
    for (let rz = 24; rz >= -32; rz -= 5.6) addRoadSlab(0, rz, 1.15); // Central N-S spine
    for (let rx = -14; rx >= -118; rx -= 5.8) addRoadSlab(rx, 0, 1.05); // West road into Arboleda Profunda
    for (let rx = 14; rx <= 112; rx += 5.8) addRoadSlab(rx, 0, 1.05); // East road into Cantera
    for (let rz = 30; rz <= 114; rz += 5.8) addRoadSlab(0, rz, 1.05); // South road into Ruinas Bajas
    for (let rz = -58; rz >= -152; rz -= 5.6) addRoadSlab(0, rz, 1.15); // North Sanctuary & Mirador climb
    // Central hub ring slabs toward Bram & Explorer
    addRoadSlab(-8, 2, 1.1);
    addRoadSlab(-13, 2, 1.1);
    addRoadSlab(7, 5, 1.1);
    addRoadSlab(11, 6, 1.05);

    // Scenic stone lookout plaza atop Mirador de Nadia
    const miradorPlazaGeo = new THREE.PlaneGeometry(16, 16);
    miradorPlazaGeo.rotateX(-Math.PI / 2);
    const miradorPlaza = new THREE.Mesh(miradorPlazaGeo, cobbleMat);
    miradorPlaza.position.set(
      ACT1_NADIA_CLUE_POS.x,
      groundHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba') + 0.045,
      ACT1_NADIA_CLUE_POS.z
    );
    miradorPlaza.receiveShadow = true;
    this.albaWorld.add(miradorPlaza);

    const addSolidTree = (id: string, x: number, z: number, sc: number, seed: number) => {
      const tree = createNaturalTree(this.textures, sc, 'golden', seed);
      tree.position.set(x, groundHeightAt(x, z, 'alba'), z);
      this.albaWorld.add(tree);
      this.albaCircles.push({ id, x, z, radius: 0.85 * sc });
    };
    const addSolidBoulder = (id: string, x: number, z: number, sc: number, seed: number) => {
      const rock = createOrganicBoulder(this.textures, sc, seed);
      rock.position.set(x, groundHeightAt(x, z, 'alba'), z);
      rock.rotation.set(0.06, seed * 0.7, 0.05);
      this.albaWorld.add(rock);
      this.albaCircles.push({ id, x, z, radius: 1.18 * sc });
    };

    // ==================== 1. SECTOR CENTRAL: CAMPAMENTO, BRAM, EXPLORADOR Y PUENTE NORTE ====================
    this.merchantCampRef = createMerchantCamp(this.textures);
    const campY = groundHeightAt(ACT1_CAMP_POS.x, ACT1_CAMP_POS.z, 'alba');
    this.merchantCampRef.group.position.set(ACT1_CAMP_POS.x, campY, ACT1_CAMP_POS.z);
    this.merchantCampRef.group.rotation.y = 0.78;
    this.albaWorld.add(this.merchantCampRef.group);
    this.albaCircles.push({ id: 'camp_stall', x: ACT1_CAMP_POS.x, z: ACT1_CAMP_POS.z, radius: 2.4 });

    // Injured Explorer NPC seated on the eastern side of Central Camp
    this.injuredExplorerRef = createInjuredExplorerNpc(this.textures);
    const expY = groundHeightAt(ACT1_EXPLORER_POS.x, ACT1_EXPLORER_POS.z, 'alba');
    this.injuredExplorerRef.group.position.set(ACT1_EXPLORER_POS.x, expY, ACT1_EXPLORER_POS.z);
    this.injuredExplorerRef.group.rotation.y = -0.85;
    this.albaWorld.add(this.injuredExplorerRef.group);
    this.albaCircles.push({ id: 'camp_explorer', x: ACT1_EXPLORER_POS.x, z: ACT1_EXPLORER_POS.z, radius: 1.15 });

    // Northern Drawbridge Mechanism Lever + Hinged Physical Drawbridge Deck over Chasm (z ∈ [-54, -36])
    this.northBridgeLeverRef = createDrawbridgeMechanism(this.textures);
    const levY = groundHeightAt(ACT1_BRIDGE_LEVER_POS.x, ACT1_BRIDGE_LEVER_POS.z, 'alba');
    this.northBridgeLeverRef.group.position.set(ACT1_BRIDGE_LEVER_POS.x, levY, ACT1_BRIDGE_LEVER_POS.z);
    this.albaWorld.add(this.northBridgeLeverRef.group);
    this.albaCircles.push({ id: 'north_bridge_lever', x: ACT1_BRIDGE_LEVER_POS.x, z: ACT1_BRIDGE_LEVER_POS.z, radius: 0.95 });

    this.northDrawbridgeRef = createDrawbridgeDeck(this.textures, 11.4, 20.5);
    this.northDrawbridgeRef.hingeGroup.position.set(0, 0.25, -35.6);
    this.northDrawbridgeRef.hingeGroup.rotation.x = 1.15; // Raised upright until lever activated!
    this.albaWorld.add(this.northDrawbridgeRef.hingeGroup);

    // Central Camp perimeter trees & runestones framing all 4 cardinal exits
    const centralTrees: Array<[number, number, number]> = [
      [-28, -26, 1.18], [-22, -28, 1.05], [22, -28, 1.15], [28, -24, 1.1],
      [-28, 24, 1.16], [-20, 29, 1.08], [20, 28, 1.14], [28, 22, 1.12],
      [-26, -11, 1.08], [26, -12, 1.06],
    ];
    centralTrees.forEach(([x, z, sc], i) => addSolidTree(`central_tree_${i}`, x, z, sc, i + 11));

    // ==================== 2. SECTOR OESTE: ARBOLEDA PROFUNDA (LABERINTO + 3 ANTORCHAS + COFRE LLAVE 1) ====================
    // Dense solid forest labyrinth corridors guiding the player around 3 timed torches
    const westMazeTrees: Array<[number, number, number]> = [
      // Corridor framing & central maze dividers
      [-64, -18, 1.24], [-64, 16, 1.24], [-78, -28, 1.26], [-78, 26, 1.22],
      [-86, -8, 1.22], [-86, 8, 1.2], [-96, -18, 1.24], [-96, 18, 1.24],
      [-108, -28, 1.28], [-108, 26, 1.22], [-116, -6, 1.24], [-116, 12, 1.2],
      [-126, 14, 1.22], [-134, 24, 1.24], [-136, 4, 1.2], [-66, -34, 1.2],
      [-92, -36, 1.25], [-94, 36, 1.22], [-124, -36, 1.24], [-142, -36, 1.18],
    ];
    westMazeTrees.forEach(([x, z, sc], i) => addSolidTree(`west_tree_${i}`, x, z, sc, i + 41));

    const westBoulders: Array<[number, number, number]> = [
      [-70, -8, 1.28], [-88, 22, 1.22], [-104, -10, 1.32], [-120, 22, 1.25], [-132, -34, 1.24],
    ];
    westBoulders.forEach(([x, z, sc], i) => addSolidBoulder(`west_rock_${i}`, x, z, sc, i + 71));

    // 3 Timed Runic Torch Braziers
    for (const tSpec of ACT1_WEST_TORCHES) {
      const ref = createRunicTorchBrazier(this.textures);
      const ty = groundHeightAt(tSpec.x, tSpec.z, 'alba');
      ref.group.position.set(tSpec.x, ty, tSpec.z);
      this.albaWorld.add(ref.group);
      this.albaCircles.push({ id: `torch_col_${tSpec.id}`, x: tSpec.x, z: tSpec.z, radius: 0.72 });
      this.westTorches.push({
        id: tSpec.id,
        ref,
        pos: new THREE.Vector3(tSpec.x, ty, tSpec.z),
        lit: false,
      });
    }

    // West Inner Grove Runic Seal Barrier blocking Chest 1 until all 3 timed torches are lit!
    this.westSealGateRef = createZoneBarrierGate(this.textures, 12.6, 0xff9a34);
    const wSealY = groundHeightAt(ACT1_WEST_SEAL_POS.x, ACT1_WEST_SEAL_POS.z, 'alba');
    this.westSealGateRef.group.position.set(ACT1_WEST_SEAL_POS.x, wSealY, ACT1_WEST_SEAL_POS.z);
    this.westSealGateRef.group.rotation.y = Math.PI / 2; // Runs N-S blocking westward entry to (-140, -22)
    this.albaWorld.add(this.westSealGateRef.group);
    this.westSealBox = {
      id: 'west_grove_seal',
      minX: ACT1_WEST_SEAL_POS.x - 1.4,
      maxX: ACT1_WEST_SEAL_POS.x + 1.4,
      minZ: ACT1_WEST_SEAL_POS.z - 8.5,
      maxZ: ACT1_WEST_SEAL_POS.z + 8.5,
      active: true,
    };
    this.albaBoxes.push(this.westSealBox);
    // Solid mossy walls flanking the West chest alcove so player must pass through the seal!
    this.albaBoxes.push(
      { id: 'west_alcove_n', minX: -148, maxX: -128, minZ: -35, maxZ: -30.5, active: true },
      { id: 'west_alcove_s', minX: -148, maxX: -128, minZ: -13.5, maxZ: -10.5, active: true }
    );

    // Runic Key 1 Treasure Chest inside West Inner Grove
    this.westKeyChestRef = createRunicChest(this.textures);
    const wChestY = groundHeightAt(ACT1_WEST_KEY_CHEST_POS.x, ACT1_WEST_KEY_CHEST_POS.z, 'alba');
    this.westKeyChestRef.group.position.set(ACT1_WEST_KEY_CHEST_POS.x, wChestY, ACT1_WEST_KEY_CHEST_POS.z);
    this.westKeyChestRef.group.rotation.y = Math.PI / 2;
    this.albaWorld.add(this.westKeyChestRef.group);
    this.albaCircles.push({ id: 'west_key_chest', x: ACT1_WEST_KEY_CHEST_POS.x, z: ACT1_WEST_KEY_CHEST_POS.z, radius: 1.05 });

    // ==================== 3. SECTOR ESTE: CANTERA, PLATAFORMAS, PASARELA Y COFRE LLAVE 2 ====================
    for (const p of ACT1_PLATFORMS) {
      const py = groundHeightAt(p.x, p.z, 'alba');
      const plat = createStonePlatform(this.textures, p.width, p.depth, p.topY);
      plat.position.set(p.x, py, p.z);
      this.albaWorld.add(plat);
      this.albaBoxes.push({
        id: `alba_plat_${p.id}`,
        minX: p.x - p.width * 0.5,
        maxX: p.x + p.width * 0.5,
        minZ: p.z - p.depth * 0.5,
        maxZ: p.z + p.depth * 0.5,
        topY: py + p.topY,
        active: true,
      });
    }

    // Elevated Walkway Switch on top of east_step_4 (112, -18)
    this.eastWalkwaySwitchRef = createDrawbridgeMechanism(this.textures);
    const eSwY = surfaceHeightAt(ACT1_EAST_WALKWAY_SWITCH_POS.x, ACT1_EAST_WALKWAY_SWITCH_POS.z, 'alba', 999);
    this.eastWalkwaySwitchRef.group.position.set(ACT1_EAST_WALKWAY_SWITCH_POS.x, eSwY, ACT1_EAST_WALKWAY_SWITCH_POS.z);
    this.eastWalkwaySwitchRef.group.rotation.y = -Math.PI / 2;
    this.albaWorld.add(this.eastWalkwaySwitchRef.group);
    this.albaCircles.push({
      id: 'east_walkway_switch',
      x: ACT1_EAST_WALKWAY_SWITCH_POS.x,
      z: ACT1_EAST_WALKWAY_SWITCH_POS.z,
      radius: 0.9,
    });

    // Hinged East Quarry Walkway connecting (115.5, -18) -> (135.5, -18)
    this.eastWalkwayDeckRef = createDrawbridgeDeck(this.textures, 7.2, 20.0);
    this.eastWalkwayDeckRef.hingeGroup.position.set(115.6, eSwY - 0.15, -18);
    this.eastWalkwayDeckRef.hingeGroup.rotation.y = -Math.PI / 2; // Deck extends along +X!
    this.eastWalkwayDeckRef.deckGroup.rotation.x = 1.15; // Raised upright until switch activated!
    this.albaWorld.add(this.eastWalkwayDeckRef.hingeGroup);

    // Runic Key 2 Treasure Chest on Eastern Cliff Ledge (142, -18)
    this.eastKeyChestRef = createRunicChest(this.textures);
    const eChestY = surfaceHeightAt(ACT1_EAST_KEY_CHEST_POS.x, ACT1_EAST_KEY_CHEST_POS.z, 'alba', 999, {
      bridgeLowered: false,
      eastWalkwayLowered: true,
    });
    this.eastKeyChestRef.group.position.set(ACT1_EAST_KEY_CHEST_POS.x, eChestY, ACT1_EAST_KEY_CHEST_POS.z);
    this.eastKeyChestRef.group.rotation.y = -Math.PI / 2;
    this.albaWorld.add(this.eastKeyChestRef.group);
    this.albaCircles.push({ id: 'east_key_chest', x: ACT1_EAST_KEY_CHEST_POS.x, z: ACT1_EAST_KEY_CHEST_POS.z, radius: 1.05 });

    // Quarry rocks & highland pines
    const eastBoulders: Array<[number, number, number]> = [
      [62, -26, 1.35], [64, 24, 1.3], [80, -30, 1.4], [82, 28, 1.35],
      [98, 26, 1.3], [112, 22, 1.35], [108, -32, 1.3], [68, 8, 1.2],
    ];
    eastBoulders.forEach(([x, z, sc], i) => addSolidBoulder(`east_rock_${i}`, x, z, sc, i + 91));
    addSolidTree('east_tree_0', 58, -18, 1.08, 101);
    addSolidTree('east_tree_1', 60, 20, 1.1, 102);
    addSolidTree('east_tree_2', 94, 32, 1.12, 103);

    // ==================== 4. SECTOR SUR: RUINAS BAJAS (MISIÓN SECUNDARIA · 3 RELIQUIAS) ====================
    const southPillars: Array<[number, number, number, number]> = [
      [-22, 68, 1.12, 0.3], [22, 68, 1.12, -0.3], [-38, 76, 1.08, 0.45], [38, 80, 1.1, -0.45],
      [-18, 96, 1.16, 0.2], [18, 96, 1.16, -0.2], [-28, 114, 1.14, 0.4], [28, 114, 1.14, -0.4],
    ];
    southPillars.forEach(([rx, rz, sc, rot], idx) => {
      const rune = createStandingRunestone(this.textures, sc);
      rune.position.set(rx, groundHeightAt(rx, rz, 'alba'), rz);
      rune.rotation.y = rot;
      this.albaWorld.add(rune);
      this.albaCircles.push({ id: `south_rune_${idx}`, x: rx, z: rz, radius: 0.78 * sc });
    });
    const southTrees: Array<[number, number, number]> = [
      [-42, 64, 1.18], [42, 66, 1.18], [-44, 102, 1.2], [44, 104, 1.2], [-14, 122, 1.15], [14, 122, 1.15],
    ];
    southTrees.forEach(([x, z, sc], i) => addSolidTree(`south_tree_${i}`, x, z, sc, i + 121));

    // 3 Lost Relic Pedestals in Sector Sur
    for (const rSpec of ACT1_SOUTH_RELICS) {
      const ref = createLostRelicPedestal(this.textures);
      const ry = groundHeightAt(rSpec.x, rSpec.z, 'alba');
      ref.group.position.set(rSpec.x, ry, rSpec.z);
      this.albaWorld.add(ref.group);
      this.southRelics.push({
        id: rSpec.id,
        ref,
        pos: new THREE.Vector3(rSpec.x, ry, rSpec.z),
        collected: false,
      });
    }

    // ==================== 5. SECTOR NORTE: PUERTA SELLADA, SANTUARIO DE PRUEBA Y MIRADOR ====================
    this.northSealedDoorRef = createSealedRunicDoor(this.textures);
    const doorY = groundHeightAt(ACT1_NORTH_DOOR_POS.x, ACT1_NORTH_DOOR_POS.z, 'alba');
    this.northSealedDoorRef.group.position.set(ACT1_NORTH_DOOR_POS.x, doorY, ACT1_NORTH_DOOR_POS.z);
    this.albaWorld.add(this.northSealedDoorRef.group);

    // Solid temple walls flanking the Sealed Door + toggleable door leaf collider
    this.albaBoxes.push(
      { id: 'north_wall_left', minX: -30, maxX: -4.2, minZ: ACT1_NORTH_DOOR_POS.z - 1.8, maxZ: ACT1_NORTH_DOOR_POS.z + 1.8, active: true },
      { id: 'north_wall_right', minX: 4.2, maxX: 30, minZ: ACT1_NORTH_DOOR_POS.z - 1.8, maxZ: ACT1_NORTH_DOOR_POS.z + 1.8, active: true }
    );
    this.northDoorBox = {
      id: 'north_sealed_door_box',
      minX: -4.4,
      maxX: 4.4,
      minZ: ACT1_NORTH_DOOR_POS.z - 1.6,
      maxZ: ACT1_NORTH_DOOR_POS.z + 1.6,
      active: true,
    };
    this.albaBoxes.push(this.northDoorBox);

    // 2 Recessed Pressure Plates inside North Sanctuary
    for (const pl of ACT1_NORTH_PLATES) {
      const ref = createPressurePlate(this.textures);
      const py = groundHeightAt(pl.x, pl.z, 'alba');
      ref.group.position.set(pl.x, py, pl.z);
      this.albaWorld.add(ref.group);
      this.pressurePlates.push({
        id: pl.id,
        ref,
        pos: new THREE.Vector3(pl.x, py, pl.z),
        active: false,
      });
    }

    // 2 Pushable Runic Weight Blocks inside North Sanctuary
    for (const blk of ACT1_NORTH_BLOCKS_INITIAL) {
      const ref = createPushableRunicBlock(this.textures);
      const by = groundHeightAt(blk.x, blk.z, 'alba');
      ref.group.position.set(blk.x, by, blk.z);
      this.albaWorld.add(ref.group);
      this.pushBlocks.push({
        id: blk.id,
        ref,
        pos: new THREE.Vector3(blk.x, by, blk.z),
        locked: false,
      });
    }

    // Inner Sanctuary Gate sealing the final climb to Mirador de Nadia until Trial is solved!
    this.northInnerGateRef = createZoneBarrierGate(this.textures, 14.4, 0x58e8ff);
    const inGateY = groundHeightAt(ACT1_NORTH_INNER_GATE_POS.x, ACT1_NORTH_INNER_GATE_POS.z, 'alba');
    this.northInnerGateRef.group.position.set(ACT1_NORTH_INNER_GATE_POS.x, inGateY, ACT1_NORTH_INNER_GATE_POS.z);
    this.albaWorld.add(this.northInnerGateRef.group);
    this.northInnerGateBox = {
      id: 'north_inner_gate_box',
      minX: -14.0,
      maxX: 14.0,
      minZ: ACT1_NORTH_INNER_GATE_POS.z - 1.3,
      maxZ: ACT1_NORTH_INNER_GATE_POS.z + 1.3,
      active: true,
    };
    this.albaBoxes.push(this.northInnerGateBox);

    // Ancient Mossy Portal Archway crowning the Mirador de Nadia
    const arch = createAncientArchway(this.textures);
    arch.position.set(
      ACT1_NORTH_GATE_POS.x,
      groundHeightAt(ACT1_NORTH_GATE_POS.x, ACT1_NORTH_GATE_POS.z, 'alba'),
      ACT1_NORTH_GATE_POS.z
    );
    this.albaWorld.add(arch);
    this.albaCircles.push(
      { id: 'alba_north_arch_l', x: ACT1_NORTH_GATE_POS.x - 4.2, z: ACT1_NORTH_GATE_POS.z, radius: 1.15 },
      { id: 'alba_north_arch_r', x: ACT1_NORTH_GATE_POS.x + 4.2, z: ACT1_NORTH_GATE_POS.z, radius: 1.15 }
    );

    // Standing Runestones inside North Sanctuary & Mirador climb
    const northRunes: Array<[number, number]> = [
      [-10, -64], [10, -64], [-22, -80], [22, -80], [-10, -138], [10, -138],
    ];
    northRunes.forEach(([rx, rz], idx) => {
      const rune = createStandingRunestone(this.textures, 1.12);
      rune.position.set(rx, groundHeightAt(rx, rz, 'alba'), rz);
      this.albaWorld.add(rune);
      this.albaCircles.push({ id: `north_rune_${idx}`, x: rx, z: rz, radius: 0.78 });
    });

    // Wildflower & fern accents across all 5 sectors
    const foliageSpots: Array<[number, number]> = [
      [-12, 16], [12, 16], [-18, -14], [18, -14],
      [-58, -10], [-74, 10], [-100, -24], [-118, 8], [-134, -14],
      [60, -12], [74, 14], [92, -8], [110, 12],
      [-16, 62], [16, 62], [-30, 92], [30, 92], [0, 106],
      [-14, -144], [14, -144],
    ];
    foliageSpots.forEach(([fx, fz], idx) => {
      const patch = createLushFoliagePatch(this.textures, 'alba', 0.96 + (idx % 3) * 0.18, idx + 7);
      patch.position.set(fx, groundHeightAt(fx, fz, 'alba'), fz);
      this.albaWorld.add(patch);
    });

    this.buildGrassField('alba', this.albaWorld);
  }

  /** Returns active static + dynamic solid colliders for the current world */
  private getActiveWorldColliders(): { circles: CircleCollider[]; boxes: BoxCollider[] } {
    if (this.worldId === 'sanctuary') {
      return { circles: this.sanctuaryCircles, boxes: this.sanctuaryBoxes };
    }
    const circles: CircleCollider[] = this.albaCircles.slice();
    const boxes: BoxCollider[] = this.albaBoxes.slice();
    for (const d of this.destructibles) {
      if (!d.destroyed) {
        circles.push({
          id: `dest_${d.id}`,
          x: d.pos.x,
          z: d.pos.z,
          radius: d.kind === 'cracked_rock' ? 1.18 : d.kind === 'crate' ? 0.68 : 0.56,
          maxY: d.pos.y + (d.kind === 'cracked_rock' ? 1.85 : 1.2),
        });
      }
    }
    for (const sw of this.crystalSwitches) {
      circles.push({
        id: `switch_${sw.id}`,
        x: sw.pos.x,
        z: sw.pos.z,
        radius: 0.78,
        maxY: sw.pos.y + 2.4,
      });
    }
    for (const blk of this.pushBlocks) {
      boxes.push({
        id: `push_blk_${blk.id}`,
        minX: blk.pos.x - 1.06,
        maxX: blk.pos.x + 1.06,
        minZ: blk.pos.z - 1.06,
        maxZ: blk.pos.z + 1.06,
        topY: blk.pos.y + 2.12,
        active: true,
      });
    }
    return { circles, boxes };
  }

  /** Synchronizes all 5-sector visual gates, seals, drawbridges, chests, and sockets with act1Progress */
  private syncAct1Mechanisms(announce = false): void {
    const p = this.act1Progress;

    // 1. West Seal Barrier
    if (this.westSealBox && this.westSealGateRef) {
      const wasLocked = this.westSealBox.active !== false;
      const shouldLock = !p.westTorchesSolved;
      this.westSealBox.active = shouldLock;
      this.westSealGateRef.barrierWall.visible = shouldLock;
      if (wasLocked && !shouldLock && announce) {
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(ACT1_WEST_SEAL_POS.x, groundHeightAt(ACT1_WEST_SEAL_POS.x, ACT1_WEST_SEAL_POS.z, 'alba') + 2, ACT1_WEST_SEAL_POS.z),
          28,
          0xffb848,
          7.0,
          1.2
        );
      }
    }

    // 2. West & East Runic Chests
    if (this.westKeyChestRef) {
      this.westKeyChestRef.lidPivot.rotation.x = p.westKeyCollected ? -1.45 : 0;
      this.westKeyChestRef.glowMesh.visible = !p.westKeyCollected;
    }
    if (this.eastKeyChestRef) {
      this.eastKeyChestRef.lidPivot.rotation.x = p.eastKeyCollected ? -1.45 : 0;
      this.eastKeyChestRef.glowMesh.visible = !p.eastKeyCollected;
    }

    // 3. Drawbridge & Walkway mechanism indicator crystals
    if (this.northBridgeLeverRef) {
      this.northBridgeLeverRef.indicatorMat.color.setHex(p.bridgeLowered ? 0x5ef0ff : 0xff9a38);
      this.northBridgeLeverRef.indicatorMat.emissive.setHex(p.bridgeLowered ? 0x16c4ff : 0xff6218);
    }
    if (this.eastWalkwaySwitchRef) {
      this.eastWalkwaySwitchRef.indicatorMat.color.setHex(p.eastWalkwayLowered ? 0x5ef0ff : 0xff9a38);
      this.eastWalkwaySwitchRef.indicatorMat.emissive.setHex(p.eastWalkwayLowered ? 0x16c4ff : 0xff6218);
    }

    // 4. North Sealed Door sockets + sliding doors
    if (this.northSealedDoorRef && this.northDoorBox) {
      const keys = getRunicKeyCount(p);
      this.northSealedDoorRef.socket1Mat.color.setHex(keys >= 1 ? 0x62f2ff : 0x3b4450);
      this.northSealedDoorRef.socket1Mat.emissive.setHex(keys >= 1 ? 0x18c4ff : 0x101820);
      this.northSealedDoorRef.socket1Mat.emissiveIntensity = keys >= 1 ? 1.8 : 0.4;
      this.northSealedDoorRef.socket2Mat.color.setHex(keys >= 2 ? 0x62f2ff : 0x3b4450);
      this.northSealedDoorRef.socket2Mat.emissive.setHex(keys >= 2 ? 0x18c4ff : 0x101820);
      this.northSealedDoorRef.socket2Mat.emissiveIntensity = keys >= 2 ? 1.8 : 0.4;

      const wasLocked = this.northDoorBox.active !== false;
      this.northDoorBox.active = !p.northDoorOpened;
      if (wasLocked && p.northDoorOpened && announce) {
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(ACT1_NORTH_DOOR_POS.x, groundHeightAt(ACT1_NORTH_DOOR_POS.x, ACT1_NORTH_DOOR_POS.z, 'alba') + 3.2, ACT1_NORTH_DOOR_POS.z),
          30,
          0x62f2ff,
          7.4,
          1.25
        );
      }
    }

    // 5. North Inner Sanctuary Gate (locks Mirador until 2 plates + 2 crystals + guardians defeated!)
    if (this.northInnerGateRef && this.northInnerGateBox) {
      const unlocked = isNorthSanctuaryTrialComplete(p);
      const wasLocked = this.northInnerGateBox.active !== false;
      this.northInnerGateBox.active = !unlocked;
      this.northInnerGateRef.barrierWall.visible = !unlocked;
      if (wasLocked && unlocked && announce) {
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(ACT1_NORTH_INNER_GATE_POS.x, groundHeightAt(ACT1_NORTH_INNER_GATE_POS.x, ACT1_NORTH_INNER_GATE_POS.z, 'alba') + 2.4, ACT1_NORTH_INNER_GATE_POS.z),
          32,
          0x62f2ff,
          7.6,
          1.25
        );
        this.setSubtitle(
          'ARANEL',
          '¡La Sala de Prueba ha sido superada! El sello hacia el Mirador de Nadia se ha abierto.',
          'gold',
          5.0
        );
      }
    }
  }

  private setWorldTheme(worldId: WorldId): void {
    this.worldId = worldId;
    this.sanctuaryWorld.visible = worldId === 'sanctuary';
    this.albaWorld.visible = worldId === 'alba';

    if (worldId === 'sanctuary') {
      this.scene.background = new THREE.Color(0x28436b);
      this.scene.fog = new THREE.FogExp2(0x7c9cb8, 0.0038);
      this.sunLight.color.setHex(0xffe2a8);
      this.sunLight.position.set(18, 24, 24);
      this.hemiLight.color.setHex(0xa8d6ff);
      this.hemiLight.groundColor.setHex(0x3a6232);
    } else {
      // Golden dawn atmosphere for El Claro del Alba (Act I 5-Sector Open Region)
      this.scene.background = new THREE.Color(0x88b8e2);
      this.scene.fog = new THREE.FogExp2(0xe2c298, 0.0024);
      this.sunLight.color.setHex(0xffda94);
      this.sunLight.position.set(-22, 24, 20);
      this.hemiLight.color.setHex(0xffeac4);
      this.hemiLight.groundColor.setHex(0x527238);
    }
  }

  private clearDynamicEntities(): void {
    for (const g of this.goblins) this.actorGroup.remove(g.rig.root);
    this.goblins = [];

    for (const b of this.brillanos) this.actorGroup.remove(b.mesh);
    this.brillanos = [];

    for (const p of this.projectiles) this.fxGroup.remove(p.mesh);
    this.projectiles = [];

    for (const d of this.destructibles) this.actorGroup.remove(d.mesh);
    this.destructibles = [];

    for (const sw of this.crystalSwitches) this.actorGroup.remove(sw.ref.group);
    this.crystalSwitches = [];

    if (this.nadiaClueMesh) {
      this.actorGroup.remove(this.nadiaClueMesh);
      this.nadiaClueMesh = null;
    }
    if (this.highlightedRelicMesh) {
      this.actorGroup.remove(this.highlightedRelicMesh);
      this.highlightedRelicMesh = null;
    }
    this.eastAmbushSpawned = false;
    this.northGuardiansSpawned = false;
    this.westTorchTimer = 0;
    this.interactPrompt = null;
  }

  private spawnBrillano(x: number, z: number, variant: 'cyan' | 'gold' = 'cyan', customY?: number): void {
    const mesh = createBrillanoMesh(variant);
    const y = customY ?? surfaceHeightAt(x, z, this.worldId, 999, this.getAlbaConstraints());
    mesh.position.set(x, y, z);
    this.actorGroup.add(mesh);
    this.brillanos.push({
      id: this.nextEntityId++,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      collected: false,
      phaseOffset: Math.random() * Math.PI * 2,
    });
  }

  private spawnDestructible(kind: 'crate' | 'urn' | 'cracked_rock', x: number, z: number, dropCount = 3): void {
    const mesh =
      kind === 'cracked_rock'
        ? createCrackedBoulder(this.textures)
        : createDestructibleProp(this.textures, kind);
    const y = surfaceHeightAt(x, z, this.worldId, 999, this.getAlbaConstraints());
    mesh.position.set(x, y, z);
    this.actorGroup.add(mesh);
    this.destructibles.push({
      id: this.nextEntityId++,
      kind,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      destroyed: false,
      dropCount,
    });
  }

  private spawnCrystalSwitch(key: string, x: number, z: number, preActivated = false): void {
    const ref = createCrystalSwitchPillar(this.textures);
    const y = surfaceHeightAt(x, z, this.worldId, 999, this.getAlbaConstraints());
    ref.group.position.set(x, y, z);
    if (preActivated) {
      ref.crystalMat.color.setHex(0x5ef0ff);
      ref.crystalMat.emissive.setHex(0x16b4ff);
      ref.crystalMat.emissiveIntensity = 1.9;
      ref.ringMat.color.setHex(0x7ef2ff);
    }
    this.actorGroup.add(ref.group);
    this.crystalSwitches.push({
      id: this.nextEntityId++,
      key,
      ref,
      pos: new THREE.Vector3(x, y, z),
      activated: preActivated,
    });
  }

  private spawnGoblin(
    variant: 'chaser' | 'ranged' | 'brute',
    x: number,
    z: number,
    tag?: 'patrol' | 'east_ambush' | 'north_guardian' | 'chief',
    isBoss = false,
    archetype?: EnemyArchetype,
    sector?: Act1SectorId
  ): void {
    const rig = createGoblinRig(variant, this.textures, archetype);
    if (isBoss) {
      rig.root.scale.setScalar(1.62);
    }
    const y = groundHeightAt(x, z, this.worldId);
    rig.root.position.set(x, y, z);
    this.actorGroup.add(rig.root);

    const maxHp = archetype
      ? getTacticalEnemyMaxHp(archetype, sector ?? 'central', isBoss)
      : getGoblinMaxHp(variant, this.worldId, isBoss);
    this.goblins.push({
      id: this.nextEntityId++,
      variant,
      archetype,
      sector,
      tag,
      isBoss,
      rig,
      pos: new THREE.Vector3(x, y, z),
      homePos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw: Math.atan2(this.playerPos.x - x, this.playerPos.z - z),
      hp: maxHp,
      maxHp,
      state: 'approach',
      stateTimer: 0.7 + Math.random() * 0.7,
      hitFlash: 0,
      koTimer: 0,
      gaitPhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnTacticalEnemy(
    archetype: EnemyArchetype,
    x: number,
    z: number,
    sector: Act1SectorId,
    tag: 'patrol' | 'east_ambush' | 'north_guardian' | 'chief' = 'patrol',
    isBoss = false
  ): void {
    const variant: 'chaser' | 'ranged' | 'brute' =
      archetype === 'shield' ? 'brute' : archetype === 'lancer' ? 'ranged' : 'chaser';
    this.spawnGoblin(variant, x, z, tag, isBoss, archetype, sector);
  }

  private spawnParticleBurst(
    origin: THREE.Vector3,
    count: number,
    colorHex: number,
    speed = 4.5,
    scale = 1
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      slot.active = true;
      slot.pos.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.7;
      const spd = speed * (0.45 + Math.random() * 0.75);
      slot.vel.set(
        Math.cos(theta) * Math.sin(phi) * spd,
        Math.cos(phi) * spd + 1.5,
        Math.sin(theta) * Math.sin(phi) * spd
      );
      slot.life = 0.42 + Math.random() * 0.35;
      slot.maxLife = slot.life;
      slot.scale = scale * (0.7 + Math.random() * 0.65);
      slot.color.setHex(colorHex);
    }
  }

  private setSubtitle(
    speaker: SubtitleState['speaker'],
    text: string,
    accent: SubtitleState['accent'] = 'gold',
    duration = 4.0
  ): void {
    this.subtitle = { speaker, text, accent };
    this.subtitleTimeout = duration;
    this.emitHud();
  }

  // ==================== PUBLIC LIFECYCLE & STATE CONTROLS ====================

  public enterTitleScene(): void {
    this.clearDynamicEntities();
    this.setWorldTheme('sanctuary');
    this.phase = 'title';
    this.paused = false;
    this.blackFadeOpacity = 0;
    this.narrativeOverlayText = '';
    this.subtitle = null;
    this.audio.setMood('title');
    document.body.dataset.state = 'title';
    document.exitPointerLock?.();

    // Stage iconic trio heroically inside the twilight mossy archway vista:
    this.playerPos.set(-1.55, groundHeightAt(-1.55, 3.85, 'sanctuary'), 3.85);
    this.playerYaw = 0.24;
    this.crouchBlend = 0;
    this.standUpTimer = 0;
    this.landTimer = 0;
    this.isCrouching = false;
    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.set(0, this.playerYaw, 0);
    this.aranel.bodyGroup.rotation.set(0, 0, 0);
    this.aranel.bodyGroup.position.set(0, 0, 0);
    this.aranel.bodyGroup.scale.set(1, 1, 1);
    this.aranel.headGroup.rotation.set(0, 0, 0);
    this.aranel.leftLeg.rotation.set(0, 0, 0);
    this.aranel.rightLeg.rotation.set(0, 0, 0);
    if (this.aranel.leftKnee) this.aranel.leftKnee.rotation.set(0, 0, 0);
    if (this.aranel.rightKnee) this.aranel.rightKnee.rotation.set(0, 0, 0);

    // Nadia foreground-right beside the Brillanos shrine
    this.nadiaPresent = true;
    this.nadia.root.visible = true;
    this.nadiaPos.set(1.7, groundHeightAt(1.7, 3.35, 'sanctuary'), 3.35);
    this.nadiaYaw = -0.26;
    this.nadia.root.position.copy(this.nadiaPos);
    this.nadia.root.rotation.set(0, this.nadiaYaw, 0);

    // Drevon hovering heroically inside the distant mossy arch, cleanly BELOW the sky title
    this.drevonPresent = true;
    this.drevon.root.visible = true;
    this.drevon.shieldDome.visible = false;
    this.drevon.shieldRing.visible = false;
    this.drevon.auraRing.visible = false;
    this.drevonPos.set(0.05, 1.35, -6.4);
    this.drevonYaw = 0;
    this.drevon.root.position.copy(this.drevonPos);
    this.drevon.root.rotation.set(0, 0, 0);

    // Luminous Brillanos hovering around the shrine
    this.spawnBrillano(0, -1.8, 'cyan');
    this.spawnBrillano(-1.15, -1.25, 'gold');
    this.spawnBrillano(1.15, -1.25, 'cyan');

    // Look slightly higher into twilight sky negative space so title text never overlaps the stone archway
    this.camCurrentPos.set(0.1, 2.22, 9.6);
    this.camCurrentLook.set(0.05, 2.65, -1.6);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.emitHud();
  }

  public startNewGame(skipPrologueIntro = false): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.setWorldTheme('sanctuary');
    this.paused = false;
    this.keys.clear();
    this.playerHp = 100;
    this.playerMaxHp = 100;
    this.stamina = 100;
    this.isCrouching = false;
    this.isLockedOn = false;
    this.brillanosCount = 0;
    this.elixirsCount = 0;
    this.act1Progress = { ...DEFAULT_ACT1_PROGRESS };
    this.upgrades = { ...DEFAULT_UPGRADES };
    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.act1BrillanosCollected = 0;
    this.defeatedEnemies = 0;
    this.act1EnemiesDefeated = 0;
    this.elapsedSeconds = 0;
    this.damageTaken = 0;
    this.drevonMaxHp = 320;
    this.drevonHp = this.drevonMaxHp;
    this.drevonPhase = 1;
    this.drevonShieldActive = true;
    this.drevon.shieldDome.visible = false;
    this.drevon.shieldRing.visible = false;
    this.blackFadeOpacity = 0;
    this.narrativeOverlayText = '';

    this.playerPos.set(-1.6, 0, 5.2);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.prevPlayerYaw = Math.PI;
    this.playerTurnBank = 0;
    this.aranel.bodyGroup.rotation.set(0, 0, 0);
    this.aranel.bodyGroup.position.set(0, 0, 0);

    this.nadiaPresent = true;
    this.nadia.root.visible = true;
    this.nadiaPos.set(1.8, 0, 4.4);
    this.nadiaYaw = Math.PI;

    this.drevonPresent = true;
    this.drevon.root.visible = true;

    // Initial sanctuary Brillano coins scattered near the altar
    this.spawnBrillano(0, -1.5, 'cyan');
    this.spawnBrillano(-2.2, -0.5, 'gold');
    this.spawnBrillano(2.2, -0.5, 'cyan');

    if (skipPrologueIntro) {
      this.beginPrologueBattle(1);
    } else {
      this.phase = 'prologue_intro';
      this.cinematicTimer = 0;
      this.drevonPos.set(0, 22, -32);
      this.audio.setMood('battle');
      document.body.dataset.state = 'playing';
      this.setSubtitle(
        'NADIA',
        'Aranel, el cielo se oscurece sobre el Santuario... ¡Drevon viene con sus hordas!',
        'cyan',
        3.2
      );
      this.emitHud();
    }
    this.triggerAutoSave();
  }

  public loadFromSave(save: SaveData): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.paused = false;
    this.keys.clear();
    this.upgrades = save.upgrades
      ? { ...DEFAULT_UPGRADES, ...save.upgrades }
      : { ...DEFAULT_UPGRADES };
    this.playerMaxHp = save.playerMaxHp || 100 + (this.upgrades.vitalityLevel - 1) * 20;
    this.playerHp = Math.min(this.playerMaxHp, save.playerHp);
    this.brillanosCount = save.brillanos;
    this.elixirsCount = save.elixirs ?? 0;
    this.defeatedEnemies = save.defeatedEnemies;
    this.act1Progress = save.act1Progress ? { ...DEFAULT_ACT1_PROGRESS, ...save.act1Progress } : { ...DEFAULT_ACT1_PROGRESS };
    this.act1BrillanosCollected = this.act1Progress.tramo1BrillanosCollected;
    this.act1EnemiesDefeated = this.act1Progress.tramo1EnemiesDefeated;
    this.isCrouching = false;
    this.isLockedOn = false;
    this.blackFadeOpacity = 0;
    this.narrativeOverlayText = '';
    this.aranel.bodyGroup.rotation.set(0, 0, 0);
    this.aranel.bodyGroup.position.set(0, 0, 0);

    if (save.worldId === 'alba' || save.phase === 'act1_playing') {
      this.setupAct1Gameplay(save.playerPos.x, save.playerPos.z, true);
    } else {
      this.setWorldTheme('sanctuary');
      this.playerPos.set(save.playerPos.x, groundHeightAt(save.playerPos.x, save.playerPos.z, 'sanctuary'), save.playerPos.z);
      this.playerYaw = Math.PI;
      this.prevPlayerYaw = Math.PI;
      const savedPhase = Math.max(1, Math.min(DREVON_TOTAL_PHASES, save.drevonPhase ?? 1));
      this.drevonMaxHp = 320;
      const prevFloorRatio = savedPhase === 1 ? 1 : getDrevonWaveSpec(savedPhase - 1).hpFloorRatio;
      this.drevonHp = Math.round(this.drevonMaxHp * prevFloorRatio);
      this.nadiaPresent = true;
      this.nadia.root.visible = true;
      this.nadiaPos.set(save.playerPos.x - 2.4, 0, save.playerPos.z + 1.2);
      this.beginPrologueBattle(savedPhase);
    }
  }

  private getAliveGoblinCount(): number {
    let count = 0;
    for (const g of this.goblins) {
      if (g.state !== 'ko') count++;
    }
    return count;
  }

  private spawnDrevonPhaseWave(phaseNumber: number): void {
    const spec = getDrevonWaveSpec(phaseNumber);
    this.drevonPhase = spec.phase;
    this.drevonShieldActive = true;
    this.waveEnemiesTotal = spec.enemies.length;
    this.drevon.shieldDome.visible = true;
    this.drevon.shieldRing.visible = true;

    const total = spec.enemies.length;
    for (let i = 0; i < total; i++) {
      const variant = spec.enemies[i];
      const angle = ((i + 0.5) / total) * Math.PI * 1.35 - Math.PI * 0.675;
      const radius = variant === 'ranged' ? 11.5 : variant === 'brute' ? 8.5 : 7.8;
      const gx = Math.sin(angle) * radius;
      const gz = -4.2 - Math.cos(angle) * (radius * 0.62);
      this.spawnGoblin(variant, gx, gz);
      this.spawnParticleBurst(_v2.set(gx, 0.9, gz), 10, 0xc85cff, 4.4, 0.85);
    }

    if (spec.phase === 1) {
      this.setSubtitle(
        'NADIA',
        '¡Drevon tiene un escudo arcano! ¡Derrota a su oleada de duendecillos para romperlo!',
        'cyan',
        4.4
      );
    } else if (spec.phase === 2) {
      this.setSubtitle(
        'DREVON',
        '¡Fase 2! ¡Hechiceros del Santuario, acabad con ellos mientras recargo mi barrera!',
        'violet',
        4.2
      );
    } else if (spec.phase === 3) {
      this.setSubtitle(
        'DREVON',
        '¡Fase 3! ¡Guardia Dracónida, aplastad a este elfo insolente!',
        'violet',
        4.2
      );
    } else {
      this.setSubtitle(
        'DREVON',
        '¡Fase 4! ¡Último asalto! ¡Nadie romperá mi escudo esta vez!',
        'violet',
        4.4
      );
    }
    this.emitHud();
  }

  private beginPrologueBattle(startPhase = 1): void {
    this.phase = 'prologue_battle';
    document.body.dataset.state = 'playing';
    this.audio.setMood('battle');
    this.blackFadeOpacity = 0;
    this.narrativeOverlayText = '';
    this.drevonPresent = true;
    this.drevon.root.visible = true;
    this.drevonPos.set(0, 2.5, -7.5);
    this.drevonState = 'hover';
    this.drevonStateTimer = 1.6;
    this.camYaw = 0;
    this.camPitch = 0.28;

    // Clear any lingering wave enemies and spawn the active phase wave with Drevon's shield up!
    for (const g of this.goblins) this.actorGroup.remove(g.rig.root);
    this.goblins = [];
    this.spawnDrevonPhaseWave(startPhase);

    // Snap actors and third-person camera immediately & render first gameplay frame
    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.y = this.playerYaw;
    this.nadia.root.position.copy(this.nadiaPos);
    this.nadia.root.rotation.y = this.nadiaYaw;
    this.drevon.root.position.copy(this.drevonPos);
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.9;
    this.camCurrentPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      this.playerPos.y + vertDist,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist
    );
    this.camCurrentLook.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.renderer.render(this.scene, this.camera);
    this.emitHud();
    this.triggerAutoSave();
  }

  private triggerPrologueTwist(): void {
    if (this.phase !== 'prologue_battle') return;
    this.phase = 'prologue_twist';
    this.cinematicTimer = 0;
    this.keys.clear();
    this.projectiles.forEach((p) => this.fxGroup.remove(p.mesh));
    this.projectiles = [];
    this.drevon.auraRing.visible = false;
    this.drevon.shieldDome.visible = false;
    this.drevon.shieldRing.visible = false;
    this.audio.playDrevonRoar();
    this.trauma = 0.8;
    this.setSubtitle(
      'DREVON',
      '¡Maldito mocoso...! Si tanto luchas por ella, ¡ven a rescatarla al fin del mundo!',
      'violet',
      3.5
    );
    this.emitHud();
  }

  private beginAct1Transition(): void {
    this.phase = 'act1_transition';
    this.cinematicTimer = 0;
    this.subtitle = null;
    this.narrativeOverlayText =
      'La oscuridad envolvió el Santuario. Drevon escapó volando con Nadia y los Brillanos robados hacia las Tierras Fracturadas...';
    this.audio.setMood('silent');
    this.emitHud();
  }

  private beginAct1Wakeup(): void {
    this.clearDynamicEntities();
    this.setWorldTheme('alba');
    this.phase = 'act1_wakeup';
    this.cinematicTimer = 0;
    this.narrativeOverlayText = '';
    this.nadiaPresent = false;
    this.nadia.root.visible = false;
    this.drevonPresent = false;
    this.drevon.root.visible = false;
    this.act1Progress = { ...DEFAULT_ACT1_PROGRESS };
    this.announcedSectors.clear();
    this.announcedSectors.add('central');
    this.lastSector = 'central';

    this.playerHp = this.playerMaxHp;
    this.playerPos.set(
      ACT1_ZONE1_SPAWN.x,
      groundHeightAt(ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z, 'alba'),
      ACT1_ZONE1_SPAWN.z
    );
    this.playerYaw = Math.PI;
    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.y = this.playerYaw;
    if (this.albaBackdropGroup) {
      this.albaBackdropGroup.position.set(
        this.playerPos.x * 0.72,
        getAlbaBaseElevation(this.playerPos.x, this.playerPos.z) * 0.45,
        this.playerPos.z * 0.72
      );
    }
    // Start lying unconscious on the dawn grass
    this.aranel.bodyGroup.rotation.x = -Math.PI / 2;
    this.aranel.bodyGroup.position.y = 0.25;

    this.populateAct1Entities();
    this.audio.setMood('alba');
    this.emitHud();
  }

  /** Direct entry into any of Act I's 5 interconnected Zelda sectors (?autostart=act1 | act1_oeste | act1_este | act1_sur | act1_norte) */
  public startAct1Direct(target: Act1Tramo | Act1SectorId = 'central'): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.paused = false;
    this.keys.clear();
    this.upgrades = { ...DEFAULT_UPGRADES };
    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.stamina = 100;
    this.elixirsCount = 1;

    const sectorMap: Record<number, Act1SectorId> = {
      1: 'central',
      2: 'oeste',
      3: 'este',
      4: 'sur',
      5: 'norte',
    };
    const sector: Act1SectorId = typeof target === 'number' ? sectorMap[target] ?? 'central' : target;
    this.brillanosCount = sector === 'central' ? 18 : 48;

    this.act1Progress = {
      ...DEFAULT_ACT1_PROGRESS,
      southRelicsCollected: [],
      currentSector: sector,
      explorerTalked: sector !== 'central',
      bridgeLowered: sector === 'norte',
      westTorchesSolved: sector === 'norte',
      westKeyCollected: sector === 'norte',
      eastAmbushWave: sector === 'norte' ? 2 : 0,
      eastAmbushCleared: sector === 'norte',
      eastWalkwayLowered: sector === 'norte',
      eastKeyCollected: sector === 'norte',
      northDoorOpened: sector === 'norte',
      tramo: sector === 'norte' ? 4 : sector === 'este' ? 3 : sector === 'oeste' ? 2 : 1,
    };

    const spawnBySector: Record<Act1SectorId, [number, number]> = {
      central: [ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z],
      oeste: [-60, 0],
      este: [60, 0],
      sur: [0, 62],
      norte: [0, -76],
    };
    const [sx, sz] = spawnBySector[sector];
    this.setupAct1Gameplay(sx, sz, true);
  }

  private spawnSectorPatrol(sector: Act1SectorId): void {
    if (sector === 'oeste') {
      this.spawnTacticalEnemy('scout', -72, -16, 'oeste', 'patrol');
      this.spawnTacticalEnemy('shield', -82, 10, 'oeste', 'patrol');
      this.spawnTacticalEnemy('lancer', -100, -24, 'oeste', 'patrol');
      this.spawnTacticalEnemy('scout', -112, 16, 'oeste', 'patrol');
      this.spawnTacticalEnemy('shield', -120, -18, 'oeste', 'patrol');
    } else if (sector === 'este') {
      this.spawnTacticalEnemy('scout', 68, -6, 'este', 'patrol');
      this.spawnTacticalEnemy('lancer', 76, 12, 'este', 'patrol');
    } else if (sector === 'sur') {
      this.spawnTacticalEnemy('scout', -18, 72, 'sur', 'patrol');
      this.spawnTacticalEnemy('lancer', 20, 74, 'sur', 'patrol');
      this.spawnTacticalEnemy('shield', -28, 92, 'sur', 'patrol');
      this.spawnTacticalEnemy('scout', 26, 98, 'sur', 'patrol');
      this.spawnTacticalEnemy('lancer', 0, 110, 'sur', 'patrol');
    }
  }

  private populateAct1Entities(): void {
    const p = this.act1Progress;
    this.act1BrillanosCollected = p.tramo1BrillanosCollected;
    this.act1EnemiesDefeated = p.tramo1EnemiesDefeated;

    // Reset visual state of West Torches, South Relics, and North Push Blocks from act1Progress
    for (const t of this.westTorches) {
      t.lit = p.westTorchesSolved;
      t.ref.flameGroup.visible = t.lit;
      t.ref.ringMat.color.setHex(t.lit ? 0x5ef0ff : 0xff8a30);
    }
    this.westTorchTimer = 0;

    for (const rel of this.southRelics) {
      rel.collected = p.southRelicsCollected.includes(rel.id);
      rel.ref.relicMesh.visible = !rel.collected;
    }

    for (let idx = 0; idx < this.pushBlocks.length; idx++) {
      const blk = this.pushBlocks[idx];
      const initPos = p.northBlocksSolved ? ACT1_NORTH_PLATES[idx] : ACT1_NORTH_BLOCKS_INITIAL[idx];
      blk.pos.set(initPos.x, groundHeightAt(initPos.x, initPos.z, 'alba'), initPos.z);
      blk.locked = p.northBlocksSolved;
      blk.ref.group.position.copy(blk.pos);
      blk.ref.runeMat.color.setHex(blk.locked ? 0x62f2ff : 0xffb848);
      blk.ref.runeMat.emissive.setHex(blk.locked ? 0x1ac4ff : 0xd87a16);
    }

    // --- SECTOR CENTRAL: Scattered Brillanos & Camp Crates ---
    this.spawnBrillano(-6, 12, 'cyan');
    this.spawnBrillano(6, 12, 'gold');
    this.spawnBrillano(-10, -14, 'gold');
    this.spawnBrillano(10, -14, 'cyan');
    this.spawnDestructible('crate', -22, 10, 4);
    this.spawnDestructible('crate', 22, -8, 4);

    // --- SECTOR OESTE: Arboleda Profunda (Forest Patrols + Crates + Brillanos) ---
    this.spawnBrillano(-68, 2, 'cyan');
    this.spawnBrillano(-90, -24, 'gold');
    this.spawnBrillano(-106, 20, 'gold');
    this.spawnBrillano(-122, -4, 'cyan');
    this.spawnDestructible('crate', -74, -22, 4);
    this.spawnDestructible('crate', -102, 26, 5);
    this.spawnSectorPatrol('oeste');

    // --- SECTOR ESTE: Cantera (Cracked Boulders hiding Brillanos + Platform Brillanos + Patrol) ---
    this.spawnDestructible('cracked_rock', 74, -14, 6);
    this.spawnDestructible('cracked_rock', 88, 18, 6);
    this.spawnDestructible('cracked_rock', 102, 6, 7);
    this.spawnDestructible('cracked_rock', 112, 14, 7);
    this.spawnBrillano(78, 8, 'cyan');
    this.spawnBrillano(89, 12, 'gold');
    this.spawnBrillano(99, 2, 'gold');
    this.spawnBrillano(104, -10, 'cyan');
    this.spawnSectorPatrol('este');

    // --- SECTOR SUR: Ruinas Bajas (Urns + Patrols guarding 3 Lost Relics) ---
    this.spawnDestructible('urn', -14, 78, 4);
    this.spawnDestructible('urn', 16, 82, 4);
    this.spawnDestructible('urn', -10, 112, 5);
    this.spawnDestructible('urn', 10, 112, 5);
    this.spawnBrillano(-24, 78, 'gold');
    this.spawnBrillano(24, 82, 'cyan');
    this.spawnBrillano(0, 96, 'gold');
    this.spawnSectorPatrol('sur');

    // --- SECTOR NORTE: 2 Sanctuary Crystal Switches + Mirador Clue & Relic ---
    ACT1_NORTH_CRYSTALS.forEach((c) => {
      this.spawnCrystalSwitch(c.id, c.x, c.z, p.northCrystalsSolved);
    });
    if (!p.relicCollected) this.spawnHighlightedRelic();
    if (!p.nadiaClueFound) this.revealNadiaClue(false);

    if (p.northDoorOpened && !p.northGuardianDefeated && this.playerPos.z < -72) {
      this.spawnNorthSanctuaryGuardians();
    }

    this.syncAct1Mechanisms(false);
    // Immediately snap drawbridges/doors to their saved pose
    if (this.northDrawbridgeRef) {
      this.northDrawbridgeRef.hingeGroup.rotation.x = p.bridgeLowered ? 0 : 1.15;
    }
    if (this.eastWalkwayDeckRef) {
      this.eastWalkwayDeckRef.deckGroup.rotation.x = p.eastWalkwayLowered ? 0 : 1.15;
    }
    if (this.northSealedDoorRef) {
      this.northSealedDoorRef.leftDoor.position.x = p.northDoorOpened ? -5.8 : -2.05;
      this.northSealedDoorRef.rightDoor.position.x = p.northDoorOpened ? 5.8 : 2.05;
    }
  }

  private revealNadiaClue(announce = true): void {
    if (this.nadiaClueMesh) return;
    this.nadiaClueMesh = createNadiaClueMesh(this.textures);
    const y = surfaceHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba', 999, this.getAlbaConstraints());
    this.nadiaClueMesh.position.set(ACT1_NADIA_CLUE_POS.x, y, ACT1_NADIA_CLUE_POS.z);
    this.actorGroup.add(this.nadiaClueMesh);

    if (announce) {
      this.audio.playBrillanoCollect();
      this.spawnParticleBurst(
        _v2.set(ACT1_NADIA_CLUE_POS.x, y + 1.0, ACT1_NADIA_CLUE_POS.z),
        28,
        0x62f2ff,
        6.8,
        1.15
      );
    }
  }

  /** Sector Este · Oleada 1/2: Fast Scouts + Dark Lancers guarding the Quarry climb */
  private spawnEastAmbushWave1(): void {
    if (this.eastAmbushSpawned && this.act1Progress.eastAmbushWave >= 1) return;
    this.eastAmbushSpawned = true;
    this.act1Progress.eastAmbushWave = 1;
    this.act1Progress.ambushWave = 1;

    this.spawnTacticalEnemy('scout', 90, -10, 'este', 'east_ambush');
    this.spawnTacticalEnemy('scout', 94, 14, 'este', 'east_ambush');
    this.spawnTacticalEnemy('lancer', 102, -4, 'este', 'east_ambush');
    this.spawnTacticalEnemy('shield', 96, 2, 'este', 'east_ambush');

    this.audio.playDrevonRoar();
    this.trauma = Math.min(1, this.trauma + 0.36);
    this.setSubtitle(
      'ARANEL',
      '¡Emboscada en la Cantera (Oleada 1/2)! Cuidado con el Centinela con Escudo y el Lancero Oscuro.',
      'crimson',
      4.8
    );
    this.emitHud();
    this.triggerAutoSave();
  }

  /** Sector Este · Oleada 2/2: Reinforced Shield Sentinels & Lancers */
  private spawnEastAmbushWave2(): void {
    this.eastAmbushSpawned = true;
    this.act1Progress.eastAmbushWave = 2;
    this.act1Progress.ambushWave = 2;
    this.act1Progress.ambushWave1Cleared = true;

    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
    this.spawnBrillanoBurst(this.playerPos.x + 2, this.playerPos.z, 5);

    this.spawnTacticalEnemy('shield', 96, -12, 'este', 'east_ambush');
    this.spawnTacticalEnemy('shield', 100, 12, 'este', 'east_ambush');
    this.spawnTacticalEnemy('lancer', 108, 0, 'este', 'east_ambush');
    this.spawnTacticalEnemy('scout', 88, 4, 'este', 'east_ambush');

    this.audio.playDrevonRoar();
    this.trauma = Math.min(1, this.trauma + 0.45);
    this.setSubtitle(
      'ARANEL',
      '¡Oleada 2/2 en la Cantera! ¡Rodéalos para esquivar sus escudos y despeja el ascenso a la palanca!',
      'crimson',
      4.8
    );
    this.emitHud();
    this.triggerAutoSave();
  }

  /** Sector Norte · Santuario de Prueba: Centinela Korvak (Shield Boss) + 2 Dark Lancers */
  private spawnNorthSanctuaryGuardians(): void {
    if (this.northGuardiansSpawned || this.act1Progress.northGuardianDefeated) return;
    this.northGuardiansSpawned = true;

    this.spawnTacticalEnemy('shield', 0, -104, 'norte', 'chief', true);
    this.spawnTacticalEnemy('lancer', -14, -108, 'norte', 'north_guardian');
    this.spawnTacticalEnemy('lancer', 14, -108, 'norte', 'north_guardian');

    this.audio.playDrevonRoar();
    this.trauma = Math.min(1, this.trauma + 0.52);
    this.spawnParticleBurst(
      _v2.set(0, groundHeightAt(0, -104, 'alba') + 1.8, -104),
      32,
      0xff4258,
      7.4,
      1.25
    );
    this.setSubtitle(
      'ARANEL',
      '¡La Sala de Prueba despierta! ¡El Centinela Korvak y sus Lanceros custodian el sello del Mirador!',
      'crimson',
      5.2
    );
    this.emitHud();
  }

  private spawnHighlightedRelic(): void {
    if (this.highlightedRelicMesh) return;
    this.highlightedRelicMesh = createHighlightedBrillanoRelic();
    const rx = ACT1_RELIC_POS.x;
    const rz = ACT1_RELIC_POS.z;
    const ry = groundHeightAt(rx, rz, 'alba');
    this.highlightedRelicMesh.position.set(rx, ry, rz);
    this.actorGroup.add(this.highlightedRelicMesh);
  }

  private checkAct1Progression(silent = false): void {
    if (this.worldId !== 'alba' || this.phase !== 'act1_playing') return;
    const res = evaluateAct1RegionProgress(this.act1Progress);
    this.act1Progress.tramo = res.nextTramo;
    this.syncAct1Mechanisms(!silent);

    if (res.regionComplete) {
      this.phase = 'act1_complete';
      document.body.dataset.state = 'gameover';
      document.exitPointerLock?.();
      this.audio.playBrillanoCollect();
      this.setSubtitle(
        'ARANEL',
        '¡He superado el Santuario y hallado el rastro de Nadia en el Mirador del Alba! El camino a las Mazmorras de Piedra Viva espera.',
        'gold',
        5.4
      );
      this.triggerAutoSave();
      this.emitHud();
    } else if (!silent) {
      this.triggerAutoSave();
      this.emitHud();
    }
  }

  private setupAct1Gameplay(
    spawnX = ACT1_ZONE1_SPAWN.x,
    spawnZ = ACT1_ZONE1_SPAWN.z,
    fromLoadOrDirect = false
  ): void {
    this.setWorldTheme('alba');
    this.phase = 'act1_playing';
    document.body.dataset.state = 'playing';
    this.nadiaPresent = false;
    this.nadia.root.visible = false;
    this.drevonPresent = false;
    this.drevon.root.visible = false;
    this.blackFadeOpacity = 0;
    this.narrativeOverlayText = '';
    this.playerPos.set(
      spawnX,
      surfaceHeightAt(spawnX, spawnZ, 'alba', 999, this.getAlbaConstraints()),
      spawnZ
    );
    this.playerYaw = Math.PI;
    this.prevPlayerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.aranel.bodyGroup.rotation.set(0, 0, 0);
    this.aranel.bodyGroup.position.set(0, 0, 0);

    const startSector = getAct1SectorAt(spawnX, spawnZ);
    this.act1Progress.currentSector = startSector;
    this.lastSector = startSector;
    this.announcedSectors.clear();
    this.announcedSectors.add(startSector);

    if (this.albaBackdropGroup) {
      this.albaBackdropGroup.position.set(
        this.playerPos.x * 0.72,
        getAlbaBaseElevation(this.playerPos.x, this.playerPos.z) * 0.45,
        this.playerPos.z * 0.72
      );
    }

    if (this.brillanos.length === 0 && this.goblins.length === 0 && this.crystalSwitches.length === 0) {
      this.populateAct1Entities();
    } else {
      this.syncAct1Mechanisms(false);
    }

    // Immediate snap of camera & actors so first frame is clean
    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.y = this.playerYaw;
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.9;
    this.camCurrentPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      this.playerPos.y + vertDist,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist
    );
    this.camCurrentLook.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.renderer.render(this.scene, this.camera);

    if (fromLoadOrDirect) {
      if (startSector === 'central') {
        this.setSubtitle(
          'ARANEL',
          'Nadia... Drevon se la llevó hacia el norte. Hablaré con Bram y con el Explorador Herido en el Campamento para trazar el camino.',
          'crimson',
          5.0
        );
      } else if (startSector === 'oeste') {
        this.setSubtitle(
          'ARANEL',
          'Arboleda Profunda (Oeste). Debo encender las 3 antorchas rúnicas antes de que se apague el temporizador para liberar la Llave Rúnica 1.',
          'gold',
          5.0
        );
      } else if (startSector === 'este') {
        this.setSubtitle(
          'ARANEL',
          'Cantera y Plataformas (Este). Subiré por las plataformas de piedra, romperé las rocas agrietadas y bajaré la pasarela hacia la Llave Rúnica 2.',
          'cyan',
          5.0
        );
      } else if (startSector === 'sur') {
        this.setSubtitle(
          'ARANEL',
          'Ruinas Bajas (Sur). Aquí yacen las 3 Reliquias Perdidas que busca el Explorador Herido.',
          'emerald',
          4.8
        );
      } else if (startSector === 'norte') {
        this.setSubtitle(
          'ARANEL',
          'Santuario de Prueba (Norte). Empuja los 2 bloques rúnicos sobre sus placas, activa los 2 cristales y vence a los guardianes.',
          'gold',
          5.0
        );
      }
    }

    this.audio.setMood('alba');
    this.emitHud();
    this.triggerAutoSave();
  }

  public skipActiveCinematic(): void {
    if (this.phase === 'prologue_intro') {
      this.audio.playUiConfirm();
      this.beginPrologueBattle();
    } else if (this.phase === 'prologue_twist') {
      this.audio.playUiConfirm();
      this.beginAct1Transition();
    } else if (this.phase === 'act1_wakeup') {
      this.audio.playUiConfirm();
      this.setupAct1Gameplay(ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z);
    }
  }

  public setPaused(paused: boolean): void {
    if (this.phase === 'title' || this.phase === 'gameover') return;
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      document.exitPointerLock?.();
      document.body.dataset.state = 'paused';
      this.triggerAutoSave();
    } else {
      document.body.dataset.state = 'playing';
    }
    this.emitHud();
  }

  private setCrouchingState(next: boolean): void {
    if (this.isCrouching === next) return;
    this.isCrouching = next;
    if (!next) {
      // Trigger dynamic athletic spring-up animation when rising from crouch!
      this.standUpTimer = 0.34;
    } else {
      this.standUpTimer = 0;
      this.spawnParticleBurst(this.playerPos, 4, 0xd9e8c5, 1.8, 0.42);
    }
    this.emitHud();
  }

  public setOrientationBlocked(blocked: boolean): void {
    this.orientationBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      document.exitPointerLock?.();
    }
  }

  public setSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.renderer.toneMappingExposure = computeExposureFromBrightness(next.brightness);
    // Subtle real-time light intensity boost/dim so brightness slider has immediate visible feedback
    const lightMult = 0.72 + ((next.brightness - 0.6) / 1.2) * 0.65;
    this.sunLight.intensity = 1.88 * lightMult;
    this.hemiLight.intensity = 0.62 * lightMult;
    this.audio.setEnabled(next.musicEnabled);
    this.emitHud();
  }

  public setTouchInput(input: Partial<TouchInputState>): void {
    if (typeof input.moveX === 'number') this.touchInput.moveX = input.moveX;
    if (typeof input.moveY === 'number') this.touchInput.moveY = input.moveY;
    if (typeof input.lookX === 'number') this.touchInput.lookX = input.lookX;
    if (typeof input.lookY === 'number') this.touchInput.lookY = input.lookY;
  }

  public useElixir(): boolean {
    if (this.elixirsCount <= 0 || this.playerHp >= this.playerMaxHp) return false;
    this.elixirsCount -= 1;
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 50);
    this.audio.playBrillanoCollect();
    this.spawnParticleBurst(
      this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)),
      16,
      0x6effb2,
      4.5,
      0.9
    );
    this.setSubtitle('ARANEL', '¡Elixir del Alba usado! +50 PS restaurados.', 'gold', 2.4);
    this.emitHud();
    this.triggerAutoSave();
    return true;
  }

  public interactWithWorld(): void {
    if (this.phase !== 'act1_playing' || !this.interactPrompt) return;
    const p = this.act1Progress;

    if (this.interactPrompt.id === 'camp_merchant') {
      p.campVisited = true;
      this.audio.playUiConfirm();
      this.setSubtitle(
        'BRAM',
        '¡Bienvenido al Campamento del Alba! Equipa mejoras con tus Brillanos antes de explorar el Oeste, Este, Sur o Norte.',
        'emerald',
        4.6
      );
      this.triggerAutoSave();
      this.onRequestOpenShop?.();
    } else if (this.interactPrompt.id === 'camp_explorer') {
      this.audio.playUiConfirm();
      const firstTalk = !p.explorerTalked;
      p.explorerTalked = true;
      if (p.southRelicsCollected.length >= ACT1_SOUTH_RELICS_TOTAL && !p.southQuestCompleted) {
        p.southQuestCompleted = true;
        this.brillanosCount += 120;
        this.elixirsCount += 1;
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.3, 0)),
          28,
          0x4cf4b4,
          6.8,
          1.15
        );
        this.setSubtitle(
          'EXPLORADOR',
          '¡Increíble, recuperaste las 3 Reliquias Perdidas de las Ruinas Bajas! Toma 120 Brillanos y 1 Elixir del Alba.',
          'emerald',
          5.6
        );
      } else if (firstTalk) {
        this.setSubtitle(
          'EXPLORADOR',
          'Aranel... el puente norte está levantado y la Puerta Sellada exige 2 Llaves Rúnicas (en la Arboleda Oeste y la Cantera Este). Además, si recuperas mis 3 Reliquias en las Ruinas del Sur, te recompensaré bien.',
          'emerald',
          6.5
        );
      } else {
        const keys = getRunicKeyCount(p);
        const rels = p.southRelicsCollected.length;
        this.setSubtitle(
          'EXPLORADOR',
          `Llevas ${keys}/2 Llaves Rúnicas y ${rels}/3 Reliquias del Sur. Activa la manivela al norte del campamento para bajar el puente cuando estés listo.`,
          'emerald',
          5.2
        );
      }
      this.checkAct1Progression(false);
    } else if (this.interactPrompt.id === 'bridge_mechanism') {
      if (!p.bridgeLowered) {
        p.bridgeLowered = true;
        this.audio.playBrillanoCollect();
        this.trauma = Math.min(1, this.trauma + 0.34);
        this.setSubtitle(
          'NARRADOR',
          '¡El mecanismo rúnico gira con estruendo! El Puente Levadizo del Norte desciende sobre el abismo.',
          'cyan',
          4.8
        );
        this.checkAct1Progression(false);
      }
    } else if (this.interactPrompt.id === 'west_key_chest') {
      if (!p.westKeyCollected && p.westTorchesSolved) {
        p.westKeyCollected = true;
        this.brillanosCount += 35;
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(ACT1_WEST_KEY_CHEST_POS.x, groundHeightAt(ACT1_WEST_KEY_CHEST_POS.x, ACT1_WEST_KEY_CHEST_POS.z, 'alba') + 1.4, ACT1_WEST_KEY_CHEST_POS.z),
          32,
          0x62f2ff,
          6.8,
          1.18
        );
        const keys = getRunicKeyCount(p);
        this.setSubtitle(
          'ARANEL',
          `¡Llave Rúnica de la Arboleda obtenida (${keys}/2) y +35 Brillanos!`,
          'gold',
          4.8
        );
        this.checkAct1Progression(false);
      }
    } else if (this.interactPrompt.id === 'east_walkway_switch') {
      if (!p.eastWalkwayLowered) {
        p.eastWalkwayLowered = true;
        this.audio.playBrillanoCollect();
        this.trauma = Math.min(1, this.trauma + 0.32);
        this.setSubtitle(
          'NARRADOR',
          '¡La pasarela colgante de la Cantera desciende! Ya puedes cruzar hacia el cofre de la Llave Rúnica 2.',
          'cyan',
          4.6
        );
        this.checkAct1Progression(false);
      }
    } else if (this.interactPrompt.id === 'east_key_chest') {
      if (!p.eastKeyCollected) {
        p.eastKeyCollected = true;
        this.brillanosCount += 35;
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(ACT1_EAST_KEY_CHEST_POS.x, surfaceHeightAt(ACT1_EAST_KEY_CHEST_POS.x, ACT1_EAST_KEY_CHEST_POS.z, 'alba', 999, this.getAlbaConstraints()) + 1.4, ACT1_EAST_KEY_CHEST_POS.z),
          32,
          0x62f2ff,
          6.8,
          1.18
        );
        const keys = getRunicKeyCount(p);
        this.setSubtitle(
          'ARANEL',
          `¡Llave Rúnica de la Cantera obtenida (${keys}/2) y +35 Brillanos!`,
          'gold',
          4.8
        );
        this.checkAct1Progression(false);
      }
    } else if (this.interactPrompt.id === 'north_sealed_door') {
      if (canOpenNorthSealedDoor(p)) {
        p.northDoorOpened = true;
        this.trauma = Math.min(1, this.trauma + 0.44);
        this.setSubtitle(
          'NARRADOR',
          'Las 2 Llaves Rúnicas encajan en el dintel... ¡La Puerta Sellada se abre hacia el Santuario de Prueba!',
          'gold',
          5.2
        );
        this.checkAct1Progression(false);
      } else {
        const keys = getRunicKeyCount(p);
        this.setSubtitle(
          'ARANEL',
          `La Puerta Sellada requiere 2 Llaves Rúnicas (${keys}/2). Explora la Arboleda Oeste y la Cantera Este para conseguirlas.`,
          'cyan',
          4.6
        );
      }
    } else if (this.interactPrompt.id === 'nadia_clue') {
      this.inspectNadiaClue();
    }
  }

  private inspectNadiaClue(): void {
    if (this.act1Progress.nadiaClueFound) return;
    if (!isNorthSanctuaryTrialComplete(this.act1Progress)) return;
    this.act1Progress.nadiaClueFound = true;
    if (this.nadiaClueMesh) {
      this.actorGroup.remove(this.nadiaClueMesh);
      this.nadiaClueMesh = null;
    }
    this.audio.playBrillanoCollect();
    this.spawnParticleBurst(
      _v2.set(
        ACT1_NADIA_CLUE_POS.x,
        surfaceHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba', 999, this.getAlbaConstraints()) + 1.0,
        ACT1_NADIA_CLUE_POS.z
      ),
      26,
      0x62f2ff,
      5.8,
      1.05
    );
    this.setSubtitle(
      'ARANEL',
      '¡Es el broche y un trozo de la capa de Nadia! Dejó esta marca en el Mirador señalando hacia las Mazmorras de Piedra Viva...',
      'cyan',
      5.2
    );
    this.checkAct1Progression(false);
  }

  public triggerAction(action: ActionButtonName): void {
    this.audio.unlock();
    if (this.paused || this.orientationBlocked) return;

    if (this.phase === 'prologue_intro' || this.phase === 'prologue_twist' || this.phase === 'act1_wakeup') {
      if (action === 'jump') {
        this.skipActiveCinematic();
      }
      return;
    }

    if (this.phase !== 'prologue_battle' && this.phase !== 'act1_playing') return;

    switch (action) {
      case 'attackSword':
        this.startSwordAttack();
        break;
      case 'attackStaff':
        this.castStaffBolt();
        break;
      case 'jump':
        this.jumpBufferTimer = 0.13;
        break;
      case 'crouch':
        this.setCrouchingState(!this.isCrouching);
        break;
      case 'special':
        this.castWhirlwindSpecial();
        break;
      case 'focus':
        this.isLockedOn = !this.isLockedOn;
        this.emitHud();
        break;
      case 'interact':
        this.interactWithWorld();
        break;
      case 'useElixir':
        this.useElixir();
        break;
    }
  }

  private triggerAutoSave(): void {
    const snap = this.createSaveSnapshot();
    if (snap) {
      this.onAutoSave?.(snap);
    }
  }

  public purchaseShopItem(itemId: BrillanoShopItemId): { ok: boolean; reason?: string } {
    const res = resolveBrillanoPurchase(
      {
        brillanos: this.brillanosCount,
        elixirs: this.elixirsCount,
        playerHp: this.playerHp,
        playerMaxHp: this.playerMaxHp,
        upgrades: this.upgrades,
      },
      itemId
    );
    if (!res.ok) {
      return { ok: false, reason: res.reason };
    }

    this.brillanosCount = res.nextState.brillanos;
    this.elixirsCount = res.nextState.elixirs ?? this.elixirsCount;
    this.playerHp = res.nextState.playerHp;
    this.playerMaxHp = res.nextState.playerMaxHp;
    this.upgrades = res.nextState.upgrades;
    this.audio.playBrillanoCollect();
    this.spawnParticleBurst(
      this.playerPos.clone().add(new THREE.Vector3(0, 1.15, 0)),
      18,
      0xffd85e,
      5.2,
      0.95
    );

    if (this.worldId === 'alba' && this.phase === 'act1_playing') {
      this.act1Progress.campVisited = true;
      this.act1Progress.shopPurchasedInCamp = true;
      this.checkAct1Progression(false);
    }

    this.emitHud();
    this.triggerAutoSave();
    return { ok: true };
  }

  public createSaveSnapshot(): SaveData | null {
    if (this.phase === 'title' || this.phase === 'gameover') {
      return null;
    }
    const isAct1 =
      this.worldId === 'alba' ||
      this.phase === 'act1_transition' ||
      this.phase === 'act1_wakeup' ||
      this.phase === 'act1_playing' ||
      this.phase === 'act1_complete';
    const sectorShort = ACT1_SECTOR_SHORT[this.act1Progress.currentSector ?? 'central'];
    const keys = getRunicKeyCount(this.act1Progress);
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      phase: isAct1 ? 'act1_playing' : 'prologue_battle',
      worldId: isAct1 ? 'alba' : 'sanctuary',
      actNumber: isAct1 ? 1 : 0,
      actTitle: isAct1
        ? `Acto I · ${sectorShort} (${keys}/2 Llaves)`
        : `Prólogo · Fase ${this.drevonPhase}/4`,
      brillanos: this.brillanosCount,
      elixirs: this.elixirsCount,
      playerHp: Math.max(20, Math.round(this.playerHp)),
      playerMaxHp: this.playerMaxHp,
      defeatedEnemies: this.defeatedEnemies,
      playerPos: { x: Number(this.playerPos.x.toFixed(2)), z: Number(this.playerPos.z.toFixed(2)) },
      upgrades: { ...this.upgrades },
      drevonPhase: this.drevonPhase,
      act1Progress: {
        ...this.act1Progress,
        southRelicsCollected: [...this.act1Progress.southRelicsCollected],
      },
      settings: { ...this.settings },
    };
  }

  public continueExploringAct1(): void {
    if (this.phase === 'act1_complete') {
      this.phase = 'act1_playing';
      document.body.dataset.state = 'playing';
      this.emitHud();
    }
  }

  // ==================== COMBAT ACTIONS ====================

  private startSwordAttack(): void {
    if (this.attackState === 'windup' || this.attackState === 'active') return;
    this.activeWeapon = 'sword';
    this.isCrouching = false;
    this.comboStep = this.comboResetTimer > 0 ? (this.comboStep % 3) + 1 : 1;
    this.comboResetTimer = 0.95;
    this.attackState = 'windup';
    this.attackTimer = 0.08;
    this.attackHitSet.clear();
    this.audio.playSwordSlash(this.comboStep);
  }

  private castStaffBolt(): void {
    if (this.staffCooldown > 0) return;
    this.activeWeapon = 'staff';
    this.staffCooldown = 0.62;
    this.staffCastAnimTimer = 0.36; // dynamic 3D staff thrust & spell-casting animation!
    this.audio.playStaffCast();

    // Shoot luminous bi-color cyan/gold arcane orb forward (or toward locked target)
    const dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const lockTarget = this.findBestTarget(18);
    if (lockTarget) {
      dir.copy(lockTarget).sub(this.playerPos);
      dir.y = Math.max(-0.2, Math.min(0.45, dir.y * 0.2));
      dir.normalize();
      this.playerYaw = Math.atan2(dir.x, dir.z);
    }

    const orbGeo = new THREE.OctahedronGeometry(0.24, 1);
    const orbMat = new THREE.MeshBasicMaterial({ color: this.comboStep % 2 === 0 ? 0x58f0ff : 0xffd257 });
    const mesh = new THREE.Mesh(orbGeo, orbMat);
    // Spawn directly in front of Aranel's outstretched 3D staff crystal tip
    const leftOffsetX = -Math.cos(this.playerYaw) * 0.42;
    const leftOffsetZ = Math.sin(this.playerYaw) * 0.42;
    const spawnPos = this.playerPos
      .clone()
      .add(new THREE.Vector3(leftOffsetX, 1.52, leftOffsetZ))
      .addScaledVector(dir, 0.95);
    mesh.position.copy(spawnPos);
    this.fxGroup.add(mesh);

    this.projectiles.push({
      mesh,
      pos: spawnPos,
      vel: dir.multiplyScalar(22 + (this.upgrades.staffLevel - 1) * 3),
      fromPlayer: true,
      damage: computeAttackDamage('staff', 1, this.isCrouching, this.upgrades),
      life: 1.4,
    });
    this.spawnParticleBurst(spawnPos, 6, 0x58f0ff, 3.2, 0.75);
  }

  private castWhirlwindSpecial(): void {
    if (this.specialCooldown > 0 || this.stamina < 30) return;
    this.specialCooldown = 3.2;
    this.stamina = Math.max(0, this.stamina - 30);
    this.activeWeapon = 'sword';
    this.audio.playSwordSlash(3);
    this.audio.playStaffCast();
    this.trauma = Math.min(1, this.trauma + 0.35);

    const burstOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.0, 0));
    this.spawnParticleBurst(burstOrigin, 18, 0xffd257, 6.2, 1.05);
    this.spawnParticleBurst(burstOrigin, 12, 0x4ce8ff, 5.4, 0.9);

    const dmg = computeAttackDamage('special', 3, false, this.upgrades);
    for (const g of this.goblins) {
      if (g.state === 'ko') continue;
      if (g.pos.distanceTo(this.playerPos) <= 4.6) {
        this.damageGoblin(g, dmg, true, 'special', this.playerPos);
      }
    }
    if (this.phase === 'act1_playing') {
      for (const d of this.destructibles) {
        if (!d.destroyed && Math.hypot(d.pos.x - this.playerPos.x, d.pos.z - this.playerPos.z) <= 4.5) {
          this.hitDestructible(d);
        }
      }
      for (const sw of this.crystalSwitches) {
        if (!sw.activated && Math.hypot(sw.pos.x - this.playerPos.x, sw.pos.z - this.playerPos.z) <= 4.6) {
          this.activateCrystalSwitch(sw);
        }
      }
      for (const t of this.westTorches) {
        if (!t.lit && Math.hypot(t.pos.x - this.playerPos.x, t.pos.z - this.playerPos.z) <= 4.6) {
          this.lightWestTorch(t.id);
        }
      }
    }
    if (this.phase === 'prologue_battle' && this.drevonPresent) {
      const dx = this.drevonPos.x - this.playerPos.x;
      const dz = this.drevonPos.z - this.playerPos.z;
      if (Math.hypot(dx, dz) <= 5.2) {
        this.damageDrevon(dmg);
      }
    }
  }

  private findBestTarget(maxDist: number): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null;
    let bestDist = maxDist;

    // Prioritize wave enemies when Drevon's Arcane Shield is active!
    for (const g of this.goblins) {
      if (g.state === 'ko') continue;
      const dist = g.pos.distanceTo(this.playerPos);
      if (dist < bestDist) {
        bestDist = dist;
        best = g.pos;
      }
    }
    if ((!best || !this.drevonShieldActive) && this.phase === 'prologue_battle' && this.drevonPresent) {
      const dist = Math.hypot(this.drevonPos.x - this.playerPos.x, this.drevonPos.z - this.playerPos.z);
      if (dist < bestDist) {
        bestDist = dist;
        best = this.drevonPos;
      }
    }
    return best;
  }

  private spawnBrillanoBurst(x: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const rad = count === 1 ? 0 : 0.65 + Math.random() * 0.85;
      this.spawnBrillano(x + Math.cos(ang) * rad, z + Math.sin(ang) * rad, i % 2 === 0 ? 'gold' : 'cyan');
    }
  }

  private hitDestructible(d: DestructibleEntity): void {
    if (d.destroyed) return;
    d.destroyed = true;
    this.actorGroup.remove(d.mesh);
    this.audio.playHit(false);
    this.trauma = Math.min(1, this.trauma + 0.14);
    this.spawnParticleBurst(
      _v2.set(d.pos.x, d.pos.y + 0.6, d.pos.z),
      14,
      d.kind === 'crate' ? 0xd8a866 : 0xc77d52,
      4.8,
      0.85
    );
    this.spawnBrillanoBurst(d.pos.x, d.pos.z, d.dropCount);
  }

  private lightWestTorch(torchId: string): void {
    if (this.act1Progress.westTorchesSolved) return;
    const currentLit = this.westTorches.filter((t) => t.lit).map((t) => t.id);
    const res = advanceWestTorchPuzzle(
      { litIds: currentLit, remaining: this.westTorchTimer, solved: this.act1Progress.westTorchesSolved },
      0,
      torchId
    );
    this.westTorchTimer = res.next.remaining;
    for (const t of this.westTorches) {
      t.lit = res.next.litIds.includes(t.id);
      t.ref.flameGroup.visible = t.lit;
      t.ref.ringMat.color.setHex(res.next.solved ? 0x5ef0ff : t.lit ? 0xffd652 : 0xff8a30);
    }

    const hitTorch = this.westTorches.find((t) => t.id === torchId);
    if (hitTorch) {
      this.audio.playBrillanoCollect();
      this.spawnParticleBurst(
        _v2.set(hitTorch.pos.x, hitTorch.pos.y + 1.9, hitTorch.pos.z),
        20,
        0xffa838,
        5.5,
        0.95
      );
    }

    if (res.next.solved) {
      this.act1Progress.westTorchesSolved = true;
      this.westTorchTimer = 0;
      this.setSubtitle(
        'NARRADOR',
        '¡Las 3 Antorchas Rúnicas arden a la vez! El sello interior de la Arboleda se rompe revelando el Cofre de la Llave Rúnica 1.',
        'gold',
        5.2
      );
      this.checkAct1Progression(false);
    } else {
      const rem = 3 - res.next.litIds.length;
      this.setSubtitle(
        'ARANEL',
        `¡Antorcha encendida (${res.next.litIds.length}/3)! Enciende las ${rem} restantes antes de que se agoten los ${Math.ceil(res.next.remaining)}s.`,
        'gold',
        3.5
      );
      this.emitHud();
    }
  }

  private activateCrystalSwitch(sw: CrystalSwitchEntity): void {
    if (sw.activated) return;
    sw.activated = true;
    const mat = sw.ref.crystalMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0x62f2ff);
    mat.emissive.setHex(0x28c8e8);
    mat.emissiveIntensity = 1.45;
    const rMat = sw.ref.ringMesh.material as THREE.MeshBasicMaterial;
    rMat.color.setHex(0x62f2ff);
    rMat.opacity = 0.92;

    this.audio.playBrillanoCollect();
    this.trauma = Math.min(1, this.trauma + 0.22);
    this.spawnParticleBurst(
      _v2.set(sw.pos.x, sw.pos.y + 1.8, sw.pos.z),
      22,
      0x62f2ff,
      5.8,
      1.0
    );
    this.spawnBrillanoBurst(sw.pos.x, sw.pos.z, 3);

    const activatedCount = this.crystalSwitches.filter((c) => c.activated).length;
    this.act1Progress.puzzleSwitchesActivated = activatedCount;
    if (activatedCount >= ACT1_NORTH_CRYSTALS.length) {
      this.act1Progress.northCrystalsSolved = true;
      this.setSubtitle(
        'ARANEL',
        '¡Ambos Cristales del Santuario activados (2/2)! Asegúrate de colocar los 2 bloques en las placas y vencer a los guardianes.',
        'cyan',
        4.4
      );
    } else {
      this.setSubtitle(
        'ARANEL',
        `¡Cristal del Santuario activado (${activatedCount}/2)! Activa el cristal opuesto.`,
        'cyan',
        3.6
      );
    }
    this.checkAct1Progression(false);
  }

  private damageGoblin(
    g: GoblinEntity,
    damage: number,
    heavy: boolean,
    source: 'sword' | 'staff' | 'special' = 'sword',
    attackerPos: THREE.Vector3 = this.playerPos
  ): void {
    if (g.state === 'ko') return;

    // Classic Zelda Shielded Sentinel frontal deflection rule!
    if (g.archetype === 'shield') {
      const shieldCheck = isAttackBlockedByShield(
        attackerPos.x,
        attackerPos.z,
        g.pos.x,
        g.pos.z,
        g.yaw,
        g.state,
        source
      );
      if (shieldCheck.blocked) {
        this.audio.playSwordSlash(2);
        this.spawnParticleBurst(
          _v2.set(g.pos.x + Math.sin(g.yaw) * 0.65, g.pos.y + 1.15, g.pos.z + Math.cos(g.yaw) * 0.65),
          12,
          0xfff0a8,
          5.8,
          0.75
        );
        if (!this.shieldDeflectHintShown) {
          this.shieldDeflectHintShown = true;
          this.setSubtitle(
            'ARANEL',
            '¡Su escudo de hierro bloquea ataques frontales! Rodéalo por el flanco, espera tras su golpe o rompe su guardia con el Ataque Especial.',
            'gold',
            4.8
          );
        }
        return;
      }
      if (shieldCheck.guardBroken) {
        g.state = 'recover';
        g.stateTimer = 1.65;
      }
    }

    g.hp -= damage;
    g.hitFlash = 0.08;
    const pushDir = _v1.copy(g.pos).sub(attackerPos);
    pushDir.y = 0;
    if (pushDir.lengthSq() > 0.001) pushDir.normalize();
    g.vel.addScaledVector(pushDir, heavy ? 7.5 : 4.2);

    this.audio.playHit(heavy);
    this.hitstopTimer = heavy ? 0.05 : 0.03;
    this.trauma = Math.min(1, this.trauma + (heavy ? 0.3 : 0.16));
    this.spawnParticleBurst(
      _v2.set(g.pos.x, g.pos.y + 0.9, g.pos.z),
      heavy ? 14 : 7,
      0xffd662,
      5.0,
      0.85
    );

    if (g.hp <= 0) {
      g.state = 'ko';
      g.koTimer = 0.48;
      g.rig.telegraphRing.visible = false;
      if (g.rig.telegraphLine) g.rig.telegraphLine.visible = false;
      this.defeatedEnemies++;
      const dropCount = g.archetype
        ? getTacticalEnemyBrillanoDrop(g.archetype, Boolean(g.isBoss))
        : g.isBoss
        ? 14
        : getEnemyBrillanoDropCount(g.variant);
      this.spawnBrillanoBurst(g.pos.x, g.pos.z, dropCount);

      if (this.phase === 'act1_playing') {
        this.act1EnemiesDefeated++;
        this.act1Progress.tramo1EnemiesDefeated++;
        if (g.tag === 'east_ambush') {
          const eastLeft = this.goblins.filter(
            (other) => other.state !== 'ko' && other.tag === 'east_ambush'
          ).length;
          if (eastLeft === 0) {
            if (this.act1Progress.eastAmbushWave === 1) {
              this.spawnEastAmbushWave2();
            } else if (!this.act1Progress.eastAmbushCleared) {
              this.act1Progress.eastAmbushCleared = true;
              this.setSubtitle(
                'ARANEL',
                '¡Emboscada de la Cantera superada! Ahora escala las plataformas superiores y activa la manivela de la pasarela.',
                'gold',
                4.8
              );
              this.checkAct1Progression(false);
            }
          }
        } else if (g.tag === 'north_guardian' || g.tag === 'chief') {
          const guardLeft = this.goblins.filter(
            (other) => other.state !== 'ko' && (other.tag === 'north_guardian' || other.tag === 'chief')
          ).length;
          if (guardLeft === 0 && !this.act1Progress.northGuardianDefeated) {
            this.act1Progress.northGuardianDefeated = true;
            this.act1Progress.ambushDefeated = true;
            this.setSubtitle(
              'ARANEL',
              '¡El Centinela Korvak y los Guardianes del Santuario han caído! Completa las placas y cristales para abrir el paso al Mirador.',
              'gold',
              5.0
            );
            this.checkAct1Progression(false);
          }
        }
      } else if (this.phase === 'prologue_battle' && this.drevonShieldActive) {
        if (this.getAliveGoblinCount() === 0) {
          this.drevonShieldActive = false;
          this.drevon.shieldDome.visible = false;
          this.drevon.shieldRing.visible = false;
          this.audio.playDrevonRoar();
          this.trauma = Math.min(1, this.trauma + 0.52);
          this.spawnParticleBurst(
            this.drevonPos.clone().add(new THREE.Vector3(0, 1.75, 0)),
            28,
            0x62f2ff,
            7.4,
            1.2
          );
          const spec = getDrevonWaveSpec(this.drevonPhase);
          this.spawnBrillanoBurst(this.drevonPos.x, this.drevonPos.z + 2.2, Math.min(5, Math.ceil(spec.shieldBreakReward / 2)));
          this.setSubtitle(
            'ARANEL',
            `¡Escudo de Fase ${this.drevonPhase}/4 roto! ¡Ahora ataca a Drevon con todo!`,
            'gold',
            4.2
          );
        }
      }
      this.emitHud();
    }
  }

  private damageDrevon(damage: number): void {
    if (this.phase !== 'prologue_battle' || !this.drevonPresent) return;

    const resolution = resolveDrevonPhaseDamage(
      this.drevonHp,
      this.drevonMaxHp,
      this.drevonPhase,
      this.drevonShieldActive,
      damage
    );

    if (resolution.blockedByShield) {
      // Visually deflect hit off Drevon's shimmering Arcane Shield Dome (0 damage!)
      this.spawnParticleBurst(
        _v2.set(this.drevonPos.x, this.drevonPos.y + 1.75, this.drevonPos.z),
        12,
        0x62f2ff,
        5.5,
        0.95
      );
      this.drevon.shieldRing.scale.setScalar(1.22);
      if (this.shieldWarningCooldown <= 0) {
        this.shieldWarningCooldown = 2.4;
        const left = this.getAliveGoblinCount();
        this.setSubtitle(
          'NADIA',
          `¡El escudo de Drevon bloquea todo el daño! Derrota a los ${left} duendecillos restantes de la Fase ${this.drevonPhase}/4.`,
          'cyan',
          3.2
        );
      }
      return;
    }

    this.drevonHp = resolution.nextHp;
    this.drevonHitFlash = 0.08;
    this.audio.playHit(true);
    this.hitstopTimer = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.28);
    this.spawnParticleBurst(
      _v2.set(this.drevonPos.x, this.drevonPos.y + 1.5, this.drevonPos.z),
      14,
      0xd978ff,
      5.8,
      1.0
    );

    if (resolution.triggerTwist) {
      this.triggerPrologueTwist();
    } else if (resolution.phaseAdvanced) {
      // Drevon leaps back, restores his Arcane Shield, and summons the next wave!
      this.audio.playDrevonRoar();
      this.trauma = Math.min(1, this.trauma + 0.55);
      this.spawnParticleBurst(
        this.drevonPos.clone().add(new THREE.Vector3(0, 1.6, 0)),
        26,
        0xc85cff,
        7.5,
        1.25
      );
      this.drevonState = 'hover';
      this.drevonStateTimer = 2.0;
      this.spawnDrevonPhaseWave(resolution.nextPhase);
      this.triggerAutoSave();
    } else {
      this.emitHud();
    }
  }

  private damagePlayer(amount: number): void {
    if (this.playerInvuln > 0) return;
    if (this.phase !== 'prologue_battle' && this.phase !== 'act1_playing') return;

    this.playerHp = Math.max(0, this.playerHp - amount);
    this.damageTaken += amount;
    this.playerInvuln = 0.65;
    this.playerHitFlash = 0.1;
    this.trauma = Math.min(1, this.trauma + 0.42);
    this.audio.playPlayerHurt();
    this.spawnParticleBurst(
      _v2.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z),
      10,
      0xff5c5c,
      4.5,
      0.9
    );

    if (this.playerHp <= 0) {
      this.phase = 'gameover';
      document.body.dataset.state = 'gameover';
      document.exitPointerLock?.();
      this.keys.clear();
    }
    this.emitHud();
  }

  // ==================== MAIN SIMULATION LOOP ====================

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastTimeMs) / 1000);
    this.lastTimeMs = nowMs;
    const dt = Math.min(rawDt, 0.05);

    if (!this.paused && !this.orientationBlocked) {
      this.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    // Decay camera shake & subtitle timer in real dt
    this.trauma = Math.max(0, this.trauma - dt * 1.85);
    if (this.subtitle && this.subtitleTimeout > 0) {
      this.subtitleTimeout -= dt;
      if (this.subtitleTimeout <= 0) {
        this.subtitle = null;
        this.emitHud();
      }
    }

    // Hitstop pauses gameplay simulation while keeping particles & render alive
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.3);
      return;
    }

    const time = performance.now() * 0.001;
    this.windTimeUniform.value = time;
    this.updateAmbientFireflies(time);
    this.updateBrillanos(dt, time);
    this.updateParticles(dt);

    switch (this.phase) {
      case 'title':
        this.updateTitleDiorama(dt, time);
        break;
      case 'prologue_intro':
        this.updatePrologueIntro(dt, time);
        break;
      case 'prologue_battle':
      case 'act1_playing':
        this.elapsedSeconds += dt;
        this.updatePlayer(dt, time);
        this.updateNadia(dt, time);
        this.updateDrevon(dt, time);
        this.updateGoblins(dt, time);
        this.updateProjectiles(dt);
        this.updateGameplayCamera(dt);
        if (this.phase === 'act1_playing') {
          this.updateAct1World(dt, time);
        }
        break;
      case 'prologue_twist':
        this.updatePrologueTwist(dt, time);
        break;
      case 'act1_transition':
        this.updateAct1Transition(dt);
        break;
      case 'act1_wakeup':
        this.updateAct1Wakeup(dt, time);
        break;
      case 'gameover':
      case 'act1_complete':
        this.updateGameplayCamera(dt);
        break;
    }

    // Animate drifting 3D volumetric Zelda clouds & secondary 3D character details (tail, cape, lightning)
    this.update3dEnvironmentAndFX(dt, time);

    // Throttle HUD emission to <= 8 Hz for smooth React performance
    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.125) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }
  }

  /** Animates & updates Act I's 5-Sector Open Zelda World (drawbridges, timed torches, push blocks, relics, prompts, sector respawn) */
  private updateAct1World(dt: number, time: number): void {
    const p = this.act1Progress;

    // 0. Keep distant alpine horizon & sky dome centered gently around the player
    if (this.albaBackdropGroup) {
      this.albaBackdropGroup.position.set(
        this.playerPos.x * 0.72,
        getAlbaBaseElevation(this.playerPos.x, this.playerPos.z) * 0.45,
        this.playerPos.z * 0.72
      );
    }

    // 1. Track sector transitions, announcements, and patrol respawning when revisiting far sectors!
    const currentSector = getAct1SectorAt(this.playerPos.x, this.playerPos.z);
    if (currentSector !== this.lastSector) {
      this.lastSector = currentSector;
      p.currentSector = currentSector;

      // Respawn non-boss patrols in cleared outer sectors if player returns after exploring elsewhere
      if (currentSector === 'oeste' || currentSector === 'sur') {
        const aliveInSector = this.goblins.filter(
          (g) => g.state !== 'ko' && g.sector === currentSector && g.tag === 'patrol'
        ).length;
        if (aliveInSector === 0) {
          this.spawnSectorPatrol(currentSector);
        }
      }

      if (!this.announcedSectors.has(currentSector)) {
        this.announcedSectors.add(currentSector);
        if (currentSector === 'oeste') {
          this.setSubtitle(
            'ARANEL',
            'Arboleda Profunda (Oeste). Enciende las 3 antorchas rúnicas antes de que se apague el temporizador para abrir el cofre de la Llave 1.',
            'gold',
            5.0
          );
        } else if (currentSector === 'este') {
          this.setSubtitle(
            'ARANEL',
            'Cantera y Plataformas (Este). Sube por las plataformas, rompe rocas agrietadas y activa la pasarela hacia la Llave 2.',
            'cyan',
            5.0
          );
        } else if (currentSector === 'sur') {
          this.setSubtitle(
            'ARANEL',
            'Ruinas Bajas (Sur). Busca las 3 Reliquias Perdidas del Explorador entre las columnas derrumbadas.',
            'emerald',
            4.8
          );
        } else if (currentSector === 'norte') {
          this.setSubtitle(
            'ARANEL',
            'Sector Norte. Tras el Puente Levadizo se alza la Puerta Sellada del Santuario de Prueba.',
            'gold',
            4.8
          );
        }
      }
      this.emitHud();
    }

    // 2. Smoothly animate hinged Drawbridges & Sliding Sealed Door
    if (this.northDrawbridgeRef) {
      const targetRot = p.bridgeLowered ? 0 : 1.15;
      this.northDrawbridgeRef.hingeGroup.rotation.x = THREE.MathUtils.lerp(
        this.northDrawbridgeRef.hingeGroup.rotation.x,
        targetRot,
        1 - Math.exp(-3.4 * dt)
      );
    }
    if (this.eastWalkwayDeckRef) {
      const targetRot = p.eastWalkwayLowered ? 0 : 1.15;
      this.eastWalkwayDeckRef.deckGroup.rotation.x = THREE.MathUtils.lerp(
        this.eastWalkwayDeckRef.deckGroup.rotation.x,
        targetRot,
        1 - Math.exp(-3.6 * dt)
      );
    }
    if (this.northBridgeLeverRef && p.bridgeLowered) {
      this.northBridgeLeverRef.wheelMesh.rotation.z += dt * 1.4;
    }
    if (this.eastWalkwaySwitchRef && p.eastWalkwayLowered) {
      this.eastWalkwaySwitchRef.wheelMesh.rotation.z += dt * 1.4;
    }
    if (this.northSealedDoorRef) {
      const targetX = p.northDoorOpened ? 5.8 : 2.05;
      this.northSealedDoorRef.leftDoor.position.x = THREE.MathUtils.lerp(
        this.northSealedDoorRef.leftDoor.position.x,
        -targetX,
        1 - Math.exp(-3.2 * dt)
      );
      this.northSealedDoorRef.rightDoor.position.x = THREE.MathUtils.lerp(
        this.northSealedDoorRef.rightDoor.position.x,
        targetX,
        1 - Math.exp(-3.2 * dt)
      );
    }

    // 3. Animate Camp NPCs (Bram & Injured Explorer)
    if (this.merchantCampRef) {
      this.merchantCampRef.flameGroup.scale.set(
        0.92 + Math.sin(time * 13) * 0.12,
        0.95 + Math.sin(time * 17) * 0.18,
        0.92 + Math.cos(time * 11) * 0.12
      );
      this.merchantCampRef.beaconMesh.rotation.y += dt * 1.8;
      this.merchantCampRef.beaconMesh.position.y = 2.55 + Math.sin(time * 2.6) * 0.14;
      this.merchantCampRef.npcGroup.rotation.y =
        Math.atan2(this.playerPos.x - ACT1_CAMP_POS.x, this.playerPos.z - ACT1_CAMP_POS.z);
    }
    if (this.injuredExplorerRef) {
      this.injuredExplorerRef.beaconMesh.rotation.y += dt * 2.1;
      this.injuredExplorerRef.beaconMesh.position.y = 2.1 + Math.sin(time * 3.0) * 0.14;
    }

    // 4. West Deep Grove Timed 3-Torch Puzzle tick!
    if (!p.westTorchesSolved && this.westTorchTimer > 0) {
      const currentLit = this.westTorches.filter((t) => t.lit).map((t) => t.id);
      const tickRes = advanceWestTorchPuzzle(
        { litIds: currentLit, remaining: this.westTorchTimer, solved: p.westTorchesSolved },
        dt
      );
      this.westTorchTimer = tickRes.next.remaining;
      if (tickRes.justExpired) {
        for (const t of this.westTorches) {
          t.lit = false;
          t.ref.flameGroup.visible = false;
          t.ref.ringMat.color.setHex(0xff8a30);
        }
        this.audio.playPlayerHurt();
        this.setSubtitle(
          'NARRADOR',
          '¡El tiempo se agotó y las antorchas rúnicas se han apagado! Vuelve a encender las 3 con mayor rapidez.',
          'crimson',
          4.4
        );
        this.emitHud();
      }
    }
    for (const t of this.westTorches) {
      if (t.lit) {
        t.ref.flameGroup.scale.set(
          0.92 + Math.sin(time * 14 + t.pos.x) * 0.12,
          0.95 + Math.cos(time * 18 + t.pos.z) * 0.16,
          0.92 + Math.sin(time * 12) * 0.12
        );
      }
    }

    // Animate locked runic barriers
    if (this.westSealGateRef?.barrierWall.visible) {
      this.westSealGateRef.sealCrystal.rotation.y += dt * 2.2;
    }
    if (this.northInnerGateRef?.barrierWall.visible) {
      this.northInnerGateRef.sealCrystal.rotation.y += dt * 2.4;
    }

    // 5. South Sunken Ruins Lost Relic pickup
    for (const rel of this.southRelics) {
      if (rel.collected) continue;
      rel.ref.relicMesh.rotation.y += dt * 2.2;
      rel.ref.relicMesh.position.y = 1.48 + Math.sin(time * 3.0 + rel.pos.x) * 0.12;
      if (Math.hypot(this.playerPos.x - rel.pos.x, this.playerPos.z - rel.pos.z) < 2.2) {
        rel.collected = true;
        rel.ref.relicMesh.visible = false;
        if (!p.southRelicsCollected.includes(rel.id)) {
          p.southRelicsCollected.push(rel.id);
        }
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          _v2.set(rel.pos.x, rel.pos.y + 1.5, rel.pos.z),
          24,
          0x4cf4b4,
          6.2,
          1.05
        );
        const count = p.southRelicsCollected.length;
        this.setSubtitle(
          'ARANEL',
          count >= 3
            ? '¡Todas las Reliquias Perdidas encontradas (3/3)! Regresa con el Explorador Herido en el Campamento Central.'
            : `¡Reliquia Perdida recuperada (${count}/3)!`,
          'emerald',
          4.5
        );
        this.checkAct1Progression(false);
      }
    }

    // 6. North Sanctuary Pushable Runic Blocks -> Push by walking into them & check Pressure Plates!
    if (currentSector === 'norte' && p.northDoorOpened) {
      let movedAny = false;
      for (const blk of this.pushBlocks) {
        if (blk.locked) continue;
        const dx = blk.pos.x - this.playerPos.x;
        const dz = blk.pos.z - this.playerPos.z;
        const absX = Math.abs(dx);
        const absZ = Math.abs(dz);
        if (absX < 1.85 && absZ < 1.85 && Math.abs(this.playerPos.y - blk.pos.y) < 1.3) {
          const speed = Math.hypot(this.playerVel.x, this.playerVel.z);
          if (speed > 0.8) {
            const pushSpd = 3.6 * dt;
            if (absX > absZ) {
              const dir = Math.sign(dx);
              if (this.playerVel.x * dir > 0.4) {
                blk.pos.x = THREE.MathUtils.clamp(blk.pos.x + dir * pushSpd, -23.5, 23.5);
                movedAny = true;
              }
            } else {
              const dir = Math.sign(dz);
              if (this.playerVel.z * dir > 0.4) {
                blk.pos.z = THREE.MathUtils.clamp(blk.pos.z + dir * pushSpd, -118.5, -77.5);
                movedAny = true;
              }
            }
            blk.pos.y = groundHeightAt(blk.pos.x, blk.pos.z, 'alba');
            blk.ref.group.position.copy(blk.pos);
          }
        }
      }

      if (movedAny || !p.northBlocksSolved) {
        const plateEval = evaluatePressurePlates(
          this.pushBlocks.map((b) => ({ x: b.pos.x, z: b.pos.z })),
          ACT1_NORTH_PLATES
        );
        let newlyActivated = false;
        this.pressurePlates.forEach((pl, idx) => {
          const isNow = plateEval.plateStates[idx];
          if (isNow && !pl.active) {
            newlyActivated = true;
            this.audio.playBrillanoCollect();
            this.spawnParticleBurst(
              _v2.set(pl.pos.x, pl.pos.y + 0.8, pl.pos.z),
              20,
              0x62f2ff,
              5.6,
              0.95
            );
          }
          pl.active = isNow;
          pl.ref.plateMesh.position.y = isNow ? 0.12 : 0.2;
          pl.ref.ringMat.color.setHex(isNow ? 0x62f2ff : 0xffa638);
        });

        // Snap & lock blocks that reach a plate
        for (const blk of this.pushBlocks) {
          for (const pl of ACT1_NORTH_PLATES) {
            if (Math.hypot(blk.pos.x - pl.x, blk.pos.z - pl.z) <= 1.35) {
              blk.pos.set(pl.x, groundHeightAt(pl.x, pl.z, 'alba'), pl.z);
              blk.ref.group.position.copy(blk.pos);
              blk.locked = true;
              blk.ref.runeMat.color.setHex(0x62f2ff);
              blk.ref.runeMat.emissive.setHex(0x18c4ff);
            }
          }
        }

        const activePlateCount = plateEval.plateStates.filter(Boolean).length;
        if (plateEval.allSolved) {
          p.northBlocksSolved = true;
        }
        if (newlyActivated) {
          this.setSubtitle(
            'ARANEL',
            `¡Placa de presión activada (${activePlateCount}/2)!`,
            'cyan',
            3.6
          );
          this.checkAct1Progression(false);
        }
      }
    }

    // 7. Animate Sanctuary Crystal Switches
    for (const sw of this.crystalSwitches) {
      sw.ref.crystalMesh.rotation.y += dt * (sw.activated ? 2.6 : 1.1);
      sw.ref.crystalMesh.position.y = 1.9 + Math.sin(time * 2.8 + sw.id) * 0.08;
      sw.ref.ringMesh.rotation.z += dt * (sw.activated ? 2.2 : 0.6);
    }

    // 8. Animate Nadia's glowing cloak clue beam & Mirador Brillano Relic
    if (this.nadiaClueMesh) {
      const beam = this.nadiaClueMesh.getObjectByName('clueBeam');
      if (beam) {
        beam.rotation.y += dt * 1.4;
        const pulse = 0.85 + Math.sin(time * 4.2) * 0.18;
        beam.scale.set(pulse, 1, pulse);
      }
    }
    if (this.highlightedRelicMesh) {
      const halo = this.highlightedRelicMesh.getObjectByName('relicOuterRing');
      if (halo) {
        halo.rotation.y += dt * 1.9;
        halo.rotation.z -= dt * 1.4;
      }
      if (
        !p.relicCollected &&
        Math.hypot(
          this.playerPos.x - this.highlightedRelicMesh.position.x,
          this.playerPos.z - this.highlightedRelicMesh.position.z
        ) < 2.5
      ) {
        this.actorGroup.remove(this.highlightedRelicMesh);
        this.highlightedRelicMesh = null;
        this.brillanosCount += 25;
        p.relicCollected = true;
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.3, 0)),
          32,
          0xffe266,
          7.0,
          1.2
        );
        this.checkAct1Progression(false);
      }
    }

    // 9. Trigger East Quarry 2-Wave Ambush & North Sanctuary Guardians on entry
    if (
      !this.eastAmbushSpawned &&
      !p.eastAmbushCleared &&
      p.eastAmbushWave === 0 &&
      this.playerPos.x >= ACT1_EAST_AMBUSH_TRIGGER_X &&
      Math.abs(this.playerPos.z) < 36
    ) {
      this.spawnEastAmbushWave1();
    }
    if (
      !this.northGuardiansSpawned &&
      p.northDoorOpened &&
      !p.northGuardianDefeated &&
      this.playerPos.z <= -80 &&
      Math.abs(this.playerPos.x) < 28
    ) {
      this.spawnNorthSanctuaryGuardians();
    }

    // 10. Contextual proximity prompts across all 5 sectors
    let nextPrompt: InteractPromptState | null = null;
    if (Math.hypot(this.playerPos.x - ACT1_CAMP_POS.x, this.playerPos.z - ACT1_CAMP_POS.z) <= 6.0) {
      nextPrompt = {
        id: 'camp_merchant',
        label: 'Hablar con Bram · Tienda de Brillanos',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (Math.hypot(this.playerPos.x - ACT1_EXPLORER_POS.x, this.playerPos.z - ACT1_EXPLORER_POS.z) <= 5.2) {
      nextPrompt = {
        id: 'camp_explorer',
        label:
          p.southRelicsCollected.length >= ACT1_SOUTH_RELICS_TOTAL && !p.southQuestCompleted
            ? 'Entregar 3 Reliquias al Explorador'
            : 'Hablar con el Explorador Herido',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (
      !p.bridgeLowered &&
      Math.hypot(this.playerPos.x - ACT1_BRIDGE_LEVER_POS.x, this.playerPos.z - ACT1_BRIDGE_LEVER_POS.z) <= 4.4
    ) {
      nextPrompt = {
        id: 'bridge_mechanism',
        label: 'Activar Manivela · Bajar Puente Norte',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (
      !p.westKeyCollected &&
      p.westTorchesSolved &&
      Math.hypot(this.playerPos.x - ACT1_WEST_KEY_CHEST_POS.x, this.playerPos.z - ACT1_WEST_KEY_CHEST_POS.z) <= 4.2
    ) {
      nextPrompt = {
        id: 'west_key_chest',
        label: 'Abrir Cofre · Llave Rúnica 1',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (
      !p.eastWalkwayLowered &&
      Math.hypot(this.playerPos.x - ACT1_EAST_WALKWAY_SWITCH_POS.x, this.playerPos.z - ACT1_EAST_WALKWAY_SWITCH_POS.z) <= 4.2 &&
      this.playerPos.y >= 6.0
    ) {
      nextPrompt = {
        id: 'east_walkway_switch',
        label: 'Bajar Pasarela de la Cantera',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (
      !p.eastKeyCollected &&
      Math.hypot(this.playerPos.x - ACT1_EAST_KEY_CHEST_POS.x, this.playerPos.z - ACT1_EAST_KEY_CHEST_POS.z) <= 4.2
    ) {
      nextPrompt = {
        id: 'east_key_chest',
        label: 'Abrir Cofre · Llave Rúnica 2',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (
      !p.northDoorOpened &&
      Math.hypot(this.playerPos.x - ACT1_NORTH_DOOR_POS.x, this.playerPos.z - ACT1_NORTH_DOOR_POS.z) <= 6.2
    ) {
      const keys = getRunicKeyCount(p);
      nextPrompt = {
        id: 'north_sealed_door',
        label: keys >= 2 ? 'Abrir Puerta Sellada (2/2 Llaves)' : `Puerta Sellada (${keys}/2 Llaves Rúnicas)`,
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
    } else if (this.nadiaClueMesh && !p.nadiaClueFound && isNorthSanctuaryTrialComplete(p)) {
      const distToClue = Math.hypot(
        this.playerPos.x - ACT1_NADIA_CLUE_POS.x,
        this.playerPos.z - ACT1_NADIA_CLUE_POS.z
      );
      if (distToClue <= 1.9) {
        this.inspectNadiaClue();
      } else if (distToClue <= 4.6) {
        nextPrompt = {
          id: 'nadia_clue',
          label: 'Examinar rastro de Nadia',
          hintDesktop: 'Pulsa F',
          hintTouch: 'Tocar',
        };
      }
    }

    const prevId = this.interactPrompt?.id ?? null;
    const nextId = nextPrompt?.id ?? null;
    this.interactPrompt = nextPrompt;
    if (prevId !== nextId) {
      this.emitHud();
    }
  }

  /** Smooth 3D secondary motion: drifting highland clouds, Drevon's swaying tail & crackling trident, Nadia's cape */
  private update3dEnvironmentAndFX(dt: number, time: number): void {
    for (let i = 0; i < this.clouds3D.length; i++) {
      const c = this.clouds3D[i];
      const ang = Math.atan2(c.position.z, c.position.x) + dt * (0.012 + (i % 3) * 0.004);
      const rad = Math.hypot(c.position.x, c.position.z);
      c.position.x = Math.cos(ang) * rad;
      c.position.z = Math.sin(ang) * rad;
      c.rotation.y = -ang;
    }

    if (this.drevonPresent && this.drevon.root.visible) {
      this.drevon.tailPivot.rotation.y = Math.sin(time * 2.4) * 0.26;
      this.drevon.tailPivot.rotation.x = Math.cos(time * 1.8) * 0.08;
      this.drevon.lightningGroup.rotation.y += dt * 4.2;
      const pulse = 0.85 + Math.sin(time * 14) * 0.22;
      this.drevon.orbMesh.scale.setScalar(pulse);
    }

    if (this.nadiaPresent && this.nadia.root.visible && this.nadia.capePivot) {
      this.nadia.capePivot.rotation.x = 0.1 + Math.sin(time * 2.6) * 0.08;
    }
  }

  private updateTitleDiorama(dt: number, time: number): void {
    // Living 3D hero stance: Aranel gently breathing & looking toward viewer, Nadia's cloak flowing, Drevon hovering
    this.aranel.bodyGroup.position.y = Math.sin(time * 2.2) * 0.028;
    this.aranel.headGroup.rotation.y = Math.sin(time * 0.9) * 0.08;
    this.aranel.leftArm.rotation.x = -0.26 + Math.sin(time * 1.8) * 0.05;
    this.aranel.rightArm.rotation.x = -0.14 + Math.cos(time * 1.8) * 0.04;
    if (this.aranel.staffCrystal) {
      this.aranel.staffCrystal.rotation.y += dt * 1.6;
    }

    this.nadia.bodyGroup.position.y = Math.sin(time * 2.0 + 1.1) * 0.026;
    this.nadia.headGroup.rotation.y = Math.sin(time * 0.85 + 1.5) * 0.08;
    this.nadia.rightArm.rotation.x = -0.2 + Math.sin(time * 1.7) * 0.04;

    this.drevon.root.position.set(
      0.05 + Math.sin(time * 0.75) * 0.45,
      1.35 + Math.sin(time * 2.1) * 0.2,
      -6.4
    );
    this.drevon.leftWing.rotation.y = 0.22 + Math.sin(time * 4.2) * 0.36;
    this.drevon.rightWing.rotation.y = -0.22 - Math.sin(time * 4.2) * 0.36;
    this.drevon.weaponArm.rotation.x = -0.22 + Math.sin(time * 2.1) * 0.08;
    this.drevon.orbMesh.rotation.y += dt * 2.8;

    // Cinematic living 3D world camera pan framing Aranel, Nadia, Drevon, mossy arch, 3D castle & snow peaks
    const camX = 0.1 + Math.sin(time * 0.24) * 0.95;
    const camY = 2.22 + Math.sin(time * 0.4) * 0.1;
    const camZ = 9.6 + Math.cos(time * 0.24) * 0.45;
    this.camCurrentPos.lerp(_camDesired.set(camX, camY, camZ), 1 - Math.exp(-3 * dt));
    this.camCurrentLook.lerp(_lookTarget.set(0.05, 2.65, -1.6), 1 - Math.exp(-3 * dt));
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updatePrologueIntro(dt: number, time: number): void {
    this.cinematicTimer += dt;
    const t = this.cinematicTimer;

    // Wing flapping
    this.drevon.leftWing.rotation.y = 0.3 + Math.sin(time * 7.2) * 0.55;
    this.drevon.rightWing.rotation.y = -0.3 - Math.sin(time * 7.2) * 0.55;

    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.y = Math.PI;
    this.nadia.root.position.copy(this.nadiaPos);
    this.nadia.root.rotation.y = Math.PI;

    if (t < 3.1) {
      // Drevon swooping down from the sky over the archway
      const p = Math.min(1, t / 3.1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.drevonPos.set(0, THREE.MathUtils.lerp(20, 3.6, ease), THREE.MathUtils.lerp(-30, -3.2, ease));
      this.drevon.root.position.copy(this.drevonPos);
      this.camera.position.set(5.2 - p * 1.4, 3.4 + p * 0.8, 10.5);
      this.camera.lookAt(0, 2.4, -2.5);
    } else if (t < 6.2) {
      if (t - dt < 3.1) {
        this.audio.playDrevonRoar();
        this.trauma = 0.55;
        this.spawnParticleBurst(new THREE.Vector3(0, 1.4, -1.5), 24, 0xc864ff, 6.2, 1.1);
        this.setSubtitle(
          'DREVON',
          '¡Los Brillanos de este Santuario serán míos! ¡Duendecillos, aplastadlos!',
          'violet',
          3.1
        );
      }
      // Drevon steals shrine crystals & hovers back
      this.drevonPos.set(Math.sin(time * 2.5) * 0.6, 3.3 + Math.sin(time * 4) * 0.25, -5.5);
      this.drevon.root.position.copy(this.drevonPos);
      this.camera.position.set(-4.2, 2.8, 6.8);
      this.camera.lookAt(0, 2.5, -4.5);
    } else if (t < 9.0) {
      if (t - dt < 6.2) {
        this.setSubtitle(
          'ARANEL',
          '¡No te los llevarás, Drevon! ¡Nadia, cubrámonos las espaldas!',
          'crimson',
          2.8
        );
      }
      this.aranel.rightArm.rotation.x = -1.2;
      this.aranel.leftArm.rotation.x = -0.8;
      this.camera.position.set(0, 3.6, 11.4);
      this.camera.lookAt(0, 1.6, 1.2);
    } else {
      this.aranel.rightArm.rotation.x = 0;
      this.aranel.leftArm.rotation.x = 0;
      this.beginPrologueBattle();
    }
  }

  private updatePrologueTwist(dt: number, time: number): void {
    this.cinematicTimer += dt;
    const t = this.cinematicTimer;

    this.drevon.leftWing.rotation.y = 0.35 + Math.sin(time * 9.0) * 0.62;
    this.drevon.rightWing.rotation.y = -0.35 - Math.sin(time * 9.0) * 0.62;

    if (t < 2.2) {
      // Drevon rises and dives straight toward Nadia
      const p = t / 2.2;
      this.drevonPos.lerp(_v1.set(this.nadiaPos.x, 2.2, this.nadiaPos.z - 0.6), 1 - Math.exp(-3.2 * dt));
      this.drevon.root.position.copy(this.drevonPos);
      this.camera.position.set(this.nadiaPos.x + 5.5, 3.8, this.nadiaPos.z + 6.5 - p * 1.2);
      this.camera.lookAt(this.nadiaPos.x, 1.8, this.nadiaPos.z);
    } else if (t < 5.2) {
      if (t - dt < 2.2) {
        this.spawnParticleBurst(this.nadiaPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 22, 0xc855ff, 6.5, 1.15);
        this.trauma = 0.7;
        this.setSubtitle('NADIA', '¡Aranel! ¡Me tiene atrapada... ¡Salva los Brillanos!', 'cyan', 2.8);
      }
      // Drevon lifts Nadia into the sky and flies toward the northern horizon!
      const p = (t - 2.2) / 3.0;
      this.drevonPos.set(
        this.nadiaPos.x * (1 - p),
        2.2 + p * 16.0,
        this.nadiaPos.z - p * 26.0
      );
      this.drevon.root.position.copy(this.drevonPos);
      this.nadia.root.position.set(this.drevonPos.x, this.drevonPos.y - 0.9, this.drevonPos.z + 0.6);

      // Aranel drops to his knees reaching up
      this.aranel.bodyGroup.position.y = -0.38;
      this.aranel.bodyGroup.rotation.x = -0.22;
      this.camera.position.set(this.playerPos.x + 2.8, 2.3, this.playerPos.z + 5.5);
      this.camera.lookAt(this.drevonPos.x, Math.min(9, this.drevonPos.y), this.drevonPos.z);
    } else if (t < 7.2) {
      if (t - dt < 5.2) {
        this.setSubtitle('ARANEL', '¡NADIA! ¡NO...!', 'crimson', 2.0);
      }
      this.blackFadeOpacity = Math.min(1, (t - 5.2) / 1.9);
    } else {
      this.beginAct1Transition();
    }
  }

  private updateAct1Transition(dt: number): void {
    this.cinematicTimer += dt;
    this.blackFadeOpacity = 1;
    if (this.cinematicTimer >= 3.2) {
      this.beginAct1Wakeup();
    }
  }

  private updateAct1Wakeup(dt: number, time: number): void {
    this.cinematicTimer += dt;
    const t = this.cinematicTimer;
    const sx = ACT1_ZONE1_SPAWN.x;
    const sz = ACT1_ZONE1_SPAWN.z;

    // Fade in smoothly from black onto the golden-hour Zona 1 (Claro del Despertar)
    this.blackFadeOpacity = Math.max(0, 1 - t / 1.4);

    if (t < 1.8) {
      this.aranel.bodyGroup.rotation.x = -Math.PI / 2;
      this.aranel.bodyGroup.position.y = 0.25;
      this.camera.position.set(sx + 3.8, 2.4, sz + 5.0);
      this.camera.lookAt(sx, 0.9, sz);
    } else if (t < 4.0) {
      if (t - dt < 1.8) {
        this.setSubtitle(
          'ARANEL',
          '¿Dónde estoy...? Nadia... Drevon se la llevó con parte de los Brillanos. ¡Debo recuperarme y encontrar su rastro!',
          'crimson',
          3.8
        );
      }
      const p = Math.min(1, (t - 1.8) / 1.8);
      const ease = 1 - Math.pow(1 - p, 3);
      const midPush = Math.sin(ease * Math.PI);
      this.aranel.bodyGroup.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, ease);
      this.aranel.bodyGroup.position.y = THREE.MathUtils.lerp(0.25, 0, ease) + midPush * 0.08;
      this.aranel.leftLeg.rotation.x = -midPush * 0.65;
      this.aranel.rightLeg.rotation.x = -midPush * 0.35;
      if (this.aranel.leftKnee) this.aranel.leftKnee.rotation.x = midPush * 1.15;
      if (this.aranel.rightKnee) this.aranel.rightKnee.rotation.x = midPush * 0.85;
      this.aranel.leftArm.rotation.x = midPush * -1.05;
      this.aranel.rightArm.rotation.x = midPush * -0.75;
      this.camera.position.lerp(_camDesired.set(sx, 3.8, sz + 7.8), 1 - Math.exp(-2.2 * dt));
      this.camera.lookAt(sx, 1.9 + ease * 0.4, sz - 11.0);
    } else if (t < 5.3) {
      this.aranel.bodyGroup.rotation.set(0, 0, 0);
      this.aranel.bodyGroup.position.y = Math.sin(time * 2) * 0.02;
      this.aranel.leftLeg.rotation.x = 0;
      this.aranel.rightLeg.rotation.x = 0;
      if (this.aranel.leftKnee) this.aranel.leftKnee.rotation.x = 0;
      if (this.aranel.rightKnee) this.aranel.rightKnee.rotation.x = 0;
      this.camera.position.lerp(_camDesired.set(sx, 4.0, sz + 8.0), 1 - Math.exp(-3.5 * dt));
      this.camera.lookAt(sx, 1.8, sz - 12.0);
    } else {
      this.setupAct1Gameplay(sx, sz, false);
    }
  }

  private updatePlayer(dt: number, time: number): void {
    // Cooldowns
    this.staffCooldown = Math.max(0, this.staffCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    this.stamina = Math.min(100, this.stamina + dt * computeStaminaRegenRate(this.upgrades.agilityLevel));

    // Hit flash decay (restores clean cel-shaded 3D materials)
    if (this.playerHitFlash > 0) {
      this.playerHitFlash -= dt;
      for (const m of this.aranel.hitFlashMaterials) {
        m.emissive.setHex(this.playerHitFlash > 0 ? 0xff4c4c : 0x000000);
        m.emissiveIntensity = this.playerHitFlash > 0 ? 0.9 : this.aranel.baseEmissiveIntensity;
      }
    }

    // Right virtual joystick camera rotation
    if (Math.abs(this.touchInput.lookX) > 0.05 || Math.abs(this.touchInput.lookY) > 0.05) {
      this.camYaw -= this.touchInput.lookX * dt * 2.4;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + this.touchInput.lookY * dt * 1.6, 0.08, 0.92);
    }

    // Movement input (WASD / Arrow keys + Left Virtual Joystick)
    let moveForward = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    moveRight += this.touchInput.moveX;
    moveForward -= this.touchInput.moveY; // joystick up is negative Y in screen coords

    const inputLen = Math.hypot(moveRight, moveForward);
    const speed = computeMovementSpeed(8.6, this.isCrouching, this.isLockedOn, this.upgrades.agilityLevel);

    if (inputLen > 0.08) {
      const clamped = Math.min(1, inputLen);
      const nx = moveRight / inputLen;
      const nz = moveForward / inputLen;

      // Camera-relative ground plane vectors
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const dirX = forwardX * nz + rightX * nx;
      const dirZ = forwardZ * nz + rightZ * nx;

      const damp = 1 - Math.exp(-12 * dt);
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, dirX * speed * clamped, damp);
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, dirZ * speed * clamped, damp);

      if (!this.isLockedOn) {
        const targetYaw = Math.atan2(dirX, dirZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-14 * dt));
      }
    } else {
      const friction = 1 - Math.exp(-11 * dt);
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, 0, friction);
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, 0, friction);
    }

    // Face locked-on target if active
    if (this.isLockedOn) {
      const target = this.findBestTarget(18);
      if (target) {
        const targetYaw = Math.atan2(target.x - this.playerPos.x, target.z - this.playerPos.z);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-14 * dt));
      } else {
        this.isLockedOn = false;
      }
    }

    // Periodic background auto-save every 8s during active gameplay
    this.autoSaveAcc += dt;
    if (this.autoSaveAcc >= 8.0) {
      this.autoSaveAcc = 0;
      this.triggerAutoSave();
    }

    // Jump with coyote time & input buffer
    this.coyoteTimer = this.isGrounded ? 0.11 : Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVel.y = 10.9;
      this.isGrounded = false;
      if (this.isCrouching) {
        this.isCrouching = false;
        this.emitHud();
      }
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landTimer = 0;
      this.standUpTimer = 0;
      this.playerSquash.set(0.88, 1.15, 0.88);
      this.audio.playJump();
      this.spawnParticleBurst(this.playerPos, 8, 0xeef7d6, 2.8, 0.62);
    }

    // Gravity, climbable platform edge mantling & SOLID XZ obstacle collision with smooth sliding!
    this.playerVel.y -= 27.5 * dt;
    this.playerPos.addScaledVector(this.playerVel, dt);

    // Climbable stone platform edge mantle ONLY on marked climbable ruin ledges (never trees/rocks!)
    if (!this.isGrounded) {
      const mantleY = checkPlatformEdgeMantle(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y,
        this.playerVel.y,
        this.worldId,
        0.55
      );
      if (mantleY !== null && this.playerPos.y < mantleY) {
        this.playerPos.y = Math.min(mantleY, this.playerPos.y + 8.5 * dt);
        this.playerVel.y = Math.max(this.playerVel.y, 1.8);
      }
    }

    const preColX = this.playerPos.x;
    const preColZ = this.playerPos.z;
    const { circles, boxes } = this.getActiveWorldColliders();
    const albaConstraints = this.getAlbaConstraints();
    const col = resolveSolidCollisionsXZ(
      preColX,
      preColZ,
      this.playerPos.y,
      0.55,
      circles,
      boxes,
      this.worldId,
      PLAYABLE_RADIUS_SANCTUARY,
      albaConstraints
    );
    this.playerPos.x = col.x;
    this.playerPos.z = col.z;
    this.lastPlayerCollided = col.collided;
    if (col.collided) {
      // Smoothly slide along the obstacle tangent by removing only inward normal velocity
      const nx = col.x - preColX;
      const nz = col.z - preColZ;
      const nLen = Math.hypot(nx, nz);
      if (nLen > 0.0001) {
        const ux = nx / nLen;
        const uz = nz / nLen;
        const vn = this.playerVel.x * ux + this.playerVel.z * uz;
        if (vn < 0) {
          this.playerVel.x -= vn * ux;
          this.playerVel.z -= vn * uz;
        }
      }
    }

    const groundY = surfaceHeightAt(this.playerPos.x, this.playerPos.z, this.worldId, this.playerPos.y, albaConstraints);
    if (this.playerPos.y <= groundY) {
      if (!this.isGrounded && this.playerVel.y < -3.5) {
        this.landTimer = 0.24;
        this.standUpTimer = 0.28;
        this.playerSquash.set(1.12, 0.88, 1.12);
        this.audio.playLand();
        this.spawnParticleBurst(this.playerPos, 7, 0xdce8c2, 2.4, 0.52);
      }
      this.playerPos.y = groundY;
      this.playerVel.y = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    // Expose lightweight read-only state for automated verification of all 5 sectors, puzzles & solid collisions
    (window as unknown as Record<string, unknown>).__ARANEL_STATE__ = {
      phase: this.phase,
      worldId: this.worldId,
      x: Number(this.playerPos.x.toFixed(2)),
      y: Number(this.playerPos.y.toFixed(2)),
      z: Number(this.playerPos.z.toFixed(2)),
      sector: this.worldId === 'alba' ? getAct1SectorAt(this.playerPos.x, this.playerPos.z) : 'sanctuary',
      runicKeys: getRunicKeyCount(this.act1Progress),
      southRelics: this.act1Progress.southRelicsCollected.length,
      northBridgeLowered: this.act1Progress.bridgeLowered,
      northDoorOpened: this.act1Progress.northDoorOpened,
      westTorchesSolved: this.act1Progress.westTorchesSolved,
      westTorchTimer: Number(this.westTorchTimer.toFixed(1)),
      eastWalkwayLowered: this.act1Progress.eastWalkwayLowered,
      northPlates: this.pressurePlates.filter((pl) => pl.active).length,
      northCrystals: this.crystalSwitches.filter((sw) => sw.activated).length,
      aliveGoblins: this.getAliveGoblinCount(),
      collided: this.lastPlayerCollided,
      brillanos: this.brillanosCount,
      hp: Math.round(this.playerHp),
      interactPromptId: this.interactPrompt?.id ?? null,
    };

    // Sword attack state machine (windup -> active -> recover)
    if (this.attackState !== 'none') {
      this.attackTimer -= dt;
      if (this.attackState === 'windup' && this.attackTimer <= 0) {
        this.attackState = 'active';
        this.attackTimer = 0.14;
      } else if (this.attackState === 'active') {
        this.performSwordHitCheck();
        if (this.attackTimer <= 0) {
          this.attackState = 'recover';
          this.attackTimer = 0.14;
        }
      } else if (this.attackState === 'recover' && this.attackTimer <= 0) {
        this.attackState = 'none';
      }
    }

    // --- Articulated 3D Hero Animation (Run, Heroic Jump, Knee-Bent Stealth Crouch & Athletic Stand-Up!) ---
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    this.playerGait += horizSpeed * dt * (this.isCrouching ? 1.55 : 1.95);
    const walkAmp = Math.min(1, horizSpeed / 6) * (this.isGrounded ? (this.isCrouching ? 0.42 : 0.68) : 0);

    // Smoothly blend crouch posture (0 = standing, 1 = full Link-style knee-bent stealth crouch)
    const crouchRate = 1 - Math.exp(-15 * dt);
    this.crouchBlend = THREE.MathUtils.lerp(this.crouchBlend, this.isCrouching && this.isGrounded ? 1 : 0, crouchRate);
    this.standUpTimer = Math.max(0, this.standUpTimer - dt);
    this.landTimer = Math.max(0, this.landTimer - dt);

    const landFlex = this.landTimer > 0 ? Math.sin((this.landTimer / 0.24) * Math.PI) : 0;
    const standImpulse = this.standUpTimer > 0 && !this.isCrouching ? Math.sin((this.standUpTimer / 0.34) * Math.PI) : 0;
    const dampPose = 1 - Math.exp(-16 * dt);

    // 1. Articulated Hips + Knees + Splay + Torso Pitch + Head Counter-Tilt
    let targetLeftHip = Math.sin(this.playerGait) * walkAmp;
    let targetRightHip = -Math.sin(this.playerGait) * walkAmp;
    let targetLeftKnee = Math.max(0, -Math.sin(this.playerGait) * walkAmp) * 0.72;
    let targetRightKnee = Math.max(0, Math.sin(this.playerGait) * walkAmp) * 0.72;
    let targetLeftSplay = 0;
    let targetRightSplay = 0;
    let targetBodyPitch = horizSpeed > 1.5 ? 0.08 * Math.min(1, horizSpeed / 7) : 0;
    let targetHeadPitch = 0;
    let targetBodyY = Math.abs(Math.sin(this.playerGait)) * walkAmp * 0.08;

    if (!this.isGrounded) {
      // Heroic Zelda airborne jump pose!
      const rising = this.playerVel.y > 0;
      const airLift = THREE.MathUtils.clamp(this.playerVel.y / 11, -1, 1);
      // Front knee tucks high proudly on ascent; trailing boot kicks back dynamically
      targetLeftHip = rising ? -1.12 : -0.52;
      targetLeftKnee = rising ? 1.58 : 0.82;
      targetRightHip = rising ? 0.58 : 0.22;
      targetRightKnee = rising ? 0.96 : 0.52;
      targetLeftSplay = -0.14;
      targetRightSplay = 0.14;
      targetBodyPitch = rising ? 0.2 : -0.06;
      targetHeadPitch = rising ? -0.18 : 0.1;
      targetBodyY = 0.08 + airLift * 0.05;
    } else if (this.crouchBlend > 0.02 || landFlex > 0.02) {
      // Unmistakable low Link-style stealth crouch & springy landing knee cushion!
      const flex = Math.max(this.crouchBlend, landFlex * 0.88);
      const prowl = Math.sin(this.playerGait) * walkAmp * 0.6;
      targetLeftHip = -1.16 * flex + prowl;
      targetRightHip = -0.94 * flex - prowl;
      targetLeftKnee = 1.66 * flex + Math.max(0, -prowl) * 0.42;
      targetRightKnee = 1.48 * flex + Math.max(0, prowl) * 0.42;
      targetLeftSplay = -0.18 * flex;
      targetRightSplay = 0.18 * flex;
      targetBodyPitch = 0.44 * flex; // bold athletic forward stealth lean
      targetHeadPitch = -0.38 * flex; // head stays level gazing straight ahead
      targetBodyY = -0.34 * flex + Math.abs(prowl) * 0.05;
    } else if (standImpulse > 0.01) {
      // Crisp athletic spring-up recovery when rising from crouch or landing!
      targetBodyPitch = -0.11 * standImpulse;
      targetHeadPitch = 0.08 * standImpulse;
      targetBodyY += 0.095 * standImpulse;
    }

    this.aranel.leftLeg.rotation.x = THREE.MathUtils.lerp(this.aranel.leftLeg.rotation.x, targetLeftHip, dampPose);
    this.aranel.rightLeg.rotation.x = THREE.MathUtils.lerp(this.aranel.rightLeg.rotation.x, targetRightHip, dampPose);
    this.aranel.leftLeg.rotation.z = THREE.MathUtils.lerp(this.aranel.leftLeg.rotation.z, targetLeftSplay, dampPose);
    this.aranel.rightLeg.rotation.z = THREE.MathUtils.lerp(this.aranel.rightLeg.rotation.z, targetRightSplay, dampPose);
    if (this.aranel.leftKnee) {
      this.aranel.leftKnee.rotation.x = THREE.MathUtils.lerp(this.aranel.leftKnee.rotation.x, targetLeftKnee, dampPose);
    }
    if (this.aranel.rightKnee) {
      this.aranel.rightKnee.rotation.x = THREE.MathUtils.lerp(this.aranel.rightKnee.rotation.x, targetRightKnee, dampPose);
    }
    this.aranel.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.aranel.bodyGroup.rotation.x, targetBodyPitch, dampPose);
    this.aranel.headGroup.rotation.x = THREE.MathUtils.lerp(this.aranel.headGroup.rotation.x, targetHeadPitch, dampPose);
    this.aranel.bodyGroup.position.y = THREE.MathUtils.lerp(this.aranel.bodyGroup.position.y, targetBodyY, dampPose);

    // Subtle organic squash/stretch recovery (never flat pancake squash!)
    const dampScale = 1 - Math.exp(-14 * dt);
    const targetScaleY = 1 + standImpulse * 0.06 - this.crouchBlend * 0.05;
    const targetScaleXZ = 1 - standImpulse * 0.025 + this.crouchBlend * 0.03;
    this.playerSquash.lerp(_scaleVec.set(targetScaleXZ, targetScaleY, targetScaleXZ), dampScale);
    this.aranel.bodyGroup.scale.copy(this.playerSquash);

    // 2. Dynamic 3D staff aiming & spell-shooting thrust on Aranel's left arm + crystal flare!
    this.staffCastAnimTimer = Math.max(0, this.staffCastAnimTimer - dt);
    if (this.staffCastAnimTimer > 0) {
      const castProgress = this.staffCastAnimTimer / 0.36;
      const thrust = Math.sin(castProgress * Math.PI);
      this.aranel.leftArm.rotation.x = THREE.MathUtils.lerp(-0.22, -1.58, thrust);
      this.aranel.leftArm.rotation.z = THREE.MathUtils.lerp(0.14, -0.12, thrust);
      this.aranel.bodyGroup.rotation.y = THREE.MathUtils.lerp(0, -0.34, thrust);
      if (this.aranel.staffCrystal) {
        this.aranel.staffCrystal.scale.setScalar(1 + thrust * 0.55);
      }
    } else {
      const targetLeftArmX = !this.isGrounded
        ? -1.18 // raise glowing crystal staff high and proudly mid-jump!
        : this.crouchBlend > 0.05
        ? -0.78 * this.crouchBlend - Math.sin(this.playerGait) * walkAmp * 0.35
        : -Math.sin(this.playerGait) * walkAmp * 0.55 - 0.22 - standImpulse * 0.28;
      const targetLeftArmZ = !this.isGrounded
        ? 0.52
        : 0.22 + this.crouchBlend * 0.26 + standImpulse * 0.18;
      this.aranel.leftArm.rotation.x = THREE.MathUtils.lerp(this.aranel.leftArm.rotation.x, targetLeftArmX, dampPose);
      this.aranel.leftArm.rotation.z = THREE.MathUtils.lerp(this.aranel.leftArm.rotation.z, targetLeftArmZ, dampPose);
      if (this.aranel.staffCrystal) {
        this.aranel.staffCrystal.scale.setScalar(1 + (!this.isGrounded ? 0.22 : 0));
        this.aranel.staffCrystal.rotation.y += dt * 1.8;
      }
    }

    // 3. Dynamic 3D sword swing combo + torso twist + jump/crouch weapon guard
    if (this.aranel.slashArc) {
      const mat = this.aranel.slashArc.material as THREE.MeshBasicMaterial;
      if (this.attackState === 'active') {
        this.aranel.rightArm.rotation.x = -1.65;
        this.aranel.rightArm.rotation.y = this.comboStep % 2 === 0 ? 1.15 : -1.15;
        this.aranel.bodyGroup.rotation.y = this.comboStep % 2 === 0 ? 0.42 : -0.42;
        mat.opacity = 0.82;
        this.aranel.slashArc.rotation.y = this.comboStep % 2 === 0 ? -0.5 : 0.5;
      } else if (this.attackState === 'windup') {
        this.aranel.rightArm.rotation.x = -2.2;
        this.aranel.rightArm.rotation.y = 0.6;
        this.aranel.bodyGroup.rotation.y = -0.28;
        mat.opacity = 0;
      } else {
        const targetRightArmX = !this.isGrounded
          ? 0.48 // balance sword heroically behind during jump
          : this.crouchBlend > 0.05
          ? 0.32 * this.crouchBlend + Math.sin(this.playerGait) * walkAmp * 0.3
          : Math.sin(this.playerGait) * walkAmp * 0.5 - 0.14 - standImpulse * 0.2;
        const targetRightArmZ = !this.isGrounded
          ? -0.48
          : -0.22 - this.crouchBlend * 0.18 - standImpulse * 0.15;
        this.aranel.rightArm.rotation.x = THREE.MathUtils.lerp(this.aranel.rightArm.rotation.x, targetRightArmX, dampPose);
        this.aranel.rightArm.rotation.z = THREE.MathUtils.lerp(this.aranel.rightArm.rotation.z, targetRightArmZ, dampPose);
        this.aranel.rightArm.rotation.y = THREE.MathUtils.lerp(this.aranel.rightArm.rotation.y, 0, dampPose);
        if (this.staffCastAnimTimer <= 0) {
          this.aranel.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.aranel.bodyGroup.rotation.y, 0, dampPose);
        }
        mat.opacity = Math.max(0, mat.opacity - dt * 8);
      }
    }

    // Smooth directional turn banking & bouncing hat tail pom-pom physics (Zelda movement feel!)
    let yawDelta = this.playerYaw - this.prevPlayerYaw;
    while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    this.prevPlayerYaw = this.playerYaw;
    const desiredBank = THREE.MathUtils.clamp(-yawDelta * 3.2 * Math.min(1, horizSpeed / 5), -0.18, 0.18);
    this.playerTurnBank = THREE.MathUtils.lerp(this.playerTurnBank, desiredBank, 1 - Math.exp(-10 * dt));
    this.aranel.bodyGroup.rotation.z = this.playerTurnBank;

    if (this.aranel.hatTailPivot) {
      const targetHatX = !this.isGrounded
        ? THREE.MathUtils.clamp(this.playerVel.y * 0.045, -0.32, 0.35)
        : Math.sin(this.playerGait * 2) * walkAmp * 0.16 + this.crouchBlend * 0.14;
      const targetHatZ = this.playerTurnBank * 1.45 + Math.sin(time * 3.1) * 0.04;
      this.aranel.hatTailPivot.rotation.x = THREE.MathUtils.lerp(this.aranel.hatTailPivot.rotation.x, targetHatX, dampPose);
      this.aranel.hatTailPivot.rotation.z = THREE.MathUtils.lerp(this.aranel.hatTailPivot.rotation.z, targetHatZ, dampPose);
    }

    // Subtle idle staff bob & crouch/jump tilt
    if (this.aranel.staffPivot) {
      this.aranel.staffPivot.rotation.z = -0.18 + Math.sin(time * 2.5) * 0.04;
    }

    this.aranel.root.position.copy(this.playerPos);
    this.aranel.root.rotation.y = this.playerYaw;
  }

  private performSwordHitCheck(): void {
    const forwardX = Math.sin(this.playerYaw);
    const forwardZ = Math.cos(this.playerYaw);
    const dmg = computeAttackDamage('sword', this.comboStep, this.isCrouching, this.upgrades);
    const heavy = this.comboStep === 3;

    for (const g of this.goblins) {
      if (g.state === 'ko' || this.attackHitSet.has(g.id)) continue;
      const dx = g.pos.x - this.playerPos.x;
      const dz = g.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.1) {
        const dot = (dx * forwardX + dz * forwardZ) / Math.max(0.001, dist);
        if (dot > 0.1 || dist < 1.3) {
          this.attackHitSet.add(g.id);
          this.damageGoblin(g, dmg, heavy, 'sword', this.playerPos);
        }
      }
    }

    if (this.phase === 'act1_playing') {
      for (const d of this.destructibles) {
        if (d.destroyed) continue;
        const dist = Math.hypot(d.pos.x - this.playerPos.x, d.pos.z - this.playerPos.z);
        if (dist <= 3.3) {
          this.hitDestructible(d);
        }
      }
      for (const sw of this.crystalSwitches) {
        if (sw.activated) continue;
        const dist = Math.hypot(sw.pos.x - this.playerPos.x, sw.pos.z - this.playerPos.z);
        if (dist <= 3.4 && Math.abs(sw.pos.y - this.playerPos.y) <= 2.5) {
          this.activateCrystalSwitch(sw);
        }
      }
      for (const t of this.westTorches) {
        if (t.lit) continue;
        const dist = Math.hypot(t.pos.x - this.playerPos.x, t.pos.z - this.playerPos.z);
        if (dist <= 3.5) {
          this.lightWestTorch(t.id);
        }
      }
    }

    if (this.phase === 'prologue_battle' && this.drevonPresent && !this.attackHitSet.has(-99)) {
      const dx = this.drevonPos.x - this.playerPos.x;
      const dz = this.drevonPos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 4.3 && this.drevonPos.y - this.playerPos.y <= 4.2) {
        this.attackHitSet.add(-99);
        this.damageDrevon(dmg);
      }
    }
  }

  private updateNadia(dt: number, time: number): void {
    if (!this.nadiaPresent) return;

    this.nadiaAttackTimer = Math.max(0, this.nadiaAttackTimer - dt);
    this.nadiaBanterTimer -= dt;

    // Nadia follows Aranel or engages nearby Duendecillos to assist!
    let combatTarget: GoblinEntity | null = null;
    let nearestDist = 9.5;
    for (const g of this.goblins) {
      if (g.state === 'ko') continue;
      const d = g.pos.distanceTo(this.nadiaPos);
      if (d < nearestDist) {
        nearestDist = d;
        combatTarget = g;
      }
    }

    let moveX = 0;
    let moveZ = 0;
    if (combatTarget) {
      const dx = combatTarget.pos.x - this.nadiaPos.x;
      const dz = combatTarget.pos.z - this.nadiaPos.z;
      const dist = Math.hypot(dx, dz);
      this.nadiaYaw = Math.atan2(dx, dz);
      if (dist > 1.85) {
        moveX = (dx / dist) * 6.4;
        moveZ = (dz / dist) * 6.4;
      } else if (this.nadiaAttackTimer <= 0) {
        this.nadiaAttackTimer = 1.25;
        this.nadia.rightArm.rotation.x = -1.6;
        this.damageGoblin(combatTarget, 10, false);
      }
    } else {
      // Follow smoothly beside/behind Aranel
      const desiredX = this.playerPos.x - Math.cos(this.playerYaw) * 2.4;
      const desiredZ = this.playerPos.z + Math.sin(this.playerYaw) * 2.4;
      const dx = desiredX - this.nadiaPos.x;
      const dz = desiredZ - this.nadiaPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.3) {
        moveX = (dx / dist) * Math.min(6.6, dist * 2.6);
        moveZ = (dz / dist) * Math.min(6.6, dist * 2.6);
        this.nadiaYaw = Math.atan2(dx, dz);
      }
    }

    this.nadiaPos.x += moveX * dt;
    this.nadiaPos.z += moveZ * dt;
    const { circles: nadiaCircles, boxes: nadiaBoxes } = this.getActiveWorldColliders();
    const nadiaConstraints = this.getAlbaConstraints();
    const nadiaCol = resolveSolidCollisionsXZ(
      this.nadiaPos.x,
      this.nadiaPos.z,
      this.nadiaPos.y,
      0.52,
      nadiaCircles,
      nadiaBoxes,
      this.worldId,
      PLAYABLE_RADIUS_SANCTUARY,
      nadiaConstraints
    );
    this.nadiaPos.x = nadiaCol.x;
    this.nadiaPos.z = nadiaCol.z;
    this.nadiaPos.y = surfaceHeightAt(
      this.nadiaPos.x,
      this.nadiaPos.z,
      this.worldId,
      this.nadiaPos.y + 0.4,
      nadiaConstraints
    );

    const spd = Math.hypot(moveX, moveZ);
    this.nadiaGait += spd * dt * 2.1;
    const amp = Math.min(0.66, spd * 0.11);
    this.nadia.leftLeg.rotation.x = Math.sin(this.nadiaGait) * amp;
    this.nadia.rightLeg.rotation.x = -Math.sin(this.nadiaGait) * amp;
    if (this.nadia.leftKnee) this.nadia.leftKnee.rotation.x = Math.max(0, -Math.sin(this.nadiaGait) * amp) * 0.8;
    if (this.nadia.rightKnee) this.nadia.rightKnee.rotation.x = Math.max(0, Math.sin(this.nadiaGait) * amp) * 0.8;
    if (this.nadia.capePivot) {
      this.nadia.capePivot.rotation.x = 0.08 + Math.min(0.32, spd * 0.045) + Math.sin(time * 3.4) * 0.05;
    }
    this.nadia.rightArm.rotation.x = THREE.MathUtils.lerp(this.nadia.rightArm.rotation.x, -0.15, 1 - Math.exp(-8 * dt));
    this.nadia.bodyGroup.position.y = Math.abs(Math.sin(this.nadiaGait)) * amp * 0.06 + Math.sin(time * 2.5) * 0.02;

    this.nadia.root.position.copy(this.nadiaPos);
    this.nadia.root.rotation.y = this.nadiaYaw;

    // Periodic encouraging companion subtitles during Prologue combat
    if (this.phase === 'prologue_battle' && this.nadiaBanterTimer <= 0 && !this.subtitle) {
      this.nadiaBanterTimer = 11.5;
      const lines = this.drevonShieldActive
        ? [
            `¡Acabemos con la oleada de la Fase ${this.drevonPhase}/4 para romper su escudo!`,
            '¡Recoge los Brillanos que sueltan los duendecillos para mejorar tu equipo!',
            '¡Cuidado con los hechiceros violeta, Aranel!',
          ]
        : [
            '¡Su escudo ha caído! ¡Golpea a Drevon ahora!',
            '¡Usa tu báculo bicolor cuando vuele lejos!',
            '¡Vamos Aranel, ya casi superamos esta fase!',
          ];
      const line = lines[Math.floor(Math.random() * lines.length)];
      this.setSubtitle('NADIA', line, 'cyan', 3.2);
    }
  }

  private updateDrevon(dt: number, time: number): void {
    if (this.phase !== 'prologue_battle' || !this.drevonPresent) return;

    this.shieldWarningCooldown = Math.max(0, this.shieldWarningCooldown - dt);
    this.drevon.leftWing.rotation.y = 0.25 + Math.sin(time * 5.8) * 0.54;
    this.drevon.rightWing.rotation.y = -0.25 - Math.sin(time * 5.8) * 0.54;
    this.drevon.tailPivot.rotation.y = Math.sin(time * 3.1) * 0.26;
    this.drevon.orbMesh.rotation.y += dt * 3.0;
    this.drevon.lightningGroup.rotation.y += dt * 4.2;

    // Animate Drevon's shimmering Arcane Shield Dome while wave enemies remain
    this.drevon.shieldDome.visible = this.drevonShieldActive;
    this.drevon.shieldRing.visible = this.drevonShieldActive;
    if (this.drevonShieldActive) {
      this.drevon.shieldDome.rotation.y += dt * 0.85;
      this.drevon.shieldDome.rotation.x = Math.sin(time * 1.4) * 0.2;
      this.drevon.shieldRing.rotation.z -= dt * 1.8;
      this.drevon.shieldRing.rotation.x = Math.PI / 2 + Math.sin(time * 2.1) * 0.22;
      const targetScale = 1 + Math.sin(time * 4.2) * 0.03;
      this.drevon.shieldRing.scale.lerp(_scaleVec.set(targetScale, targetScale, targetScale), 1 - Math.exp(-9 * dt));
    }

    if (this.drevonHitFlash > 0) {
      this.drevonHitFlash -= dt;
      for (const m of this.drevon.hitFlashMaterials) {
        m.emissive.setHex(this.drevonHitFlash > 0 ? 0xffffff : 0x000000);
        m.emissiveIntensity = this.drevonHitFlash > 0 ? 0.85 : this.drevon.baseEmissiveIntensity;
      }
    }

    const dx = this.playerPos.x - this.drevonPos.x;
    const dz = this.playerPos.z - this.drevonPos.z;
    this.drevonYaw = Math.atan2(dx, dz);
    this.drevon.root.rotation.y = this.drevonYaw;

    this.drevonStateTimer -= dt;
    const ringMat = this.drevon.auraRing.material as THREE.MeshBasicMaterial;

    if (this.drevonState === 'hover') {
      ringMat.opacity = 0;
      // Orbit smoothly near player within sword/staff engagement range
      const targetAngle = time * 0.55;
      const desiredX = this.playerPos.x + Math.cos(targetAngle) * 7.2;
      const desiredZ = this.playerPos.z + Math.sin(targetAngle) * 7.2;
      this.drevonHoverBase.set(
        THREE.MathUtils.clamp(desiredX, -20, 20),
        1.45 + Math.sin(time * 2.4) * 0.35,
        THREE.MathUtils.clamp(desiredZ, -20, 20)
      );
      this.drevonPos.lerp(this.drevonHoverBase, 1 - Math.exp(-2.2 * dt));

      if (this.drevonStateTimer <= 0) {
        const dist = Math.hypot(dx, dz);
        if (dist < 8.5) {
          this.drevonState = 'telegraph_slam';
          this.drevonStateTimer = 0.72; // Clear visual telegraph
        } else {
          this.drevonState = 'bolt';
          this.drevonStateTimer = 0.5;
        }
      }
    } else if (this.drevonState === 'telegraph_slam') {
      // Hover down and pulse visible violet warning ring
      this.drevonPos.y = THREE.MathUtils.lerp(this.drevonPos.y, 0.4, 1 - Math.exp(-5 * dt));
      ringMat.opacity = 0.45 + Math.sin(time * 22) * 0.25;
      this.drevon.weaponArm.rotation.x = -1.3;
      if (this.drevonStateTimer <= 0) {
        this.drevonState = 'slam';
        this.drevonStateTimer = 0.3;
        ringMat.opacity = 0.9;
        this.audio.playDrevonRoar();
        this.trauma = Math.min(1, this.trauma + 0.38);
        this.spawnParticleBurst(this.drevonPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 16, 0xc052ff, 6.2, 1.0);
        if (Math.hypot(dx, dz) <= 3.7 && this.playerPos.y - groundHeightAt(this.playerPos.x, this.playerPos.z, this.worldId) < 1.3) {
          this.damagePlayer(14);
        }
      }
    } else if (this.drevonState === 'slam') {
      this.drevon.weaponArm.rotation.x = 0.5;
      if (this.drevonStateTimer <= 0) {
        this.drevonState = 'recover';
        this.drevonStateTimer = 1.25;
      }
    } else if (this.drevonState === 'bolt') {
      if (this.drevonStateTimer <= 0) {
        // Fire dark violet orb toward Aranel
        const dir = new THREE.Vector3(dx, 0.2, dz).normalize();
        const mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.28, 0),
          new THREE.MeshBasicMaterial({ color: 0xd06bff })
        );
        const start = this.drevonPos.clone().add(new THREE.Vector3(0, 1.8, 0));
        mesh.position.copy(start);
        this.fxGroup.add(mesh);
        this.projectiles.push({
          mesh,
          pos: start,
          vel: dir.multiplyScalar(13.5),
          fromPlayer: false,
          damage: 11,
          life: 2.2,
        });
        this.drevonState = 'recover';
        this.drevonStateTimer = 1.4;
      }
    } else if (this.drevonState === 'recover') {
      ringMat.opacity = Math.max(0, ringMat.opacity - dt * 5);
      this.drevon.weaponArm.rotation.x = THREE.MathUtils.lerp(this.drevon.weaponArm.rotation.x, 0, 1 - Math.exp(-6 * dt));
      if (this.drevonStateTimer <= 0) {
        this.drevonState = 'hover';
        this.drevonStateTimer = 2.0;
      }
    }

    this.drevon.root.position.copy(this.drevonPos);
    this.drevon.auraRing.position.y = groundHeightAt(this.drevonPos.x, this.drevonPos.z, this.worldId) - this.drevonPos.y + 0.08;
  }

  private updateGoblins(dt: number, time: number): void {
    const { circles, boxes } = this.getActiveWorldColliders();
    const albaConstraints = this.getAlbaConstraints();
    let activeAttackers = 0;
    for (const g of this.goblins) {
      if (g.state === 'windup' || g.state === 'attack') activeAttackers++;
    }

    for (let i = this.goblins.length - 1; i >= 0; i--) {
      const g = this.goblins[i];
      if (g.hitFlash > 0) {
        g.hitFlash -= dt;
        for (const m of g.rig.hitFlashMaterials) {
          m.emissive.setHex(g.hitFlash > 0 ? 0xffffff : 0x000000);
          m.emissiveIntensity = g.hitFlash > 0 ? 0.9 : g.rig.baseEmissiveIntensity;
        }
      }

      if (g.state === 'ko') {
        g.koTimer -= dt;
        g.rig.bodyGroup.rotation.x = Math.min(Math.PI / 2, g.rig.bodyGroup.rotation.x + dt * 5.2);
        const s = Math.max(0.01, g.koTimer / 0.48);
        g.rig.bodyGroup.scale.setScalar(s);
        if (g.koTimer <= 0) {
          this.actorGroup.remove(g.rig.root);
          this.goblins.splice(i, 1);
        }
        continue;
      }

      const dx = this.playerPos.x - g.pos.x;
      const dz = this.playerPos.z - g.pos.z;
      const dist = Math.hypot(dx, dz);

      // Sector leashing so enemies stay in their own sector & patrol home area
      const aggroRange =
        this.phase === 'prologue_battle'
          ? 999
          : g.tag === 'east_ambush' || g.tag === 'north_guardian' || g.tag === 'chief'
          ? 44
          : 26;

      const ringMat = g.rig.telegraphRing.material as THREE.MeshBasicMaterial;
      if (dist > aggroRange) {
        g.rig.telegraphRing.visible = false;
        ringMat.opacity = 0;
        if (g.rig.telegraphLine) g.rig.telegraphLine.visible = false;
        g.vel.multiplyScalar(0.82);
        g.rig.root.position.copy(g.pos);
        continue;
      }

      // Shielded Sentinels turn slowly during windup/recover so agile players can flank them!
      const targetYaw = Math.atan2(dx, dz);
      if (g.archetype === 'shield' && (g.state === 'windup' || g.state === 'recover')) {
        let diff = targetYaw - g.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        g.yaw += diff * Math.min(1, dt * 1.4);
      } else if (!(g.archetype === 'lancer' && g.state === 'attack')) {
        g.yaw = targetYaw;
      }
      g.rig.root.rotation.y = g.yaw;
      g.stateTimer -= dt;

      // Shield stance pose for Centinela con Escudo
      if (g.archetype === 'shield') {
        const shieldRaised = g.state === 'approach' || g.state === 'idle' || g.state === 'windup';
        g.rig.leftArm.rotation.x = THREE.MathUtils.lerp(
          g.rig.leftArm.rotation.x,
          shieldRaised ? -0.95 : -0.15,
          1 - Math.exp(-8 * dt)
        );
      }

      // Distinct tactical combat policies per archetype:
      if (g.state === 'approach' || g.state === 'idle') {
        g.rig.telegraphRing.visible = false;
        ringMat.opacity = 0;
        if (g.rig.telegraphLine) g.rig.telegraphLine.visible = false;

        const isLancer = g.archetype === 'lancer';
        const isShield = g.archetype === 'shield';
        const isScout = g.archetype === 'scout';

        const desiredRange = isLancer
          ? 10.2
          : isShield
          ? 2.55
          : g.variant === 'ranged'
          ? 9.5
          : g.variant === 'brute'
          ? 2.3
          : 1.9;
        const moveSpd = isScout
          ? 6.1
          : isShield
          ? 3.35
          : isLancer
          ? 4.4
          : g.variant === 'chaser'
          ? 5.2
          : g.variant === 'ranged'
          ? 3.8
          : 3.2;

        if ((isLancer || g.variant === 'ranged') && dist < 5.6) {
          g.vel.x = THREE.MathUtils.lerp(g.vel.x, -(dx / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
          g.vel.z = THREE.MathUtils.lerp(g.vel.z, -(dz / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
        } else if (dist > desiredRange) {
          // Fast scouts weave/flank slightly as they close distance!
          const flankAngle = isScout ? Math.sin(time * 2.8 + g.id) * 0.42 : 0;
          const dirX = dx / Math.max(0.1, dist);
          const dirZ = dz / Math.max(0.1, dist);
          const fx = dirX * Math.cos(flankAngle) - dirZ * Math.sin(flankAngle);
          const fz = dirX * Math.sin(flankAngle) + dirZ * Math.cos(flankAngle);
          g.vel.x = THREE.MathUtils.lerp(g.vel.x, fx * moveSpd, 1 - Math.exp(-6 * dt));
          g.vel.z = THREE.MathUtils.lerp(g.vel.z, fz * moveSpd, 1 - Math.exp(-6 * dt));
        } else {
          g.vel.x *= 0.85;
          g.vel.z *= 0.85;
          if (g.stateTimer <= 0 && activeAttackers < 3) {
            activeAttackers++;
            g.state = 'windup';
            if (isLancer) {
              g.chargeAction = dist < 9.5 && g.id % 2 === 0 ? 'spear_charge' : 'bolt';
              g.chargeDir = new THREE.Vector3(dx, 0, dz).normalize();
              g.stateTimer = 0.68;
            } else if (isShield) {
              g.stateTimer = 0.72;
            } else {
              g.stateTimer = g.variant === 'brute' ? 0.62 : 0.42;
            }
          }
        }
      } else if (g.state === 'windup') {
        g.vel.multiplyScalar(0.84);
        g.rig.telegraphRing.visible = true;
        ringMat.opacity = 0.55 + Math.sin(time * 24) * 0.25;
        if (g.rig.telegraphLine && g.archetype === 'lancer') {
          g.rig.telegraphLine.visible = true;
        }
        g.rig.rightArm.rotation.x = -1.65;
        if (g.stateTimer <= 0) {
          g.state = 'attack';
          g.rig.telegraphRing.visible = false;
          ringMat.opacity = 0;
          if (g.rig.telegraphLine) g.rig.telegraphLine.visible = false;

          if (g.archetype === 'lancer') {
            if (g.chargeAction === 'spear_charge' && g.chargeDir) {
              g.stateTimer = 0.42;
              g.vel.x = g.chargeDir.x * 14.8;
              g.vel.z = g.chargeDir.z * 14.8;
            } else {
              g.stateTimer = 0.25;
              const dir = new THREE.Vector3(dx, 0.12, dz).normalize();
              const mesh = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.22, 0),
                new THREE.MeshBasicMaterial({ color: 0xff428a })
              );
              const start = g.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
              mesh.position.copy(start);
              this.fxGroup.add(mesh);
              this.projectiles.push({
                mesh,
                pos: start,
                vel: dir.multiplyScalar(17.5),
                fromPlayer: false,
                damage: getTacticalEnemyDamage('lancer', g.sector ?? 'central', Boolean(g.isBoss)),
                life: 2.0,
              });
            }
          } else if (g.variant === 'ranged') {
            g.stateTimer = 0.25;
            const dir = new THREE.Vector3(dx, 0.15, dz).normalize();
            const mesh = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.18, 0),
              new THREE.MeshBasicMaterial({ color: 0xd966ff })
            );
            const start = g.pos.clone().add(new THREE.Vector3(0, 1.0, 0));
            mesh.position.copy(start);
            this.fxGroup.add(mesh);
            this.projectiles.push({
              mesh,
              pos: start,
              vel: dir.multiplyScalar(11.8),
              fromPlayer: false,
              damage: 10,
              life: 2.0,
            });
          } else {
            g.stateTimer = 0.28;
            g.vel.x = (dx / Math.max(0.1, dist)) * 6.8;
            g.vel.z = (dz / Math.max(0.1, dist)) * 6.8;
            const hitReach = g.isBoss ? 3.3 : g.archetype === 'shield' ? 3.05 : g.variant === 'brute' ? 2.9 : 2.35;
            if (dist <= hitReach) {
              const meleeDmg = g.archetype
                ? getTacticalEnemyDamage(g.archetype, g.sector ?? 'central', Boolean(g.isBoss))
                : g.isBoss
                ? 22
                : g.variant === 'brute'
                ? 17
                : 11;
              this.damagePlayer(meleeDmg);
            }
          }
        }
      } else if (g.state === 'attack') {
        g.rig.rightArm.rotation.x = 0.75;
        // Continuous hit check during Lancer's high-speed spear charge!
        if (g.archetype === 'lancer' && g.chargeAction === 'spear_charge' && dist <= 2.15) {
          this.damagePlayer(getTacticalEnemyDamage('lancer', g.sector ?? 'central', Boolean(g.isBoss)));
        }
        if (g.stateTimer <= 0) {
          g.state = 'recover';
          // Shielded Sentinels leave a generous 1.45s punish window after heavy swings!
          g.stateTimer = g.archetype === 'shield' ? 1.45 : 0.9;
        }
      } else if (g.state === 'recover') {
        g.vel.multiplyScalar(0.86);
        g.rig.rightArm.rotation.x = THREE.MathUtils.lerp(g.rig.rightArm.rotation.x, 0, 1 - Math.exp(-8 * dt));
        if (g.stateTimer <= 0) {
          g.state = 'approach';
          g.stateTimer = g.archetype === 'scout' ? 0.45 : 0.65;
        }
      }

      g.pos.addScaledVector(g.vel, dt);

      // Gentle enemy-vs-enemy separation so goblins don't stack on top of each other
      for (let j = 0; j < this.goblins.length; j++) {
        if (i === j) continue;
        const other = this.goblins[j];
        if (other.state === 'ko') continue;
        const sdx = g.pos.x - other.pos.x;
        const sdz = g.pos.z - other.pos.z;
        const sDistSq = sdx * sdx + sdz * sdz;
        const minSep = g.isBoss || other.isBoss ? 1.5 : 1.15;
        if (sDistSq < minSep * minSep && sDistSq > 0.0001) {
          const sDist = Math.sqrt(sDistSq);
          const push = ((minSep - sDist) * 0.5) / sDist;
          g.pos.x += sdx * push;
          g.pos.z += sdz * push;
        }
      }

      // Mandatory SOLID obstacle collisions for every enemy!
      const gRadius = g.isBoss ? 0.95 : g.archetype === 'shield' ? 0.72 : 0.56;
      const gCol = resolveSolidCollisionsXZ(
        g.pos.x,
        g.pos.z,
        g.pos.y,
        gRadius,
        circles,
        boxes,
        this.worldId,
        PLAYABLE_RADIUS_SANCTUARY,
        albaConstraints
      );
      g.pos.x = gCol.x;
      g.pos.z = gCol.z;
      g.pos.y = surfaceHeightAt(g.pos.x, g.pos.z, this.worldId, g.pos.y + 0.4, albaConstraints);

      const spd = Math.hypot(g.vel.x, g.vel.z);
      g.gaitPhase += spd * dt * 2.6;
      const gAmp = Math.min(0.72, spd * 0.15);
      g.rig.leftLeg.rotation.x = Math.sin(g.gaitPhase) * gAmp;
      g.rig.rightLeg.rotation.x = -Math.sin(g.gaitPhase) * gAmp;
      if (g.rig.leftKnee) g.rig.leftKnee.rotation.x = Math.max(0, -Math.sin(g.gaitPhase) * gAmp) * 0.85;
      if (g.rig.rightKnee) g.rig.rightKnee.rotation.x = Math.max(0, Math.sin(g.gaitPhase) * gAmp) * 0.85;
      g.rig.bodyGroup.position.y = Math.abs(Math.sin(g.gaitPhase)) * gAmp * 0.09;
      g.rig.bodyGroup.rotation.z = Math.sin(g.gaitPhase) * gAmp * 0.12;
      g.rig.root.position.copy(g.pos);
    }
  }

  private updateProjectiles(dt: number): void {
    const { circles, boxes } = this.getActiveWorldColliders();
    const albaConstraints = this.getAlbaConstraints();
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * 7;

      let hit = false;
      if (p.fromPlayer) {
        for (const g of this.goblins) {
          if (g.state === 'ko') continue;
          if (Math.hypot(g.pos.x - p.pos.x, g.pos.z - p.pos.z) < (g.isBoss ? 1.55 : 1.15)) {
            this.damageGoblin(g, p.damage, false, 'staff', p.pos);
            hit = true;
            break;
          }
        }
        if (!hit && this.phase === 'act1_playing') {
          for (const d of this.destructibles) {
            if (!d.destroyed && Math.hypot(d.pos.x - p.pos.x, d.pos.z - p.pos.z) < 1.45) {
              this.hitDestructible(d);
              hit = true;
              break;
            }
          }
          if (!hit) {
            for (const sw of this.crystalSwitches) {
              if (!sw.activated && Math.hypot(sw.pos.x - p.pos.x, sw.pos.z - p.pos.z) < 1.55) {
                this.activateCrystalSwitch(sw);
                hit = true;
                break;
              }
            }
          }
          if (!hit) {
            for (const t of this.westTorches) {
              if (!t.lit && Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) < 1.65) {
                this.lightWestTorch(t.id);
                hit = true;
                break;
              }
            }
          }
        }
        if (!hit && this.phase === 'prologue_battle' && this.drevonPresent) {
          if (Math.hypot(this.drevonPos.x - p.pos.x, this.drevonPos.z - p.pos.z) < 2.2) {
            this.damageDrevon(p.damage);
            hit = true;
          }
        }
      } else {
        if (Math.hypot(this.playerPos.x - p.pos.x, this.playerPos.z - p.pos.z) < 0.95) {
          this.damagePlayer(p.damage);
          hit = true;
        }
      }

      // Stop projectiles on solid obstacles (trees, rocks, locked barrier gates)
      if (!hit) {
        const pCol = resolveSolidCollisionsXZ(
          p.pos.x,
          p.pos.z,
          p.pos.y,
          0.22,
          circles,
          boxes,
          this.worldId,
          PLAYABLE_RADIUS_SANCTUARY,
          albaConstraints
        );
        if (pCol.collided) {
          hit = true;
          this.spawnParticleBurst(p.pos, 6, p.fromPlayer ? 0x62f2ff : 0xd06bff, 3.2, 0.55);
        }
      }

      if (hit || p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateBrillanos(dt: number, time: number): void {
    const albaConstraints = this.getAlbaConstraints();
    for (let i = this.brillanos.length - 1; i >= 0; i--) {
      const b = this.brillanos[i];
      if (b.collected) continue;
      const cluster = b.mesh.getObjectByName('crystalCluster');
      if (cluster) {
        cluster.rotation.y += dt * 2.4;
        cluster.position.y = 0.85 + Math.sin(time * 3.1 + b.phaseOffset) * 0.16;
      }

      if (this.phase === 'prologue_battle' || this.phase === 'act1_playing') {
        const dx = this.playerPos.x - b.pos.x;
        const dz = this.playerPos.z - b.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.2 && dist > 0.2) {
          const pull = (1 - dist / 4.2) * 11.5 * dt;
          b.pos.x += (dx / dist) * pull;
          b.pos.z += (dz / dist) * pull;
          b.pos.y = surfaceHeightAt(b.pos.x, b.pos.z, this.worldId, b.pos.y + 0.6, albaConstraints);
          b.mesh.position.copy(b.pos);
        }
        if (dist < 1.65) {
          b.collected = true;
          this.actorGroup.remove(b.mesh);
          this.brillanos.splice(i, 1);
          this.brillanosCount++;
          if (this.phase === 'act1_playing') {
            this.act1BrillanosCollected++;
            this.act1Progress.tramo1BrillanosCollected++;
            this.checkAct1Progression(false);
          }
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 4);
          this.audio.playBrillanoCollect();
          this.spawnParticleBurst(b.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 14, 0xffdc66, 4.6, 0.85);
          this.emitHud();
          this.triggerAutoSave();
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 11.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      const s = p.scale * t;
      _mat4.compose(p.pos, _quat.identity(), _scaleVec.set(s, s, s));
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateGameplayCamera(dt: number): void {
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.9;

    const desiredX = this.playerPos.x + Math.sin(this.camYaw) * horizDist;
    const desiredZ = this.playerPos.z + Math.cos(this.camYaw) * horizDist;
    const groundAtCam = groundHeightAt(desiredX, desiredZ, this.worldId);
    const desiredY = Math.max(groundAtCam + 1.05, this.playerPos.y + vertDist);

    const damp = 1 - Math.exp(-10 * dt);
    this.camCurrentPos.lerp(_camDesired.set(desiredX, desiredY, desiredZ), damp);
    this.camCurrentLook.lerp(
      _lookTarget.set(this.playerPos.x, this.playerPos.y + (this.isCrouching ? 1.1 : 1.55), this.playerPos.z),
      damp
    );

    this.camera.position.copy(this.camCurrentPos);
    if (this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * 0.35;
      this.camera.position.x += (Math.random() * 2 - 1) * shake;
      this.camera.position.y += (Math.random() * 2 - 1) * shake;
    }
    this.camera.lookAt(this.camCurrentLook);
  }

  // ==================== INPUT & RESIZE HANDLERS ====================

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.audio.unlock();

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'prologue_battle' || this.phase === 'act1_playing') {
        this.setPaused(!this.paused);
      }
      return;
    }

    if (this.paused || this.orientationBlocked) return;

    if (
      (e.code === 'Space' || e.code === 'Enter') &&
      (this.phase === 'prologue_intro' || this.phase === 'prologue_twist' || this.phase === 'act1_wakeup')
    ) {
      this.skipActiveCinematic();
      return;
    }

    this.keys.add(e.code);

    if (this.phase !== 'prologue_battle' && this.phase !== 'act1_playing') return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.jumpBufferTimer = 0.13;
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      this.setCrouchingState(!this.isCrouching);
    } else if (e.code === 'KeyJ') {
      this.startSwordAttack();
    } else if (e.code === 'KeyK') {
      this.castStaffBolt();
    } else if (e.code === 'KeyE') {
      this.castWhirlwindSpecial();
    } else if (e.code === 'KeyF') {
      this.interactWithWorld();
    } else if (e.code === 'KeyQ') {
      this.useElixir();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.isLockedOn = !this.isLockedOn;
      this.emitHud();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space' && this.playerVel.y > 4) {
      this.playerVel.y *= 0.5;
    }
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.paused || this.orientationBlocked) return;
    if (this.phase !== 'prologue_battle' && this.phase !== 'act1_playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();

    if (e.button === 0) {
      this.isMouseDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.startSwordAttack();
    } else if (e.button === 2) {
      this.castStaffBolt();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.paused || this.orientationBlocked) return;
    if (this.phase !== 'prologue_battle' && this.phase !== 'act1_playing') return;

    if (document.pointerLockElement === this.renderer.domElement) {
      this.camYaw -= e.movementX * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0035, 0.08, 0.92);
    } else if (this.isMouseDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.08, 0.92);
    }
  };

  private onMouseUp = (): void => {
    this.isMouseDragging = false;
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (e.target === this.renderer.domElement) {
      e.preventDefault();
    }
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.isMouseDragging = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onWindowBlur);
  }

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 200);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private buildMinimapSnapshot(): MinimapSnapshot | null {
    if (this.worldId !== 'alba' || (this.phase !== 'act1_playing' && this.phase !== 'act1_complete')) {
      return null;
    }
    const p = this.act1Progress;
    const sector = getAct1SectorAt(this.playerPos.x, this.playerPos.z);
    const markers: MinimapMarker[] = [
      { id: 'camp', kind: 'camp', x: ACT1_CAMP_POS.x, z: ACT1_CAMP_POS.z },
      { id: 'explorer', kind: 'explorer', x: ACT1_EXPLORER_POS.x, z: ACT1_EXPLORER_POS.z },
    ];
    markers.push({
      id: 'bridge',
      kind: 'bridge',
      x: ACT1_BRIDGE_LEVER_POS.x,
      z: ACT1_BRIDGE_LEVER_POS.z,
      completed: p.bridgeLowered,
    });
    if (!p.westKeyCollected) {
      markers.push({ id: 'key_w', kind: 'key', x: ACT1_WEST_KEY_CHEST_POS.x, z: ACT1_WEST_KEY_CHEST_POS.z });
      if (!p.westTorchesSolved) {
        for (const t of this.westTorches) {
          markers.push({ id: `t_${t.id}`, kind: 'torch', x: t.pos.x, z: t.pos.z, completed: t.lit });
        }
      }
    }
    if (!p.eastKeyCollected) {
      markers.push({ id: 'key_e', kind: 'key', x: ACT1_EAST_KEY_CHEST_POS.x, z: ACT1_EAST_KEY_CHEST_POS.z });
      if (!p.eastWalkwayLowered) {
        markers.push({ id: 'e_sw', kind: 'switch', x: ACT1_EAST_WALKWAY_SWITCH_POS.x, z: ACT1_EAST_WALKWAY_SWITCH_POS.z });
      }
    }
    for (const rel of this.southRelics) {
      if (!rel.collected) {
        markers.push({ id: rel.id, kind: 'relic', x: rel.pos.x, z: rel.pos.z });
      }
    }
    markers.push({
      id: 'n_door',
      kind: 'gate',
      x: ACT1_NORTH_DOOR_POS.x,
      z: ACT1_NORTH_DOOR_POS.z,
      completed: p.northDoorOpened,
    });
    markers.push({ id: 'mirador', kind: 'mirador', x: ACT1_NADIA_CLUE_POS.x, z: ACT1_NADIA_CLUE_POS.z });

    // Include nearby active enemies within 68m so the minimap feels tactically alive
    for (const g of this.goblins) {
      if (g.state === 'ko') continue;
      if (Math.hypot(g.pos.x - this.playerPos.x, g.pos.z - this.playerPos.z) <= 68) {
        markers.push({ id: `e_${g.id}`, kind: 'enemy', x: g.pos.x, z: g.pos.z });
      }
    }

    return {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      camYaw: this.camYaw,
      sector,
      sectorLabel: ACT1_SECTOR_SHORT[sector],
      bridgeLowered: p.bridgeLowered,
      eastWalkwayLowered: p.eastWalkwayLowered,
      northDoorOpened: p.northDoorOpened,
      markers,
    };
  }

  private emitHud(): void {
    let objectiveTitle = '';
    let objectiveDetail = '';
    const waveLeft = this.getAliveGoblinCount();
    const p = this.act1Progress;
    const currentSector = this.worldId === 'alba' ? getAct1SectorAt(this.playerPos.x, this.playerPos.z) : 'central';
    const sectorName = ACT1_SECTOR_LABELS[currentSector];
    const sectorShort = ACT1_SECTOR_SHORT[currentSector];
    const runicKeys = getRunicKeyCount(p);
    const southRelics = p.southRelicsCollected.length;
    const activePlates = p.northBlocksSolved ? 2 : this.pressurePlates.filter((pl) => pl.active).length;
    const activeCrystals = p.northCrystalsSolved ? 2 : this.crystalSwitches.filter((sw) => sw.activated).length;

    const chiefGoblin =
      this.phase === 'act1_playing'
        ? this.goblins.find((g) => g.isBoss && g.state !== 'ko') ?? null
        : null;

    if (this.phase === 'prologue_intro') {
      objectiveTitle = 'Prólogo · El Asalto al Santuario';
      objectiveDetail = 'Drevon ataca el altar del Santuario';
    } else if (this.phase === 'prologue_battle') {
      objectiveTitle = `Prólogo · Fase ${this.drevonPhase}/${DREVON_TOTAL_PHASES}`;
      objectiveDetail = this.drevonShieldActive
        ? `Escudo activo: derrota a ${waveLeft}/${this.waveEnemiesTotal} duendecillos`
        : '¡Escudo roto! Ataca a Drevon ahora';
    } else if (this.phase === 'prologue_twist') {
      objectiveTitle = 'Prólogo · El Secuestro de Nadia';
      objectiveDetail = '¡Drevon escapa hacia las Tierras Fracturadas!';
    } else if (this.phase === 'act1_wakeup') {
      objectiveTitle = 'Acto I · El Claro del Alba';
      objectiveDetail = 'Despiertas en el Claro del Alba...';
    } else if (this.phase === 'act1_playing' || this.phase === 'act1_complete') {
      objectiveTitle = sectorName;
      if (p.nadiaClueFound) {
        objectiveDetail = '¡Región del Alba completada! Camino abierto hacia las Mazmorras de Piedra Viva';
      } else if (p.northDoorOpened) {
        if (!isNorthSanctuaryTrialComplete(p)) {
          objectiveDetail = `Santuario de Prueba: Placas ${activePlates}/2 · Cristales ${activeCrystals}/2 · Guardianes ${p.northGuardianDefeated ? '✓' : 'Activos'}`;
        } else {
          objectiveDetail = 'Sube al Mirador del Alba e inspecciona el rastro luminoso de Nadia';
        }
      } else if (runicKeys < ACT1_RUNIC_KEYS_TOTAL) {
        objectiveDetail = `Consigue las 2 Llaves Rúnicas (${runicKeys}/2: Oeste y Este) y baja el Puente Norte`;
      } else if (!p.bridgeLowered) {
        objectiveDetail = 'Tienes las 2 Llaves Rúnicas (2/2): activa la manivela del Puente Norte en el Campamento';
      } else {
        objectiveDetail = 'Cruza el Puente Norte y abre la Puerta Sellada con tus 2 Llaves Rúnicas';
      }
    }

    const activePuzzleTimer: ActivePuzzleTimer | null =
      this.phase === 'act1_playing' && !p.westTorchesSolved && this.westTorchTimer > 0
        ? {
            label: `Antorchas Rúnicas (${this.westTorches.filter((t) => t.lit).length}/3)`,
            remaining: Number(this.westTorchTimer.toFixed(1)),
            total: ACT1_WEST_TORCH_DURATION,
          }
        : null;

    const mainQuestSummary = `Llaves Rúnicas ${runicKeys}/${ACT1_RUNIC_KEYS_TOTAL} · Puente ${p.bridgeLowered ? 'Bajado' : 'Alzado'}`;
    const sideQuestSummary = p.southQuestCompleted
      ? 'Misión Secundaria (Ruinas Sur): Completada ✓'
      : `Misión Secundaria: Reliquias Perdidas del Sur ${southRelics}/${ACT1_SOUTH_RELICS_TOTAL}`;

    this.onHudUpdate({
      phase: this.phase,
      worldId: this.worldId,
      paused: this.paused,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      stamina: Math.round(this.stamina),
      brillanos: this.brillanosCount,
      elixirs: this.elixirsCount,
      upgrades: { ...this.upgrades },
      act1BrillanosTarget: this.act1BrillanosTarget,
      act1BrillanosCollected: this.act1BrillanosCollected,
      defeatedEnemies: this.defeatedEnemies,
      act1EnemiesTarget: this.act1EnemiesTarget,
      act1EnemiesDefeated: this.act1EnemiesDefeated,
      act1Tramo: p.tramo,
      act1TramoLabel: `${sectorShort} · ${runicKeys}/2 Llaves`,
      act1Progress: { ...p, southRelicsCollected: [...p.southRelicsCollected] },
      act1Sector: currentSector,
      act1SectorLabel: sectorShort,
      runicKeysCount: runicKeys,
      runicKeysTotal: ACT1_RUNIC_KEYS_TOTAL,
      southRelicsCount: southRelics,
      southRelicsTotal: ACT1_SOUTH_RELICS_TOTAL,
      mainQuestSummary,
      sideQuestSummary,
      activePuzzleTimer,
      minimap: this.buildMinimapSnapshot(),
      isCrouching: this.isCrouching,
      isLockedOn: this.isLockedOn,
      activeWeapon: this.activeWeapon,
      drevonHp: Math.round(this.drevonHp),
      drevonMaxHp: this.drevonMaxHp,
      drevonPhase: this.drevonPhase,
      drevonTotalPhases: DREVON_TOTAL_PHASES,
      drevonShieldActive: this.drevonShieldActive,
      waveEnemiesRemaining: waveLeft,
      waveEnemiesTotal: this.waveEnemiesTotal,
      showBossBar: this.phase === 'prologue_battle' && this.drevonPresent,
      bossName: chiefGoblin ? 'CENTINELA KORVAK' : '',
      bossHp: chiefGoblin ? Math.max(0, Math.round(chiefGoblin.hp)) : 0,
      bossMaxHp: chiefGoblin ? chiefGoblin.maxHp : 1,
      showMiniBossBar: Boolean(chiefGoblin),
      nadiaPresent: this.nadiaPresent,
      interactPrompt: this.interactPrompt ? { ...this.interactPrompt } : null,
      objectiveTitle,
      objectiveDetail,
      nextChapterHint:
        'Siguiente etapa: Cruzar el Paso de los Ecos hacia las Mazmorras de Piedra Viva para continuar el rescate de Nadia.',
      subtitle: this.settings.subtitlesEnabled ? this.subtitle : null,
      blackFadeOpacity: this.blackFadeOpacity,
      narrativeOverlayText: this.narrativeOverlayText,
      canSkipCinematic:
        this.phase === 'prologue_intro' ||
        this.phase === 'prologue_twist' ||
        this.phase === 'act1_wakeup',
      elapsedSeconds: Math.round(this.elapsedSeconds),
      damageTaken: Math.round(this.damageTaken),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onWindowBlur);
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
