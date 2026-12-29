import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COIN_MAGNET_DURATION,
  COIN_MIN_END_CLEARANCE,
  COIN_MIN_START_CLEARANCE,
  COIN_PICKUP_RADIUS,
  COIN_SAFE_EDGE_MARGIN,
  COIN_STREAK_WINDOW,
  addCoins,
  awardFinishPurse,
  computeFinishPurse,
  createCoinRunState,
  generateTrackCoins,
  getCoinPopupText,
  getWalletCoins,
  respawnTrackCoins,
  setWalletCoins,
  spendCoins,
  stepCoins,
} from './coins';
import { getLiveryById } from './liveries';
import { createCarState, FIXED_DT } from './physics';
import { clearAllTrackRecords, createSaveBackup, validateAndParseBackup } from './storage';
import { TRACKS } from './tracks';

test('All 3 circuits generate deterministic, bounded, balanced coin layouts', () => {
  for (const track of TRACKS) {
    const coinsA = generateTrackCoins(track);
    const coinsB = generateTrackCoins(track);
    assert.deepEqual(coinsA, coinsB, `${track.id} coin layout must be deterministic`);
    assert.ok(coinsA.length >= 24 && coinsA.length <= 36, `${track.id} coin count ${coinsA.length} should be in 24..36`);

    const stdCount = coinsA.filter((c) => c.kind === 'standard' && c.value === 1).length;
    const apexCount = coinsA.filter((c) => c.kind === 'apex' && c.value === 3).length;
    assert.ok(stdCount >= 16, `${track.id} should have standard racing-line coins (got ${stdCount})`);
    assert.ok(apexCount >= 3, `${track.id} should have high-value apex coins (got ${apexCount})`);

    for (let i = 0; i < coinsA.length; i++) {
      const c = coinsA[i];
      const sp = track.samples[c.sampleIndex];
      assert.ok(
        c.s >= COIN_MIN_START_CLEARANCE && c.s <= track.totalLength - COIN_MIN_END_CLEARANCE,
        `${track.id} coin ${c.id} violates start/finish clearance (s=${c.s.toFixed(1)}, len=${track.totalLength.toFixed(1)})`
      );
      assert.ok(
        Math.abs(c.offset) <= sp.roadHalfWidth - COIN_SAFE_EDGE_MARGIN + 0.01,
        `${track.id} coin ${c.id} exceeds road corridor (${Math.abs(c.offset).toFixed(2)} > ${sp.roadHalfWidth - COIN_SAFE_EDGE_MARGIN})`
      );
      // Verify no coins overlap on top of each other
      for (let j = i + 1; j < coinsA.length; j++) {
        const d = Math.hypot(c.x - coinsA[j].x, c.z - coinsA[j].z);
        assert.ok(d >= 5.5, `${track.id} coins ${c.id} and ${coinsA[j].id} too close (${d.toFixed(2)})`);
      }
    }
  }
});

test('Only player collects coins; AI rivals and title demo never trigger pickups', () => {
  const track = TRACKS[0];
  const run = createCoinRunState(track);
  const target = run.coins[0];

  const aiCar = createCarState(track, {
    id: 'ai-1',
    name: 'RIVAL',
    isPlayer: false,
    livery: getLiveryById('riviera-cobalt'),
    gridSlot: 1,
  });
  aiCar.x = target.x;
  aiCar.z = target.z;

  const aiEvents = stepCoins(run, aiCar, true, 1.0, FIXED_DT);
  assert.equal(aiEvents.length, 0, 'AI car must not collect coins');
  assert.equal(target.collected, false);

  const player = createCarState(track, {
    id: 'player',
    name: 'YOU',
    isPlayer: true,
    livery: getLiveryById('scuderia-vermilion'),
    gridSlot: 0,
  });
  player.x = target.x;
  player.z = target.z;

  const demoEvents = stepCoins(run, player, false, 1.0, FIXED_DT);
  assert.equal(demoEvents.length, 0, 'Demo mode (allowPickup=false) must not collect coins');
  assert.equal(target.collected, false);
});

test('Pickup radius, magnet swoop, drift x2, streak window, and double-count guard', () => {
  const track = TRACKS[0];
  const run = createCoinRunState(track);
  const stdCoin = run.coins.find((c) => c.kind === 'standard')!;
  const apexCoin = run.coins.find((c) => c.kind === 'apex')!;

  const player = createCarState(track, {
    id: 'player',
    name: 'YOU',
    isPlayer: true,
    livery: getLiveryById('scuderia-vermilion'),
    gridSlot: 0,
  });

  // Just outside pickup radius
  player.x = stdCoin.x + COIN_PICKUP_RADIUS + 0.15;
  player.z = stdCoin.z;
  assert.equal(stepCoins(run, player, true, 2.0, FIXED_DT).length, 0);

  // Inside radius while NOT drifting -> +1
  player.x = stdCoin.x + COIN_PICKUP_RADIUS - 0.1;
  const ev1 = stepCoins(run, player, true, 2.0, FIXED_DT);
  assert.equal(ev1.length, 1);
  assert.equal(ev1[0].awardedValue, 1);
  assert.equal(ev1[0].driftBonus, 0);
  assert.equal(ev1[0].streak, 1);
  assert.equal(getCoinPopupText(ev1[0]), '+1');
  assert.equal(stdCoin.magnetActive, true);
  assert.equal(stdCoin.magnetTimer, COIN_MAGNET_DURATION);

  // Re-running on same spot must never double-count
  assert.equal(stepCoins(run, player, true, 2.01, FIXED_DT).length, 0);

  // Collect apex coin while actively drifting within streak window -> +6 APEX DRIFT, streak 2
  player.x = apexCoin.x;
  player.z = apexCoin.z;
  player.drifting = true;
  player.speed = 34;
  player.slipAngle = 0.35;
  const ev2 = stepCoins(run, player, true, 2.8, 0.5);
  assert.equal(ev2.length, 1);
  assert.equal(ev2[0].awardedValue, 6);
  assert.equal(ev2[0].driftBonus, 3);
  assert.equal(ev2[0].streak, 2);
  assert.equal(getCoinPopupText(ev2[0]), '+6 APEX DRIFT');
  assert.equal(run.trackCoins, 4);
  assert.equal(run.driftBonusCoins, 3);

  // Magnet swoop completes cleanly
  stepCoins(run, player, true, 3.0, COIN_MAGNET_DURATION + 0.05);
  assert.equal(stdCoin.magnetActive, false);
  assert.equal(apexCoin.magnetActive, false);

  // Streak resets cleanly after COIN_STREAK_WINDOW expires
  stepCoins(run, player, true, 6.0, COIN_STREAK_WINDOW + 0.1);
  assert.equal(run.streak, 0);

  // Respawn coins resets collected & starts pop-in scale animation
  respawnTrackCoins(run);
  assert.equal(stdCoin.collected, false);
  assert.equal(apexCoin.collected, false);
  assert.ok(stdCoin.spawnScale < 0.2);
});

test('Finish purse values and single-payout guard prevent double-counting', () => {
  assert.equal(computeFinishPurse('race', 1, false).totalPurse, 25);
  assert.equal(computeFinishPurse('race', 2, false).totalPurse, 15);
  assert.equal(computeFinishPurse('race', 3, false).totalPurse, 10);
  assert.equal(computeFinishPurse('race', 4, false).totalPurse, 5);
  assert.deepEqual(computeFinishPurse('timetrial', 1, false), { basePurse: 10, pbBonus: 0, totalPurse: 10 });
  assert.deepEqual(computeFinishPurse('timetrial', 1, true), { basePurse: 10, pbBonus: 15, totalPurse: 25 });

  const run = createCoinRunState(TRACKS[0]);
  const first = awardFinishPurse(run, 'timetrial', 1, true);
  assert.equal(first?.totalPurse, 25);
  const second = awardFinishPurse(run, 'timetrial', 1, true);
  assert.equal(second, null, 'second purse call must safely return null');
  assert.equal(run.finishPurse, 25);
});

test('Wallet helpers validate amounts and Save Manager backup supports current and legacy payloads', () => {
  setWalletCoins(0);
  assert.equal(getWalletCoins(), 0);
  assert.equal(addCoins(40), 40);
  assert.equal(addCoins(-10), 40, 'negative add must be ignored');
  assert.equal(addCoins(Number.NaN), 40, 'NaN add must be ignored');

  const okSpend = spendCoins(15);
  assert.deepEqual(okSpend, { ok: true, balance: 25 });
  const badSpend = spendCoins(100);
  assert.deepEqual(badSpend, { ok: false, balance: 25 });

  const records = clearAllTrackRecords({ resetWallet: false });
  assert.equal(getWalletCoins(), 25, 'resetting records without resetWallet keeps coins safe');

  const backup = createSaveBackup(
    records,
    { cameraMode: 'chase', selectedLiveryId: 'scuderia-vermilion', muted: false, graphicsQuality: 'high' },
    getWalletCoins()
  );
  assert.equal(backup.walletCoins, 25);

  const parsedCurrent = validateAndParseBackup(JSON.stringify(backup));
  assert.equal(parsedCurrent.ok, true);
  if (parsedCurrent.ok) {
    assert.equal(parsedCurrent.walletCoins, 25);
    assert.equal(parsedCurrent.hasWalletField, true);
  }

  // Legacy backup omitting walletCoins defaults cleanly to 0 without error
  const legacyObj: Record<string, unknown> = { ...backup };
  delete legacyObj.walletCoins;
  const parsedLegacy = validateAndParseBackup(JSON.stringify(legacyObj));
  assert.equal(parsedLegacy.ok, true);
  if (parsedLegacy.ok) {
    assert.equal(parsedLegacy.walletCoins, 0);
    assert.equal(parsedLegacy.hasWalletField, false);
  }

  // Malformed negative walletCoins is rejected cleanly
  const badBackup = validateAndParseBackup(JSON.stringify({ ...backup, walletCoins: -5 }));
  assert.equal(badBackup.ok, false);

  clearAllTrackRecords({ resetWallet: true });
  assert.equal(getWalletCoins(), 0);
});
