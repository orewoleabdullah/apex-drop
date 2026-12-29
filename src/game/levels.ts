import { MAX_SPEED } from './physics';
import { getTrackVariant } from './tracks';
import type {
  AiDifficultyProfile,
  CarState,
  ConeState,
  LevelProgressState,
  LevelRecord,
  LevelStarCriterion,
  LevelTierId,
  LightingMoodId,
  SlickKind,
  SlickZoneDef,
  Track,
  TrackId,
} from './types';

export interface LevelTierMeta {
  id: LevelTierId;
  label: string;
  moodLabel: string;
  mood: LightingMoodId;
  accentHex: string;
  levelIds: readonly number[];
}

export const LEVEL_TIERS: readonly LevelTierMeta[] = [
  {
    id: 'club',
    label: 'CLUB',
    moodLabel: 'Morning Sunlight',
    mood: 'morning',
    accentHex: '#1C9B68',
    levelIds: [1, 2, 3],
  },
  {
    id: 'grand-prix',
    label: 'GRAND PRIX',
    moodLabel: 'Golden Afternoon',
    mood: 'afternoon',
    accentHex: '#1E4ED8',
    levelIds: [4, 5, 6],
  },
  {
    id: 'apex-master',
    label: 'APEX MASTER',
    moodLabel: 'Alpenglow Dusk',
    mood: 'alpenglow',
    accentHex: '#E6392E',
    levelIds: [7, 8, 9],
  },
];

export interface LightingMoodConfig {
  id: LightingMoodId;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
}

export const LIGHTING_MOODS: Record<LightingMoodId, LightingMoodConfig> = {
  morning: {
    id: 'morning',
    skyTop: '#4A9EE6',
    skyHorizon: '#FFF1D4',
    fogColor: '#EFE4CE',
    fogNear: 260,
    fogFar: 740,
    sunColor: '#FFF7E4',
    sunIntensity: 2.35,
    sunPosition: [140, 215, 110],
    hemiSky: '#DDF2FF',
    hemiGround: '#B8AD92',
    hemiIntensity: 1.08,
  },
  afternoon: {
    id: 'afternoon',
    skyTop: '#3B7FC9',
    skyHorizon: '#FFE0B0',
    fogColor: '#EBD3AF',
    fogNear: 250,
    fogFar: 710,
    sunColor: '#FFE8BE',
    sunIntensity: 2.5,
    sunPosition: [-155, 170, 125],
    hemiSky: '#CBE5FF',
    hemiGround: '#A98A69',
    hemiIntensity: 1.02,
  },
  alpenglow: {
    id: 'alpenglow',
    skyTop: '#4D68A8',
    skyHorizon: '#F9C4A0',
    fogColor: '#E8BEB0',
    fogNear: 240,
    fogFar: 690,
    sunColor: '#FFD3B0',
    sunIntensity: 2.45,
    sunPosition: [-190, 138, -80],
    hemiSky: '#F0D5CE',
    hemiGround: '#8D7D7E',
    hemiIntensity: 1.05,
  },
};

export type LevelPassRule = 'top3' | 'top2' | 'p1-or-target' | 'p1' | 'p1-and-target';

export interface LevelConfig {
  id: number;
  code: string;
  tier: LevelTierId;
  mood: LightingMoodId;
  name: string;
  trackId: TrackId;
  reversed: boolean;
  laps: number;
  carCount: number;
  playerGridSlot: number;
  coinMultiplier: number;
  coinTarget: number;
  passRule: LevelPassRule;
  star2CoinMode?: boolean;
  aiProfile: AiDifficultyProfile;
  hasSlickZones: boolean;
  slickKind: SlickKind;
  slickCount: number;
  hasConeGates: boolean;
  coneGateCount: number;
  coneTightness: number; // 0 = wide, 1 = tighter (still >= 2.6x car width)
  starBounties: readonly [number, number, number];
  targetTimeMs: number;
  silverTimeMs: number;
  goldTimeMs: number;
}

interface RawLevelDef {
  id: number;
  tier: LevelTierId;
  mood: LightingMoodId;
  name: string;
  trackId: TrackId;
  reversed: boolean;
  laps: number;
  carCount: number;
  playerGridSlot: number;
  coinMultiplier: number;
  coinTarget: number;
  passRule: LevelPassRule;
  star2CoinMode?: boolean;
  aiProfile: AiDifficultyProfile;
  hasSlickZones: boolean;
  slickKind: SlickKind;
  slickCount: number;
  hasConeGates: boolean;
  coneGateCount: number;
  coneTightness: number;
  starBounties: readonly [number, number, number];
  avgSpeedRatioGold: number;
  avgSpeedRatioSilver: number;
  avgSpeedRatioTarget: number;
}

function roundToHalfSecondMs(ms: number): number {
  return Math.round(ms / 500) * 500;
}

function computeCalibratedTimes(def: RawLevelDef): {
  targetTimeMs: number;
  silverTimeMs: number;
  goldTimeMs: number;
} {
  const track = getTrackVariant(def.trackId, def.reversed, def.laps);
  const totalDist = track.totalLength * def.laps;
  const launchOverheadSec = 1.6;
  const toMs = (speedRatio: number) =>
    roundToHalfSecondMs((totalDist / (MAX_SPEED * speedRatio) + launchOverheadSec) * 1000);

  const goldTimeMs = toMs(def.avgSpeedRatioGold);
  const silverTimeMs = Math.max(goldTimeMs + 3000, toMs(def.avgSpeedRatioSilver));
  const targetTimeMs = Math.max(silverTimeMs + 3500, toMs(def.avgSpeedRatioTarget));
  return { targetTimeMs, silverTimeMs, goldTimeMs };
}

const RAW_LEVELS: readonly RawLevelDef[] = [
  // Tier 1 — CLUB (Morning Sunlight)
  {
    id: 1,
    tier: 'club',
    mood: 'morning',
    name: 'COASTAL WARMUP',
    trackId: 'sunburst',
    reversed: false,
    laps: 2,
    carCount: 4,
    playerGridSlot: 1, // P2/4
    coinMultiplier: 1.0,
    coinTarget: 10,
    passRule: 'top3',
    aiProfile: {
      speedScale: 0.78,
      cornerBravery: 0.72,
      linePrecision: 0.08,
      boostSkill: 0.08,
      reactionJitter: 0.9,
      rubberBandCap: 0.06,
    },
    hasSlickZones: false,
    slickKind: 'wet',
    slickCount: 0,
    hasConeGates: false,
    coneGateCount: 0,
    coneTightness: 0,
    starBounties: [15, 20, 30],
    avgSpeedRatioGold: 0.74,
    avgSpeedRatioSilver: 0.67,
    avgSpeedRatioTarget: 0.60,
  },
  {
    id: 2,
    tier: 'club',
    mood: 'morning',
    name: 'CANYON GROOVE',
    trackId: 'tangerine',
    reversed: false,
    laps: 2,
    carCount: 4,
    playerGridSlot: 2, // P3/4
    coinMultiplier: 1.1,
    coinTarget: 14,
    passRule: 'top3',
    star2CoinMode: true,
    aiProfile: {
      speedScale: 0.82,
      cornerBravery: 0.76,
      linePrecision: 0.16,
      boostSkill: 0.16,
      reactionJitter: 0.75,
      rubberBandCap: 0.06,
    },
    hasSlickZones: false,
    slickKind: 'dust',
    slickCount: 0,
    hasConeGates: false,
    coneGateCount: 0,
    coneTightness: 0,
    starBounties: [15, 20, 30],
    avgSpeedRatioGold: 0.69,
    avgSpeedRatioSilver: 0.62,
    avgSpeedRatioTarget: 0.56,
  },
  {
    id: 3,
    tier: 'club',
    mood: 'morning',
    name: 'ALPINE SPRINT',
    trackId: 'alpine',
    reversed: false,
    laps: 3,
    carCount: 4,
    playerGridSlot: 2, // P3/4
    coinMultiplier: 1.2,
    coinTarget: 18,
    passRule: 'top2',
    aiProfile: {
      speedScale: 0.85,
      cornerBravery: 0.80,
      linePrecision: 0.28,
      boostSkill: 0.24,
      reactionJitter: 0.6,
      rubberBandCap: 0.05,
    },
    hasSlickZones: true,
    slickKind: 'wet',
    slickCount: 2,
    hasConeGates: false,
    coneGateCount: 0,
    coneTightness: 0,
    starBounties: [20, 25, 35],
    avgSpeedRatioGold: 0.72,
    avgSpeedRatioSilver: 0.65,
    avgSpeedRatioTarget: 0.59,
  },
  // Tier 2 — GRAND PRIX (Golden Afternoon)
  {
    id: 4,
    tier: 'grand-prix',
    mood: 'afternoon',
    name: 'RIVIERA REVERSE',
    trackId: 'sunburst',
    reversed: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3, // P4/4
    coinMultiplier: 1.35,
    coinTarget: 22,
    passRule: 'top2',
    aiProfile: {
      speedScale: 0.89,
      cornerBravery: 0.84,
      linePrecision: 0.48,
      boostSkill: 0.36,
      reactionJitter: 0.42,
      rubberBandCap: 0.04,
    },
    hasSlickZones: false,
    slickKind: 'wet',
    slickCount: 0,
    hasConeGates: false,
    coneGateCount: 0,
    coneTightness: 0,
    starBounties: [25, 30, 40],
    avgSpeedRatioGold: 0.76,
    avgSpeedRatioSilver: 0.69,
    avgSpeedRatioTarget: 0.63,
  },
  {
    id: 5,
    tier: 'grand-prix',
    mood: 'afternoon',
    name: 'CHICANE HEAT',
    trackId: 'tangerine',
    reversed: false,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3, // P4/4
    coinMultiplier: 1.5,
    coinTarget: 26,
    passRule: 'top2',
    aiProfile: {
      speedScale: 0.92,
      cornerBravery: 0.87,
      linePrecision: 0.60,
      boostSkill: 0.58,
      reactionJitter: 0.30,
      rubberBandCap: 0.04,
    },
    hasSlickZones: false,
    slickKind: 'dust',
    slickCount: 0,
    hasConeGates: true,
    coneGateCount: 3,
    coneTightness: 0.25,
    starBounties: [25, 35, 45],
    avgSpeedRatioGold: 0.71,
    avgSpeedRatioSilver: 0.65,
    avgSpeedRatioTarget: 0.59,
  },
  {
    id: 6,
    tier: 'grand-prix',
    mood: 'afternoon',
    name: 'GLACIER PRESS',
    trackId: 'alpine',
    reversed: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3, // P4/4
    coinMultiplier: 1.65,
    coinTarget: 30,
    passRule: 'p1-or-target',
    aiProfile: {
      speedScale: 0.95,
      cornerBravery: 0.90,
      linePrecision: 0.70,
      boostSkill: 0.68,
      reactionJitter: 0.20,
      rubberBandCap: 0.03,
    },
    hasSlickZones: true,
    slickKind: 'wet',
    slickCount: 3,
    hasConeGates: false,
    coneGateCount: 0,
    coneTightness: 0,
    starBounties: [30, 35, 50],
    avgSpeedRatioGold: 0.73,
    avgSpeedRatioSilver: 0.67,
    avgSpeedRatioTarget: 0.61,
  },
  // Tier 3 — APEX MASTER (Alpenglow)
  {
    id: 7,
    tier: 'apex-master',
    mood: 'alpenglow',
    name: 'SUNSET SLALOM',
    trackId: 'sunburst',
    reversed: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4, // P5/5
    coinMultiplier: 1.8,
    coinTarget: 36,
    passRule: 'p1',
    aiProfile: {
      speedScale: 0.97,
      cornerBravery: 0.93,
      linePrecision: 0.80,
      boostSkill: 0.80,
      reactionJitter: 0.12,
      rubberBandCap: 0.02,
    },
    hasSlickZones: true,
    slickKind: 'wet',
    slickCount: 3,
    hasConeGates: true,
    coneGateCount: 4,
    coneTightness: 0.55,
    starBounties: [35, 45, 60],
    avgSpeedRatioGold: 0.77,
    avgSpeedRatioSilver: 0.71,
    avgSpeedRatioTarget: 0.65,
  },
  {
    id: 8,
    tier: 'apex-master',
    mood: 'alpenglow',
    name: 'RED-ROCK GAUNTLET',
    trackId: 'tangerine',
    reversed: true,
    laps: 4,
    carCount: 4,
    playerGridSlot: 3, // P4/4
    coinMultiplier: 2.0,
    coinTarget: 40,
    passRule: 'p1',
    aiProfile: {
      speedScale: 0.99,
      cornerBravery: 0.95,
      linePrecision: 0.88,
      boostSkill: 0.90,
      reactionJitter: 0.06,
      rubberBandCap: 0.015,
    },
    hasSlickZones: true,
    slickKind: 'dust',
    slickCount: 3,
    hasConeGates: true,
    coneGateCount: 5,
    coneTightness: 0.82,
    starBounties: [40, 50, 70],
    avgSpeedRatioGold: 0.72,
    avgSpeedRatioSilver: 0.66,
    avgSpeedRatioTarget: 0.60,
  },
  {
    id: 9,
    tier: 'apex-master',
    mood: 'alpenglow',
    name: 'GRAND FINALE',
    trackId: 'alpine',
    reversed: true,
    laps: 4,
    carCount: 4,
    playerGridSlot: 3, // P4/4
    coinMultiplier: 2.5,
    coinTarget: 45,
    passRule: 'p1-and-target',
    aiProfile: {
      speedScale: 1.01,
      cornerBravery: 0.97,
      linePrecision: 0.96,
      boostSkill: 0.96,
      reactionJitter: 0.0,
      rubberBandCap: 0.01,
    },
    hasSlickZones: true,
    slickKind: 'wet',
    slickCount: 4,
    hasConeGates: true,
    coneGateCount: 5,
    coneTightness: 0.95,
    starBounties: [50, 65, 90],
    avgSpeedRatioGold: 0.74,
    avgSpeedRatioSilver: 0.68,
    avgSpeedRatioTarget: 0.63,
  },
];

export const LEVELS: readonly LevelConfig[] = RAW_LEVELS.map((def) => {
  const times = computeCalibratedTimes(def);
  return {
    id: def.id,
    code: `LV ${String(def.id).padStart(2, '0')}`,
    tier: def.tier,
    mood: def.mood,
    name: def.name,
    trackId: def.trackId,
    reversed: def.reversed,
    laps: def.laps,
    carCount: def.carCount,
    playerGridSlot: def.playerGridSlot,
    coinMultiplier: def.coinMultiplier,
    coinTarget: def.coinTarget,
    passRule: def.passRule,
    star2CoinMode: def.star2CoinMode,
    aiProfile: def.aiProfile,
    hasSlickZones: def.hasSlickZones,
    slickKind: def.slickKind,
    slickCount: def.slickCount,
    hasConeGates: def.hasConeGates,
    coneGateCount: def.coneGateCount,
    coneTightness: def.coneTightness,
    starBounties: def.starBounties,
    ...times,
  };
});

export function getLevelConfig(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function getNextLevelId(id: number): number | null {
  return id >= 1 && id < LEVELS.length ? id + 1 : null;
}

export function getDefaultSelectedLevelId(progress: LevelProgressState): number {
  const unlocked = Math.max(1, Math.min(LEVELS.length, progress.unlockedLevel));
  // Prefer the first unlocked level without a 1-star clear; otherwise the highest unlocked
  for (let id = 1; id <= unlocked; id++) {
    if ((progress.levels[id]?.bestStars ?? 0) === 0) {
      return id;
    }
  }
  return unlocked;
}

export function formatTimeMs(ms: number): string {
  const secsTotal = Math.max(0, ms / 1000);
  const mins = Math.floor(secsTotal / 60);
  const secs = Math.floor(secsTotal % 60);
  const tenths = Math.floor((secsTotal * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function getLevelObjectiveLabel(level: LevelConfig): string {
  switch (level.passRule) {
    case 'top3':
      return 'TOP 3 FINISH';
    case 'top2':
      return 'TOP 2 FINISH';
    case 'p1-or-target':
      return `P1 OR <= ${formatTimeMs(level.targetTimeMs)}`;
    case 'p1':
      return 'WIN (P1)';
    case 'p1-and-target':
      return `P1 & <= ${formatTimeMs(level.targetTimeMs)}`;
  }
}

export function generateLevelSlickZones(level: LevelConfig, track: Track): SlickZoneDef[] {
  if (!level.hasSlickZones || level.slickCount <= 0) return [];
  const totalLen = track.totalLength;
  const usableStart = 68;
  const usableEnd = totalLen - 64;
  const span = Math.max(100, usableEnd - usableStart);
  const zones: SlickZoneDef[] = [];

  for (let i = 0; i < level.slickCount; i++) {
    const frac = (i + 0.52) / level.slickCount;
    const centerS = usableStart + frac * span;
    // Slight alternation across lanes so players can read and choose wide vs tight line
    const sampleIdx = Math.floor((centerS / totalLen) * track.samples.length) % track.samples.length;
    const sp = track.samples[sampleIdx];
    const halfLen = 17 + (i % 2) * 5;
    const side = i % 2 === 0 ? 1 : -1;
    const latOffset = side * Math.min(sp.roadHalfWidth * 0.30, 3.0);
    const halfWidth = Math.min(sp.roadHalfWidth * 0.58, 5.4);
    const gripMultiplier = level.slickKind === 'wet' ? 0.73 : 0.77;

    zones.push({
      sStart: Math.max(46, centerS - halfLen),
      sEnd: Math.min(totalLen - 44, centerS + halfLen),
      lateralOffset: latOffset,
      halfWidth,
      gripMultiplier,
      kind: level.slickKind,
    });
  }
  return zones;
}

function isNearBoostPad(track: Track, sPos: number): boolean {
  for (const pad of track.boostPads) {
    if (sPos >= pad.sStart - 16 && sPos <= pad.sEnd + 16) return true;
  }
  return false;
}

export const CONE_CORRIDOR_MIN_WIDTH = 5.6; // > 2.6x die-cast car width (~2.05)

export function generateLevelCones(level: LevelConfig, track: Track): ConeState[] {
  if (!level.hasConeGates || level.coneGateCount <= 0) return [];
  const totalLen = track.totalLength;
  const n = track.samples.length;
  const usableStart = 54;
  const usableEnd = totalLen - 50;
  const span = Math.max(120, usableEnd - usableStart);
  const cones: ConeState[] = [];
  let nextId = 1;

  for (let g = 0; g < level.coneGateCount; g++) {
    const frac = (g + 0.45) / level.coneGateCount;
    let sPos = usableStart + frac * span;
    if (isNearBoostPad(track, sPos)) {
      sPos = Math.min(usableEnd - 6, sPos + 24);
    }
    sPos = Math.max(44, Math.min(totalLen - 42, sPos));

    const idx = Math.floor((sPos / totalLen) * n) % n;
    const sp = track.samples[idx];
    const maxSafe = sp.roadHalfWidth - 1.1;
    // Open corridor width narrows subtly with coneTightness while ALWAYS exceeding 2.6x car width
    const desiredGap = Math.max(CONE_CORRIDOR_MIN_WIDTH + 0.4, 8.6 - level.coneTightness * 2.2);
    const halfGap = Math.min(maxSafe - 0.3, desiredGap * 0.5);
    const shiftBudget = Math.max(0, maxSafe - halfGap - 0.6);
    const gateCenter = (g % 2 === 0 ? 1 : -1) * Math.min(shiftBudget, 1.5);

    for (const side of [-1, 1] as const) {
      const offset = Math.max(-maxSafe, Math.min(maxSafe, gateCenter + side * halfGap));
      cones.push({
        id: nextId++,
        x: sp.x + sp.rx * offset,
        z: sp.z + sp.rz * offset,
        y: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        rxv: 0,
        rzv: 0,
        knocked: false,
        settled: false,
        fade: 1,
      });
    }
  }

  return cones;
}

export interface ConeStepResult {
  hits: Array<{ coneId: number; x: number; z: number; speed: number; isPlayer: boolean }>;
}

/**
 * Steps knockable apex cone gates.
 * Impacts apply ONLY a gentle ~5% speed scrub (never dead-stop walls)
 * and launch the cone in a crisp parabolic tumble.
 */
export function stepCones(
  cones: ConeState[],
  cars: readonly CarState[],
  _track: Track,
  dt: number
): ConeStepResult {
  const hits: ConeStepResult['hits'] = [];
  if (cones.length === 0) return { hits };

  const hitRadius = 2.25;
  const hitRadiusSq = hitRadius * hitRadius;
  const gravity = 26.0;

  for (const cone of cones) {
    if (!cone.knocked) {
      for (const car of cars) {
        const dx = cone.x - car.x;
        const dz = cone.z - car.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < hitRadiusSq) {
          cone.knocked = true;
          cone.settled = false;
          const speed = Math.max(8, car.speed);
          const dist = Math.sqrt(dSq) || 1;
          const nx = dx / dist;
          const nz = dz / dist;

          // Launch away from car nose + slight carry momentum
          cone.vx = car.vx * 0.42 + nx * (9.5 + speed * 0.22);
          cone.vz = car.vz * 0.42 + nz * (9.5 + speed * 0.22);
          cone.vy = 5.4 + Math.min(4.8, speed * 0.08);
          cone.rxv = (Math.sin(cone.id * 3.1) * 0.5 + 0.8) * 11.5;
          cone.rzv = (Math.cos(cone.id * 2.7) * 0.5 - 0.6) * 10.5;

          // Minor ~5% speed scrub only — never dead-stops player flow
          car.vx *= 0.95;
          car.vz *= 0.95;
          car.speed = Math.hypot(car.vx, car.vz);
          car.forwardSpeed *= 0.95;

          hits.push({
            coneId: cone.id,
            x: cone.x,
            z: cone.z,
            speed,
            isPlayer: car.isPlayer,
          });
          break;
        }
      }
      continue;
    }

    if (!cone.settled) {
      cone.x += cone.vx * dt;
      cone.z += cone.vz * dt;
      cone.y += cone.vy * dt;
      cone.vy -= gravity * dt;
      cone.rotX += cone.rxv * dt;
      cone.rotZ += cone.rzv * dt;

      if (cone.y <= 0) {
        cone.y = 0;
        if (Math.abs(cone.vy) > 2.2) {
          cone.vy = -cone.vy * 0.34;
          cone.vx *= 0.62;
          cone.vz *= 0.62;
          cone.rxv *= 0.58;
          cone.rzv *= 0.58;
        } else {
          cone.vy = 0;
          cone.vx *= 0.84;
          cone.vz *= 0.84;
          if (Math.hypot(cone.vx, cone.vz) < 0.35) {
            cone.vx = 0;
            cone.vz = 0;
            cone.settled = true;
          }
        }
      }
    }

    // Fade gently after impact so knocked cones never clutter apexes
    if (cone.fade > 0) {
      cone.fade = Math.max(0.28, cone.fade - dt * (cone.settled ? 0.55 : 0.14));
    }
  }

  return { hits };
}

export interface LevelEvaluationResult {
  passed: boolean;
  starsEarned: 0 | 1 | 2 | 3;
  criteria: LevelStarCriterion[];
  updatedRecord: LevelRecord;
  newlyClaimedMask: number;
  bountyCoins: number;
  unlockedNext: boolean;
}

export function evaluateLevelResult(
  level: LevelConfig,
  run: {
    position: number;
    finishTimeSec: number;
    runCoins: number;
  },
  prevRecord: LevelRecord | undefined
): LevelEvaluationResult {
  const finishTimeMs = Math.max(1, Math.round(run.finishTimeSec * 1000));
  const beatTarget = finishTimeMs <= level.targetTimeMs;
  const beatSilver = finishTimeMs <= level.silverTimeMs;
  const beatGold = finishTimeMs <= level.goldTimeMs;

  let star1Met = false;
  switch (level.passRule) {
    case 'top3':
      star1Met = run.position <= 3;
      break;
    case 'top2':
      star1Met = run.position <= 2;
      break;
    case 'p1-or-target':
      star1Met = run.position === 1 || beatTarget;
      break;
    case 'p1':
      star1Met = run.position === 1;
      break;
    case 'p1-and-target':
      star1Met = run.position === 1 && beatTarget;
      break;
  }

  const star2Met = level.star2CoinMode
    ? run.runCoins >= level.coinTarget
    : beatSilver || (level.passRule !== 'p1-and-target' && run.position === 1 && beatTarget);
  const star2Label = level.star2CoinMode
    ? `Earn ${level.coinTarget}+ Coins`
    : `Finish <= ${formatTimeMs(level.silverTimeMs)}`;

  const star3Met = run.position === 1 && beatGold;
  const star3Label = `Win (P1) <= ${formatTimeMs(level.goldTimeMs)}`;

  const criteria: LevelStarCriterion[] = [
    { star: 1, label: getLevelObjectiveLabel(level), met: star1Met },
    { star: 2, label: star2Label, met: star2Met },
    { star: 3, label: star3Label, met: star3Met },
  ];

  // Track cumulative bitmask so replay awards ONLY newly earned star bounties
  let earnedMask = 0;
  if (star1Met) earnedMask |= 1;
  if (star2Met) earnedMask |= 2;
  if (star3Met) earnedMask |= 4;

  const starsEarned = (
    (star1Met ? 1 : 0) + (star2Met ? 1 : 0) + (star3Met ? 1 : 0)
  ) as 0 | 1 | 2 | 3;

  const prevMask = prevRecord ? prevRecord.claimedStarsMask & 7 : 0;
  const newlyClaimedMask = earnedMask & ~prevMask;
  let bountyCoins = 0;
  if (newlyClaimedMask & 1) bountyCoins += level.starBounties[0];
  if (newlyClaimedMask & 2) bountyCoins += level.starBounties[1];
  if (newlyClaimedMask & 4) bountyCoins += level.starBounties[2];

  const prevBestStars = prevRecord?.bestStars ?? 0;
  const bestStars = Math.max(prevBestStars, starsEarned) as 0 | 1 | 2 | 3;
  const bestTimeMs =
    prevRecord?.bestTimeMs === null || prevRecord?.bestTimeMs === undefined
      ? finishTimeMs
      : Math.min(prevRecord.bestTimeMs, finishTimeMs);
  const bestPosition =
    prevRecord?.bestPosition === null || prevRecord?.bestPosition === undefined
      ? run.position
      : Math.min(prevRecord.bestPosition, run.position);

  const updatedRecord: LevelRecord = {
    bestStars,
    bestTimeMs,
    bestPosition,
    claimedStarsMask: prevMask | earnedMask,
  };

  const passed = star1Met;
  const unlockedNext = passed && (prevRecord?.bestStars ?? 0) === 0 && level.id < LEVELS.length;

  return {
    passed,
    starsEarned,
    criteria,
    updatedRecord,
    newlyClaimedMask,
    bountyCoins,
    unlockedNext,
  };
}
