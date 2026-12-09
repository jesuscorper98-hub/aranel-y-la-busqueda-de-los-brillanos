import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACT1_BRIDGE_LEVER_POS,
  ACT1_CAMP_POS,
  ACT1_EAST_KEY_CHEST_POS,
  ACT1_EXPLORER_POS,
  ACT1_NADIA_CLUE_POS,
  ACT1_NORTH_BRIDGE_POS,
  ACT1_NORTH_DOOR_POS,
  ACT1_NORTH_PLATES,
  ACT1_PLATFORMS,
  ACT1_RUNIC_KEYS_TOTAL,
  ACT1_SOUTH_RELICS,
  ACT1_SOUTH_RELICS_TOTAL,
  ACT1_WEST_KEY_CHEST_POS,
  ACT1_WEST_TORCHES,
  ACT1_WEST_TORCH_DURATION,
  ACT1_ZONE1_SPAWN,
  ALBA_WALKABLE_ZONES,
  CAMPAIGN_ACTS,
  DEFAULT_ACT1_PROGRESS,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  DREVON_TOTAL_PHASES,
  PROLOGUE_BOSS_WAVES,
  advanceWestTorchPuzzle,
  canOpenNorthSealedDoor,
  checkPlatformEdgeMantle,
  clampBrightness,
  clampToAlbaWalkableRegion,
  computeAttackDamage,
  computeChromaKeyPixel,
  computeExposureFromBrightness,
  computeJoystickVector,
  computeMovementSpeed,
  computeStaminaRegenRate,
  createInitialNewGameSave,
  detectDeviceProfile,
  evaluateAct1RegionProgress,
  evaluatePressurePlates,
  getAct1SectorAt,
  getAlbaBaseElevation,
  getEnemyBrillanoDropCount,
  getRunicKeyCount,
  getShopItemCurrentCost,
  getTacticalEnemyBrillanoDrop,
  getTacticalEnemyDamage,
  getTacticalEnemyMaxHp,
  groundHeightAt,
  isAttackBlockedByShield,
  isLandscapeOrientation,
  isNorthSanctuaryTrialComplete,
  parseSaveData,
  projectToCircularMinimap,
  resolveAdaptiveQualityProfile,
  resolveBrillanoPurchase,
  resolveDrevonPhaseDamage,
  resolveSolidCollisionsXZ,
  resolveTouchJoystickZone,
  serializeSaveData,
  shouldShowTouchControls,
  shouldTriggerPrologueTwist,
  surfaceHeightAt,
} from './rules';

test('orientation detection requires landscape width >= height', () => {
  assert.equal(isLandscapeOrientation(1440, 900), true);
  assert.equal(isLandscapeOrientation(844, 390), true);
  assert.equal(isLandscapeOrientation(390, 844), false);
  assert.equal(isLandscapeOrientation(768, 1024), false);
});

test('device classifier distinguishes desktop, tablet, and mobile accurately', () => {
  assert.equal(detectDeviceProfile(1440, 900, 0, false), 'desktop');
  assert.equal(detectDeviceProfile(844, 390, 5, true), 'mobile');
  assert.equal(detectDeviceProfile(1180, 820, 5, true), 'tablet');
  assert.equal(shouldShowTouchControls('desktop', null), false);
  assert.equal(shouldShowTouchControls('mobile', null), true);
  assert.equal(shouldShowTouchControls('tablet', null), true);
  assert.equal(shouldShowTouchControls('desktop', true), true);
  assert.equal(shouldShowTouchControls('mobile', false), false);
});

test('brightness clamps safely and maps monotonically to ACES tone-mapping exposure', () => {
  assert.equal(clampBrightness(0.1), 0.6);
  assert.equal(clampBrightness(3.5), 1.8);
  const low = computeExposureFromBrightness(0.6);
  const mid = computeExposureFromBrightness(1.2);
  const high = computeExposureFromBrightness(1.8);
  assert.ok(low < mid && mid < high);
});

test('5-sector open Zelda region classifies sectors, elevations, chasm drop, bridges, and climbable quarry platforms', () => {
  assert.ok(ALBA_WALKABLE_ZONES.length >= 10);
  assert.equal(ACT1_PLATFORMS.length, 6);

  // Sector classification across all 5 distinct wings
  assert.equal(getAct1SectorAt(ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z), 'central');
  assert.equal(getAct1SectorAt(ACT1_CAMP_POS.x, ACT1_CAMP_POS.z), 'central');
  assert.equal(getAct1SectorAt(ACT1_EXPLORER_POS.x, ACT1_EXPLORER_POS.z), 'central');
  assert.equal(getAct1SectorAt(ACT1_WEST_KEY_CHEST_POS.x, ACT1_WEST_KEY_CHEST_POS.z), 'oeste');
  assert.equal(getAct1SectorAt(ACT1_EAST_KEY_CHEST_POS.x, ACT1_EAST_KEY_CHEST_POS.z), 'este');
  assert.equal(getAct1SectorAt(ACT1_SOUTH_RELICS[0].x, ACT1_SOUTH_RELICS[0].z), 'sur');
  assert.equal(getAct1SectorAt(ACT1_NORTH_DOOR_POS.x, ACT1_NORTH_DOOR_POS.z), 'norte');
  assert.equal(getAct1SectorAt(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z), 'norte');

  // Verify broad ~300m x 292m Zelda exploration distances between wings
  const westDist = Math.hypot(ACT1_WEST_KEY_CHEST_POS.x - ACT1_ZONE1_SPAWN.x, ACT1_WEST_KEY_CHEST_POS.z - ACT1_ZONE1_SPAWN.z);
  const eastDist = Math.hypot(ACT1_EAST_KEY_CHEST_POS.x - ACT1_ZONE1_SPAWN.x, ACT1_EAST_KEY_CHEST_POS.z - ACT1_ZONE1_SPAWN.z);
  const northDist = Math.hypot(ACT1_NADIA_CLUE_POS.x - ACT1_ZONE1_SPAWN.x, ACT1_NADIA_CLUE_POS.z - ACT1_ZONE1_SPAWN.z);
  const southDist = Math.hypot(ACT1_SOUTH_RELICS[2].x - ACT1_ZONE1_SPAWN.x, ACT1_SOUTH_RELICS[2].z - ACT1_ZONE1_SPAWN.z);
  assert.ok(westDist > 120, `West wing distance should exceed 120m (got ${westDist})`);
  assert.ok(eastDist > 120, `East wing distance should exceed 120m (got ${eastDist})`);
  assert.ok(northDist > 140, `North Mirador distance should exceed 140m (got ${northDist})`);
  assert.ok(southDist > 90, `South Ruins distance should exceed 90m (got ${southDist})`);

  // Elevation profile: South Ruins sunken, Mirador high above Central Hub
  const centralElev = getAlbaBaseElevation(ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z);
  const southElev = getAlbaBaseElevation(ACT1_SOUTH_RELICS[2].x, ACT1_SOUTH_RELICS[2].z);
  const miradorElev = getAlbaBaseElevation(ACT1_NADIA_CLUE_POS.x, ACT1_NADIA_CLUE_POS.z);
  assert.ok(southElev < centralElev - 1.0, 'South Ruins should be sunken below Central Hub');
  assert.ok(miradorElev > centralElev + 8.5, 'North Mirador should tower well above Central Hub');

  // Northern Chasm drops sharply until drawbridge is lowered; lowered drawbridge provides flat walkable deck!
  const chasmGround = groundHeightAt(ACT1_NORTH_BRIDGE_POS.x, ACT1_NORTH_BRIDGE_POS.z, 'alba');
  assert.ok(chasmGround < -3.0, 'Northern chasm terrain should carve deep gorge');
  const bridgeDeckY = surfaceHeightAt(ACT1_NORTH_BRIDGE_POS.x, ACT1_NORTH_BRIDGE_POS.z, 'alba', 2.0, {
    bridgeLowered: true,
    eastWalkwayLowered: false,
  });
  assert.ok(bridgeDeckY > chasmGround + 3.0, 'Lowered drawbridge must support walking across the chasm');

  // Quarry climbable stone platform & edge mantle
  const step1 = ACT1_PLATFORMS[0];
  const gY = groundHeightAt(step1.x, step1.z, 'alba');
  const platY = surfaceHeightAt(step1.x, step1.z, 'alba', gY + step1.topY + 0.5);
  assert.ok(platY > gY + 1.0);
  const mantleY = checkPlatformEdgeMantle(
    step1.x - step1.width * 0.5 - 0.35,
    step1.z,
    gY + step1.topY - 0.4,
    2.0,
    'alba'
  );
  assert.ok(mantleY !== null && mantleY > gY + 1.0);
});

test('solid XZ collisions block trees/doors and prevent crossing raised bridges until unlocked', () => {
  const treeCircle = [{ id: 'tree_1', x: -70, z: 0, radius: 1.0 }];
  const lockedDoor = [
    {
      id: 'north_door',
      minX: ACT1_NORTH_DOOR_POS.x - 10,
      maxX: ACT1_NORTH_DOOR_POS.x + 10,
      minZ: ACT1_NORTH_DOOR_POS.z - 1.2,
      maxZ: ACT1_NORTH_DOOR_POS.z + 1.2,
      active: true,
    },
  ];

  // Tree trunk blocks solid overlap & slides actor outside combined radius
  const hitTree = resolveSolidCollisionsXZ(-69.7, 0.2, 0, 0.55, treeCircle, [], 'alba', 29, {
    bridgeLowered: false,
    eastWalkwayLowered: false,
  });
  assert.equal(hitTree.collided, true);
  assert.ok(Math.hypot(hitTree.x - -70, hitTree.z - 0) >= 1.54);

  // Airborne jump cannot bypass full-height Sealed Runic Door
  const hitDoorAir = resolveSolidCollisionsXZ(
    ACT1_NORTH_DOOR_POS.x,
    ACT1_NORTH_DOOR_POS.z + 1.1,
    6.0,
    0.55,
    [],
    lockedDoor,
    'alba',
    29,
    { bridgeLowered: true, eastWalkwayLowered: false }
  );
  assert.equal(hitDoorAir.collided, true);
  assert.ok(hitDoorAir.z >= ACT1_NORTH_DOOR_POS.z + 1.74);

  // Raised Northern Drawbridge clamps player before the chasm; once lowered, crossing is unobstructed!
  const blockedBridge = clampToAlbaWalkableRegion(0, -44, 0.55, {
    bridgeLowered: false,
    eastWalkwayLowered: false,
  });
  assert.equal(blockedBridge.clamped, true);
  assert.ok(blockedBridge.z >= -36.0 || blockedBridge.z <= -54.0);

  const openBridge = clampToAlbaWalkableRegion(0, -44, 0.55, {
    bridgeLowered: true,
    eastWalkwayLowered: false,
  });
  assert.equal(openBridge.clamped, false);
  assert.equal(openBridge.z, -44);

  // Raised East Quarry Walkway blocks crossing to Key Island; lowering it allows crossing!
  const blockedWalkway = clampToAlbaWalkableRegion(124, -18, 0.55, {
    bridgeLowered: false,
    eastWalkwayLowered: false,
  });
  assert.equal(blockedWalkway.clamped, true);

  const openWalkway = clampToAlbaWalkableRegion(124, -18, 0.55, {
    bridgeLowered: false,
    eastWalkwayLowered: true,
  });
  assert.equal(openWalkway.clamped, false);
});

test('tactical classic Zelda combat: Shielded Sentinels block frontal hits, open on flanks/recover, and break on Whirlwind Special', () => {
  // Sentinel at (0, 0) facing +Z (yaw = 0)
  // Frontal sword attack from (0, 3) -> strictly BLOCKED!
  const frontSword = isAttackBlockedByShield(0, 3, 0, 0, 0, 'approach', 'sword');
  assert.equal(frontSword.blocked, true);
  assert.equal(frontSword.guardBroken, false);

  // Frontal staff bolt -> also BLOCKED!
  const frontStaff = isAttackBlockedByShield(0.6, 4, 0, 0, 0, 'windup', 'staff');
  assert.equal(frontStaff.blocked, true);

  // Rear flank attack from (0, -3) -> PENETRATES shield!
  const rearSword = isAttackBlockedByShield(0, -3, 0, 0, 0, 'approach', 'sword');
  assert.equal(rearSword.blocked, false);

  // Side flank attack from (3, 0) -> PENETRATES shield!
  const flankSword = isAttackBlockedByShield(3, 0, 0, 0, 0, 'approach', 'sword');
  assert.equal(flankSword.blocked, false);

  // Frontal attack during post-swing 'recover' vulnerability window -> PENETRATES shield!
  const recoverPunish = isAttackBlockedByShield(0, 3, 0, 0, 0, 'recover', 'sword');
  assert.equal(recoverPunish.blocked, false);

  // Frontal Whirlwind 'special' -> BREAKS guard!
  const guardBreak = isAttackBlockedByShield(0, 3, 0, 0, 0, 'approach', 'special');
  assert.equal(guardBreak.blocked, false);
  assert.equal(guardBreak.guardBroken, true);

  // Challenging classic Zelda HP, damage & Brillano scaling across archetypes & sectors
  assert.ok(getTacticalEnemyMaxHp('shield', 'norte') > getTacticalEnemyMaxHp('shield', 'central'));
  assert.ok(getTacticalEnemyMaxHp('shield', 'este') > getTacticalEnemyMaxHp('scout', 'este'));
  assert.ok(getTacticalEnemyMaxHp('shield', 'norte', true) >= 400);
  assert.ok(getTacticalEnemyDamage('shield', 'norte') > getTacticalEnemyDamage('scout', 'central'));
  assert.ok(getTacticalEnemyBrillanoDrop('shield') > getTacticalEnemyBrillanoDrop('scout'));
});

test('West Forest timed 3-torch puzzle counts down, resets on expiration, and solves when all 3 torches lit in time', () => {
  assert.equal(ACT1_WEST_TORCHES.length, 3);
  let state = { litIds: [] as string[], remaining: 0, solved: false };

  // Light torch 1 -> starts 24s countdown
  const s1 = advanceWestTorchPuzzle(state, 0, ACT1_WEST_TORCHES[0].id);
  assert.equal(s1.justSolved, false);
  assert.equal(s1.justExpired, false);
  assert.equal(s1.next.litIds.length, 1);
  assert.equal(s1.next.remaining, ACT1_WEST_TORCH_DURATION);
  state = s1.next;

  // Light torch 2 after 10s
  const s2 = advanceWestTorchPuzzle(state, 10, ACT1_WEST_TORCHES[1].id);
  assert.equal(s2.next.litIds.length, 2);
  assert.equal(s2.next.remaining, ACT1_WEST_TORCH_DURATION - 10);

  // If timer expires (15s more), ALL torches extinguish cleanly!
  const expired = advanceWestTorchPuzzle(s2.next, 15);
  assert.equal(expired.justExpired, true);
  assert.equal(expired.next.litIds.length, 0);
  assert.equal(expired.next.solved, false);

  // Light all 3 torches within time -> permanently solved!
  let run = advanceWestTorchPuzzle(expired.next, 0, ACT1_WEST_TORCHES[0].id).next;
  run = advanceWestTorchPuzzle(run, 6, ACT1_WEST_TORCHES[1].id).next;
  const solved = advanceWestTorchPuzzle(run, 6, ACT1_WEST_TORCHES[2].id);
  assert.equal(solved.justSolved, true);
  assert.equal(solved.next.solved, true);
});

test('North Sealed Door, Push-Block Pressure Plates, Sanctuary Trial & Open-World progression work in any exploration order', () => {
  let prog = { ...DEFAULT_ACT1_PROGRESS, southRelicsCollected: [] as string[] };
  assert.equal(getRunicKeyCount(prog), 0);
  assert.equal(canOpenNorthSealedDoor(prog), false);

  // Player may explore East BEFORE West (true open Zelda order!)
  prog = { ...prog, eastKeyCollected: true };
  assert.equal(getRunicKeyCount(prog), 1);
  assert.equal(canOpenNorthSealedDoor(prog), false);
  assert.equal(evaluateAct1RegionProgress(prog).nextTramo, 2);

  // Collect West Key + lower Bridge -> ready for North Sealed Door (2/2 Keys!)
  prog = { ...prog, westKeyCollected: true, bridgeLowered: true };
  assert.equal(getRunicKeyCount(prog), ACT1_RUNIC_KEYS_TOTAL);
  assert.equal(canOpenNorthSealedDoor(prog), true);
  assert.equal(evaluateAct1RegionProgress(prog).nextTramo, 3);

  // Pressure plates require BOTH blocks seated within snap radius
  const partialPlates = evaluatePressurePlates(
    [
      { x: ACT1_NORTH_PLATES[0].x, z: ACT1_NORTH_PLATES[0].z },
      { x: ACT1_NORTH_PLATES[1].x + 5, z: ACT1_NORTH_PLATES[1].z },
    ],
    ACT1_NORTH_PLATES
  );
  assert.equal(partialPlates.plateStates[0], true);
  assert.equal(partialPlates.plateStates[1], false);
  assert.equal(partialPlates.allSolved, false);

  const solvedPlates = evaluatePressurePlates(
    [
      { x: ACT1_NORTH_PLATES[0].x + 0.4, z: ACT1_NORTH_PLATES[0].z - 0.3 },
      { x: ACT1_NORTH_PLATES[1].x - 0.2, z: ACT1_NORTH_PLATES[1].z + 0.2 },
    ],
    ACT1_NORTH_PLATES
  );
  assert.equal(solvedPlates.allSolved, true);

  // Sanctuary Trial requires blocks + crystals + Korvak Guardian defeated
  prog = { ...prog, northDoorOpened: true, northBlocksSolved: true, northCrystalsSolved: true };
  assert.equal(isNorthSanctuaryTrialComplete(prog), false);
  prog = { ...prog, northGuardianDefeated: true };
  assert.equal(isNorthSanctuaryTrialComplete(prog), true);
  assert.equal(evaluateAct1RegionProgress(prog).nextTramo, 5);
  assert.equal(evaluateAct1RegionProgress(prog).regionComplete, false);

  // Inspecting Nadia's clue completes Act I Region!
  prog = { ...prog, nadiaClueFound: true };
  assert.equal(evaluateAct1RegionProgress(prog).regionComplete, true);
});

test('circular minimap projection keeps player centered, aligns North up at yaw=0, rotates with camera, and clamps edge markers', () => {
  // Target at player position -> (0, 0)
  const center = projectToCircularMinimap(10, 20, 10, 20, 0, 128, 44);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);
  assert.equal(center.clamped, false);

  // Target due North (-Z) with camera looking North (yaw=0) -> straight UP (-Y)
  const north = projectToCircularMinimap(0, -40, 0, 0, 0, 128, 44);
  assert.equal(north.x, 0);
  assert.ok(north.y < -10);

  // Target due West (-X) when camera turns to look West (yaw=+pi/2) -> straight UP (-Y)!
  const westLook = projectToCircularMinimap(-40, 0, 0, 0, Math.PI / 2, 128, 44);
  assert.ok(Math.abs(westLook.x) < 0.1, `Expected ~0 X when looking straight at target (got ${westLook.x})`);
  assert.ok(westLook.y < -10, `Expected negative Y (UP) when looking straight at target (got ${westLook.y})`);

  // Far-away target clamps cleanly to circular rim
  const far = projectToCircularMinimap(300, -300, 0, 0, 0, 128, 44);
  assert.equal(far.clamped, true);
  assert.ok(Math.hypot(far.x, far.y) <= 40.05);
});

test('crouch, lock-on, upgrades modulate speed & damage; Drevon 4-phase battle blocks damage while shielded', () => {
  assert.equal(CAMPAIGN_ACTS.length, 8);
  assert.equal(DREVON_TOTAL_PHASES, 4);
  assert.equal(PROLOGUE_BOSS_WAVES.length, 4);

  assert.ok(computeMovementSpeed(8, true, false) < computeMovementSpeed(8, false, false));
  assert.equal(shouldTriggerPrologueTwist(100, 320, 2), false);
  assert.equal(shouldTriggerPrologueTwist(0, 320, 4), true);

  assert.ok(computeAttackDamage('sword', 3, false) > computeAttackDamage('sword', 1, false));
  assert.ok(
    computeAttackDamage('staff', 1, false, { ...DEFAULT_UPGRADES, staffLevel: 3 }) >
      computeAttackDamage('staff', 1, false, DEFAULT_UPGRADES)
  );

  const maxHp = 320;
  const blocked = resolveDrevonPhaseDamage(320, maxHp, 1, true, 50);
  assert.equal(blocked.blockedByShield, true);
  assert.equal(blocked.appliedDamage, 0);

  const p1Clear = resolveDrevonPhaseDamage(320, maxHp, 1, false, 150);
  assert.equal(p1Clear.nextHp, 240);
  assert.equal(p1Clear.nextPhase, 2);
  assert.equal(p1Clear.nextShieldActive, true);

  const p4Clear = resolveDrevonPhaseDamage(80, maxHp, 4, false, 90);
  assert.equal(p4Clear.nextHp, 0);
  assert.equal(p4Clear.triggerTwist, true);
});

test('Brillano economy shop purchases deduct coins and apply permanent upgrades & elixirs', () => {
  assert.ok(getEnemyBrillanoDropCount('brute') > getEnemyBrillanoDropCount('ranged'));
  assert.ok(getEnemyBrillanoDropCount('ranged') > getEnemyBrillanoDropCount('chaser'));

  const startState = {
    brillanos: 80,
    elixirs: 0,
    playerHp: 55,
    playerMaxHp: 100,
    upgrades: { ...DEFAULT_UPGRADES },
  };

  const potionRes = resolveBrillanoPurchase(startState, 'potion');
  assert.equal(potionRes.ok, true);
  assert.equal(potionRes.nextState.brillanos, 68);
  assert.equal(potionRes.nextState.playerHp, 100);

  const swordRes = resolveBrillanoPurchase(potionRes.nextState, 'sword');
  assert.equal(swordRes.ok, true);
  assert.equal(swordRes.nextState.upgrades.swordLevel, 2);
  assert.equal(swordRes.nextState.brillanos, 40);
  assert.ok(getShopItemCurrentCost('sword', swordRes.nextState.upgrades) > 28);

  const agilityRes = resolveBrillanoPurchase(swordRes.nextState, 'agility');
  assert.equal(agilityRes.ok, true);
  assert.equal(agilityRes.nextState.upgrades.agilityLevel, 2);
  assert.ok(computeMovementSpeed(8, false, false, 2) > computeMovementSpeed(8, false, false, 1));
  assert.ok(computeStaminaRegenRate(2) > computeStaminaRegenRate(1));

  const brokeRes = resolveBrillanoPurchase(agilityRes.nextState, 'vitality');
  assert.equal(brokeRes.ok, false);
  assert.equal(brokeRes.reason, 'insufficient_funds');
});

test('save serialization round-trips 5-sector progress and safely migrates legacy corridor saves', () => {
  const payload = serializeSaveData({
    version: 1,
    savedAt: '2026-12-08T14:00:00.000Z',
    phase: 'act1_playing',
    worldId: 'alba',
    actNumber: 1,
    actTitle: 'Acto I · Cantera Este (1/2 Llaves)',
    brillanos: 64,
    elixirs: 2,
    playerHp: 110,
    playerMaxHp: 125,
    defeatedEnemies: 19,
    playerPos: { x: ACT1_BRIDGE_LEVER_POS.x, z: ACT1_BRIDGE_LEVER_POS.z },
    upgrades: { swordLevel: 2, staffLevel: 2, vitalityLevel: 2, agilityLevel: 1 },
    drevonPhase: 4,
    act1Progress: {
      ...DEFAULT_ACT1_PROGRESS,
      currentSector: 'este',
      campVisited: true,
      explorerTalked: true,
      bridgeLowered: true,
      westTorchesSolved: true,
      westKeyCollected: true,
      eastWalkwayLowered: true,
      southRelicsCollected: ['relic_west', 'relic_east'],
      tramo: 2,
    },
    settings: { ...DEFAULT_SETTINGS, brightness: 1.35, musicEnabled: false },
  });

  const parsed = parseSaveData(payload);
  assert.ok(parsed);
  assert.equal(parsed.brillanos, 64);
  assert.equal(parsed.elixirs, 2);
  assert.equal(parsed.act1Progress?.currentSector, 'este');
  assert.equal(parsed.act1Progress?.bridgeLowered, true);
  assert.equal(parsed.act1Progress?.westKeyCollected, true);
  assert.equal(parsed.act1Progress?.eastWalkwayLowered, true);
  assert.equal(parsed.act1Progress?.southRelicsCollected.length, 2);
  assert.equal(ACT1_SOUTH_RELICS_TOTAL, 3);

  // Legacy corridor save far out of bounds safely migrates back to Central Hub spawn!
  const legacyPayload = JSON.stringify({
    version: 1,
    savedAt: '2026-01-01T00:00:00.000Z',
    phase: 'act1_playing',
    worldId: 'alba',
    actNumber: 1,
    actTitle: 'Legacy Act I',
    brillanos: 25,
    playerHp: 90,
    playerMaxHp: 100,
    defeatedEnemies: 5,
    playerPos: { x: 0, z: 260 },
    settings: DEFAULT_SETTINGS,
  });
  const migrated = parseSaveData(legacyPayload);
  assert.ok(migrated);
  assert.equal(migrated.playerPos.x, ACT1_ZONE1_SPAWN.x);
  assert.equal(migrated.playerPos.z, ACT1_ZONE1_SPAWN.z);

  const initialSave = createInitialNewGameSave({ ...DEFAULT_SETTINGS, brightness: 1.25 });
  assert.equal(parseSaveData(serializeSaveData(initialSave))?.phase, 'prologue_battle');
});

test('adaptive quality profile, chroma-key extraction, and floating dual-zone touch joysticks remain intact', () => {
  const desktop = resolveAdaptiveQualityProfile('desktop', false, 2);
  const softGl = resolveAdaptiveQualityProfile('desktop', true, 2);
  assert.equal(desktop.tier, 'ultra4k');
  assert.equal(softGl.enableShadows, false);

  assert.equal(computeChromaKeyPixel(255, 0, 255, 'magenta').a, 0);
  assert.equal(computeChromaKeyPixel(175, 28, 34, 'magenta').a, 255);
  assert.equal(computeChromaKeyPixel(0, 255, 0, 'green').a, 0);

  assert.equal(resolveTouchJoystickZone(180, 844, false), 'left');
  assert.equal(resolveTouchJoystickZone(760, 844, false), 'right');
  assert.equal(resolveTouchJoystickZone(120, 844, true), null);

  const clamped = computeJoystickVector(100, 200, 250, 200, 50, 0.08);
  assert.equal(clamped.x, 1);
  assert.equal(clamped.dx, 50);
});
