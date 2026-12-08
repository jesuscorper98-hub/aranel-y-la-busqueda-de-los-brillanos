import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACT1_AMBUSH_TRIGGER_Z,
  ACT1_CAMP_POS,
  ACT1_GATE_1_2_POS,
  ACT1_GATE_4_5_POS,
  ACT1_NADIA_CLUE_POS,
  ACT1_PLATFORMS,
  ACT1_PUZZLE_SWITCHES_TOTAL,
  ACT1_TOTAL_STAGES,
  ACT1_TRAMO1_BRILLANOS_TARGET,
  ACT1_TRAMO1_ENEMIES_TARGET,
  ACT1_ZONE1_SPAWN,
  CAMPAIGN_ACTS,
  DEFAULT_ACT1_PROGRESS,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  DREVON_TOTAL_PHASES,
  PROLOGUE_BOSS_WAVES,
  checkPlatformEdgeMantle,
  clampBrightness,
  computeAttackDamage,
  computeChromaKeyPixel,
  computeExposureFromBrightness,
  computeJoystickVector,
  computeMovementSpeed,
  computeStaminaRegenRate,
  createInitialNewGameSave,
  detectDeviceProfile,
  evaluateAct1Tramo,
  getAct1ZoneAtZ,
  getAlbaBaseElevation,
  getAlbaCorridorCrossSection,
  getEnemyBrillanoDropCount,
  getGoblinMaxHp,
  getShopItemCurrentCost,
  groundHeightAt,
  isAct1ObjectiveComplete,
  isLandscapeOrientation,
  parseSaveData,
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

test('terrain height function keeps zone clearings flat and smoothly raises canyon cliff walls', () => {
  const centerSanctuary = groundHeightAt(0, 0, 'sanctuary');
  const outerSanctuary = groundHeightAt(62, 0, 'sanctuary');
  assert.equal(centerSanctuary, 0);
  assert.ok(outerSanctuary > 5);

  const wakeAlba = groundHeightAt(ACT1_ZONE1_SPAWN.x, ACT1_ZONE1_SPAWN.z, 'alba');
  const cliffAlba = groundHeightAt(45, ACT1_ZONE1_SPAWN.z, 'alba');
  assert.ok(Math.abs(wakeAlba) < 0.1);
  assert.ok(cliffAlba > 8);
});

test('crouch, lock-on, upgrades modulate speed & damage; prologue twist triggers after Phase 4', () => {
  assert.ok(computeMovementSpeed(8, true, false) < computeMovementSpeed(8, false, false));
  assert.equal(shouldTriggerPrologueTwist(100, 320, 2), false);
  assert.equal(shouldTriggerPrologueTwist(1, 320, 4), false);
  assert.equal(shouldTriggerPrologueTwist(0, 320, 4), true);

  assert.ok(computeAttackDamage('sword', 3, false) > computeAttackDamage('sword', 1, false));
  assert.ok(computeAttackDamage('sword', 1, true) > computeAttackDamage('sword', 1, false));
  assert.ok(
    computeAttackDamage('sword', 1, false, { ...DEFAULT_UPGRADES, swordLevel: 2 }) >
      computeAttackDamage('sword', 1, false, DEFAULT_UPGRADES)
  );
  assert.ok(
    computeAttackDamage('staff', 1, false, { ...DEFAULT_UPGRADES, staffLevel: 3 }) >
      computeAttackDamage('staff', 1, false, DEFAULT_UPGRADES)
  );
});

test('Drevon 4-phase battle blocks all damage while shielded and progresses cleanly across 4 phases', () => {
  assert.equal(DREVON_TOTAL_PHASES, 4);
  assert.equal(PROLOGUE_BOSS_WAVES.length, 4);

  const maxHp = 320;
  // Shield active -> 0 damage, blocked
  const blocked = resolveDrevonPhaseDamage(320, maxHp, 1, true, 50);
  assert.equal(blocked.blockedByShield, true);
  assert.equal(blocked.appliedDamage, 0);
  assert.equal(blocked.nextHp, 320);
  assert.equal(blocked.nextPhase, 1);

  // Shield broken in Phase 1 -> overkill clamps to 75% floor (240), advances to Phase 2 with shield restored
  const p1Clear = resolveDrevonPhaseDamage(320, maxHp, 1, false, 150);
  assert.equal(p1Clear.blockedByShield, false);
  assert.equal(p1Clear.nextHp, 240);
  assert.equal(p1Clear.nextPhase, 2);
  assert.equal(p1Clear.phaseAdvanced, true);
  assert.equal(p1Clear.nextShieldActive, true);
  assert.equal(p1Clear.triggerTwist, false);

  // Phase 2 clear -> clamps to 50% (160), advances to Phase 3
  const p2Clear = resolveDrevonPhaseDamage(240, maxHp, 2, false, 95);
  assert.equal(p2Clear.nextHp, 160);
  assert.equal(p2Clear.nextPhase, 3);
  assert.equal(p2Clear.phaseAdvanced, true);

  // Phase 3 clear -> clamps to 25% (80), advances to Phase 4
  const p3Clear = resolveDrevonPhaseDamage(160, maxHp, 3, false, 120);
  assert.equal(p3Clear.nextHp, 80);
  assert.equal(p3Clear.nextPhase, 4);
  assert.equal(p3Clear.phaseAdvanced, true);

  // Phase 4 clear -> reaches 0 HP and triggers Prologue kidnapping twist!
  const p4Clear = resolveDrevonPhaseDamage(80, maxHp, 4, false, 90);
  assert.equal(p4Clear.nextHp, 0);
  assert.equal(p4Clear.triggerTwist, true);
});

test('Brillanos act as currency: enemy drops scale and shop purchases deduct coins & apply upgrades', () => {
  assert.ok(getEnemyBrillanoDropCount('brute') > getEnemyBrillanoDropCount('ranged'));
  assert.ok(getEnemyBrillanoDropCount('ranged') > getEnemyBrillanoDropCount('chaser'));

  const startState = {
    brillanos: 40,
    playerHp: 60,
    playerMaxHp: 100,
    upgrades: { ...DEFAULT_UPGRADES },
  };

  // Buy potion (10 Brillanos -> +40 HP)
  const potionRes = resolveBrillanoPurchase(startState, 'potion');
  assert.equal(potionRes.ok, true);
  assert.equal(potionRes.nextState.brillanos, 30);
  assert.equal(potionRes.nextState.playerHp, 100);

  // Potion rejected at full health
  const fullHpRes = resolveBrillanoPurchase(potionRes.nextState, 'potion');
  assert.equal(fullHpRes.ok, false);
  assert.equal(fullHpRes.reason, 'full_health');

  // Buy sword upgrade (20 Brillanos -> swordLevel 2, leaves 10 Brillanos)
  const swordRes = resolveBrillanoPurchase(potionRes.nextState, 'sword');
  assert.equal(swordRes.ok, true);
  assert.equal(swordRes.nextState.upgrades.swordLevel, 2);
  assert.equal(swordRes.nextState.brillanos, 10);
  assert.ok(getShopItemCurrentCost('sword', swordRes.nextState.upgrades) > 20);

  // Buy agility boots & portable elixir with sufficient funds
  const agilityRes = resolveBrillanoPurchase({ ...swordRes.nextState, brillanos: 40, elixirs: 0 }, 'agility');
  assert.equal(agilityRes.ok, true);
  assert.equal(agilityRes.nextState.upgrades.agilityLevel, 2);
  assert.equal(agilityRes.nextState.brillanos, 22);
  assert.ok(computeMovementSpeed(8, false, false, 2) > computeMovementSpeed(8, false, false, 1));
  assert.ok(computeStaminaRegenRate(2) > computeStaminaRegenRate(1));

  const elixirRes = resolveBrillanoPurchase(agilityRes.nextState, 'elixir');
  assert.equal(elixirRes.ok, true);
  assert.equal(elixirRes.nextState.elixirs, 1);
  assert.equal(elixirRes.nextState.brillanos, 8);

  // Insufficient funds rejected cleanly
  const brokeRes = resolveBrillanoPurchase(elixirRes.nextState, 'vitality');
  assert.equal(brokeRes.ok, false);
  assert.equal(brokeRes.reason, 'insufficient_funds');
});

test('Act I completion and 7-Act campaign structure validate properly', () => {
  assert.equal(CAMPAIGN_ACTS.length, 8); // Prologue + 7 Acts
  assert.equal(isAct1ObjectiveComplete(4, 5, 4, 4), false);
  assert.equal(isAct1ObjectiveComplete(5, 5, 4, 4), true);
});

test('Act I First-Hour 5 chained stages, ~440m valley separation, elevation climb, solid collisions & 2-wave ambush gating', () => {
  assert.equal(ACT1_TOTAL_STAGES, 5);
  assert.equal(ACT1_PLATFORMS.length, 6);

  // 1. Verify genuine wide physical separation between all 5 stages (>80m between major landmarks!)
  const dist1To2 = Math.hypot(ACT1_CAMP_POS.x - ACT1_ZONE1_SPAWN.x, ACT1_CAMP_POS.z - ACT1_ZONE1_SPAWN.z);
  const dist2To3 = Math.hypot(ACT1_PLATFORMS[0].x - ACT1_CAMP_POS.x, ACT1_PLATFORMS[0].z - ACT1_CAMP_POS.z);
  const dist3To4 = Math.hypot(-8 - ACT1_PLATFORMS[2].x, ACT1_AMBUSH_TRIGGER_Z - ACT1_PLATFORMS[2].z);
  const dist4To5 = Math.hypot(ACT1_NADIA_CLUE_POS.x - -8, ACT1_NADIA_CLUE_POS.z - ACT1_AMBUSH_TRIGGER_Z);
  assert.ok(dist1To2 > 120, `Stage 1 -> Stage 2 should require real travel (got ${dist1To2})`);
  assert.ok(dist2To3 > 80, `Stage 2 -> Stage 3 should require real travel (got ${dist2To3})`);
  assert.ok(dist3To4 > 80, `Stage 3 -> Stage 4 should require real travel (got ${dist3To4})`);
  assert.ok(dist4To5 > 100, `Stage 4 -> Stage 5 should require real travel (got ${dist4To5})`);

  assert.equal(getAct1ZoneAtZ(ACT1_ZONE1_SPAWN.z), 1);
  assert.equal(getAct1ZoneAtZ(ACT1_CAMP_POS.z), 2);
  assert.equal(getAct1ZoneAtZ(ACT1_PLATFORMS[1].z), 3);
  assert.equal(getAct1ZoneAtZ(ACT1_AMBUSH_TRIGGER_Z - 20), 4);
  assert.equal(getAct1ZoneAtZ(ACT1_NADIA_CLUE_POS.z), 5);

  // Verify rising elevation terrace up to the elevated Stage 5 Mirador (+11m above spawn!)
  const spawnElev = getAlbaBaseElevation(ACT1_ZONE1_SPAWN.z);
  const miradorElev = getAlbaBaseElevation(ACT1_NADIA_CLUE_POS.z);
  assert.ok(miradorElev - spawnElev >= 10.5, `Stage 5 Mirador must sit well above valley floor (delta=${miradorElev - spawnElev})`);

  // Verify balanced Act I enemy durability scaling (prevents 2-hit rush kills)
  assert.ok(getGoblinMaxHp('chaser', 'alba') > getGoblinMaxHp('chaser', 'sanctuary'));
  assert.ok(getGoblinMaxHp('brute', 'alba') > getGoblinMaxHp('chaser', 'alba'));
  assert.ok(getGoblinMaxHp('brute', 'alba', true) >= 300);

  // 2. Verify walkable platform top & climbable edge mantle
  const step1 = ACT1_PLATFORMS[0];
  const groundY = groundHeightAt(step1.x, step1.z, 'alba');
  const platY = surfaceHeightAt(step1.x, step1.z, 'alba', groundY + step1.topY + 0.5);
  assert.ok(platY > groundY + 1.0);
  const mantleY = checkPlatformEdgeMantle(step1.x - step1.width * 0.5 - 0.35, step1.z, groundY + step1.topY - 0.4, 2.0, 'alba');
  assert.ok(mantleY !== null && mantleY > groundY + 1.0);

  // 3. Verify solid XZ circle/box collisions & unjumpable full-height locked barrier gates
  const treeCircle = [{ id: 'tree_1', x: 0, z: 190, radius: 1.0 }];
  const lockedGate = [
    {
      id: 'gate_1_2',
      minX: ACT1_GATE_1_2_POS.x - 12,
      maxX: ACT1_GATE_1_2_POS.x + 12,
      minZ: ACT1_GATE_1_2_POS.z - 1.2,
      maxZ: ACT1_GATE_1_2_POS.z + 1.2,
      active: true,
    },
  ];
  const hitTree = resolveSolidCollisionsXZ(0.3, 190.2, 0, 0.55, treeCircle, lockedGate, 'alba');
  assert.equal(hitTree.collided, true);
  assert.ok(Math.hypot(hitTree.x - 0, hitTree.z - 190) >= 1.54);

  // Even while jumping high (feetY = 6.0), a locked barrier without topY MUST still block crossing!
  const hitGateAirborne = resolveSolidCollisionsXZ(
    ACT1_GATE_1_2_POS.x,
    ACT1_GATE_1_2_POS.z + 1.1,
    6.0,
    0.55,
    [],
    lockedGate,
    'alba'
  );
  assert.equal(hitGateAirborne.collided, true);
  assert.ok(hitGateAirborne.z >= ACT1_GATE_1_2_POS.z + 1.74, 'Locked gate must block airborne jumps too');

  // Canyon cliff boundary clamps lateral escape cleanly
  const { centerX, halfWidth } = getAlbaCorridorCrossSection(ACT1_GATE_4_5_POS.z + 20);
  const hitCliff = resolveSolidCollisionsXZ(centerX + halfWidth + 12, ACT1_GATE_4_5_POS.z + 20, 0, 0.55, [], [], 'alba');
  assert.equal(hitCliff.collided, true);
  assert.ok(hitCliff.x <= centerX + halfWidth - 0.54);

  // 4. Verify 5-stage chained progression flow (cannot skip stages or advance after only Wave 1!)
  let prog = { ...DEFAULT_ACT1_PROGRESS };
  assert.equal(evaluateAct1Tramo(prog).nextTramo, 1);

  // Stage 1 -> 2 requires both 6 patrols defeated AND 6 Brillanos gathered
  prog = { ...prog, tramo1EnemiesDefeated: ACT1_TRAMO1_ENEMIES_TARGET, tramo1BrillanosCollected: 2 };
  assert.equal(evaluateAct1Tramo(prog).nextTramo, 1);
  prog = { ...prog, tramo1BrillanosCollected: ACT1_TRAMO1_BRILLANOS_TARGET };
  const r1 = evaluateAct1Tramo(prog);
  assert.equal(r1.nextTramo, 2);
  assert.equal(r1.advanced, true);
  prog.tramo = r1.nextTramo;

  // Stage 2 -> 3: Visit camp & purchase at least 1 upgrade/supply
  prog = { ...prog, campVisited: true, shopPurchasedInCamp: false };
  assert.equal(evaluateAct1Tramo(prog).nextTramo, 2);
  prog = { ...prog, shopPurchasedInCamp: true };
  const r2 = evaluateAct1Tramo(prog);
  assert.equal(r2.nextTramo, 3);
  prog.tramo = r2.nextTramo;

  // Stage 3 -> 4: Activate all 3 Echo Crystal switches in the ruins
  prog = { ...prog, puzzleSwitchesActivated: 2 };
  assert.equal(evaluateAct1Tramo(prog).nextTramo, 3);
  prog = { ...prog, puzzleSwitchesActivated: ACT1_PUZZLE_SWITCHES_TOTAL };
  const r3 = evaluateAct1Tramo(prog);
  assert.equal(r3.nextTramo, 4);
  prog.tramo = r3.nextTramo;

  // Stage 4 -> 5: Clearing Wave 1 alone is NOT enough; BOTH Wave 1 & Wave 2 (Centinela Korvak) must be cleared!
  prog = { ...prog, ambushWave: 1, ambushWave1Cleared: true, ambushDefeated: false };
  assert.equal(evaluateAct1Tramo(prog).nextTramo, 4);
  prog = { ...prog, ambushWave: 2, ambushDefeated: true };
  const r4 = evaluateAct1Tramo(prog);
  assert.equal(r4.nextTramo, 5);
  assert.equal(r4.hour1Complete, false);
  prog.tramo = r4.nextTramo;

  // Stage 5 -> Complete: Inspect Nadia's clue atop the Mirador
  prog = { ...prog, nadiaClueFound: true };
  assert.equal(evaluateAct1Tramo(prog).hour1Complete, true);
});

test('save serialization round-trips valid data including upgrades, elixirs, 5-stage act1Progress and drevonPhase', () => {
  const payload = serializeSaveData({
    version: 1,
    savedAt: '2026-12-08T10:00:00.000Z',
    phase: 'act1_playing',
    worldId: 'alba',
    actNumber: 1,
    actTitle: 'Acto I · Etapa 4/5',
    brillanos: 27,
    elixirs: 2,
    playerHp: 110,
    playerMaxHp: 120,
    defeatedEnemies: 15,
    playerPos: { x: -5.5, z: -112.2 },
    upgrades: { swordLevel: 2, staffLevel: 3, vitalityLevel: 2, agilityLevel: 2 },
    drevonPhase: 3,
    act1Progress: {
      tramo: 4,
      tramo1EnemiesDefeated: 6,
      tramo1BrillanosCollected: 6,
      campVisited: true,
      shopPurchasedInCamp: true,
      puzzleSwitchesActivated: 3,
      ambushWave: 2,
      ambushWave1Cleared: true,
      ambushDefeated: false,
      relicCollected: false,
      nadiaClueFound: false,
    },
    settings: { ...DEFAULT_SETTINGS, brightness: 1.4, musicEnabled: false },
  });

  const parsed = parseSaveData(payload);
  assert.ok(parsed);
  assert.equal(parsed.brillanos, 27);
  assert.equal(parsed.elixirs, 2);
  assert.equal(parsed.playerMaxHp, 120);
  assert.equal(parsed.upgrades?.swordLevel, 2);
  assert.equal(parsed.upgrades?.staffLevel, 3);
  assert.equal(parsed.upgrades?.agilityLevel, 2);
  assert.equal(parsed.act1Progress?.tramo, 4);
  assert.equal(parsed.act1Progress?.puzzleSwitchesActivated, 3);
  assert.equal(parsed.act1Progress?.ambushWave, 2);
  assert.equal(parsed.act1Progress?.ambushWave1Cleared, true);
  assert.equal(parsed.act1Progress?.campVisited, true);
  assert.equal(parsed.drevonPhase, 3);
  assert.equal(parsed.worldId, 'alba');
  assert.equal(parsed.settings.brightness, 1.4);
  assert.equal(parsed.settings.musicEnabled, false);

  assert.equal(parseSaveData('not-json'), null);
  assert.equal(parseSaveData(JSON.stringify({ version: 99 })), null);
});

test('adaptive 4K quality profile scales cleanly across desktop, tablet, mobile, and software WebGL', () => {
  const desktop = resolveAdaptiveQualityProfile('desktop', false, 2);
  const tablet = resolveAdaptiveQualityProfile('tablet', false, 2);
  const mobile = resolveAdaptiveQualityProfile('mobile', false, 3);
  const softGl = resolveAdaptiveQualityProfile('desktop', true, 2);

  assert.equal(desktop.tier, 'ultra4k');
  assert.equal(desktop.maxSpriteSize, 2048);
  assert.equal(desktop.enableShadows, true);
  assert.ok(desktop.grassCount > tablet.grassCount);
  assert.ok(tablet.grassCount > mobile.grassCount);
  assert.equal(tablet.tier, 'balancedHD');
  assert.equal(mobile.tier, 'smoothHD');
  assert.equal(softGl.pixelRatio, 1);
  assert.equal(softGl.enableShadows, false);
});

test('chroma-key pixel extraction strips neon magenta/green backgrounds while preserving hero colors', () => {
  const magBg = computeChromaKeyPixel(255, 0, 255, 'magenta');
  assert.equal(magBg.a, 0);
  assert.equal(computeChromaKeyPixel(175, 28, 34, 'magenta').a, 255);
  assert.equal(computeChromaKeyPixel(214, 176, 82, 'magenta').a, 255);
  assert.equal(computeChromaKeyPixel(62, 134, 54, 'magenta').a, 255);

  const greenBg = computeChromaKeyPixel(0, 255, 0, 'green');
  assert.equal(greenBg.a, 0);
  assert.equal(computeChromaKeyPixel(208, 120, 255, 'green').a, 255);
  assert.equal(computeChromaKeyPixel(168, 48, 42, 'green').a, 255);
});

test('floating touch joystick routes left half to move, right half to camera, and blocks any button press', () => {
  assert.equal(resolveTouchJoystickZone(180, 844, false), 'left');
  assert.equal(resolveTouchJoystickZone(421, 844, false), 'left');
  assert.equal(resolveTouchJoystickZone(422, 844, false), 'right');
  assert.equal(resolveTouchJoystickZone(760, 844, false), 'right');
  assert.equal(resolveTouchJoystickZone(120, 844, true), null);
  assert.equal(resolveTouchJoystickZone(760, 844, true), null);

  const insideDeadzone = computeJoystickVector(100, 200, 102, 201, 50, 0.08);
  assert.equal(insideDeadzone.x, 0);
  assert.equal(insideDeadzone.y, 0);

  const clamped = computeJoystickVector(100, 200, 250, 200, 50, 0.08);
  assert.equal(clamped.x, 1);
  assert.equal(clamped.y, 0);
  assert.equal(clamped.dx, 50);
});

test('creating a new game builds a valid device save slot that round-trips cleanly', () => {
  const initialSave = createInitialNewGameSave({ ...DEFAULT_SETTINGS, brightness: 1.25 });
  const roundTripped = parseSaveData(serializeSaveData(initialSave));
  assert.ok(roundTripped);
  assert.equal(roundTripped.phase, 'prologue_battle');
  assert.equal(roundTripped.worldId, 'sanctuary');
  assert.equal(roundTripped.playerHp, 100);
  assert.equal(roundTripped.drevonPhase, 1);
  assert.equal(roundTripped.upgrades?.swordLevel, 1);
  assert.equal(roundTripped.settings.brightness, 1.25);
});


