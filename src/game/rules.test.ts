import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN_ACTS,
  DEFAULT_SETTINGS,
  clampBrightness,
  computeAttackDamage,
  computeExposureFromBrightness,
  computeMovementSpeed,
  detectDeviceProfile,
  groundHeightAt,
  isAct1ObjectiveComplete,
  isLandscapeOrientation,
  parseSaveData,
  serializeSaveData,
  shouldShowTouchControls,
  shouldTriggerPrologueTwist,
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

test('terrain height function keeps central clearings flat and smoothly raises outer cliffs', () => {
  const centerSanctuary = groundHeightAt(0, 0, 'sanctuary');
  const outerSanctuary = groundHeightAt(62, 0, 'sanctuary');
  assert.equal(centerSanctuary, 0);
  assert.ok(outerSanctuary > 5);

  const centerAlba = groundHeightAt(0, 0, 'alba');
  const outerAlba = groundHeightAt(70, 0, 'alba');
  assert.ok(Math.abs(centerAlba) < 0.05);
  assert.ok(outerAlba > 6);
});

test('crouch and lock-on modulate speed; prologue twist triggers at <= 25% Drevon HP', () => {
  assert.ok(computeMovementSpeed(8, true, false) < computeMovementSpeed(8, false, false));
  assert.equal(shouldTriggerPrologueTwist(100, 200), false);
  assert.equal(shouldTriggerPrologueTwist(51, 200), false);
  assert.equal(shouldTriggerPrologueTwist(50, 200), true);
  assert.equal(shouldTriggerPrologueTwist(0, 200), true);

  assert.ok(computeAttackDamage('sword', 3, false) > computeAttackDamage('sword', 1, false));
  assert.ok(computeAttackDamage('sword', 1, true) > computeAttackDamage('sword', 1, false));
});

test('Act I completion and 7-Act campaign structure validate properly', () => {
  assert.equal(CAMPAIGN_ACTS.length, 8); // Prologue + 7 Acts
  assert.equal(isAct1ObjectiveComplete(4, 5, 4, 4), false);
  assert.equal(isAct1ObjectiveComplete(5, 5, 4, 4), true);
});

test('save serialization round-trips valid data and rejects malformed payloads', () => {
  const payload = serializeSaveData({
    version: 1,
    savedAt: '2026-12-08T10:00:00.000Z',
    phase: 'act1_playing',
    worldId: 'alba',
    actNumber: 1,
    actTitle: 'Acto I: El Claro del Alba',
    brillanos: 7,
    playerHp: 85,
    playerMaxHp: 100,
    defeatedEnemies: 5,
    playerPos: { x: 3.5, z: -4.2 },
    settings: { ...DEFAULT_SETTINGS, brightness: 1.4, musicEnabled: false },
  });

  const parsed = parseSaveData(payload);
  assert.ok(parsed);
  assert.equal(parsed.brillanos, 7);
  assert.equal(parsed.worldId, 'alba');
  assert.equal(parsed.settings.brightness, 1.4);
  assert.equal(parsed.settings.musicEnabled, false);

  assert.equal(parseSaveData('not-json'), null);
  assert.equal(parseSaveData(JSON.stringify({ version: 99 })), null);
});
