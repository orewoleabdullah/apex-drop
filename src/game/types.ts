export type RaceMode = 'levels' | 'race' | 'timetrial';

export type GamePhase = 'title' | 'countdown' | 'racing' | 'paused' | 'finished';

export type CameraMode = 'chase' | 'rally' | 'top';

export type GraphicsQuality = 'high' | 'low';

export type TrackId = 'sunburst' | 'tangerine' | 'alpine' | 'jade-terrace' | 'saffron-docks';

export type SurfaceType = 'asphalt' | 'kerb' | 'offroad' | 'boost';

export type BoostTier = 0 | 1 | 2 | 3;

export type LevelTierId = 'club' | 'pro' | 'grand-prix' | 'apex-master' | 'legend';

export type LightingMoodId = 'morning' | 'noon' | 'afternoon' | 'alpenglow' | 'legend';

export type LevelMode = 'race' | 'duel' | 'time-attack' | 'elimination' | 'endurance';

export type LevelModifier = 'slick' | 'heavySlick' | 'cones' | 'boostRush';

export type TrackLayoutTag = 'FWD' | 'REV' | 'MIR' | 'M-REV';

export type SlickKind = 'wet' | 'dust';

export interface SlickZoneDef {
  sStart: number;
  sEnd: number;
  lateralOffset: number;
  halfWidth: number;
  gripMultiplier: number; // 0.72..0.78 applied to lateral grip only
  kind: SlickKind;
}

export interface ConeState {
  id: number;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  rxv: number;
  rzv: number;
  knocked: boolean;
  settled: boolean;
  fade: number;
}

export interface AiDifficultyProfile {
  speedScale: number;     // 0.78 (Lv1) -> 1.01 (Lv9)
  cornerBravery: number;  // 0.72 -> 0.97
  linePrecision: number;  // 0.0 -> 1.0 (tight apex hugging at high levels)
  boostSkill: number;     // 0.0 -> 1.0 (boost-pad & corner-exit surge)
  reactionJitter: number; // 0.0 -> 1.0 (small wobble at low levels)
  rubberBandCap: number;  // max +- fractional pace nudge (<= 0.06 low, ~0.01 high)
}

export interface LevelRecord {
  bestStars: 0 | 1 | 2 | 3;
  bestTimeMs: number | null;
  bestPosition: number | null;
  claimedStarsMask: number; // bitmask 0..7
}

export interface LevelProgressState {
  unlockedLevel: number; // integer 1..30
  levels: Record<number, LevelRecord>;
  claimedTierMask?: number; // bitmask 0..31 for 5 tier crown bounties
}

export type CarClass = 'STREET' | 'SPORT' | 'TRACK' | 'EXOTIC' | 'HYPER';

export type PaintFinish = 'gloss' | 'metallic' | 'pearl' | 'satin';

export type EngineAudioProfile =
  | 'turbo4'
  | 'inline6'
  | 'turbo6'
  | 'flat6'
  | 'v8muscle'
  | 'v12exotic'
  | 'flatplaneV8'
  | 'w16quad';

export type CarModelId =
  | 'apex-gtr'
  | 'bavaria-m4c'
  | 'kuro-s15z'
  | 'stuttgart-911rs'
  | 'vipera-c8r'
  | 'toro-v12'
  | 'modena-488'
  | 'molsheim-w16';

export interface CarStatMultipliers {
  topSpeed: number;     // 1.00..1.13
  accel: number;        // 1.00..1.16
  grip: number;         // 1.00..1.12
  driftControl: number; // 1.00..1.14
  boostPower: number;   // 1.00..1.15
}

export interface CarPaintOption {
  id: string;
  name: string;
  body: string;
  secondary: string;
  stripe: string;
  accent: string;
  caliper: string;
  finish: PaintFinish;
  number: string;
}

export interface CarSpec {
  id: CarModelId;
  name: string;
  shortName: string;
  carClass: CarClass;
  price: number;
  tagline: string;
  inspiredBy: string;
  audioProfile: EngineAudioProfile;
  drivetrain: string;
  weightKg: number;
  zeroToHundred: string;
  hasActiveWing: boolean;
  stats: CarStatMultipliers;
  factoryPaint: CarPaintOption;
  dimensions: {
    length: number;
    width: number;
    height: number;
    wheelbase: number;
  };
}

export interface BossConfig {
  id: string;
  name: string;
  title: string;
  carModelId?: CarModelId;
  livery: CarLivery;
}

export interface LevelStarCriterion {
  star: 1 | 2 | 3;
  label: string;
  met: boolean;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface SplineSample {
  x: number;
  z: number;
  tx: number; // unit tangent x
  tz: number; // unit tangent z
  rx: number; // unit right normal x (forward x up = right = (-tz, tx))
  rz: number; // unit right normal z
  s: number;  // cumulative arc-length from start line
  curvature: number; // signed curvature (positive = turning RIGHT, negative = turning LEFT)
  roadHalfWidth: number;
  barrierHalfWidth: number;
  kerbSide: -1 | 0 | 1 | 2; // 0 none, -1 left, 1 right, 2 both
  gravelSide: -1 | 0 | 1;    // 0 none, -1 left, 1 right
}

export interface BoostPad {
  sStart: number;
  sEnd: number;
  offset: number; // lateral offset along right normal
  width: number;
}

export interface SceneryProp {
  kind:
    | 'pine'
    | 'stonepine'
    | 'palm'
    | 'cactus'
    | 'agave'
    | 'scrub'
    | 'boulder'
    | 'mesa'
    | 'peak'
    | 'chalet'
    | 'umbrella'
    | 'awning'
    | 'bollard'
    | 'pennant'
    | 'marker'
    | 'sailboat'
    | 'tirestack'
    | 'torii'
    | 'bamboo'
    | 'terraceWall'
    | 'container'
    | 'harborBollard';
  x: number;
  z: number;
  yOffset: number;
  scale: number;
  rotation: number;
  color: string;
  accent?: string;
}

export interface TrackPalette {
  sky: string;
  horizon: string;
  fog: string;
  terrain: string;
  terrainAlt: string;
  water?: string;
  road: string;
  roadLine: string;
  kerbA: string;
  kerbB: string;
  gravel: string;
  barrierA: string;
  barrierB: string;
  accent: string;
  minimapBg: string;
  minimapRoad: string;
}

export interface TrackBounds {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
}

export interface Track {
  id: TrackId;
  name: string;
  region: string;
  difficulty: 'FAST' | 'TECHNICAL' | 'BALANCED';
  laps: number;
  isReversed?: boolean;
  isMirrored?: boolean;
  totalLength: number;
  samples: SplineSample[];
  sampleSpacing: number;
  boostPads: BoostPad[];
  props: SceneryProp[];
  waterLevel: number | null;
  waterMinZ?: number;
  palette: TrackPalette;
  bounds: TrackBounds;
  sectorCount: number;
  svgPath: string;
  svgViewBox: string;
}

export interface CarLivery {
  id: string;
  name: string;
  body: string;
  stripe: string;
  accent: string;
  number: string;
}

export interface CarInput {
  throttle: number; // 0..1
  brake: number;    // 0..1
  steer: number;    // -1 (LEFT) .. +1 (RIGHT)
  drift: boolean;
  boostRelease: boolean;
}

export interface CarState {
  id: string;
  name: string;
  isPlayer: boolean;
  carModelId?: CarModelId;
  paintId?: string;
  paintFinish?: PaintFinish;
  livery: CarLivery;
  // Planar 3D ground coordinates (x, z), y = 0
  x: number;
  z: number;
  vx: number;
  vz: number;
  // Heading angle around +Y axis: forward = (sin(h), 0, cos(h)), right = (-cos(h), 0, sin(h))
  // LEFT increases heading; RIGHT decreases heading.
  heading: number;
  yawVel: number;
  steerAngle: number; // visual front wheel steer angle (radians, positive = left)
  wheelSpin: number;  // cumulative rotation angle for wheels
  speed: number;
  forwardSpeed: number;
  lateralSpeed: number;
  slipAngle: number;
  drifting: boolean;
  driftDir: number; // -1 = left drift, +1 = right drift, 0 = none
  driftCharge: number;
  driftTier: BoostTier;
  storedBoostTier: BoostTier;
  boostTimer: number;
  boostStrength: number;
  boostActiveTier: BoostTier;
  surface: SurfaceType;
  onSlickZone: SlickKind | null;
  wallScraping: boolean;
  lastImpactSpeed: number;
  braking: boolean;
  gear: number;
  rotorHeat?: number;
  backfireTimer?: number;
  activeWingAngle?: number;
  // Suspension visual state (reactive bodyGroup roll/pitch/bounce)
  bodyRoll: number;
  bodyPitch: number;
  bodyBounce: number;
  // Track spline progress & anti-cheat lap tracking
  sampleIndex: number;
  lapProgress: number;
  distanceFromCenter: number;
  signedOffset: number; // positive along right normal
  lap: number;
  highestSector: number;
  sectorsPassedMask: number;
  sectorTimes: number[];
  lastSectorDelta: number | null;
  lastSectorFlashTimer: number;
  lapStartTime: number;
  bestLapTime: number | null;
  lastLapTime: number | null;
  finished: boolean;
  finishTime: number | null;
  totalProgress: number;
  // AI & Championship mode properties
  aiSkill: number;
  aiPreferredOffset: number;
  aiLaneTimer: number;
  isBoss?: boolean;
  eliminated?: boolean;
  eliminatedAlpha?: number;
  eliminatedCoastSide?: number;
  // Visual feedback
  hitFlash: number;
  prevRearLeft: Vec2 | null;
  prevRearRight: Vec2 | null;
}

export interface GhostFrame {
  t: number;
  x: number;
  z: number;
  heading: number;
  steerAngle: number;
  drifting: boolean;
  boosting: boolean;
}

export interface Particle {
  active: boolean;
  kind: 'smoke' | 'dust' | 'spark' | 'confetti';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  grow: number;
  life: number;
  maxLife: number;
  colorHex: number;
  alpha: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spin: number;
}

export interface SavedTrackRecord {
  bestRaceTime: number | null;
  bestLapTime: number | null;
  bestSectorSplits: number[];
  ghostFrames: GhostFrame[];
  ghostLiveryId: string | null;
}

export interface StandingRow {
  id: string;
  name: string;
  isPlayer: boolean;
  carModelId?: CarModelId;
  livery: CarLivery;
  position: number;
  finishTime: number | null;
  bestLapTime: number | null;
  finished: boolean;
  gapSeconds: number;
  isBoss?: boolean;
  eliminated?: boolean;
}

export interface MinimapCar {
  id: string;
  x: number;
  z: number;
  heading: number;
  color: string;
  isPlayer: boolean;
  isGhost?: boolean;
  isBoss?: boolean;
  eliminated?: boolean;
}

export interface PopupNotice {
  id: number;
  text: string;
  tone: 'amber' | 'orange' | 'gold' | 'green' | 'red';
}

export interface CoinPopupNotice {
  id: number;
  amount: number;
  label: string;
  isDrift: boolean;
  isApex: boolean;
  streak: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: RaceMode;
  cameraMode: CameraMode;
  trackId: TrackId;
  trackName: string;
  selectedLiveryId: string;
  muted: boolean;
  countdownValue: number; // 3, 2, 1, 0 (GO!)
  position: number;
  totalCars: number;
  lap: number;
  totalLaps: number;
  raceTime: number;
  currentLapTime: number;
  bestLapTime: number | null;
  personalBestLap: number | null;
  lastLapTime: number | null;
  speedKmh: number;
  gear: number;
  driftChargeRatio: number;
  driftTier: BoostTier;
  storedBoostTier: BoostTier;
  boosting: boolean;
  boostActiveTier: BoostTier;
  wrongWay: boolean;
  surface: SurfaceType;
  sectorDelta: number | null;
  sectorDeltaTimer: number;
  lapFlashTimer: number;
  hasGhost: boolean;
  hintAlpha: number;
  newLapRecord: boolean;
  newRaceRecord: boolean;
  bestSectorSplits: number[];
  playerLapSectorSplits: number[];
  topSpeedKmh: number;
  driftBoostCount: number;
  previousBestRaceTime: number | null;
  previousBestLapTime: number | null;
  previousBestSectorSplits: number[];
  walletCoins: number;
  runCoins: number;
  trackCoins: number;
  driftBonusCoins: number;
  finishPurse: number;
  finishPurseBase: number;
  finishPursePbBonus: number;
  coinMultiplier: number;
  levelStarBounty: number;
  coinStreak: number;
  coinStreakActive: boolean;
  coinPopup: CoinPopupNotice | null;
  // Championship Ladder (LEVELS mode)
  selectedLevelId: number;
  activeLevelId: number | null;
  activeLevelName: string | null;
  isReversed: boolean;
  isMirrored: boolean;
  layoutTag: TrackLayoutTag;
  levelMode: LevelMode | null;
  levelModifiers: LevelModifier[];
  bossName: string | null;
  bossGapSeconds: number | null;
  timeAttackDeltaSeconds: number | null;
  eliminationLastDanger: boolean;
  eliminatedCount: number;
  playerEliminated: boolean;
  levelTierCrownBounty: number;
  levelTierCompletedId: LevelTierId | null;
  levelProgress: LevelProgressState;
  levelTargetTimeMs: number | null;
  levelSilverTimeMs: number | null;
  levelGoldTimeMs: number | null;
  levelCoinTarget: number;
  levelObjectiveLabel: string | null;
  levelPassed: boolean;
  levelStarsEarned: 0 | 1 | 2 | 3;
  levelStarCriteria: LevelStarCriterion[];
  levelUnlockedNext: boolean;
  levelOnPace: boolean;
  standings: StandingRow[];
  minimapCars: MinimapCar[];
  trackRecords: Record<TrackId, SavedTrackRecord>;
  popup: PopupNotice | null;
  webglError: string | null;
  webglFailed: boolean;
  contextLost: boolean;
  engineReady: boolean;
  graphicsQuality: GraphicsQuality;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  // Garage / 3D Showroom / Marketplace
  showroomOpen: boolean;
  showroomCarId: CarModelId;
  showroomLightsOn: boolean;
  ownedCarIds: CarModelId[];
  equippedCarId: CarModelId;
  carPaints: Record<string, string>;
  affordableNewCarCount: number;
  newlyAffordableCarId: CarModelId | null;
  newlyAffordableCarName: string | null;
}
