import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  createAncientArchway,
  createAranelRig,
  createBotw3dWorldBackdrop,
  createBrillanoMesh,
  createBrillanoShrine,
  createCrystalSwitchPillar,
  createDestructibleProp,
  createDrevonRig,
  createGoblinRig,
  createHighlightedBrillanoRelic,
  createLushFoliagePatch,
  createMerchantCamp,
  createNadiaClueMesh,
  createNadiaRig,
  createNaturalTree,
  createOrganicBoulder,
  createStandingRunestone,
  createStonePlatform,
  createZoneBarrierGate,
  type CrystalSwitchRef,
  type DrevonRig,
  type GoblinRig,
  type HumanoidRig,
  type MerchantCampRef,
  type ZoneBarrierGateRef,
} from './models';
import {
  ACT1_AMBUSH_TRIGGER_Z,
  ACT1_CAMP_POS,
  ACT1_GATE_1_2_POS,
  ACT1_GATE_2_3_POS,
  ACT1_GATE_3_4_POS,
  ACT1_GATE_4_5_POS,
  ACT1_NADIA_CLUE_POS,
  ACT1_NORTH_GATE_POS,
  ACT1_PLATFORMS,
  ACT1_PUZZLE_SWITCHES_TOTAL,
  ACT1_RELIC_POS,
  ACT1_TOTAL_STAGES,
  ACT1_TRAMO1_BRILLANOS_TARGET,
  ACT1_TRAMO1_ENEMIES_TARGET,
  ACT1_TRAMO_META,
  ACT1_ZONE1_SPAWN,
  ALBA_MAX_Z,
  ALBA_MIN_Z,
  DEFAULT_ACT1_PROGRESS,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  DREVON_TOTAL_PHASES,
  checkPlatformEdgeMantle,
  computeAttackDamage,
  computeExposureFromBrightness,
  computeMovementSpeed,
  computeStaminaRegenRate,
  detectDeviceProfile,
  evaluateAct1Tramo,
  getAct1ZoneAtZ,
  getAlbaBaseElevation,
  getAlbaCorridorCrossSection,
  getDrevonWaveSpec,
  getEnemyBrillanoDropCount,
  getGoblinMaxHp,
  groundHeightAt,
  resolveAdaptiveQualityProfile,
  resolveBrillanoPurchase,
  resolveDrevonPhaseDamage,
  resolveSolidCollisionsXZ,
  surfaceHeightAt,
  type AdaptiveQualityProfile,
  type BoxCollider,
  type CircleCollider,
} from './rules';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import type {
  Act1ProgressData,
  Act1Tramo,
  ActionButtonName,
  BrillanoShopItemId,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InteractPromptState,
  PlayerUpgrades,
  SaveData,
  SubtitleState,
  TouchInputState,
  WorldId,
} from './types';

interface GoblinEntity {
  id: number;
  variant: 'chaser' | 'ranged' | 'brute';
  tag?: 'tramo1' | 'tramo3' | 'ambush' | 'chief';
  isBoss?: boolean;
  rig: GoblinRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'approach' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  hitFlash: number;
  koTimer: number;
  gaitPhase: number;
}

interface DestructibleEntity {
  id: number;
  kind: 'crate' | 'urn';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  destroyed: boolean;
  dropCount: number;
}

interface CrystalSwitchEntity {
  id: number;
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

  // Act I First-Hour landmark refs & physical 4-zone solid colliders
  private merchantCampRef: MerchantCampRef | null = null;
  private nadiaClueMesh: THREE.Group | null = null;
  private highlightedRelicMesh: THREE.Group | null = null;
  private destructibles: DestructibleEntity[] = [];
  private crystalSwitches: CrystalSwitchEntity[] = [];
  private ambushSpawned = false;
  private albaBackdropGroup: THREE.Group | null = null;
  private sanctuaryCircles: CircleCollider[] = [];
  private sanctuaryBoxes: BoxCollider[] = [];
  private albaCircles: CircleCollider[] = [];
  private albaBoxes: BoxCollider[] = [];
  private zoneGates: Array<{
    id: string;
    unlockTramo: Act1Tramo;
    ref: ZoneBarrierGateRef;
    box: BoxCollider;
    pos: THREE.Vector3;
  }> = [];
  private announcedZones = new Set<Act1Tramo>();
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
        ? new THREE.PlaneGeometry(240, 520, 72, 150)
        : new THREE.PlaneGeometry(160, 160, 52, 52);
    geo.rotateX(-Math.PI / 2);
    if (worldId === 'alba') {
      // Shift corridor mesh to span z ∈ [-270, +250] covering the full ~440m 5-stage ascending valley
      geo.translate(0, 0, -10);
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
        // Scatter tufts evenly along the entire 260m 4-zone corridor flanking the cobble road
        const tZ = (i + 0.5) / count;
        z = ALBA_MAX_Z - 2 - tZ * (ALBA_MAX_Z - ALBA_MIN_Z - 4);
        const { centerX, halfWidth } = getAlbaCorridorCrossSection(z);
        const side = i % 2 === 0 ? -1 : 1;
        const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const minRoadClear = Math.min(halfWidth - 1.5, 3.2);
        const offset = minRoadClear + hash * Math.max(1.2, halfWidth - minRoadClear - 0.8);
        x = centerX + side * offset;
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

  private buildAlbaWorld(): void {
    this.albaCircles = [];
    this.albaBoxes = [];
    this.zoneGates = [];

    // True 3D Zelda golden-dawn mountains, highland castle & volumetric clouds (follows gently along ~440m corridor)
    const backdrop = createBotw3dWorldBackdrop('alba', this.textures);
    this.albaBackdropGroup = backdrop.group;
    this.albaWorld.add(backdrop.group);
    this.clouds3D.push(...backdrop.clouds);
    this.albaWorld.add(this.buildTerrainMesh('alba'));

    // Continuous sinuous mossy flagstone road connecting all 5 chained stages (~440m!)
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
    const slabGeo = new THREE.PlaneGeometry(5.8, 5.8);
    slabGeo.rotateX(-Math.PI / 2);
    let slabIdx = 0;
    for (let tz = 204; tz >= -220; tz -= 5.4) {
      const { centerX } = getAlbaCorridorCrossSection(tz);
      const slab = new THREE.Mesh(slabGeo, cobbleMat);
      slab.position.set(centerX, groundHeightAt(centerX, tz, 'alba') + 0.032, tz);
      slab.rotation.y = slabIdx * 0.56;
      slab.receiveShadow = true;
      this.albaWorld.add(slab);
      slabIdx++;
    }
    // Side stone spur leading into Bram's Campamento in Etapa 2
    for (const [tx, tz] of [
      [-19.5, 76.0],
      [-21.8, 74.0],
      [-24.0, 72.0],
    ]) {
      const slab = new THREE.Mesh(slabGeo, cobbleMat);
      slab.position.set(tx, groundHeightAt(tx, tz, 'alba') + 0.032, tz);
      slab.rotation.y = 0.45;
      slab.receiveShadow = true;
      this.albaWorld.add(slab);
    }
    // Scenic stone lookout plaza atop Etapa 5 Mirador del Rastro de Nadia
    const miradorPlazaGeo = new THREE.PlaneGeometry(15, 15);
    miradorPlazaGeo.rotateX(-Math.PI / 2);
    const miradorPlaza = new THREE.Mesh(miradorPlazaGeo, cobbleMat);
    miradorPlaza.position.set(
      ACT1_NADIA_CLUE_POS.x,
      groundHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba') + 0.036,
      ACT1_NADIA_CLUE_POS.z
    );
    miradorPlaza.receiveShadow = true;
    this.albaWorld.add(miradorPlaza);

    // 4 PHYSICAL RUNIC BARRIER GATES sealing the rocky passes until each stage's milestone is completed!
    // Full-height BoxColliders (no topY) & wide ±12m span prevent jumping over or slipping around locked passes.
    const gateSpecs: Array<{ id: string; pos: { x: number; z: number }; unlockTramo: Act1Tramo; color: number }> = [
      { id: 'gate_1_2', pos: ACT1_GATE_1_2_POS, unlockTramo: 2, color: 0xffa838 },
      { id: 'gate_2_3', pos: ACT1_GATE_2_3_POS, unlockTramo: 3, color: 0x4ce8a8 },
      { id: 'gate_3_4', pos: ACT1_GATE_3_4_POS, unlockTramo: 4, color: 0x58e8ff },
      { id: 'gate_4_5', pos: ACT1_GATE_4_5_POS, unlockTramo: 5, color: 0xff5c6c },
    ];
    for (const gs of gateSpecs) {
      const span = 14.8;
      const gateRef = createZoneBarrierGate(this.textures, span, gs.color);
      const gy = groundHeightAt(gs.pos.x, gs.pos.z, 'alba');
      gateRef.group.position.set(gs.pos.x, gy, gs.pos.z);
      this.albaWorld.add(gateRef.group);

      // Solid stone pylons on both sides of the rocky pass
      this.albaCircles.push(
        { id: `${gs.id}_pylon_l`, x: gs.pos.x - span * 0.5, z: gs.pos.z, radius: 1.3 },
        { id: `${gs.id}_pylon_r`, x: gs.pos.x + span * 0.5, z: gs.pos.z, radius: 1.3 }
      );
      // Full-height solid toggleable barrier wall blocking passage until unlocked (no topY -> unjumpable!)
      const box: BoxCollider = {
        id: `${gs.id}_barrier`,
        minX: gs.pos.x - 12.0,
        maxX: gs.pos.x + 12.0,
        minZ: gs.pos.z - 1.2,
        maxZ: gs.pos.z + 1.2,
        active: true,
      };
      this.albaBoxes.push(box);
      this.zoneGates.push({
        id: gs.id,
        unlockTramo: gs.unlockTramo,
        ref: gateRef,
        box,
        pos: new THREE.Vector3(gs.pos.x, gy + 2.0, gs.pos.z),
      });
    }

    // ETAPA 2: Bram's Campamento & Brillano Forge Altar (SOLID stall + campfire ring)
    this.merchantCampRef = createMerchantCamp(this.textures);
    const campY = groundHeightAt(ACT1_CAMP_POS.x, ACT1_CAMP_POS.z, 'alba');
    this.merchantCampRef.group.position.set(ACT1_CAMP_POS.x, campY, ACT1_CAMP_POS.z);
    const campRot = 0.68;
    this.merchantCampRef.group.rotation.y = campRot;
    this.albaWorld.add(this.merchantCampRef.group);
    this.albaCircles.push({
      id: 'alba_camp_stall',
      x: ACT1_CAMP_POS.x,
      z: ACT1_CAMP_POS.z,
      radius: 2.45,
    });
    const fireWorldX = ACT1_CAMP_POS.x + 3.2 * Math.cos(campRot) + 2.1 * Math.sin(campRot);
    const fireWorldZ = ACT1_CAMP_POS.z - 3.2 * Math.sin(campRot) + 2.1 * Math.cos(campRot);
    this.albaCircles.push({
      id: 'alba_camp_fire',
      x: fireWorldX,
      z: fireWorldZ,
      radius: 1.05,
    });

    // ETAPA 3: Walkable & Climbable Elevated Carved Stone Ruin Platforms (SOLID vertical walls!)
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

    // ETAPA 5: Curved Ancient Mossy Portal Archway crowning the elevated Mirador del Alba (SOLID columns)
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

    // Standing Runestones guiding the player along all 5 separated stages (ALL SOLID)
    const albaRunes: Array<[number, number, number, number]> = [
      [-7.2, 194.0, 1.0, 0.35],
      [8.4, 152.0, 0.98, -0.45],
      [-10.0, 96.0, 1.04, 0.42],
      [-26.5, 58.0, 0.98, 0.52],
      [18.5, 14.0, 1.1, -0.4],
      [-4.0, -56.0, 1.06, 0.48],
      [-14.0, -112.0, 1.12, 0.45],
      [8.5, -124.0, 1.1, -0.45],
      [-14.5, -148.0, 1.12, 0.5],
      [4.5, -154.0, 1.08, -0.48],
      [-9.2, -206.0, 1.14, 0.5],
      [9.2, -206.0, 1.14, -0.5],
    ];
    albaRunes.forEach(([rx, rz, sc, rot], idx) => {
      const rune = createStandingRunestone(this.textures, sc);
      rune.position.set(rx, groundHeightAt(rx, rz, 'alba'), rz);
      rune.rotation.y = rot;
      this.albaWorld.add(rune);
      this.albaCircles.push({ id: `alba_rune_${idx}`, x: rx, z: rz, radius: 0.72 * sc });
    });

    // Helper to place a solid tree or solid mossy boulder safely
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
      this.albaCircles.push({ id, x, z, radius: 1.15 * sc });
    };

    // Border groves & cliff boulders lining BOTH flanks of all 5 stages (ALL SOLID!)
    let propIdx = 0;
    for (let z = 208; z >= -220; z -= 12.0) {
      const { centerX, halfWidth } = getAlbaCorridorCrossSection(z);
      // Keep clean sightlines directly across the 4 narrow pass gates
      if (
        Math.abs(z - ACT1_GATE_1_2_POS.z) < 6.5 ||
        Math.abs(z - ACT1_GATE_2_3_POS.z) < 6.5 ||
        Math.abs(z - ACT1_GATE_3_4_POS.z) < 6.5 ||
        Math.abs(z - ACT1_GATE_4_5_POS.z) < 6.5
      ) {
        continue;
      }
      for (const side of [-1, 1]) {
        const edgeX = centerX + side * (halfWidth - 2.4 - (propIdx % 3) * 1.15);
        const edgeZ = z + side * ((propIdx % 2) * 2.2);
        // Keep Bram's camp clear
        if (Math.hypot(edgeX - ACT1_CAMP_POS.x, edgeZ - ACT1_CAMP_POS.z) < 7.5) continue;
        // Keep Etapa 3 stone platforms clear
        if (ACT1_PLATFORMS.some((p) => Math.hypot(edgeX - p.x, edgeZ - p.z) < 5.8)) continue;
        // Keep Mirador summit open around Nadia's clue & archway
        if (Math.hypot(edgeX - ACT1_NADIA_CLUE_POS.x, edgeZ - ACT1_NADIA_CLUE_POS.z) < 8.5) continue;

        const treeScale = 0.96 + (propIdx % 3) * 0.18;
        addSolidTree(`alba_flank_tree_${propIdx}`, edgeX, edgeZ, treeScale, propIdx + 17);

        if (propIdx % 2 === 0) {
          const rx = edgeX - side * 2.8;
          const rz = edgeZ + 3.0;
          if (
            Math.hypot(rx - ACT1_CAMP_POS.x, rz - ACT1_CAMP_POS.z) > 6.8 &&
            Math.hypot(rx - ACT1_NADIA_CLUE_POS.x, rz - ACT1_NADIA_CLUE_POS.z) > 7.5
          ) {
            addSolidBoulder(`alba_flank_rock_${propIdx}`, rx, rz, 1.05 + (propIdx % 3) * 0.22, propIdx + 31);
          }
        }
        propIdx++;
      }
    }

    // Curated interior landmark trees & boulders inside all 5 stages (provide tactical cover, detours & solid collisions!)
    const interiorTrees: Array<[number, number, number]> = [
      // Etapa 1: Claro del Despertar + Western Boulder Glen + Eastern Woodland Cove
      [-5.2, 194.0, 1.12],
      [9.8, 184.0, 1.08],
      [-18.5, 174.0, 1.18],
      [-2.5, 162.0, 1.05],
      [16.8, 149.0, 1.16],
      [-8.5, 134.0, 1.1],
      // Etapa 2: Campamento y Mejora
      [-7.2, 88.0, 1.14],
      [-5.4, 62.0, 1.12],
      [-28.5, 86.0, 1.15],
      // Etapa 3: Ruinas del Eco
      [0.5, -10.0, 1.12],
      [25.5, -42.0, 1.16],
      [-6.5, -62.0, 1.1],
      // Etapa 4: Cañón · Emboscada en 2 Oleadas
      [-19.5, -120.0, 1.16],
      [6.5, -124.0, 1.12],
      [-18.0, -144.0, 1.18],
      [5.5, -148.0, 1.14],
      // Etapa 5: Ascenso al Mirador del Rastro de Nadia
      [-10.8, -190.0, 1.15],
      [10.8, -192.0, 1.15],
    ];
    interiorTrees.forEach(([tx, tz, sc], idx) => addSolidTree(`alba_int_tree_${idx}`, tx, tz, sc, idx + 81));

    const interiorBoulders: Array<[number, number, number]> = [
      // Etapa 1
      [5.8, 194.5, 1.18],
      [-15.5, 166.0, 1.28],
      [12.4, 156.0, 1.22],
      [3.6, 132.0, 1.16],
      // Etapa 2
      [-11.2, 74.0, 1.22],
      [-14.5, 52.0, 1.15],
      // Etapa 3
      [8.5, -24.0, 1.24],
      [14.0, -44.0, 1.18],
      // Etapa 4
      [-14.0, -132.0, 1.32],
      [1.8, -134.0, 1.28],
      // Etapa 5
      [-8.5, -198.0, 1.2],
      [8.5, -198.0, 1.2],
    ];
    interiorBoulders.forEach(([rx, rz, sc], idx) => addSolidBoulder(`alba_int_rock_${idx}`, rx, rz, sc, idx + 113));

    // Golden-dawn wildflowers & ferns framing all 5 stages
    for (let s = 0; s < 42; s++) {
      const sz = 206 - s * 10.1;
      const { centerX, halfWidth } = getAlbaCorridorCrossSection(sz);
      const side = s % 2 === 0 ? -1 : 1;
      const sx = centerX + side * Math.min(halfWidth - 2.6, 5.2 + (s % 3) * 3.4);
      const patch = createLushFoliagePatch(this.textures, 'alba', 0.95 + (s % 3) * 0.2, s + 5);
      patch.position.set(sx, groundHeightAt(sx, sz, 'alba'), sz);
      this.albaWorld.add(patch);
    }

    this.buildGrassField('alba', this.albaWorld);
  }

  /** Returns active static + dynamic solid colliders for the current world */
  private getActiveWorldColliders(): { circles: CircleCollider[]; boxes: BoxCollider[] } {
    if (this.worldId === 'sanctuary') {
      return { circles: this.sanctuaryCircles, boxes: this.sanctuaryBoxes };
    }
    const circles: CircleCollider[] = this.albaCircles.slice();
    for (const d of this.destructibles) {
      if (!d.destroyed) {
        circles.push({
          id: `dest_${d.id}`,
          x: d.pos.x,
          z: d.pos.z,
          radius: d.kind === 'crate' ? 0.68 : 0.56,
          maxY: d.pos.y + 1.2,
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
    return { circles, boxes: this.albaBoxes };
  }

  /** Synchronizes visual barrier sheets & solid box colliders for the 3 Act I zone gates */
  private syncAct1ZoneGates(announceUnlock = false): void {
    for (const gate of this.zoneGates) {
      const shouldLock = this.act1Progress.tramo < gate.unlockTramo;
      const wasLocked = gate.box.active !== false;
      gate.box.active = shouldLock;
      gate.ref.barrierWall.visible = shouldLock;

      if (wasLocked && !shouldLock && announceUnlock) {
        this.audio.playBrillanoCollect();
        this.spawnParticleBurst(gate.pos, 26, 0x62f2ff, 6.8, 1.15);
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
      // Golden dawn atmosphere for El Claro del Alba (Act I)
      this.scene.background = new THREE.Color(0x88b8e2);
      this.scene.fog = new THREE.FogExp2(0xe2c298, 0.0032);
      this.sunLight.color.setHex(0xffda94);
      this.sunLight.position.set(-22, 22, 20);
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
    this.ambushSpawned = false;
    this.interactPrompt = null;
  }

  private spawnBrillano(x: number, z: number, variant: 'cyan' | 'gold' = 'cyan', customY?: number): void {
    const mesh = createBrillanoMesh(variant);
    const y = customY ?? surfaceHeightAt(x, z, this.worldId, 999);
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

  private spawnDestructible(kind: 'crate' | 'urn', x: number, z: number, dropCount = 3): void {
    const mesh = createDestructibleProp(this.textures, kind);
    const y = surfaceHeightAt(x, z, this.worldId, 999);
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

  private spawnCrystalSwitch(x: number, z: number, preActivated = false): void {
    const ref = createCrystalSwitchPillar(this.textures);
    const y = surfaceHeightAt(x, z, this.worldId, 999);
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
      ref,
      pos: new THREE.Vector3(x, y, z),
      activated: preActivated,
    });
  }

  private spawnGoblin(
    variant: 'chaser' | 'ranged' | 'brute',
    x: number,
    z: number,
    tag?: 'tramo1' | 'tramo3' | 'ambush' | 'chief',
    isBoss = false
  ): void {
    const rig = createGoblinRig(variant, this.textures);
    if (isBoss) {
      rig.root.scale.setScalar(1.62);
    }
    const y = groundHeightAt(x, z, this.worldId);
    rig.root.position.set(x, y, z);
    this.actorGroup.add(rig.root);

    const maxHp = getGoblinMaxHp(variant, this.worldId, isBoss);
    this.goblins.push({
      id: this.nextEntityId++,
      variant,
      tag,
      isBoss,
      rig,
      pos: new THREE.Vector3(x, y, z),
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
    this.announcedZones.clear();
    this.announcedZones.add(1);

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
        getAlbaBaseElevation(this.playerPos.z) * 0.45,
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

  /** Direct entry into any of Act I Hour 1's 5 chained stages (?autostart=act1 | act1_tramo2..5) */
  public startAct1Direct(targetTramo: Act1Tramo = 1): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.paused = false;
    this.keys.clear();
    this.upgrades = { ...DEFAULT_UPGRADES };
    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.stamina = 100;
    this.elixirsCount = 0;
    this.brillanosCount = targetTramo >= 2 ? 36 : 8;
    this.act1Progress = {
      tramo: targetTramo,
      tramo1EnemiesDefeated: targetTramo >= 2 ? ACT1_TRAMO1_ENEMIES_TARGET : 0,
      tramo1BrillanosCollected: targetTramo >= 2 ? ACT1_TRAMO1_BRILLANOS_TARGET : 0,
      campVisited: targetTramo >= 3,
      shopPurchasedInCamp: targetTramo >= 3,
      puzzleSwitchesActivated: targetTramo >= 4 ? ACT1_PUZZLE_SWITCHES_TOTAL : 0,
      ambushWave: targetTramo >= 5 ? 2 : 0,
      ambushWave1Cleared: targetTramo >= 5,
      ambushDefeated: targetTramo >= 5,
      relicCollected: false,
      nadiaClueFound: false,
    };

    const spawnByTramo: Record<Act1Tramo, [number, number]> = {
      1: [ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z], // Etapa 1: Claro del Despertar (z = +202)
      2: [-18.5, 76.5], // Etapa 2: Campamento del Mercader (z = +76.5, >125m away!)
      3: [10.0, 12.0], // Etapa 3: Ruinas del Eco y Puzle de 3 Cristales (z = +12)
      4: [-5.0, -108.0], // Etapa 4: Cañón · Emboscada en 2 Oleadas (z = -108)
      5: [0.0, -184.0], // Etapa 5: Ascenso al Mirador del Rastro de Nadia (z = -184)
    };
    const [sx, sz] = spawnByTramo[targetTramo];
    this.setupAct1Gameplay(sx, sz, true);
  }

  private populateAct1Entities(): void {
    this.act1BrillanosCollected = this.act1Progress.tramo1BrillanosCollected;
    this.act1EnemiesDefeated = this.act1Progress.tramo1EnemiesDefeated;

    // --- ETAPA 1: Despertar y Reconocimiento (z: +212 .. +118) ---
    if (this.act1Progress.tramo === 1) {
      // 10 scattered Brillanos along the sinuous road + western boulder glen + eastern woodland cove
      this.spawnBrillano(-3.4, 195.0, 'cyan');
      this.spawnBrillano(3.8, 189.0, 'gold');
      this.spawnBrillano(-12.5, 178.0, 'gold');
      this.spawnBrillano(-22.5, 171.5, 'cyan'); // Western boulder glen detour
      this.spawnBrillano(-4.2, 165.0, 'gold');
      this.spawnBrillano(8.5, 154.0, 'cyan');
      this.spawnBrillano(18.0, 146.5, 'gold'); // Eastern woodland cove detour
      this.spawnBrillano(1.2, 140.0, 'cyan');
      this.spawnBrillano(-7.5, 130.0, 'gold');
      this.spawnBrillano(-12.0, 122.0, 'cyan');

      // 2 Patrols (6 duendecillos: 3 chasers, 2 ranged, 1 brute) guarding the woodland road toward Gate 1-2
      // Patrol A (Mid-trail & western glen)
      this.spawnGoblin('chaser', -7.2, 174.0, 'tramo1');
      this.spawnGoblin('chaser', 2.4, 168.0, 'tramo1');
      this.spawnGoblin('ranged', -9.8, 161.0, 'tramo1');
      // Patrol B (Camp approach clearing)
      this.spawnGoblin('chaser', 5.2, 139.0, 'tramo1');
      this.spawnGoblin('ranged', -4.2, 131.5, 'tramo1');
      this.spawnGoblin('brute', -11.8, 125.0, 'tramo1');
    }
    this.spawnDestructible('crate', -7.2, 184.0, 3);
    this.spawnDestructible('crate', -21.0, 168.0, 4);
    this.spawnDestructible('crate', 15.5, 143.0, 4);
    this.spawnDestructible('crate', -6.4, 124.0, 3);

    // --- ETAPA 2: Campamento y Mejora (z: +108 .. +38) ---
    this.spawnBrillano(-16.0, 94.0, 'gold');
    this.spawnBrillano(-13.5, 62.0, 'cyan');
    this.spawnBrillano(-10.5, 44.0, 'gold');
    this.spawnDestructible('crate', -15.5, 86.0, 4);
    this.spawnDestructible('crate', -27.5, 66.0, 4);
    this.spawnDestructible('crate', -12.0, 46.5, 4);

    // --- ETAPA 3: Ruinas y Puzle de 3 Cristales (z: +24 .. -76) ---
    this.spawnBrillano(18.0, -2.0, 'cyan'); // atop step_1
    this.spawnBrillano(24.5, -13.0, 'gold'); // atop step_2
    this.spawnBrillano(23.0, -26.5, 'gold'); // atop step_3
    this.spawnBrillano(-9.5, -44.5, 'cyan'); // atop west_ledge

    this.spawnDestructible('urn', 16.5, 6.0, 3);
    this.spawnDestructible('urn', 24.5, -13.0, 4); // atop step_2
    this.spawnDestructible('urn', -3.5, -31.5, 4); // atop west_step
    this.spawnDestructible('urn', 10.0, -58.0, 5); // atop ruin_plinth

    const switchCoords: Array<[number, number]> = [
      [26.0, 8.0], // Crystal 1: Eastern ruin terrace (ground level)
      [23.0, -26.5], // Crystal 2: High stepping platform #3 (climb/mantle or staff shot)
      [-9.5, -44.5], // Crystal 3: Western elevated stone ledge across the courtyard
    ];
    switchCoords.forEach(([sx, sz], idx) => {
      this.spawnCrystalSwitch(sx, sz, idx < this.act1Progress.puzzleSwitchesActivated);
    });

    if (this.act1Progress.tramo <= 3) {
      this.spawnGoblin('chaser', 12.5, -4.0, 'tramo3');
      this.spawnGoblin('ranged', 19.5, -20.0, 'tramo3');
      this.spawnGoblin('chaser', -2.0, -37.0, 'tramo3');
      this.spawnGoblin('brute', 7.0, -53.0, 'tramo3');
    }

    // --- ETAPA 4: Cañón · Emboscada en 2 Oleadas (z: -92 .. -166) ---
    if (
      this.act1Progress.tramo === 4 &&
      !this.act1Progress.ambushDefeated &&
      this.playerPos.z < ACT1_AMBUSH_TRIGGER_Z
    ) {
      if (this.act1Progress.ambushWave1Cleared || this.act1Progress.ambushWave === 2) {
        this.spawnAct1AmbushWave2();
      } else {
        this.spawnAct1AmbushWave1();
      }
    }

    // --- ETAPA 5: Mirador del Rastro de Nadia (z: -178 .. -226) ---
    if (this.act1Progress.tramo === 5 || this.act1Progress.ambushDefeated) {
      if (!this.act1Progress.relicCollected) this.spawnHighlightedRelic();
      if (!this.act1Progress.nadiaClueFound) this.revealNadiaClue(false);
    }

    this.syncAct1ZoneGates(false);
  }

  private revealNadiaClue(announce = true): void {
    if (this.nadiaClueMesh) return;
    this.nadiaClueMesh = createNadiaClueMesh(this.textures);
    const y = surfaceHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba', 999);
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
      this.setSubtitle(
        'NARRADOR',
        'En lo alto del Mirador del Alba resplandece el rastro luminoso de Nadia...',
        'gold',
        4.6
      );
    }
  }

  /** Etapa 4 · Oleada 1/2: 5 duendecillos ágiles (3 perseguidores + 2 hechiceros a distancia) */
  private spawnAct1AmbushWave1(): void {
    if (this.ambushSpawned && this.act1Progress.ambushWave >= 1) return;
    this.ambushSpawned = true;
    this.act1Progress.ambushWave = 1;
    const arenaX = -8.0;
    const arenaZ = -132.0;
    this.spawnGoblin('chaser', arenaX - 6.5, arenaZ + 9.0, 'ambush');
    this.spawnGoblin('chaser', arenaX + 6.5, arenaZ + 9.0, 'ambush');
    this.spawnGoblin('chaser', arenaX, arenaZ + 3.0, 'ambush');
    this.spawnGoblin('ranged', arenaX - 9.5, arenaZ - 4.5, 'ambush');
    this.spawnGoblin('ranged', arenaX + 9.5, arenaZ - 4.5, 'ambush');

    this.audio.playDrevonRoar();
    this.trauma = Math.min(1, this.trauma + 0.38);
    this.spawnParticleBurst(
      _v2.set(arenaX, groundHeightAt(arenaX, arenaZ, 'alba') + 1.4, arenaZ),
      26,
      0xff6b42,
      6.8,
      1.15
    );
    this.setSubtitle(
      'ARANEL',
      '¡Emboscada en el Cañón! Oleada 1/2: ¡Duendecillos ágiles bloquean la subida al Mirador!',
      'crimson',
      4.8
    );
    this.emitHud();
    this.triggerAutoSave();
  }

  /** Etapa 4 · Oleada 2/2: Grupo reforzado + Centinela Korvak (enemigo pesado de 340 PS) */
  private spawnAct1AmbushWave2(): void {
    this.ambushSpawned = true;
    this.act1Progress.ambushWave = 2;
    this.act1Progress.ambushWave1Cleared = true;
    const arenaX = -8.0;
    const arenaZ = -138.0;

    // Breather reward between Wave 1 and Wave 2
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
    this.spawnBrillanoBurst(this.playerPos.x, this.playerPos.z - 2.2, 4);

    this.spawnGoblin('chaser', arenaX - 7.0, arenaZ + 7.5, 'ambush');
    this.spawnGoblin('chaser', arenaX + 7.0, arenaZ + 7.5, 'ambush');
    this.spawnGoblin('ranged', arenaX - 10.5, arenaZ - 3.5, 'ambush');
    this.spawnGoblin('brute', arenaX + 7.5, arenaZ - 1.5, 'ambush');
    // Heavy Sentinel Mini-Boss: Centinela Korvak (340 HP)
    this.spawnGoblin('brute', arenaX, arenaZ - 4.0, 'chief', true);

    this.audio.playDrevonRoar();
    this.trauma = Math.min(1, this.trauma + 0.52);
    this.spawnParticleBurst(
      _v2.set(arenaX, groundHeightAt(arenaX, arenaZ, 'alba') + 1.6, arenaZ),
      32,
      0xff4258,
      7.4,
      1.25
    );
    this.setSubtitle(
      'ARANEL',
      '¡Oleada 2/2! ¡Llega un grupo reforzado liderado por el Centinela Korvak! ¡Usa el báculo y esquiva sus golpes!',
      'crimson',
      5.2
    );
    this.emitHud();
    this.triggerAutoSave();
  }

  private spawnHighlightedRelic(): void {
    if (this.highlightedRelicMesh) return;
    this.highlightedRelicMesh = createHighlightedBrillanoRelic();
    const rx = ACT1_RELIC_POS.x;
    const rz = ACT1_RELIC_POS.z;
    const ry = groundHeightAt(rx, rz, 'alba');
    this.highlightedRelicMesh.position.set(rx, ry, rz);
    this.actorGroup.add(this.highlightedRelicMesh);
    this.spawnParticleBurst(_v2.set(rx, ry + 1.5, rz), 30, 0xffe066, 7.2, 1.2);
  }

  private checkAct1Progression(silent = false): void {
    if (this.worldId !== 'alba' || this.phase !== 'act1_playing') return;
    const res = evaluateAct1Tramo(this.act1Progress);
    if (res.advanced) {
      this.act1Progress.tramo = res.nextTramo;
      this.syncAct1ZoneGates(!silent);
      if (res.nextTramo === 5) {
        if (!this.act1Progress.relicCollected) this.spawnHighlightedRelic();
        if (!this.act1Progress.nadiaClueFound) this.revealNadiaClue(false);
      }
      if (!silent) {
        if (res.nextTramo === 2) {
          this.setSubtitle(
            'ARANEL',
            '¡El sello hacia la Etapa 2 se ha abierto! Seguiré el sendero al norte hasta el Campamento del Mercader.',
            'crimson',
            4.8
          );
        } else if (res.nextTramo === 3) {
          this.setSubtitle(
            'BRAM',
            '¡Excelente elección, Aranel! El paso hacia la Etapa 3 (Ruinas del Eco) ya está abierto. Activa allí los 3 Cristales.',
            'emerald',
            5.0
          );
        } else if (res.nextTramo === 4) {
          this.spawnBrillanoBurst(this.playerPos.x, this.playerPos.z - 2.0, 5);
          this.setSubtitle(
            'NARRADOR',
            'Los 3 Cristales del Eco resuenan al unísono... ¡El sello del Cañón (Etapa 4) se ha abierto!',
            'cyan',
            5.0
          );
        } else if (res.nextTramo === 5) {
          this.setSubtitle(
            'ARANEL',
            '¡Las 2 oleadas y el Centinela Korvak han caído! El sello carmesí del Mirador (Etapa 5) se abre ante mí.',
            'gold',
            5.2
          );
        }
      }
      this.triggerAutoSave();
      this.emitHud();
    }

    if (res.hour1Complete) {
      this.phase = 'act1_complete';
      document.body.dataset.state = 'gameover';
      document.exitPointerLock?.();
      this.audio.playBrillanoCollect();
      this.setSubtitle(
        'ARANEL',
        '¡He hallado el rastro de Nadia en el Mirador del Alba! Mi progreso está guardado: el camino a las Mazmorras de Piedra Viva espera.',
        'gold',
        5.4
      );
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
    this.playerPos.set(spawnX, surfaceHeightAt(spawnX, spawnZ, 'alba', 999), spawnZ);
    this.playerYaw = Math.PI;
    this.prevPlayerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.26;
    this.aranel.bodyGroup.rotation.set(0, 0, 0);
    this.aranel.bodyGroup.position.set(0, 0, 0);
    this.announcedZones.clear();
    this.announcedZones.add(getAct1ZoneAtZ(spawnZ));

    if (this.albaBackdropGroup) {
      this.albaBackdropGroup.position.set(
        this.playerPos.x * 0.72,
        getAlbaBaseElevation(this.playerPos.z) * 0.45,
        this.playerPos.z * 0.72
      );
    }

    if (this.brillanos.length === 0 && this.goblins.length === 0 && this.crystalSwitches.length === 0) {
      this.populateAct1Entities();
    } else {
      this.syncAct1ZoneGates(false);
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

    if (fromLoadOrDirect || this.act1Progress.tramo === 1) {
      if (this.act1Progress.tramo === 1) {
        this.setSubtitle(
          'ARANEL',
          'Nadia... Drevon se la llevó hacia el norte. Recorreré el Claro del Despertar, venceré a las patrullas y reuniré los Brillanos caídos.',
          'crimson',
          4.8
        );
      } else if (this.act1Progress.tramo === 2) {
        this.setSubtitle(
          'BRAM',
          '¡Bienvenido a la Etapa 2: Campamento del Mercader! Habla conmigo para invertir tus Brillanos en mejoras y abrir el paso a las Ruinas.',
          'emerald',
          4.8
        );
      } else if (this.act1Progress.tramo === 3) {
        this.setSubtitle(
          'ARANEL',
          'Etapa 3: Ruinas del Eco. Debo escalar las plataformas y activar los 3 Cristales del Eco repartidos por la zona.',
          'crimson',
          4.8
        );
      } else if (this.act1Progress.tramo === 5) {
        this.setSubtitle(
          'ARANEL',
          'Etapa 5: El Mirador del Alba está frente a mí. Subiré hasta la cima para inspeccionar el rastro luminoso de Nadia.',
          'gold',
          4.8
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
    if (this.interactPrompt.id === 'camp_merchant') {
      this.act1Progress.campVisited = true;
      this.audio.playUiConfirm();
      this.setSubtitle(
        'BRAM',
        '¡Bienvenido al Campamento del Alba! Vi a Drevon volar al norte con Nadia. Gasta tus Brillanos aquí para prepararte.',
        'emerald',
        4.6
      );
      this.triggerAutoSave();
      this.onRequestOpenShop?.();
    } else if (this.interactPrompt.id === 'nadia_clue') {
      this.inspectNadiaClue();
    }
  }

  private inspectNadiaClue(): void {
    if (this.act1Progress.nadiaClueFound) return;
    if (this.act1Progress.tramo < 5 || !this.act1Progress.ambushDefeated) return;
    this.act1Progress.nadiaClueFound = true;
    if (this.nadiaClueMesh) {
      this.actorGroup.remove(this.nadiaClueMesh);
      this.nadiaClueMesh = null;
    }
    this.audio.playBrillanoCollect();
    this.spawnParticleBurst(
      _v2.set(
        ACT1_NADIA_CLUE_POS.x,
        surfaceHeightAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z, 'alba', 999) + 1.0,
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

    if (this.worldId === 'alba' && this.phase === 'act1_playing' && this.act1Progress.tramo >= 2) {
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
    const tramoMeta = ACT1_TRAMO_META[this.act1Progress.tramo];
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      phase: isAct1 ? 'act1_playing' : 'prologue_battle',
      worldId: isAct1 ? 'alba' : 'sanctuary',
      actNumber: isAct1 ? 1 : 0,
      actTitle: isAct1
        ? `Acto I · Etapa ${this.act1Progress.tramo}/${ACT1_TOTAL_STAGES} (${tramoMeta.shortTitle})`
        : `Prólogo · Fase ${this.drevonPhase}/4`,
      brillanos: this.brillanosCount,
      elixirs: this.elixirsCount,
      playerHp: Math.max(20, Math.round(this.playerHp)),
      playerMaxHp: this.playerMaxHp,
      defeatedEnemies: this.defeatedEnemies,
      playerPos: { x: Number(this.playerPos.x.toFixed(2)), z: Number(this.playerPos.z.toFixed(2)) },
      upgrades: { ...this.upgrades },
      drevonPhase: this.drevonPhase,
      act1Progress: { ...this.act1Progress },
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
      if (g.pos.distanceTo(this.playerPos) <= 4.4) {
        this.damageGoblin(g, dmg, true);
      }
    }
    if (this.phase === 'act1_playing') {
      for (const d of this.destructibles) {
        if (!d.destroyed && Math.hypot(d.pos.x - this.playerPos.x, d.pos.z - this.playerPos.z) <= 4.4) {
          this.hitDestructible(d);
        }
      }
      for (const sw of this.crystalSwitches) {
        if (!sw.activated && Math.hypot(sw.pos.x - this.playerPos.x, sw.pos.z - this.playerPos.z) <= 4.6) {
          this.activateCrystalSwitch(sw);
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

  private activateCrystalSwitch(sw: CrystalSwitchEntity): void {
    if (sw.activated) return;
    // Hard progression guard: Echo Crystals cannot be activated prematurely before Etapa 3
    if (this.act1Progress.tramo < 3) {
      this.setSubtitle(
        'NARRADOR',
        'Debes completar la Etapa 2 en el Campamento antes de activar los Cristales del Eco.',
        'gold',
        3.2
      );
      return;
    }
    sw.activated = true;
    const mat = sw.ref.crystalMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0x62f2ff);
    mat.emissive.setHex(0x28c8e8);
    mat.emissiveIntensity = 1.15;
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
    this.act1Progress.puzzleSwitchesActivated = Math.max(
      this.act1Progress.puzzleSwitchesActivated,
      activatedCount
    );

    if (this.act1Progress.puzzleSwitchesActivated >= ACT1_PUZZLE_SWITCHES_TOTAL) {
      this.checkAct1Progression(false);
    } else {
      const remaining = ACT1_PUZZLE_SWITCHES_TOTAL - this.act1Progress.puzzleSwitchesActivated;
      this.setSubtitle(
        'ARANEL',
        `¡Cristal del Eco activado (${this.act1Progress.puzzleSwitchesActivated}/${ACT1_PUZZLE_SWITCHES_TOTAL})! Faltan ${remaining} para abrir el sello del Cañón.`,
        'cyan',
        3.6
      );
    }

    this.emitHud();
    this.triggerAutoSave();
  }

  private damageGoblin(g: GoblinEntity, damage: number, heavy: boolean): void {
    if (g.state === 'ko') return;
    g.hp -= damage;
    g.hitFlash = 0.08;
    const pushDir = _v1.copy(g.pos).sub(this.playerPos);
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
      this.defeatedEnemies++;
      // Every defeated enemy drops Brillano coins scaled by archetype (or huge burst for Centinela Korvak!)
      const dropCount = g.isBoss ? 14 : getEnemyBrillanoDropCount(g.variant);
      this.spawnBrillanoBurst(g.pos.x, g.pos.z, dropCount);

      if (this.phase === 'act1_playing') {
        this.act1EnemiesDefeated++;
        if (g.tag === 'tramo1') {
          this.act1Progress.tramo1EnemiesDefeated++;
          this.checkAct1Progression(false);
        } else if (g.tag === 'ambush' || g.tag === 'chief') {
          const ambushLeft = this.goblins.filter(
            (other) => other.state !== 'ko' && (other.tag === 'ambush' || other.tag === 'chief')
          ).length;
          if (ambushLeft === 0) {
            if (this.act1Progress.ambushWave === 1 && !this.act1Progress.ambushWave1Cleared) {
              // Wave 1 cleared -> trigger Wave 2 reinforced group + Centinela Korvak!
              this.spawnAct1AmbushWave2();
            } else if (!this.act1Progress.ambushDefeated) {
              // Wave 2 cleared -> unlock crimson Gate 4-5 & advance to Etapa 5 (Mirador del Rastro de Nadia)!
              this.act1Progress.ambushWave1Cleared = true;
              this.act1Progress.ambushDefeated = true;
              this.checkAct1Progression(false);
            }
          }
        }
      } else if (this.phase === 'prologue_battle' && this.drevonShieldActive) {
        // Check if this was the final enemy in the current wave -> SHATTER DREVON'S ARCANE SHIELD!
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

  /** Animates Act I landmarks (Bram's camp, 3 Crystal Switches, 4 Barrier Gates, Nadia's clue, Reliquia del Alba) & prompts */
  private updateAct1World(dt: number, time: number): void {
    // 0. Keep distant alpine horizon & sky dome smoothly centered around the player along the ~440m ascending valley
    if (this.albaBackdropGroup) {
      this.albaBackdropGroup.position.set(
        this.playerPos.x * 0.72,
        getAlbaBaseElevation(this.playerPos.z) * 0.45,
        this.playerPos.z * 0.72
      );
    }

    // Animate locked zone gate seal crystals
    for (const gate of this.zoneGates) {
      if (gate.ref.barrierWall.visible) {
        gate.ref.sealCrystal.rotation.y += dt * 2.2;
        gate.ref.sealCrystal.position.y = 2.35 + Math.sin(time * 3.0) * 0.12;
      }
    }

    // Announce entering each physical stage once when crossing its threshold
    const currentZone = getAct1ZoneAtZ(this.playerPos.z);
    if (!this.announcedZones.has(currentZone)) {
      this.announcedZones.add(currentZone);
      if (currentZone === 2) {
        this.setSubtitle(
          'BRAM',
          '¡Has llegado a la Etapa 2: Campamento del Mercader! Acércate a mi puesto para invertir tus Brillanos.',
          'emerald',
          4.6
        );
      } else if (currentZone === 3) {
        this.setSubtitle(
          'ARANEL',
          'Etapa 3: Ruinas del Eco. Debo escalar las plataformas y activar los 3 Cristales del Eco.',
          'cyan',
          4.6
        );
      } else if (currentZone === 4) {
        this.setSubtitle(
          'ARANEL',
          'Etapa 4: El Cañón del Alba. Algo acecha entre las rocas... ¡debo estar preparado para combatir!',
          'crimson',
          4.6
        );
      } else if (currentZone === 5) {
        this.setSubtitle(
          'ARANEL',
          'Etapa 5: Ascenso al Mirador del Alba. ¡Arriba resplandece el rastro de Nadia ante el Arco del Norte!',
          'gold',
          4.8
        );
      }
    }

    // 1. Animate Bram's Campamento campfire & floating beacon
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

    // 2. Animate Crystal Switch Pillars
    for (const sw of this.crystalSwitches) {
      sw.ref.crystalMesh.rotation.y += dt * (sw.activated ? 2.6 : 1.1);
      sw.ref.crystalMesh.position.y = 1.9 + Math.sin(time * 2.8 + sw.id) * 0.08;
      sw.ref.ringMesh.rotation.z += dt * (sw.activated ? 2.2 : 0.6);
    }

    // 3. Animate Nadia's glowing cloak clue beam
    if (this.nadiaClueMesh) {
      const beam = this.nadiaClueMesh.getObjectByName('clueBeam');
      if (beam) {
        beam.rotation.y += dt * 1.4;
        const pulse = 0.85 + Math.sin(time * 4.2) * 0.18;
        beam.scale.set(pulse, 1, pulse);
      }
    }

    // 4. Animate & collect Highlighted Brillano Relic (Reliquia del Alba)
    if (this.highlightedRelicMesh) {
      const halo = this.highlightedRelicMesh.getObjectByName('relicOuterRing');
      if (halo) {
        halo.rotation.y += dt * 1.9;
        halo.rotation.z -= dt * 1.4;
      }
      const distToRelic = Math.hypot(
        this.playerPos.x - this.highlightedRelicMesh.position.x,
        this.playerPos.z - this.highlightedRelicMesh.position.z
      );
      if (distToRelic < 2.5 && !this.act1Progress.relicCollected) {
        this.actorGroup.remove(this.highlightedRelicMesh);
        this.highlightedRelicMesh = null;
        this.brillanosCount += 15;
        this.act1Progress.relicCollected = true;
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

    // 5. Contextual proximity prompt (Bram's Camp Shop or Nadia's Clue)
    let nextPrompt: InteractPromptState | null = null;
    const distToCamp = Math.hypot(
      this.playerPos.x - ACT1_CAMP_POS.x,
      this.playerPos.z - ACT1_CAMP_POS.z
    );
    if (distToCamp <= 6.2) {
      nextPrompt = {
        id: 'camp_merchant',
        label: 'Hablar con Bram · Tienda de Brillanos',
        hintDesktop: 'Pulsa F',
        hintTouch: 'Tocar',
      };
      if (!this.act1Progress.campVisited) {
        this.act1Progress.campVisited = true;
        this.setSubtitle(
          'BRAM',
          '¡Hola, Aranel! Qué alivio verte en pie. Acércate a mi puesto para invertir tus Brillanos en mejoras antes de cruzar a las Ruinas.',
          'emerald',
          4.8
        );
        this.triggerAutoSave();
      }
    } else if (this.nadiaClueMesh && !this.act1Progress.nadiaClueFound) {
      const distToClue = Math.hypot(
        this.playerPos.x - ACT1_NADIA_CLUE_POS.x,
        this.playerPos.z - ACT1_NADIA_CLUE_POS.z
      );
      if (distToClue <= 1.75) {
        this.inspectNadiaClue();
      } else if (distToClue <= 4.4) {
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

    // 6. Trigger Etapa 4 Canyon 2-Wave Ambush once player crosses z < ACT1_AMBUSH_TRIGGER_Z
    if (
      this.act1Progress.tramo === 4 &&
      !this.ambushSpawned &&
      this.act1Progress.ambushWave === 0 &&
      !this.act1Progress.ambushDefeated &&
      this.playerPos.z < ACT1_AMBUSH_TRIGGER_Z
    ) {
      this.spawnAct1AmbushWave1();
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
    const col = resolveSolidCollisionsXZ(
      preColX,
      preColZ,
      this.playerPos.y,
      0.55,
      circles,
      boxes,
      this.worldId,
      PLAYABLE_RADIUS_SANCTUARY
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

    const groundY = surfaceHeightAt(this.playerPos.x, this.playerPos.z, this.worldId, this.playerPos.y);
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

    // Expose lightweight read-only state for automated verification of stages, elevation & solid collisions
    (window as unknown as Record<string, unknown>).__ARANEL_STATE__ = {
      phase: this.phase,
      worldId: this.worldId,
      x: Number(this.playerPos.x.toFixed(2)),
      y: Number(this.playerPos.y.toFixed(2)),
      z: Number(this.playerPos.z.toFixed(2)),
      zone: this.worldId === 'alba' ? getAct1ZoneAtZ(this.playerPos.z) : 0,
      tramo: this.act1Progress.tramo,
      ambushWave: this.act1Progress.ambushWave,
      aliveGoblins: this.getAliveGoblinCount(),
      collided: this.lastPlayerCollided,
      brillanos: this.brillanosCount,
      hp: Math.round(this.playerHp),
      lockedGates: this.zoneGates.filter((g) => g.box.active !== false).map((g) => g.id),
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
          this.damageGoblin(g, dmg, heavy);
        }
      }
    }

    if (this.phase === 'act1_playing') {
      for (const d of this.destructibles) {
        if (d.destroyed) continue;
        const dist = Math.hypot(d.pos.x - this.playerPos.x, d.pos.z - this.playerPos.z);
        if (dist <= 3.1) {
          this.hitDestructible(d);
        }
      }
      for (const sw of this.crystalSwitches) {
        if (sw.activated) continue;
        const dist = Math.hypot(sw.pos.x - this.playerPos.x, sw.pos.z - this.playerPos.z);
        if (dist <= 3.3 && Math.abs(sw.pos.y - this.playerPos.y) <= 2.4) {
          this.activateCrystalSwitch(sw);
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
    const nadiaCol = resolveSolidCollisionsXZ(
      this.nadiaPos.x,
      this.nadiaPos.z,
      this.nadiaPos.y,
      0.52,
      nadiaCircles,
      nadiaBoxes,
      this.worldId,
      PLAYABLE_RADIUS_SANCTUARY
    );
    this.nadiaPos.x = nadiaCol.x;
    this.nadiaPos.z = nadiaCol.z;
    this.nadiaPos.y = surfaceHeightAt(this.nadiaPos.x, this.nadiaPos.z, this.worldId, this.nadiaPos.y + 0.4);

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

      // Stage leashing in Act I's ~440m corridor so distant stages' patrols wait inside their own area!
      const aggroRange =
        this.phase === 'prologue_battle'
          ? 999
          : g.tag === 'ambush' || g.tag === 'chief'
          ? 54
          : 28;

      const ringMat = g.rig.telegraphRing.material as THREE.MeshBasicMaterial;
      if (dist > aggroRange) {
        ringMat.opacity = 0;
        g.vel.multiplyScalar(0.82);
        g.rig.root.position.copy(g.pos);
        continue;
      }

      g.yaw = Math.atan2(dx, dz);
      g.rig.root.rotation.y = g.yaw;
      g.stateTimer -= dt;

      // Distinct policies per archetype:
      if (g.state === 'approach' || g.state === 'idle') {
        ringMat.opacity = 0;
        const desiredRange = g.variant === 'ranged' ? 9.5 : g.variant === 'brute' ? 2.3 : 1.9;
        const moveSpd = g.variant === 'chaser' ? 5.2 : g.variant === 'ranged' ? 3.8 : 3.2;

        if (g.variant === 'ranged' && dist < 6.2) {
          g.vel.x = THREE.MathUtils.lerp(g.vel.x, -(dx / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
          g.vel.z = THREE.MathUtils.lerp(g.vel.z, -(dz / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
        } else if (dist > desiredRange) {
          g.vel.x = THREE.MathUtils.lerp(g.vel.x, (dx / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
          g.vel.z = THREE.MathUtils.lerp(g.vel.z, (dz / Math.max(0.1, dist)) * moveSpd, 1 - Math.exp(-6 * dt));
        } else {
          g.vel.x *= 0.85;
          g.vel.z *= 0.85;
          if (g.stateTimer <= 0 && activeAttackers < 2) {
            activeAttackers++;
            g.state = 'windup';
            g.stateTimer = g.variant === 'brute' ? 0.62 : 0.45;
          }
        }
      } else if (g.state === 'windup') {
        g.vel.multiplyScalar(0.84);
        ringMat.opacity = 0.55 + Math.sin(time * 24) * 0.25;
        g.rig.rightArm.rotation.x = -1.6;
        if (g.stateTimer <= 0) {
          g.state = 'attack';
          g.stateTimer = 0.25;
          ringMat.opacity = 0;

          if (g.variant === 'ranged') {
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
            g.vel.x = (dx / Math.max(0.1, dist)) * 6.5;
            g.vel.z = (dz / Math.max(0.1, dist)) * 6.5;
            if (dist <= (g.isBoss ? 3.2 : g.variant === 'brute' ? 2.9 : 2.35)) {
              const meleeDmg = g.isBoss ? 22 : g.variant === 'brute' ? 17 : 11;
              this.damagePlayer(meleeDmg);
            }
          }
        }
      } else if (g.state === 'attack') {
        g.rig.rightArm.rotation.x = 0.7;
        if (g.stateTimer <= 0) {
          g.state = 'recover';
          g.stateTimer = 0.95;
        }
      } else if (g.state === 'recover') {
        g.vel.multiplyScalar(0.86);
        g.rig.rightArm.rotation.x = THREE.MathUtils.lerp(g.rig.rightArm.rotation.x, 0, 1 - Math.exp(-8 * dt));
        if (g.stateTimer <= 0) {
          g.state = 'approach';
          g.stateTimer = 0.65;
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
        const minSep = g.isBoss || other.isBoss ? 1.5 : 1.12;
        if (sDistSq < minSep * minSep && sDistSq > 0.0001) {
          const sDist = Math.sqrt(sDistSq);
          const push = (minSep - sDist) * 0.5 / sDist;
          g.pos.x += sdx * push;
          g.pos.z += sdz * push;
        }
      }

      // Mandatory SOLID obstacle collisions (trees, boulders, walls, locked gates, cliffs) for every enemy!
      const gRadius = g.isBoss ? 0.95 : 0.56;
      const gCol = resolveSolidCollisionsXZ(
        g.pos.x,
        g.pos.z,
        g.pos.y,
        gRadius,
        circles,
        boxes,
        this.worldId,
        PLAYABLE_RADIUS_SANCTUARY
      );
      g.pos.x = gCol.x;
      g.pos.z = gCol.z;
      g.pos.y = surfaceHeightAt(g.pos.x, g.pos.z, this.worldId, g.pos.y + 0.4);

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
            this.damageGoblin(g, p.damage, false);
            hit = true;
            break;
          }
        }
        if (!hit && this.phase === 'act1_playing') {
          for (const d of this.destructibles) {
            if (!d.destroyed && Math.hypot(d.pos.x - p.pos.x, d.pos.z - p.pos.z) < 1.35) {
              this.hitDestructible(d);
              hit = true;
              break;
            }
          }
          if (!hit) {
            for (const sw of this.crystalSwitches) {
              if (!sw.activated && Math.hypot(sw.pos.x - p.pos.x, sw.pos.z - p.pos.z) < 1.5) {
                this.activateCrystalSwitch(sw);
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
          PLAYABLE_RADIUS_SANCTUARY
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
        // Smooth magnetic pull on nearby Brillano coins!
        if (dist < 4.2 && dist > 0.2) {
          const pull = (1 - dist / 4.2) * 11.5 * dt;
          b.pos.x += (dx / dist) * pull;
          b.pos.z += (dz / dist) * pull;
          b.pos.y = surfaceHeightAt(b.pos.x, b.pos.z, this.worldId, b.pos.y + 0.6);
          b.mesh.position.copy(b.pos);
        }
        if (dist < 1.65) {
          b.collected = true;
          this.actorGroup.remove(b.mesh);
          this.brillanos.splice(i, 1);
          this.brillanosCount++;
          if (this.phase === 'act1_playing') {
            this.act1BrillanosCollected++;
            if (this.act1Progress.tramo === 1) {
              this.act1Progress.tramo1BrillanosCollected++;
            }
            this.checkAct1Progression(false);
          }
          // Subtle vitality spark on coin pickup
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

  private emitHud(): void {
    let objectiveTitle = '';
    let objectiveDetail = '';
    const waveLeft = this.getAliveGoblinCount();
    const tramoMeta = ACT1_TRAMO_META[this.act1Progress.tramo];

    // Check if Caudillo Korvak (Tramo 4 mini-boss) is active
    const chiefGoblin =
      this.phase === 'act1_playing'
        ? this.goblins.find((g) => g.isBoss && g.state !== 'ko') ?? null
        : null;
    const ambushRemaining =
      this.phase === 'act1_playing'
        ? this.goblins.filter((g) => g.state !== 'ko' && (g.tag === 'ambush' || g.tag === 'chief')).length
        : 0;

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
      objectiveTitle = 'Etapa 1/5 · Despertar y Reconocimiento';
      objectiveDetail = 'Despiertas en el Claro del Alba...';
    } else if (this.phase === 'act1_playing' || this.phase === 'act1_complete') {
      objectiveTitle = tramoMeta.objectiveTitle;
      if (this.act1Progress.tramo === 1) {
        const eDone = Math.min(ACT1_TRAMO1_ENEMIES_TARGET, this.act1Progress.tramo1EnemiesDefeated);
        const bDone = Math.min(ACT1_TRAMO1_BRILLANOS_TARGET, this.act1Progress.tramo1BrillanosCollected);
        objectiveDetail = `Despeja patrullas (${eDone}/${ACT1_TRAMO1_ENEMIES_TARGET}) y reúne Brillanos (${bDone}/${ACT1_TRAMO1_BRILLANOS_TARGET}) para abrir el paso`;
      } else if (this.act1Progress.tramo === 2) {
        objectiveDetail = 'Llega al Campamento, habla con Bram y adquiere al menos 1 mejora o suministro';
      } else if (this.act1Progress.tramo === 3) {
        objectiveDetail = `Explora las Ruinas y activa los 3 Cristales del Eco (${this.act1Progress.puzzleSwitchesActivated}/${ACT1_PUZZLE_SWITCHES_TOTAL}) para abrir el Cañón`;
      } else if (this.act1Progress.tramo === 4) {
        if (!this.ambushSpawned) {
          objectiveDetail = 'Cruza el sello abierto hacia el Cañón del Alba (Etapa 4)';
        } else if (this.act1Progress.ambushWave === 1 && !this.act1Progress.ambushWave1Cleared) {
          objectiveDetail = `Emboscada · Oleada 1/2: derrota a los duendecillos ágiles (${ambushRemaining} restantes)`;
        } else {
          objectiveDetail = `Emboscada · Oleada 2/2: derrota al grupo reforzado y al Centinela Korvak (${ambushRemaining} restantes)`;
        }
      } else if (!this.act1Progress.nadiaClueFound) {
        const relicDone = this.act1Progress.relicCollected ? '✓' : 'opcional';
        objectiveDetail = `Sube al Mirador del Alba e inspecciona el rastro de Nadia (Reliquia: ${relicDone})`;
      } else {
        objectiveDetail = '¡Hora 1 completada! Progreso guardado rumbo a las Mazmorras de Piedra Viva';
      }
    }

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
      act1Tramo: this.act1Progress.tramo,
      act1TramoLabel: `Etapa ${this.act1Progress.tramo}/${ACT1_TOTAL_STAGES} · ${tramoMeta.timeBracket}`,
      act1Progress: { ...this.act1Progress },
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
