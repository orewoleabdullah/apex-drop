import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONE_CORRIDOR_MIN_WIDTH,
  evaluateLevelResult,
  generateLevelCones,
  generateLevelSlickZones,
  getLevelConfig,
  LEVEL_TIERS,
  LEVELS,
  LIGHTING_MOODS,
  stepCones,
} from './levels';
import { getTrack, getTrackVariant, isOnSlickZone } from './tracks';
import { createCarState, MAX_SPEED, stepCarPhysics } from './physics';
import { getLiveryById, getRivalLiveries } from './liveries';
import {
  createDefaultLevelProgress,
  createSaveBackup,
  getTotalEarnedStars,
  validateAndParseBackup,
} from './storage';
import type { CarInput, LevelRecord, TrackId } from './types';

describe('Championship Ladder (9-level progression)', () => {
  it('defines 9 sequential levels across 3 escalating sunlit tiers', () => {
    assert.equal(LEVELS.length, 9);
    assert.equal(LEVEL_TIERS.length, 3);
    assert.deepEqual(
      LEVELS.map((l) => l.id),
      [1, 2, 3, 4, 5, 6, 7, 8, 9]
    );
    assert.deepEqual(
      LEVEL_TIERS.map((t) => t.id),
      ['club', 'grand-prix', 'apex-master']
    );
    for (const lvl of LEVELS) {
      assert.ok(LIGHTING_MOODS[lvl.mood], `Valid mood for level ${lvl.id}`);
      assert.ok(lvl.coinMultiplier >= 1.0);
    }
    // Check key structural requirements across tiers
    assert.equal(getLevelConfig(4).reversed, true);
    assert.equal(getLevelConfig(6).reversed, true);
    assert.equal(getLevelConfig(7).carCount, 5);
    assert.equal(getLevelConfig(7).playerGridSlot, 4);
    assert.equal(getLevelConfig(9).passRule, 'p1-and-target');
  });

  it('calibrates gold < silver < target times achievable under MAX_SPEED', () => {
    for (const lvl of LEVELS) {
      const variant = getTrackVariant(lvl.trackId, lvl.reversed, lvl.laps);
      const totalDist = variant.totalLength * lvl.laps;
      const theoreticalMinMs = (totalDist / MAX_SPEED) * 1000;

      assert.ok(
        lvl.goldTimeMs < lvl.silverTimeMs && lvl.silverTimeMs < lvl.targetTimeMs,
        `Lv ${lvl.id}: gold (${lvl.goldTimeMs}) < silver (${lvl.silverTimeMs}) < target (${lvl.targetTimeMs})`
      );
      assert.ok(
        lvl.goldTimeMs > theoreticalMinMs * 1.15,
        `Lv ${lvl.id}: goldTimeMs must be physically achievable above raw top-speed minimum`
      );
    }
  });

  it('preserves coordinate conventions and flips kerbs/boost pads on reversed track variants', () => {
    for (const trackId of ['sunburst', 'tangerine', 'alpine'] as TrackId[]) {
      const fwd = getTrack(trackId);
      const rev = getTrackVariant(trackId, true);

      assert.equal(rev.isReversed, true);
      assert.equal(rev.samples.length, fwd.samples.length);
      // Start/finish line stays anchored at index 0
      assert.ok(Math.abs(rev.samples[0].x - fwd.samples[0].x) < 1e-6);
      assert.ok(Math.abs(rev.samples[0].z - fwd.samples[0].z) < 1e-6);
      // Tangent & curvature negated
      assert.ok(Math.abs(rev.samples[0].tx + fwd.samples[0].tx) < 1e-6);
      assert.ok(Math.abs(rev.samples[0].tz + fwd.samples[0].tz) < 1e-6);
      assert.ok(Math.abs(rev.samples[10].curvature + fwd.samples[fwd.samples.length - 10].curvature) < 1e-5);
      // Check right normal = (-tz, tx) so forward x up = right convention holds
      for (let i = 0; i < rev.samples.length; i += 25) {
        const sp = rev.samples[i];
        assert.ok(Math.abs(sp.rx - -sp.tz) < 1e-6);
        assert.ok(Math.abs(sp.rz - sp.tx) < 1e-6);
      }
      // Kerbs & gravel flip sides (use arithmetic sum === 0 to avoid -0 vs +0 Object.is quirk)
      assert.equal(rev.samples[10].kerbSide + fwd.samples[fwd.samples.length - 10].kerbSide, 0);
      assert.equal(rev.samples[10].gravelSide + fwd.samples[fwd.samples.length - 10].gravelSide, 0);
      // Boost pads mirrored in arc-length and lateral offset
      assert.equal(rev.boostPads.length, fwd.boostPads.length);
      if (fwd.boostPads.length > 0) {
        const fPad = fwd.boostPads[0];
        const match = rev.boostPads.find(
          (rp) =>
            Math.abs(rp.sStart - (fwd.totalLength - fPad.sEnd)) < 1e-3 &&
            Math.abs(rp.sEnd - (fwd.totalLength - fPad.sStart)) < 1e-3 &&
            Math.abs(rp.offset + fPad.offset) < 1e-3
        );
        assert.ok(match, `${trackId}: reversed boost pad must mirror arc-length and negate offset`);
      }
    }
  });

  it('places slick zones inside valid track bounds and applies lateral grip multiplier only', () => {
    const lv3 = getLevelConfig(3);
    const track = getTrackVariant(lv3.trackId, lv3.reversed, lv3.laps);
    const zones = generateLevelSlickZones(lv3, track);
    assert.equal(zones.length, lv3.slickCount);
    for (const z of zones) {
      assert.ok(z.sStart >= 46 && z.sEnd <= track.totalLength - 44);
      assert.ok(z.gripMultiplier >= 0.72 && z.gripMultiplier <= 0.78);
      assert.equal(isOnSlickZone(zones, (z.sStart + z.sEnd) * 0.5, z.lateralOffset)?.kind, z.kind);
    }

    // Compare lateral speed bleed on wet slick vs dry asphalt with identical initial lateral velocity
    const z0 = zones[0];
    const midIdx = Math.floor((((z0.sStart + z0.sEnd) * 0.5) / track.totalLength) * track.samples.length);
    const sp = track.samples[midIdx];
    const livery = getLiveryById('scuderia-vermilion');
    const heading = Math.atan2(sp.tx, sp.tz);

    const makeCar = () => {
      const c = createCarState(track, { id: 'p', name: 'TEST', isPlayer: true, livery, gridSlot: 0 });
      c.x = sp.x + sp.rx * z0.lateralOffset;
      c.z = sp.z + sp.rz * z0.lateralOffset;
      c.heading = heading;
      c.sampleIndex = midIdx;
      c.vx = Math.sin(heading) * 35 + sp.rx * 12;
      c.vz = Math.cos(heading) * 35 + sp.rz * 12;
      c.speed = Math.hypot(c.vx, c.vz);
      return c;
    };

    const dryCar = makeCar();
    const wetCar = makeCar();
    const input: CarInput = { throttle: 0.6, brake: 0, steer: 0, drift: false, boostRelease: false };
    stepCarPhysics(dryCar, input, track, 5, [], 1 / 60, []);
    stepCarPhysics(wetCar, input, track, 5, [], 1 / 60, zones);

    assert.equal(dryCar.onSlickZone, null);
    assert.equal(wetCar.onSlickZone, z0.kind);
    // Lower lateral grip on wet slick preserves slightly more sideways slip
    assert.ok(Math.abs(wetCar.lateralSpeed) > Math.abs(dryCar.lateralSpeed));
    // Core heading/steering response unaffected when steer is 0
    assert.ok(Math.abs(wetCar.heading - dryCar.heading) < 0.01);
  });

  it('keeps cone gates wide enough to drive through, clear of start/finish, and non-dead-stop', () => {
    for (const lvl of LEVELS.filter((l) => l.hasConeGates)) {
      const track = getTrackVariant(lvl.trackId, lvl.reversed, lvl.laps);
      const cones = generateLevelCones(lvl, track);
      assert.equal(cones.length, lvl.coneGateCount * 2);
      for (let g = 0; g < cones.length; g += 2) {
        const c1 = cones[g];
        const c2 = cones[g + 1];
        const gap = Math.hypot(c2.x - c1.x, c2.z - c1.z);
        assert.ok(
          gap >= CONE_CORRIDOR_MIN_WIDTH,
          `Lv ${lvl.id} gate ${g / 2}: gap ${gap.toFixed(2)} must be >= ${CONE_CORRIDOR_MIN_WIDTH}`
        );
      }
      // Verify every cone is outside the start/finish exclusion band
      const s0 = track.samples[0];
      for (const cone of cones) {
        const distFromStart = Math.hypot(cone.x - s0.x, cone.z - s0.z);
        assert.ok(distFromStart > 28, `Lv ${lvl.id}: cone too close to start/finish line`);
      }
    }

    // Verify knock physics applies only ~5% scrub and launches cone upward
    const lv5 = getLevelConfig(5);
    const track = getTrackVariant(lv5.trackId, lv5.reversed, lv5.laps);
    const cones = generateLevelCones(lv5, track);
    const target = cones[0];
    const car = createCarState(track, {
      id: 'p',
      name: 'TEST',
      isPlayer: true,
      livery: getLiveryById('scuderia-vermilion'),
      gridSlot: 0,
    });
    car.x = target.x - 0.5;
    car.z = target.z;
    car.heading = 0;
    car.vx = 0;
    car.vz = 40;
    car.speed = 40;
    car.forwardSpeed = 40;

    const result = stepCones(cones, [car], track, 1 / 60);
    assert.equal(result.hits.length, 1);
    assert.equal(target.knocked, true);
    assert.ok(target.vy > 4.0, 'Cone launches upward on knock');
    assert.ok(car.speed >= 37.5 && car.speed <= 38.5, `Minor ~5% scrub expected, got ${car.speed}`);
  });

  it('escalates AI difficulty monotonically with tight rubber-banding cap', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const prev = LEVELS[i - 1].aiProfile;
      const cur = LEVELS[i].aiProfile;
      assert.ok(
        cur.speedScale > prev.speedScale,
        `Lv ${i + 1} speedScale (${cur.speedScale}) should exceed Lv ${i} (${prev.speedScale})`
      );
      assert.ok(cur.rubberBandCap <= 0.06, `Lv ${i + 1} rubberBandCap must stay <= 0.06`);
      assert.ok(cur.reactionJitter <= prev.reactionJitter);
    }
  });

  it('prevents double star bounty payouts using cumulative bitmask on replay', () => {
    const lv1 = getLevelConfig(1);
    const firstRun = evaluateLevelResult(
      lv1,
      { position: 2, finishTimeSec: lv1.silverTimeMs / 1000 - 0.5, runCoins: 40 },
      undefined
    );
    assert.equal(firstRun.passed, true);
    assert.equal(firstRun.starsEarned, 2); // P2 + beat silver
    assert.equal(firstRun.newlyClaimedMask, 0b011);
    assert.equal(firstRun.bountyCoins, lv1.starBounties[0] + lv1.starBounties[1]);
    assert.equal(firstRun.unlockedNext, true);

    // Replaying with identical 2-star result awards ZERO bounty coins
    const replaySame = evaluateLevelResult(
      lv1,
      { position: 2, finishTimeSec: lv1.silverTimeMs / 1000 - 0.5, runCoins: 40 },
      firstRun.updatedRecord
    );
    assert.equal(replaySame.newlyClaimedMask, 0);
    assert.equal(replaySame.bountyCoins, 0);
    assert.equal(replaySame.unlockedNext, false);

    // Replaying and winning P1 under gold awards ONLY Star 3 bounty
    const replayGold = evaluateLevelResult(
      lv1,
      { position: 1, finishTimeSec: lv1.goldTimeMs / 1000 - 0.5, runCoins: 60 },
      replaySame.updatedRecord
    );
    assert.equal(replayGold.starsEarned, 3);
    assert.equal(replayGold.newlyClaimedMask, 0b100);
    assert.equal(replayGold.bountyCoins, lv1.starBounties[2]);
    assert.equal(replayGold.updatedRecord.claimedStarsMask, 0b111);
  });

  it('exports, validates, rejects malformed, and preserves legacy backups for levelProgress', () => {
    const emptyRecords = {
      sunburst: { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
      tangerine: { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
      alpine: { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
    };
    const settings = { cameraMode: 'chase' as const, selectedLiveryId: 'vermilion', muted: false, graphicsQuality: 'high' as const };
    const lvlRec: LevelRecord = { bestStars: 2, bestTimeMs: 52340, bestPosition: 1, claimedStarsMask: 3 };
    const progress = { unlockedLevel: 4, levels: { 1: lvlRec, 2: lvlRec, 3: lvlRec } };
    assert.equal(getTotalEarnedStars(progress), 6);

    const payload = createSaveBackup(emptyRecords, settings, 250, progress);
    const parsed = validateAndParseBackup(JSON.stringify(payload));
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.hasLevelProgressField, true);
      assert.equal(parsed.levelProgress?.unlockedLevel, 4);
      assert.equal(getTotalEarnedStars(parsed.levelProgress!), 6);
    }

    // Legacy backup omitting levelProgress must remain valid
    const legacy = { version: 1, records: emptyRecords, settings, walletCoins: 100 };
    const parsedLegacy = validateAndParseBackup(JSON.stringify(legacy));
    assert.equal(parsedLegacy.ok, true);
    if (parsedLegacy.ok) {
      assert.equal(parsedLegacy.hasLevelProgressField, false);
      assert.equal(parsedLegacy.levelProgress, null);
    }

    // Reject malformed levelProgress values
    const badUnlock = validateAndParseBackup(
      JSON.stringify({ ...payload, levelProgress: { unlockedLevel: 12, levels: {} } })
    );
    assert.equal(badUnlock.ok, false);
    const badStars = validateAndParseBackup(
      JSON.stringify({
        ...payload,
        levelProgress: { unlockedLevel: 2, levels: { 1: { bestStars: 4, bestTimeMs: 1000, bestPosition: 1, claimedStarsMask: 1 } } },
      })
    );
    assert.equal(badStars.ok, false);
    const badMask = validateAndParseBackup(
      JSON.stringify({
        ...payload,
        levelProgress: { unlockedLevel: 2, levels: { 1: { bestStars: 1, bestTimeMs: 1000, bestPosition: 1, claimedStarsMask: 9 } } },
      })
    );
    assert.equal(badMask.ok, false);
    assert.equal(createDefaultLevelProgress().unlockedLevel, 1);
  });

  it('fits Lv 7 P5/5 staggered starting grid cleanly inside reversed Sunburst straight and gives 4 distinct rivals', () => {
    const lv7 = getLevelConfig(7);
    const revTrack = getTrackVariant(lv7.trackId, lv7.reversed, lv7.laps);
    const rivals = getRivalLiveries('scuderia-vermilion', 4);
    assert.equal(rivals.length, 4);
    const uniqueBodies = new Set([getLiveryById('scuderia-vermilion').body, ...rivals.map((r) => r.livery.body)]);
    assert.equal(uniqueBodies.size, 5, 'All 5 cars must have distinct body colors');

    const totalSamples = revTrack.samples.length;
    const laneOffset = 3.1;
    const rowSpacing = 6.2;
    for (let slot = 0; slot < lv7.carCount; slot++) {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -1 : 1;
      const sBack = 9 + row * rowSpacing;
      const idx =
        (totalSamples - Math.round((sBack / revTrack.totalLength) * totalSamples)) % totalSamples;
      const sp = revTrack.samples[idx];
      const lat = col * laneOffset;
      assert.ok(
        Math.abs(lat) + 1.2 < sp.roadHalfWidth,
        `Slot ${slot} lateral offset ${Math.abs(lat)} must stay clear of barrier (${sp.roadHalfWidth})`
      );
    }
  });
});
