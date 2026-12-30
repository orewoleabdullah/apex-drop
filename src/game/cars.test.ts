import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASELINE_CAR_STATS,
  CAR_STAT_BOUNDS,
  CARS,
  DEFAULT_CAR_ID,
  attemptCarPurchase,
  getAffordableUnownedCars,
  getBossCarModelId,
  getCarById,
  getCarPaintOptions,
  getNewlyAffordableCar,
  resolveCarPaint,
  sanitizeCarPaints,
  sanitizeEquippedCarId,
  sanitizeOwnedCarIds,
} from './cars';
import { TIER_BOSSES } from './levels';
import { createCarState, FIXED_DT, stepCarPhysics } from './physics';
import { createSaveBackup, loadAllTrackRecords, validateAndParseBackup } from './storage';
import { TRACKS } from './tracks';

test('All 8 showroom cars have unique IDs/names, bounded stats, and apex-gtr baseline 1.00', () => {
  assert.equal(CARS.length, 8, 'Catalog must contain exactly 8 vehicles');
  const ids = new Set<string>();
  const names = new Set<string>();

  for (const car of CARS) {
    assert.ok(!ids.has(car.id), `Duplicate car ID: ${car.id}`);
    assert.ok(!names.has(car.name), `Duplicate car name: ${car.name}`);
    ids.add(car.id);
    names.add(car.name);

    assert.ok(Number.isInteger(car.price) && car.price >= 0, `Invalid price on ${car.id}`);
    assert.ok(getCarPaintOptions(car.id).length >= 8, `${car.id} should have rich paint options`);

    (Object.keys(CAR_STAT_BOUNDS) as Array<keyof typeof CAR_STAT_BOUNDS>).forEach((k) => {
      const val = car.stats[k];
      const b = CAR_STAT_BOUNDS[k];
      assert.ok(
        val >= b.min && val <= b.max,
        `${car.id}.${k}=${val} must lie in [${b.min}, ${b.max}]`
      );
    });
  }

  const starter = getCarById(DEFAULT_CAR_ID);
  assert.equal(starter.id, 'apex-gtr');
  assert.equal(starter.price, 0);
  assert.deepEqual(starter.stats, BASELINE_CAR_STATS);

  const hyper = getCarById('molsheim-w16');
  assert.equal(hyper.carClass, 'HYPER');
  assert.equal(hyper.hasActiveWing, true);

  // Verify tier bosses map cleanly with Helena in Molsheim W16 Veyra
  assert.equal(TIER_BOSSES.club.carModelId, 'bavaria-m4c');
  assert.equal(TIER_BOSSES.pro.carModelId, 'kuro-s15z');
  assert.equal(TIER_BOSSES['grand-prix'].carModelId, 'vipera-c8r');
  assert.equal(TIER_BOSSES['apex-master'].carModelId, 'toro-v12');
  assert.equal(TIER_BOSSES.legend.carModelId, 'molsheim-w16');
  assert.equal(getBossCarModelId('legend'), 'molsheim-w16');
});

test('attemptCarPurchase is atomic: prevents negatives, duplicates, and invalid IDs', () => {
  // Successful purchase deducts exact price, adds car, and auto-equips
  const okRes = attemptCarPurchase('bavaria-m4c', 500, ['apex-gtr'], 'apex-gtr');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.walletCoins, 150);
  assert.deepEqual(okRes.ownedCarIds, ['apex-gtr', 'bavaria-m4c']);
  assert.equal(okRes.equippedCarId, 'bavaria-m4c');

  // Duplicate purchase blocked with zero double-charge
  const dupRes = attemptCarPurchase('bavaria-m4c', okRes.walletCoins, okRes.ownedCarIds, 'bavaria-m4c');
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.reason, 'already-owned');
  assert.equal(dupRes.walletCoins, 150);

  // Insufficient funds blocked cleanly
  const poorRes = attemptCarPurchase('molsheim-w16', 1000, ['apex-gtr'], 'apex-gtr');
  assert.equal(poorRes.ok, false);
  assert.equal(poorRes.reason, 'insufficient-funds');
  assert.equal(poorRes.walletCoins, 1000);
  assert.deepEqual(poorRes.ownedCarIds, ['apex-gtr']);
  assert.equal(poorRes.equippedCarId, 'apex-gtr');

  // Negative / NaN balances clamped safely to 0
  const negRes = attemptCarPurchase('bavaria-m4c', -999, ['apex-gtr'], 'apex-gtr');
  assert.equal(negRes.ok, false);
  assert.equal(negRes.walletCoins, 0);

  const nanRes = attemptCarPurchase('bavaria-m4c', Number.NaN, ['apex-gtr'], 'apex-gtr');
  assert.equal(nanRes.ok, false);
  assert.equal(nanRes.walletCoins, 0);

  // Invalid car ID blocked cleanly
  const badIdRes = attemptCarPurchase('not-a-real-car', 99999, ['apex-gtr'], 'apex-gtr');
  assert.equal(badIdRes.ok, false);
  assert.equal(badIdRes.reason, 'invalid-car');
  assert.equal(badIdRes.walletCoins, 99999);
});

test('Sanitizers enforce starter ownership, valid equipped IDs, and valid paint choices', () => {
  const owned = sanitizeOwnedCarIds(['fake', 'toro-v12', 'toro-v12', 123, null]);
  assert.deepEqual(owned, ['apex-gtr', 'toro-v12']);

  assert.equal(sanitizeEquippedCarId('toro-v12', owned), 'toro-v12');
  assert.equal(sanitizeEquippedCarId('molsheim-w16', owned), 'apex-gtr');
  assert.equal(sanitizeEquippedCarId('nonexistent', owned), 'apex-gtr');

  const validPaint = getCarPaintOptions('toro-v12')[1].id;
  const paints = sanitizeCarPaints({
    'toro-v12': validPaint,
    'apex-gtr': 'invalid-paint-id',
    bogus: 'scuderia-vermilion',
  });
  assert.deepEqual(paints, { 'toro-v12': validPaint });
  assert.equal(resolveCarPaint('toro-v12', validPaint).id, validPaint);
  assert.equal(resolveCarPaint('toro-v12', 'missing').id, getCarById('toro-v12').factoryPaint.id);
});

test('Affordable car helpers detect thresholds accurately', () => {
  assert.equal(getAffordableUnownedCars(0, ['apex-gtr']).length, 0);
  assert.equal(getAffordableUnownedCars(349, ['apex-gtr']).length, 0);
  assert.equal(getAffordableUnownedCars(350, ['apex-gtr']).map((c) => c.id).join(','), 'bavaria-m4c');

  const crossed = getNewlyAffordableCar(300, 420, ['apex-gtr']);
  assert.equal(crossed?.id, 'bavaria-m4c');
  assert.equal(getNewlyAffordableCar(300, 420, ['apex-gtr', 'bavaria-m4c']), null);
  assert.equal(getNewlyAffordableCar(400, 450, ['apex-gtr']), null);
});

test('Backup export/import preserves garage fields and tolerates legacy backups', () => {
  const backup = createSaveBackup(loadAllTrackRecords(), {
    graphicsQuality: 'high',
    cameraMode: 'chase',
    muted: false,
    selectedLiveryId: 'vermilion-1',
  });
  const parsedCurrent = validateAndParseBackup(JSON.stringify({
    ...backup,
    ownedCarIds: ['apex-gtr', 'kuro-s15z', 'exploit-car'],
    equippedCarId: 'molsheim-w16', // unowned exploit should sanitize to apex-gtr
    carPaints: { 'kuro-s15z': 'scuderia-vermilion', bad: 'scuderia-vermilion' },
  }));
  assert.equal(parsedCurrent.ok, true);
  if (parsedCurrent.ok) {
    assert.equal(parsedCurrent.hasGarageFields, true);
    assert.deepEqual(parsedCurrent.ownedCarIds, ['apex-gtr', 'kuro-s15z']);
    assert.equal(parsedCurrent.equippedCarId, 'apex-gtr');
    assert.deepEqual(parsedCurrent.carPaints, { 'kuro-s15z': 'scuderia-vermilion' });
  }

  // Legacy backup without garage fields
  const legacyRaw = JSON.stringify({
    version: 1,
    exportedAt: '2026-01-01T00:00:00.000Z',
    records: {},
    settings: { graphicsQuality: 'high', cameraMode: 'chase', muted: false, trackId: 'sunburst', liveryId: 'vermilion-1' },
  });
  const parsedLegacy = validateAndParseBackup(legacyRaw);
  assert.equal(parsedLegacy.ok, true);
  if (parsedLegacy.ok) {
    assert.equal(parsedLegacy.hasGarageFields, false);
  }
});

test('Upgraded car stat multipliers measurably outperform apex-gtr baseline while baseline stays identical', () => {
  const track = TRACKS[0];
  const basePaint = getCarById('apex-gtr').factoryPaint;
  const livery = {
    id: basePaint.id,
    name: basePaint.name,
    body: basePaint.body,
    stripe: basePaint.stripe,
    accent: basePaint.accent,
    number: basePaint.number,
  };
  const baseCar = createCarState(track, { id: 'p1', name: 'P1', isPlayer: true, livery, gridSlot: 0, carModelId: 'apex-gtr' });
  const explicitBaseCar = createCarState(track, { id: 'p2', name: 'P2', isPlayer: true, livery, gridSlot: 0, carModelId: 'apex-gtr' });
  const hyperCar = createCarState(track, { id: 'p3', name: 'P3', isPlayer: true, livery, gridSlot: 0, carModelId: 'molsheim-w16' });

  const input = { throttle: 1, brake: 0, steer: 0, drift: false, boostRelease: false, boostPressed: false };
  const hyperStats = getCarById('molsheim-w16').stats;

  for (let i = 0; i < 180; i++) {
    const t = i * FIXED_DT;
    stepCarPhysics(baseCar, input, track, t, [], FIXED_DT);
    stepCarPhysics(explicitBaseCar, input, track, t, [], FIXED_DT, undefined, BASELINE_CAR_STATS);
    stepCarPhysics(hyperCar, input, track, t, [], FIXED_DT, undefined, hyperStats);
  }

  assert.equal(baseCar.speed, explicitBaseCar.speed, 'Default stats must match BASELINE_CAR_STATS identically');
  assert.ok(hyperCar.speed > baseCar.speed * 1.05, `Hypercar (${hyperCar.speed.toFixed(1)}) should out-accelerate baseline (${baseCar.speed.toFixed(1)})`);
});
