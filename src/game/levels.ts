import { MAX_SPEED } from './physics';
import { getLayoutTag, getTrackVariant } from './tracks';
import type {
  AiDifficultyProfile,
  BossConfig,
  CarState,
  ConeState,
  LevelMode,
  LevelModifier,
  LevelProgressState,
  LevelRecord,
  LevelStarCriterion,
  LevelTierId,
  LightingMoodId,
  SlickKind,
  SlickZoneDef,
  Track,
  TrackId,
  TrackLayoutTag,
} from './types';

export interface LevelTierMeta {
  id: LevelTierId;
  index: number;
  label: string;
  moodLabel: string;
  mood: LightingMoodId;
  accentHex: string;
  crownBounty: number;
  levelIds: readonly number[];
}

export const TOTAL_LEVEL_COUNT = 30;
export const TOTAL_MAX_STARS = TOTAL_LEVEL_COUNT * 3; // 90

export const LEVEL_TIERS: readonly LevelTierMeta[] = [
  {
    id: 'club',
    index: 0,
    label: 'CLUB',
    moodLabel: 'Morning Sunlight',
    mood: 'morning',
    accentHex: '#1C9B68',
    crownBounty: 120,
    levelIds: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'pro',
    index: 1,
    label: 'PRO',
    moodLabel: 'Crisp High Noon',
    mood: 'noon',
    accentHex: '#1E88A8',
    crownBounty: 180,
    levelIds: [7, 8, 9, 10, 11, 12],
  },
  {
    id: 'grand-prix',
    index: 2,
    label: 'GRAND PRIX',
    moodLabel: 'Golden Afternoon',
    mood: 'afternoon',
    accentHex: '#1E4ED8',
    crownBounty: 250,
    levelIds: [13, 14, 15, 16, 17, 18],
  },
  {
    id: 'apex-master',
    index: 3,
    label: 'APEX MASTER',
    moodLabel: 'Alpenglow Dusk',
    mood: 'alpenglow',
    accentHex: '#E6392E',
    crownBounty: 350,
    levelIds: [19, 20, 21, 22, 23, 24],
  },
  {
    id: 'legend',
    index: 4,
    label: 'LEGEND',
    moodLabel: 'Golden Amber Sunset',
    mood: 'legend',
    accentHex: '#B87700',
    crownBounty: 500,
    levelIds: [25, 26, 27, 28, 29, 30],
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
    sunColor: '#FFF6E5',
    sunIntensity: 2.35,
    sunPosition: [140, 215, 110],
    hemiSky: '#DDF2FF',
    hemiGround: '#B8AD92',
    hemiIntensity: 1.08,
  },
  noon: {
    id: 'noon',
    skyTop: '#3C93E8',
    skyHorizon: '#EBF4FC',
    fogColor: '#DFECF6',
    fogNear: 280,
    fogFar: 780,
    sunColor: '#FFFBF0',
    sunIntensity: 2.48,
    sunPosition: [60, 255, 75],
    hemiSky: '#E6F5FF',
    hemiGround: '#B6B4A6',
    hemiIntensity: 1.12,
  },
  afternoon: {
    id: 'afternoon',
    skyTop: '#3B7FC9',
    skyHorizon: '#FFE0B0',
    fogColor: '#EBD3AF',
    fogNear: 250,
    fogFar: 710,
    sunColor: '#FFE0B2',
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
    sunColor: '#FFCDA8',
    sunIntensity: 2.45,
    sunPosition: [-190, 138, -80],
    hemiSky: '#9BC0EB',
    hemiGround: '#8D7D7E',
    hemiIntensity: 1.08,
  },
  legend: {
    id: 'legend',
    skyTop: '#3D5696',
    skyHorizon: '#FFCE99',
    fogColor: '#E6C29D',
    fogNear: 245,
    fogFar: 700,
    sunColor: '#FFB98A',
    sunIntensity: 2.58,
    sunPosition: [-215, 126, 95],
    hemiSky: '#7EA6DF',
    hemiGround: '#9B8574',
    hemiIntensity: 1.12,
  },
};

export const TIER_BOSSES: Record<LevelTierId, BossConfig> = {
  club: {
    id: 'boss-marco',
    name: 'MARCO',
    title: 'Alpine Ace',
    carModelId: 'bavaria-m4c',
    livery: {
      id: 'boss-marco-alpine',
      name: 'Glacier Slate',
      body: '#2C5E9E',
      stripe: '#FAF6EE',
      accent: '#F2B705',
      number: '06',
    },
  },
  pro: {
    id: 'boss-kenji',
    name: 'KENJI',
    title: 'Jade Shogun',
    carModelId: 'kuro-s15z',
    livery: {
      id: 'boss-kenji-jade',
      name: 'Bamboo Lacquer',
      body: '#157A57',
      stripe: '#F2B705',
      accent: '#E6392E',
      number: '12',
    },
  },
  'grand-prix': {
    id: 'boss-nadia',
    name: 'NADIA',
    title: 'Harbor Queen',
    carModelId: 'vipera-c8r',
    livery: {
      id: 'boss-nadia-docks',
      name: 'Saffron Signal',
      body: '#D98200',
      stripe: '#171A21',
      accent: '#FAF6EE',
      number: '18',
    },
  },
  'apex-master': {
    id: 'boss-viktor',
    name: 'VIKTOR',
    title: 'Glacier Titan',
    carModelId: 'toro-v12',
    livery: {
      id: 'boss-viktor-glacier',
      name: 'Alpenglow Crimson',
      body: '#9B1C2E',
      stripe: '#FAF6EE',
      accent: '#1E4ED8',
      number: '24',
    },
  },
  legend: {
    id: 'boss-helena',
    name: 'HELENA',
    title: 'Grand Champion',
    carModelId: 'molsheim-w16',
    livery: {
      id: 'boss-helena-legend',
      name: 'Crown Obsidian',
      body: '#171A21',
      stripe: '#F2B705',
      accent: '#E6392E',
      number: '30',
    },
  },
};

export type LevelPassRule = 'top3' | 'top2' | 'p1-or-target' | 'p1' | 'p1-and-target' | 'target-time' | 'survive';

export interface LevelConfig {
  id: number;
  code: string;
  tier: LevelTierId;
  mood: LightingMoodId;
  mode: LevelMode;
  name: string;
  trackId: TrackId;
  reversed: boolean;
  mirrored: boolean;
  layoutTag: TrackLayoutTag;
  laps: number;
  carCount: number;
  playerGridSlot: number;
  coinMultiplier: number;
  coinTarget: number;
  passRule: LevelPassRule;
  star2CoinMode?: boolean;
  boss?: BossConfig;
  modifiers: readonly LevelModifier[];
  aiProfile: AiDifficultyProfile;
  hasSlickZones: boolean;
  slickKind: SlickKind;
  slickCount: number;
  slickGripMultiplier: number;
  hasConeGates: boolean;
  coneGateCount: number;
  coneTightness: number; // 0 = wide, 1 = tighter (still >= 2.6x car width)
  hasBoostRush: boolean;
  starBounties: readonly [number, number, number];
  targetTimeMs: number;
  silverTimeMs: number;
  goldTimeMs: number;
}

interface RawLevelDef {
  id: number;
  tier: LevelTierId;
  mode: LevelMode;
  name: string;
  trackId: TrackId;
  reversed?: boolean;
  mirrored?: boolean;
  laps: number;
  carCount?: number;
  playerGridSlot?: number;
  coinMultiplier: number;
  coinTarget?: number;
  passRule?: LevelPassRule;
  star2CoinMode?: boolean;
  modifiers?: readonly LevelModifier[];
  aiSpeed: number;
  bossTier?: LevelTierId;
}

function makeAiProfile(id: number, speedScale: number): AiDifficultyProfile {
  const frac = Math.max(0, Math.min(1, (id - 1) / (TOTAL_LEVEL_COUNT - 1)));
  // Keep rubber-banding near-zero (<= 0.015) on Tiers 4-5 (levels 19..30)
  const rubberBandCap =
    id >= 25 ? 0.008 : id >= 19 ? 0.014 : id >= 13 ? 0.028 : id >= 7 ? 0.042 : 0.058;
  return {
    speedScale,
    cornerBravery: Number((0.72 + frac * 0.27).toFixed(3)),
    linePrecision: Number((0.10 + frac * 0.88).toFixed(3)),
    boostSkill: Number((0.08 + frac * 0.90).toFixed(3)),
    reactionJitter: Number(Math.max(0, 0.85 * (1 - frac * 1.15)).toFixed(3)),
    rubberBandCap,
  };
}

function roundToHalfSecondMs(ms: number): number {
  return Math.round(ms / 500) * 500;
}

function getTierMood(tier: LevelTierId): LightingMoodId {
  return LEVEL_TIERS.find((t) => t.id === tier)?.mood ?? 'morning';
}

function computeStarBounties(id: number, isBoss: boolean, isEndurance: boolean): readonly [number, number, number] {
  const base = 14 + Math.floor((id - 1) / 3) * 6;
  const bossBonus = isBoss ? 25 : 0;
  const endBonus = isEndurance ? 15 : 0;
  return [
    base + bossBonus + endBonus,
    base + 8 + bossBonus + endBonus,
    base + 20 + bossBonus * 2 + endBonus,
  ];
}

function computeCalibratedTimes(cfg: {
  id: number;
  trackId: TrackId;
  reversed: boolean;
  mirrored: boolean;
  laps: number;
  hasBoostRush: boolean;
  modifiers: readonly LevelModifier[];
  mode: LevelMode;
}): {
  targetTimeMs: number;
  silverTimeMs: number;
  goldTimeMs: number;
} {
  const track = getTrackVariant(cfg.trackId, {
    reversed: cfg.reversed,
    mirrored: cfg.mirrored,
    boostRush: cfg.hasBoostRush,
    lapsOverride: cfg.laps,
  });
  const totalDist = track.totalLength * cfg.laps;
  const launchOverheadSec = 1.6;

  // Track geometry difficulty factor (technical tracks carry lower corner avg speed)
  const trackSpeedOffset =
    cfg.trackId === 'sunburst'
      ? 0.025
      : cfg.trackId === 'saffron-docks'
      ? -0.02
      : cfg.trackId === 'tangerine'
      ? -0.025
      : cfg.trackId === 'alpine'
      ? -0.005
      : 0.0;

  // Modifier pace adjustments
  let modOffset = 0;
  if (cfg.modifiers.includes('heavySlick')) modOffset -= 0.032;
  else if (cfg.modifiers.includes('slick')) modOffset -= 0.015;
  if (cfg.modifiers.includes('cones')) modOffset -= 0.012;
  if (cfg.modifiers.includes('boostRush')) modOffset += 0.042;
  if (cfg.mode === 'time-attack') modOffset += 0.018;

  const prog = (cfg.id - 1) / (TOTAL_LEVEL_COUNT - 1);
  // Realistic physics.ts average speed ratio progression: ~0.60x Lv1 -> ~0.84x Lv30
  const baseTargetRatio = 0.59 + prog * 0.145 + trackSpeedOffset + modOffset;
  const clampedTargetRatio = Math.max(0.51, Math.min(0.79, baseTargetRatio));
  const clampedSilverRatio = Math.max(clampedTargetRatio + 0.045, Math.min(0.83, clampedTargetRatio + 0.055));
  const clampedGoldRatio = Math.max(clampedSilverRatio + 0.045, Math.min(0.87, clampedSilverRatio + 0.058));

  const toMs = (speedRatio: number) =>
    roundToHalfSecondMs((totalDist / (MAX_SPEED * speedRatio) + launchOverheadSec) * 1000);

  const goldTimeMs = toMs(clampedGoldRatio);
  const silverTimeMs = Math.max(goldTimeMs + 3000, toMs(clampedSilverRatio));
  const targetTimeMs = Math.max(silverTimeMs + 3500, toMs(clampedTargetRatio));
  return { targetTimeMs, silverTimeMs, goldTimeMs };
}

const RAW_LEVELS: readonly RawLevelDef[] = [
  // =========================================================================
  // Tier 1 — CLUB (Morning Sunlight, Levels 1–6)
  // =========================================================================
  {
    id: 1,
    tier: 'club',
    mode: 'race',
    name: 'COASTAL WARMUP',
    trackId: 'sunburst',
    laps: 2,
    carCount: 4,
    playerGridSlot: 1,
    coinMultiplier: 1.0,
    passRule: 'top3',
    aiSpeed: 0.78,
  },
  {
    id: 2,
    tier: 'club',
    mode: 'race',
    name: 'CANYON GROOVE',
    trackId: 'tangerine',
    laps: 2,
    carCount: 4,
    playerGridSlot: 2,
    coinMultiplier: 1.05,
    passRule: 'top3',
    star2CoinMode: true,
    coinTarget: 14,
    aiSpeed: 0.81,
  },
  {
    id: 3,
    tier: 'club',
    mode: 'race',
    name: 'ALPINE SPRINT',
    trackId: 'alpine',
    laps: 3,
    carCount: 4,
    playerGridSlot: 2,
    coinMultiplier: 1.1,
    passRule: 'top2',
    modifiers: ['slick'],
    aiSpeed: 0.83,
  },
  {
    id: 4,
    tier: 'club',
    mode: 'race',
    name: 'RIVIERA REVERSE',
    trackId: 'sunburst',
    reversed: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.15,
    passRule: 'top2',
    aiSpeed: 0.85,
  },
  {
    id: 5,
    tier: 'club',
    mode: 'race',
    name: 'CHICANE HEAT',
    trackId: 'tangerine',
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.2,
    passRule: 'top2',
    modifiers: ['cones'],
    aiSpeed: 0.86,
  },
  {
    id: 6,
    tier: 'club',
    mode: 'duel',
    name: 'BOSS: MARCO',
    trackId: 'alpine',
    reversed: true,
    laps: 3,
    coinMultiplier: 1.3,
    modifiers: ['slick'],
    aiSpeed: 0.88,
    bossTier: 'club',
  },

  // =========================================================================
  // Tier 2 — PRO (Crisp High Noon, Levels 7–12)
  // =========================================================================
  {
    id: 7,
    tier: 'pro',
    mode: 'race',
    name: 'JADE DEBUT',
    trackId: 'jade-terrace',
    laps: 3,
    carCount: 4,
    playerGridSlot: 2,
    coinMultiplier: 1.3,
    passRule: 'top2',
    aiSpeed: 0.88,
  },
  {
    id: 8,
    tier: 'pro',
    mode: 'time-attack',
    name: 'MIRRORED BAY',
    trackId: 'sunburst',
    mirrored: true,
    laps: 2,
    carCount: 1,
    playerGridSlot: 0,
    coinMultiplier: 1.35,
    modifiers: ['boostRush'],
    aiSpeed: 0.89,
  },
  {
    id: 9,
    tier: 'pro',
    mode: 'elimination',
    name: 'RED-ROCK KNOCK',
    trackId: 'tangerine',
    reversed: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.4,
    modifiers: ['cones'],
    aiSpeed: 0.90,
  },
  {
    id: 10,
    tier: 'pro',
    mode: 'race',
    name: 'BAMBOO SWITCH',
    trackId: 'jade-terrace',
    reversed: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.45,
    passRule: 'top2',
    modifiers: ['slick'],
    aiSpeed: 0.91,
  },
  {
    id: 11,
    tier: 'pro',
    mode: 'race',
    name: 'MIRROR PASS',
    trackId: 'alpine',
    mirrored: true,
    laps: 3,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 1.5,
    passRule: 'p1-or-target',
    modifiers: ['cones', 'boostRush'],
    aiSpeed: 0.92,
  },
  {
    id: 12,
    tier: 'pro',
    mode: 'duel',
    name: 'BOSS: KENJI',
    trackId: 'jade-terrace',
    mirrored: true,
    laps: 3,
    coinMultiplier: 1.6,
    modifiers: ['cones', 'slick'],
    aiSpeed: 0.93,
    bossTier: 'pro',
  },

  // =========================================================================
  // Tier 3 — GRAND PRIX (Golden Afternoon, Levels 13–18)
  // =========================================================================
  {
    id: 13,
    tier: 'grand-prix',
    mode: 'race',
    name: 'HARBOR OPENING',
    trackId: 'saffron-docks',
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.65,
    passRule: 'top2',
    modifiers: ['boostRush'],
    aiSpeed: 0.93,
  },
  {
    id: 14,
    tier: 'grand-prix',
    mode: 'race',
    name: 'SUNSET SLALOM',
    trackId: 'sunburst',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 1.7,
    passRule: 'p1',
    modifiers: ['cones', 'slick'],
    aiSpeed: 0.93,
  },
  {
    id: 15,
    tier: 'grand-prix',
    mode: 'time-attack',
    name: 'PIER CLOCK',
    trackId: 'saffron-docks',
    reversed: true,
    laps: 3,
    carCount: 1,
    playerGridSlot: 0,
    coinMultiplier: 1.75,
    modifiers: ['cones'],
    aiSpeed: 0.94,
  },
  {
    id: 16,
    tier: 'grand-prix',
    mode: 'elimination',
    name: 'CANYON SQUEEZE',
    trackId: 'tangerine',
    mirrored: true,
    laps: 3,
    carCount: 4,
    playerGridSlot: 3,
    coinMultiplier: 1.8,
    modifiers: ['heavySlick'],
    aiSpeed: 0.94,
  },
  {
    id: 17,
    tier: 'grand-prix',
    mode: 'race',
    name: 'HIGH TERRACE',
    trackId: 'jade-terrace',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 1.9,
    passRule: 'p1',
    modifiers: ['slick', 'boostRush'],
    aiSpeed: 0.95,
  },
  {
    id: 18,
    tier: 'grand-prix',
    mode: 'duel',
    name: 'BOSS: NADIA',
    trackId: 'saffron-docks',
    mirrored: true,
    laps: 4,
    coinMultiplier: 2.0,
    modifiers: ['boostRush', 'cones'],
    aiSpeed: 0.96,
    bossTier: 'grand-prix',
  },

  // =========================================================================
  // Tier 4 — APEX MASTER (Alpenglow Dusk, Levels 19–24)
  // =========================================================================
  {
    id: 19,
    tier: 'apex-master',
    mode: 'race',
    name: 'CONTAINER DRIFT',
    trackId: 'saffron-docks',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.1,
    passRule: 'p1',
    modifiers: ['slick', 'cones'],
    aiSpeed: 0.96,
  },
  {
    id: 20,
    tier: 'apex-master',
    mode: 'elimination',
    name: 'GLACIER GAUNTLET',
    trackId: 'alpine',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.15,
    modifiers: ['heavySlick'],
    aiSpeed: 0.97,
  },
  {
    id: 21,
    tier: 'apex-master',
    mode: 'endurance',
    name: 'COASTAL MARATHON',
    trackId: 'sunburst',
    reversed: true,
    laps: 5,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.25,
    passRule: 'top2',
    modifiers: ['boostRush', 'cones'],
    aiSpeed: 0.97,
  },
  {
    id: 22,
    tier: 'apex-master',
    mode: 'time-attack',
    name: 'MESA SPRINT',
    trackId: 'tangerine',
    reversed: true,
    mirrored: true,
    laps: 3,
    carCount: 1,
    playerGridSlot: 0,
    coinMultiplier: 2.3,
    modifiers: ['heavySlick', 'cones'],
    aiSpeed: 0.98,
  },
  {
    id: 23,
    tier: 'apex-master',
    mode: 'endurance',
    name: 'JADE ENDURANCE',
    trackId: 'jade-terrace',
    laps: 5,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.4,
    passRule: 'p1',
    modifiers: ['slick', 'cones'],
    aiSpeed: 0.98,
  },
  {
    id: 24,
    tier: 'apex-master',
    mode: 'duel',
    name: 'BOSS: VIKTOR',
    trackId: 'alpine',
    reversed: true,
    mirrored: true,
    laps: 4,
    coinMultiplier: 2.5,
    modifiers: ['heavySlick', 'cones'],
    aiSpeed: 0.99,
    bossTier: 'apex-master',
  },

  // =========================================================================
  // Tier 5 — LEGEND (Golden Amber Sunset, Levels 25–30)
  // =========================================================================
  {
    id: 25,
    tier: 'legend',
    mode: 'elimination',
    name: 'PORT KNOCKOUT',
    trackId: 'saffron-docks',
    reversed: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.6,
    modifiers: ['heavySlick', 'boostRush'],
    aiSpeed: 0.99,
  },
  {
    id: 26,
    tier: 'legend',
    mode: 'time-attack',
    name: 'TWIN APEX BLITZ',
    trackId: 'jade-terrace',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 1,
    playerGridSlot: 0,
    coinMultiplier: 2.7,
    modifiers: ['cones', 'boostRush'],
    aiSpeed: 1.0,
  },
  {
    id: 27,
    tier: 'legend',
    mode: 'endurance',
    name: 'CANYON ENDURANCE',
    trackId: 'tangerine',
    reversed: true,
    laps: 6,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 2.85,
    passRule: 'p1',
    modifiers: ['slick', 'cones', 'boostRush'],
    aiSpeed: 1.0,
  },
  {
    id: 28,
    tier: 'legend',
    mode: 'elimination',
    name: 'PIER PRESSURE',
    trackId: 'saffron-docks',
    reversed: true,
    mirrored: true,
    laps: 4,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 3.0,
    modifiers: ['heavySlick', 'cones'],
    aiSpeed: 1.01,
  },
  {
    id: 29,
    tier: 'legend',
    mode: 'endurance',
    name: 'RIVIERA CROWN',
    trackId: 'sunburst',
    reversed: true,
    mirrored: true,
    laps: 6,
    carCount: 5,
    playerGridSlot: 4,
    coinMultiplier: 3.2,
    passRule: 'p1-and-target',
    modifiers: ['heavySlick', 'cones', 'boostRush'],
    aiSpeed: 1.02,
  },
  {
    id: 30,
    tier: 'legend',
    mode: 'duel',
    name: 'BOSS: HELENA',
    trackId: 'alpine',
    reversed: true,
    mirrored: true,
    laps: 5,
    coinMultiplier: 3.5,
    modifiers: ['heavySlick', 'cones', 'boostRush'],
    aiSpeed: 1.03,
    bossTier: 'legend',
  },
];

export const LEVELS: readonly LevelConfig[] = RAW_LEVELS.map((def) => {
  const reversed = Boolean(def.reversed);
  const mirrored = Boolean(def.mirrored);
  const modifiers = def.modifiers ?? [];
  const hasHeavySlick = modifiers.includes('heavySlick');
  const hasSlick = hasHeavySlick || modifiers.includes('slick');
  const hasCones = modifiers.includes('cones');
  const hasBoostRush = modifiers.includes('boostRush');
  const mood = getTierMood(def.tier);
  const isBoss = def.mode === 'duel';
  const isSolo = def.mode === 'time-attack';
  const carCount = isSolo ? 1 : isBoss ? 2 : (def.carCount ?? 4);
  const playerGridSlot = isSolo ? 0 : isBoss ? 1 : (def.playerGridSlot ?? Math.max(0, carCount - 1));
  const passRule: LevelPassRule =
    def.passRule ??
    (def.mode === 'time-attack'
      ? 'target-time'
      : def.mode === 'duel'
      ? 'p1'
      : def.mode === 'elimination'
      ? 'survive'
      : 'top2');

  const slickKind: SlickKind = def.trackId === 'tangerine' ? 'dust' : 'wet';
  const slickCount = hasHeavySlick
    ? Math.min(6, 4 + (def.id >= 20 ? 1 : 0))
    : hasSlick
    ? Math.min(4, 2 + Math.floor(def.id / 12))
    : 0;
  const slickGripMultiplier = hasHeavySlick ? 0.68 : slickKind === 'wet' ? 0.73 : 0.77;

  const coneGateCount = hasCones ? Math.min(6, 3 + Math.floor(def.id / 8)) : 0;
  const coneTightness = hasCones ? Math.min(0.95, 0.25 + (def.id / TOTAL_LEVEL_COUNT) * 0.72) : 0;

  const times = computeCalibratedTimes({
    id: def.id,
    trackId: def.trackId,
    reversed,
    mirrored,
    laps: def.laps,
    hasBoostRush,
    modifiers,
    mode: def.mode,
  });

  return {
    id: def.id,
    code: `LV ${String(def.id).padStart(2, '0')}`,
    tier: def.tier,
    mood,
    mode: def.mode,
    name: def.name,
    trackId: def.trackId,
    reversed,
    mirrored,
    layoutTag: getLayoutTag(reversed, mirrored),
    laps: def.laps,
    carCount,
    playerGridSlot,
    coinMultiplier: def.coinMultiplier,
    coinTarget: def.coinTarget ?? 10 + Math.floor(def.id * 1.4),
    passRule,
    star2CoinMode: def.star2CoinMode,
    boss: def.bossTier ? TIER_BOSSES[def.bossTier] : undefined,
    modifiers,
    aiProfile: makeAiProfile(def.id, def.aiSpeed),
    hasSlickZones: hasSlick,
    slickKind,
    slickCount,
    slickGripMultiplier,
    hasConeGates: hasCones,
    coneGateCount,
    coneTightness,
    hasBoostRush,
    starBounties: computeStarBounties(def.id, isBoss, def.mode === 'endurance'),
    ...times,
  };
});

export function getLevelConfig(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function getTierForLevel(id: number): LevelTierMeta {
  const cfg = getLevelConfig(id);
  return LEVEL_TIERS.find((t) => t.id === cfg.tier) ?? LEVEL_TIERS[0];
}

export function getTierStars(progress: LevelProgressState, tierId: LevelTierId): {
  earned: number;
  max: number;
  cleared: number;
  total: number;
  allCleared: boolean;
  allGilded: boolean;
} {
  const tier = LEVEL_TIERS.find((t) => t.id === tierId) ?? LEVEL_TIERS[0];
  let earned = 0;
  let cleared = 0;
  for (const id of tier.levelIds) {
    const stars = progress.levels[id]?.bestStars ?? 0;
    earned += stars;
    if (stars >= 1) cleared++;
  }
  const total = tier.levelIds.length;
  const max = total * 3;
  return {
    earned,
    max,
    cleared,
    total,
    allCleared: cleared === total,
    allGilded: earned === max,
  };
}

export function getNextLevelId(id: number): number | null {
  return id >= 1 && id < LEVELS.length ? id + 1 : null;
}

export function getDefaultSelectedLevelId(progress: LevelProgressState): number {
  const unlocked = Math.max(1, Math.min(LEVELS.length, progress.unlockedLevel));
  // Prefer the highest unlocked uncleared level; fall back to highest unlocked
  for (let id = unlocked; id >= 1; id--) {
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

export function getModeBadgeLabel(mode: LevelMode): string {
  switch (mode) {
    case 'duel':
      return 'BOSS DUEL';
    case 'time-attack':
      return 'TIME ATTACK';
    case 'elimination':
      return 'ELIMINATION';
    case 'endurance':
      return 'ENDURANCE';
    case 'race':
      return 'RACE';
  }
}

export function getLevelObjectiveLabel(level: LevelConfig): string {
  if (level.mode === 'duel' && level.boss) {
    return `BEAT ${level.boss.name}`;
  }
  if (level.mode === 'time-attack') {
    return `<= ${formatTimeMs(level.targetTimeMs)}`;
  }
  if (level.mode === 'elimination') {
    return 'SURVIVE TO FINISH';
  }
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
    case 'target-time':
      return `<= ${formatTimeMs(level.targetTimeMs)}`;
    case 'survive':
      return 'SURVIVE TO FINISH';
  }
}

export function generateLevelSlickZones(level: LevelConfig, track: Track): SlickZoneDef[] {
  if (!level.hasSlickZones || level.slickCount <= 0) return [];
  const totalLen = track.totalLength;
  const usableStart = 62;
  const usableEnd = totalLen - 58;
  const span = Math.max(100, usableEnd - usableStart);
  const isHeavy = level.modifiers.includes('heavySlick');
  const zones: SlickZoneDef[] = [];

  for (let i = 0; i < level.slickCount; i++) {
    const frac = (i + 0.52) / level.slickCount;
    const centerS = usableStart + frac * span;
    const sampleIdx = Math.floor((centerS / totalLen) * track.samples.length) % track.samples.length;
    const sp = track.samples[sampleIdx];
    const halfLen = (isHeavy ? 22 : 17) + (i % 2) * (isHeavy ? 6 : 5);
    const side = i % 2 === 0 ? 1 : -1;
    const latOffset = isHeavy ? side * Math.min(sp.roadHalfWidth * 0.16, 1.8) : side * Math.min(sp.roadHalfWidth * 0.30, 3.0);
    const halfWidth = isHeavy
      ? Math.min(sp.roadHalfWidth * 0.78, 7.2)
      : Math.min(sp.roadHalfWidth * 0.58, 5.4);

    zones.push({
      sStart: Math.max(44, centerS - halfLen),
      sEnd: Math.min(totalLen - 42, centerS + halfLen),
      lateralOffset: latOffset,
      halfWidth,
      gripMultiplier: level.slickGripMultiplier,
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
        if (car.eliminated) continue;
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

          cone.vx = car.vx * 0.42 + nx * (9.5 + speed * 0.22);
          cone.vz = car.vz * 0.42 + nz * (9.5 + speed * 0.22);
          cone.vy = 5.4 + Math.min(4.8, speed * 0.08);
          cone.rxv = (Math.sin(cone.id * 3.1) * 0.5 + 0.8) * 11.5;
          cone.rzv = (Math.cos(cone.id * 2.7) * 0.5 - 0.6) * 10.5;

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
  tierCrownBounty: number;
  completedTierId: LevelTierId | null;
  nextClaimedTierMask: number;
  unlockedNext: boolean;
}

export function evaluateLevelResult(
  level: LevelConfig,
  run: {
    position: number;
    finishTimeSec: number;
    runCoins: number;
    eliminated?: boolean;
  },
  prevRecord: LevelRecord | undefined,
  prevProgress?: LevelProgressState
): LevelEvaluationResult {
  const finishTimeMs = Math.max(1, Math.round(run.finishTimeSec * 1000));
  const beatTarget = finishTimeMs <= level.targetTimeMs;
  const beatSilver = finishTimeMs <= level.silverTimeMs;
  const beatGold = finishTimeMs <= level.goldTimeMs;
  const wasEliminated = Boolean(run.eliminated);

  let star1Met = false;
  if (!wasEliminated) {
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
      case 'target-time':
        star1Met = beatTarget;
        break;
      case 'survive':
        star1Met = true;
        break;
    }
  }

  const star2Met = wasEliminated
    ? false
    : level.star2CoinMode
    ? run.runCoins >= level.coinTarget
    : level.mode === 'time-attack'
    ? beatSilver
    : beatSilver || (level.passRule !== 'p1-and-target' && run.position === 1 && beatTarget);
  const star2Label = level.star2CoinMode
    ? `Earn ${level.coinTarget}+ Coins`
    : `Finish <= ${formatTimeMs(level.silverTimeMs)}`;

  const star3Met = wasEliminated
    ? false
    : level.mode === 'time-attack'
    ? beatGold
    : run.position === 1 && beatGold;
  const star3Label =
    level.mode === 'time-attack'
      ? `Clock <= ${formatTimeMs(level.goldTimeMs)}`
      : `Win (P1) <= ${formatTimeMs(level.goldTimeMs)}`;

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
    wasEliminated
      ? (prevRecord?.bestTimeMs ?? null)
      : prevRecord?.bestTimeMs === null || prevRecord?.bestTimeMs === undefined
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

  // Evaluate Tier Crown Bounty (claimedTierMask bitmask 0..31 for 5 tiers)
  const prevTierMask = (prevProgress?.claimedTierMask ?? 0) & 31;
  let nextClaimedTierMask = prevTierMask;
  let tierCrownBounty = 0;
  let completedTierId: LevelTierId | null = null;
  if (star1Met) {
    const tierMeta = getTierForLevel(level.id);
    const tierBit = 1 << tierMeta.index;
    if ((prevTierMask & tierBit) === 0) {
      const mergedLevels: Record<number, LevelRecord> = {
        ...(prevProgress?.levels ?? {}),
        [level.id]: updatedRecord,
      };
      const allCleared = tierMeta.levelIds.every((lid) => (mergedLevels[lid]?.bestStars ?? 0) >= 1);
      if (allCleared) {
        tierCrownBounty = tierMeta.crownBounty;
        completedTierId = tierMeta.id;
        nextClaimedTierMask = prevTierMask | tierBit;
      }
    }
  }

  const passed = star1Met;
  const unlockedNext = passed && (prevRecord?.bestStars ?? 0) === 0 && level.id < LEVELS.length;

  return {
    passed,
    starsEarned,
    criteria,
    updatedRecord,
    newlyClaimedMask,
    bountyCoins,
    tierCrownBounty,
    completedTierId,
    nextClaimedTierMask,
    unlockedNext,
  };
}
