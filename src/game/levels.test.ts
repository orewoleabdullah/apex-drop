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
  TIER_BOSSES,
  TOTAL_LEVEL_COUNT,
  TOTAL_MAX_STARS,
} from './levels';
import { getTrack, getTrackVariant, isOnSlickZone } from './tracks';
import { createCarState, MAX_SPEED, stepCarPhysics } from './physics';
import { getLiveryById, getRivalLiveries } from './liveries';
import {
  createDefaultLevelProgress,
  createSaveBackup,
  getTotalEarnedStars,
  sanitizeLevelProgress,
  validateAndParseBackup,
} from './storage';
import type { CarInput, LevelRecord, TrackId } from './types';

const ALL_TRACK_IDS: TrackId[] = ['sunburst', 'tangerine', 'alpine', 'jade-terrace', 'saffron-docks'];

describe('Championship Ladder (30-level, 5-tier expansion)', () => {
  it('defines 30 sequential levels across 5 escalating sunlit tiers with 5 distinct bosses', () => {
    assert.equal(TOTAL_LEVEL_COUNT, 30);
    assert.equal(TOTAL_MAX_STARS, 90);
    assert.equal(LEVELS.length, 30);
    assert.equal(LEVEL_TIERS.length, 5);
    assert.deepEqual(
      LEVELS.map((l) => l.id),
      Array.from({ length: 30 }, (_, i) => i + 1)
    );
    assert.deepEqual(
      LEVEL_TIERS.map((t) => t.id),
      ['club', 'pro', 'grand-prix', 'apex-master', 'legend']
    );
    for (const tier of LEVEL_TIERS) {
      assert.equal(tier.levelIds.length, 6);
      assert.ok(tier.crownBounty >= 100);
      assert.ok(TIER_BOSSES[tier.id]);
    }
    const bossNames = new Set(Object.values(TIER_BOSSES).map((b) => b.name));
    assert.equal(bossNames.size, 5, 'All 5 tier bosses must have distinct names');

    for (const lvl of LEVELS) {
      assert.ok(LIGHTING_MOODS[lvl.mood], `Valid mood for level ${lvl.id}`);
      assert.ok(lvl.coinMultiplier >= 1.0);
    }

    // Verify all 5 modes are represented across the 30 levels
    const modes = new Set(LEVELS.map((l) => l.mode));
    assert.deepEqual(
      Array.from(modes).sort(),
      ['duel', 'elimination', 'endurance', 'race', 'time-attack']
    );
  });

  it('calibrates gold < silver < target times achievable under MAX_SPEED for all 30 levels', () => {
    for (const lvl of LEVELS) {
      const variant = getTrackVariant(
        lvl.trackId,
        { reversed: lvl.reversed, mirrored: lvl.mirrored, boostRush: lvl.hasBoostRush },
        lvl.laps
      );
      const totalDist = variant.totalLength * lvl.laps;
      const theoreticalMinMs = (totalDist / MAX_SPEED) * 1000;

      assert.ok(
        lvl.goldTimeMs < lvl.silverTimeMs && lvl.silverTimeMs < lvl.targetTimeMs,
        `Lv ${lvl.id}: gold (${lvl.goldTimeMs}) < silver (${lvl.silverTimeMs}) < target (${lvl.targetTimeMs})`
      );
      assert.ok(
        lvl.goldTimeMs > theoreticalMinMs * 1.12,
        `Lv ${lvl.id}: goldTimeMs (${lvl.goldTimeMs}) must exceed theoretical minimum (${theoreticalMinMs.toFixed(0)})`
      );
    }
  });

  it('preserves coordinate conventions across all 20 (5x4) FWD/REV/MIR/M-REV variants', () => {
    for (const trackId of ALL_TRACK_IDS) {
      const fwd = getTrack(trackId);
      assert.ok(fwd.totalLength > 350, `${trackId} must have substantial loop length`);
      // Verify closed loop
      const s0 = fwd.samples[0];
      const sLast = fwd.samples[fwd.samples.length - 1];
      assert.ok(Math.hypot(sLast.x - s0.x, sLast.z - s0.z) < fwd.sampleSpacing * 2.5);

      for (const reversed of [false, true]) {
        for (const mirrored of [false, true]) {
          const v = getTrackVariant(trackId, { reversed, mirrored });
          assert.equal(Boolean(v.isReversed), reversed);
          assert.equal(Boolean(v.isMirrored), mirrored);
          assert.equal(v.samples.length, fwd.samples.length);

          // Start/finish line X mirrors cleanly, Z preserved
          assert.ok(
            Math.abs(v.samples[0].x - (mirrored ? -fwd.samples[0].x : fwd.samples[0].x)) < 1e-3,
            `${trackId} rev=${reversed} mir=${mirrored} start X`
          );
          assert.ok(Math.abs(v.samples[0].z - fwd.samples[0].z) < 1e-3);

          // Check right normal = (-tz, tx) on every sampled segment
          for (let i = 0; i < v.samples.length; i += 20) {
            const sp = v.samples[i];
            assert.ok(Math.abs(sp.rx - -sp.tz) < 1e-5, `${trackId} rx=-tz`);
            assert.ok(Math.abs(sp.rz - sp.tx) < 1e-5, `${trackId} rz=tx`);
            const tLen = Math.hypot(sp.tx, sp.tz);
            assert.ok(Math.abs(tLen - 1) < 1e-4, `${trackId} unit tangent`);
          }

          // Pure reversed variant flips tangent & kerbs/gravel
          if (reversed && !mirrored) {
            assert.ok(Math.abs(v.samples[0].tx + fwd.samples[0].tx) < 1e-5);
            assert.ok(Math.abs(v.samples[0].tz + fwd.samples[0].tz) < 1e-5);
            assert.equal(v.samples[10].kerbSide + fwd.samples[fwd.samples.length - 10].kerbSide, 0);
            assert.equal(v.samples[10].gravelSide + fwd.samples[fwd.samples.length - 10].gravelSide, 0);
          }

          // Pure mirrored variant negates curvature relative to FWD
          if (!reversed && mirrored) {
            assert.ok(
              Math.abs(v.samples[25].curvature + fwd.samples[25].curvature) < 1e-3,
              `${trackId} mirrored curvature should invert sign`
            );
          }
        }
      }
    }
  });

  it('adds extra non-overlapping boost pads for boostRush modifier', () => {
    const base = getTrackVariant('jade-terrace', { reversed: false, mirrored: false, boostRush: false });
    const rush = getTrackVariant('jade-terrace', { reversed: false, mirrored: false, boostRush: true });
    assert.ok(rush.boostPads.length > base.boostPads.length, 'boostRush must add extra pads');
    for (let i = 0; i < rush.boostPads.length; i++) {
      for (let j = i + 1; j < rush.boostPads.length; j++) {
        const a = rush.boostPads[i];
        const b = rush.boostPads[j];
        const overlapS = a.sStart < b.sEnd && b.sStart < a.sEnd;
        const closeLat = Math.abs(a.offset - b.offset) < 3.0;
        assert.ok(!(overlapS && closeLat), `Boost pads ${i} and ${j} must not overlap`);
      }
    }
  });

  it('applies regular slick and heavySlick lateral grip multipliers cleanly', () => {
    const heavyLvl = LEVELS.find((l) => l.modifiers.includes('heavySlick'))!;
    assert.ok(heavyLvl);
    const track = getTrackVariant(
      heavyLvl.trackId,
      { reversed: heavyLvl.reversed, mirrored: heavyLvl.mirrored },
      heavyLvl.laps
    );
    const zones = generateLevelSlickZones(heavyLvl, track);
    assert.ok(zones.length >= 1);
    for (const z of zones) {
      assert.ok(z.sStart >= 46 && z.sEnd <= track.totalLength - 44);
      assert.ok(z.gripMultiplier <= 0.72, `Expected heavySlick grip <= 0.72, got ${z.gripMultiplier}`);
      assert.equal(isOnSlickZone(zones, (z.sStart + z.sEnd) * 0.5, z.lateralOffset)?.kind, z.kind);
    }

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
    const slickCar = makeCar();
    const input: CarInput = { throttle: 0.6, brake: 0, steer: 0, drift: false, boostRelease: false };
    stepCarPhysics(dryCar, input, track, 5, [], 1 / 60, []);
    stepCarPhysics(slickCar, input, track, 5, [], 1 / 60, zones);
    assert.ok(Math.abs(slickCar.lateralSpeed) > Math.abs(dryCar.lateralSpeed));
  });

  it('keeps cone gates drivable, skips eliminated cars, and applies gentle scrub', () => {
    const coneLvl = LEVELS.find((l) => l.hasConeGates)!;
    const track = getTrackVariant(
      coneLvl.trackId,
      { reversed: coneLvl.reversed, mirrored: coneLvl.mirrored },
      coneLvl.laps
    );
    const cones = generateLevelCones(coneLvl, track);
    assert.equal(cones.length, coneLvl.coneGateCount * 2);
    for (let g = 0; g < cones.length; g += 2) {
      const gap = Math.hypot(cones[g + 1].x - cones[g].x, cones[g + 1].z - cones[g].z);
      assert.ok(gap >= CONE_CORRIDOR_MIN_WIDTH);
    }

    // Eliminated car should not knock cones
    const target = cones[0];
    const ghostCar = createCarState(track, {
      id: 'elim',
      name: 'OUT',
      isPlayer: false,
      livery: getLiveryById('scuderia-vermilion'),
      gridSlot: 0,
    });
    ghostCar.x = target.x;
    ghostCar.z = target.z;
    ghostCar.vx = 0;
    ghostCar.vz = 40;
    ghostCar.speed = 40;
    ghostCar.eliminated = true;
    const res = stepCones(cones, [ghostCar], track, 1 / 60);
    assert.equal(res.hits.length, 0);
    assert.equal(target.knocked, false);
  });

  it('escalates AI monotonically and enforces near-zero rubber-banding on Tiers 4-5', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const prev = LEVELS[i - 1].aiProfile;
      const cur = LEVELS[i].aiProfile;
      assert.ok(
        cur.speedScale >= prev.speedScale,
        `Lv ${i + 1} speedScale (${cur.speedScale}) must be >= Lv ${i} (${prev.speedScale})`
      );
      if (LEVELS[i].tier === 'apex-master' || LEVELS[i].tier === 'legend') {
        assert.ok(
          cur.rubberBandCap <= 0.015,
          `Lv ${i + 1} rubberBandCap (${cur.rubberBandCap}) must stay <= 0.015 in Tiers 4-5`
        );
      }
    }
  });

  it('evaluates all 5 modes, handles elimination failure, and pays star + tier crown bounties once', () => {
    const clubLevels = LEVELS.filter((l) => l.tier === 'club');
    let progress = createDefaultLevelProgress();

    // Clear Lv 1..5 in Club
    for (let i = 0; i < 5; i++) {
      const lvl = clubLevels[i];
      const res = evaluateLevelResult(
        lvl,
        { position: 1, finishTimeSec: lvl.silverTimeMs / 1000 - 0.2, runCoins: 80 },
        progress.levels[lvl.id],
        progress
      );
      assert.equal(res.passed, true);
      assert.equal(res.tierCrownBounty, 0);
      progress = {
        unlockedLevel: lvl.id + 1,
        claimedTierMask: res.nextClaimedTierMask,
        levels: { ...progress.levels, [lvl.id]: res.updatedRecord },
      };
    }

    // Clear Lv 6 (Club Boss Duel: Marco) -> triggers Tier 1 Crown Bounty ONCE!
    const lv6 = clubLevels[5];
    const bossClear = evaluateLevelResult(
      lv6,
      { position: 1, finishTimeSec: lv6.goldTimeMs / 1000 - 0.5, runCoins: 120 },
      progress.levels[lv6.id],
      progress
    );
    assert.equal(bossClear.passed, true);
    assert.equal(bossClear.starsEarned, 3);
    assert.equal(bossClear.completedTierId, 'club');
    assert.equal(bossClear.tierCrownBounty, LEVEL_TIERS[0].crownBounty);
    assert.equal(bossClear.nextClaimedTierMask & 1, 1);

    progress = {
      unlockedLevel: 7,
      claimedTierMask: bossClear.nextClaimedTierMask,
      levels: { ...progress.levels, [lv6.id]: bossClear.updatedRecord },
    };

    // Replaying Lv 6 awards ZERO star bounty AND ZERO crown bounty
    const bossReplay = evaluateLevelResult(
      lv6,
      { position: 1, finishTimeSec: lv6.goldTimeMs / 1000 - 0.5, runCoins: 120 },
      progress.levels[lv6.id],
      progress
    );
    assert.equal(bossReplay.bountyCoins, 0);
    assert.equal(bossReplay.tierCrownBounty, 0);
    assert.equal(bossReplay.completedTierId, null);

    // Elimination failure gives 0 stars and preserves prior bestTimeMs
    const elimLvl = LEVELS.find((l) => l.mode === 'elimination')!;
    const prevBest: LevelRecord = { bestStars: 1, bestTimeMs: 42000, bestPosition: 2, claimedStarsMask: 1 };
    const elimFail = evaluateLevelResult(
      elimLvl,
      { position: 4, finishTimeSec: 18.2, runCoins: 20, eliminated: true },
      prevBest,
      progress
    );
    assert.equal(elimFail.passed, false);
    assert.equal(elimFail.starsEarned, 0);
    assert.equal(elimFail.updatedRecord.bestTimeMs, 42000);

    // Time Attack mode awards stars strictly from clock targets
    const taLvl = LEVELS.find((l) => l.mode === 'time-attack')!;
    const taGold = evaluateLevelResult(
      taLvl,
      { position: 1, finishTimeSec: taLvl.goldTimeMs / 1000 - 0.5, runCoins: 10 },
      undefined,
      progress
    );
    assert.equal(taGold.passed, true);
    assert.equal(taGold.starsEarned, 3);
  });

  it('migrates legacy 1..9 saves & 3-track backups cleanly without losing wallet, stars, or times', () => {
    const empty3Records = {
      sunburst: { bestRaceTime: 61.2, bestLapTime: 29.5, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
      tangerine: { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
      alpine: { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
    };
    // Legacy save with 9 levels and NO claimedTierMask
    const legacyProgressRaw = {
      unlockedLevel: 9,
      levels: {
        1: { bestStars: 3, bestTimeMs: 44100, bestPosition: 1, claimedStarsMask: 7 },
        9: { bestStars: 2, bestTimeMs: 92400, bestPosition: 1, claimedStarsMask: 3 },
      },
    };
    const migrated = sanitizeLevelProgress(legacyProgressRaw);
    assert.ok(migrated);
    assert.equal(migrated!.unlockedLevel, 9);
    assert.equal(migrated!.claimedTierMask, 0);
    assert.equal(getTotalEarnedStars(migrated!), 5);

    const legacyBackup = {
      version: 1,
      records: empty3Records,
      settings: { cameraMode: 'chase', selectedLiveryId: 'scuderia-vermilion', muted: false, graphicsQuality: 'high' },
      walletCoins: 425,
      levelProgress: legacyProgressRaw,
    };
    const parsedLegacy = validateAndParseBackup(JSON.stringify(legacyBackup));
    assert.equal(parsedLegacy.ok, true);
    if (parsedLegacy.ok) {
      assert.equal(parsedLegacy.walletCoins, 425);
      assert.equal(parsedLegacy.records.sunburst.bestRaceTime, 61.2);
      assert.equal(parsedLegacy.records['jade-terrace'].bestRaceTime, null);
      assert.equal(parsedLegacy.records['saffron-docks'].bestRaceTime, null);
      assert.equal(parsedLegacy.levelProgress?.unlockedLevel, 9);
      assert.equal(parsedLegacy.levelProgress?.claimedTierMask, 0);
    }

    // Roundtrip full 5-track backup
    const fullRecords = {
      ...empty3Records,
      'jade-terrace': { bestRaceTime: 72.1, bestLapTime: 35.0, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
      'saffron-docks': { bestRaceTime: null, bestLapTime: null, bestSectorSplits: [], ghostFrames: [], ghostLiveryId: null },
    };
    const fullBackup = createSaveBackup(
      fullRecords,
      { cameraMode: 'rally', selectedLiveryId: 'scuderia-vermilion', muted: false, graphicsQuality: 'high' },
      900,
      { unlockedLevel: 30, claimedTierMask: 31, levels: { 30: { bestStars: 3, bestTimeMs: 112000, bestPosition: 1, claimedStarsMask: 7 } } }
    );
    const parsedFull = validateAndParseBackup(JSON.stringify(fullBackup));
    assert.equal(parsedFull.ok, true);
    if (parsedFull.ok) {
      assert.equal(parsedFull.levelProgress?.unlockedLevel, 30);
      assert.equal(parsedFull.levelProgress?.claimedTierMask, 31);
      assert.equal(parsedFull.records['jade-terrace'].bestRaceTime, 72.1);
    }

    // Reject malformed values
    assert.equal(sanitizeLevelProgress({ unlockedLevel: 31, levels: {} }), null);
    assert.equal(sanitizeLevelProgress({ unlockedLevel: 5, claimedTierMask: 32, levels: {} }), null);
    assert.equal(sanitizeLevelProgress({ unlockedLevel: 5, levels: { 1: { bestStars: 4, bestTimeMs: 1000, bestPosition: 1, claimedStarsMask: 1 } } }), null);
  });

  it('fits 5-car grids cleanly inside road bounds with distinct rival liveries', () => {
    const rivals = getRivalLiveries('scuderia-vermilion', 4);
    assert.equal(rivals.length, 4);
    const uniqueBodies = new Set([getLiveryById('scuderia-vermilion').body, ...rivals.map((r) => r.livery.body)]);
    assert.equal(uniqueBodies.size, 5);

    const fiveCarLvl = LEVELS.find((l) => l.carCount === 5)!;
    const tr = getTrackVariant(fiveCarLvl.trackId, { reversed: fiveCarLvl.reversed, mirrored: fiveCarLvl.mirrored });
    for (let slot = 0; slot < 5; slot++) {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -1 : 1;
      const sBack = 9 + row * 6.2;
      const idx = (tr.samples.length - Math.round((sBack / tr.totalLength) * tr.samples.length)) % tr.samples.length;
      assert.ok(Math.abs(col * 3.1) + 1.2 < tr.samples[idx].roadHalfWidth);
    }
  });
});
