import {
  attemptCarPurchase,
  DEFAULT_CAR_ID,
  getCarById,
  sanitizeCarPaints,
  sanitizeEquippedCarId,
  sanitizeOwnedCarIds,
  type PurchaseCarResult,
} from './cars';
import type {
  CameraMode,
  CarModelId,
  GraphicsQuality,
  LevelProgressState,
  LevelRecord,
  SavedTrackRecord,
  TrackId,
} from './types';

const STORAGE_PREFIX = 'apex_drop_3d_v1_';
const TRACK_IDS: readonly TrackId[] = ['sunburst', 'tangerine', 'alpine', 'jade-terrace', 'saffron-docks'];

// Graceful in-memory fallback when localStorage is blocked (strict incognito / sandboxed portal iframes)
const memoryFallback = new Map<string, string>();

function storageGet(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fall through to in-memory map
  }
  return memoryFallback.get(key) ?? null;
}

function storageSet(key: string, value: string): boolean {
  memoryFallback.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return true;
    }
  } catch {
    // Quota or blocked storage — keep in-memory copy
  }
  return false;
}

function storageRemove(key: string): void {
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

export const EMPTY_RECORD: SavedTrackRecord = {
  bestRaceTime: null,
  bestLapTime: null,
  bestSectorSplits: [],
  ghostFrames: [],
  ghostLiveryId: null,
};

function sanitizeNumber(v: unknown, maxVal = 36000): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v < maxVal ? v : null;
}

function sanitizeFinite(v: unknown, fallback = 0, limit = 10000): number {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit ? v : fallback;
}

export function cloneEmptyRecord(): SavedTrackRecord {
  return { ...EMPTY_RECORD, bestSectorSplits: [], ghostFrames: [] };
}

export function parseSavedRecord(raw: string | null): SavedTrackRecord {
  if (!raw) return cloneEmptyRecord();
  try {
    const parsed = JSON.parse(raw) as unknown;
    return sanitizeRecordObject(parsed);
  } catch {
    return cloneEmptyRecord();
  }
}

export function sanitizeRecordObject(parsed: unknown): SavedTrackRecord {
  if (!parsed || typeof parsed !== 'object') {
    return cloneEmptyRecord();
  }
  const obj = parsed as Partial<SavedTrackRecord>;
  const bestSectorSplits = Array.isArray(obj.bestSectorSplits)
    ? obj.bestSectorSplits
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 3600)
        .slice(0, 8)
    : [];
  const ghostFrames = Array.isArray(obj.ghostFrames)
    ? obj.ghostFrames
        .filter(
          (f): f is SavedTrackRecord['ghostFrames'][number] =>
            !!f &&
            typeof f === 'object' &&
            typeof f.t === 'number' &&
            typeof f.x === 'number' &&
            typeof f.z === 'number' &&
            typeof f.heading === 'number' &&
            Number.isFinite(f.t) &&
            f.t >= 0 &&
            f.t < 3600 &&
            Number.isFinite(f.x) &&
            Math.abs(f.x) < 10000 &&
            Number.isFinite(f.z) &&
            Math.abs(f.z) < 10000 &&
            Number.isFinite(f.heading)
        )
        .slice(0, 1200)
        .map((f) => ({
          t: f.t,
          x: f.x,
          z: f.z,
          heading: f.heading,
          steerAngle: sanitizeFinite(f.steerAngle, 0, 2),
          drifting: Boolean(f.drifting),
          boosting: Boolean(f.boosting),
        }))
    : [];
  return {
    bestRaceTime: sanitizeNumber(obj.bestRaceTime),
    bestLapTime: sanitizeNumber(obj.bestLapTime),
    bestSectorSplits,
    ghostFrames,
    ghostLiveryId: typeof obj.ghostLiveryId === 'string' ? obj.ghostLiveryId.slice(0, 48) : null,
  };
}

export function loadTrackRecord(trackId: TrackId): SavedTrackRecord {
  return parseSavedRecord(storageGet(STORAGE_PREFIX + trackId));
}

export function saveTrackRecord(trackId: TrackId, record: SavedTrackRecord): void {
  const fullJson = JSON.stringify(record);
  const ok = storageSet(STORAGE_PREFIX + trackId, fullJson);
  if (!ok) {
    // Retry with downsampled ghost if quota hit
    const compact: SavedTrackRecord = {
      ...record,
      ghostFrames: record.ghostFrames.filter((_, i) => i % 2 === 0).slice(0, 450),
    };
    storageSet(STORAGE_PREFIX + trackId, JSON.stringify(compact));
  }
}

export function loadAllTrackRecords(): Record<TrackId, SavedTrackRecord> {
  return {
    sunburst: loadTrackRecord('sunburst'),
    tangerine: loadTrackRecord('tangerine'),
    alpine: loadTrackRecord('alpine'),
    'jade-terrace': loadTrackRecord('jade-terrace'),
    'saffron-docks': loadTrackRecord('saffron-docks'),
  };
}

const LEVEL_PROGRESS_KEY = STORAGE_PREFIX + 'level_progress';
const TOTAL_LEVEL_COUNT = 30;
const MAX_TIER_MASK = 31; // 5 tiers -> bits 0..4

export function createDefaultLevelProgress(): LevelProgressState {
  return {
    unlockedLevel: 1,
    levels: {},
    claimedTierMask: 0,
  };
}

function sanitizeLevelRecord(raw: unknown): LevelRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const rawStars = obj.bestStars;
  if (typeof rawStars !== 'number' || !Number.isInteger(rawStars) || rawStars < 0 || rawStars > 3) {
    return null;
  }
  const rawMask = obj.claimedStarsMask;
  if (typeof rawMask !== 'number' || !Number.isInteger(rawMask) || rawMask < 0 || rawMask > 7) {
    return null;
  }
  let bestTimeMs: number | null = null;
  if (obj.bestTimeMs !== null && obj.bestTimeMs !== undefined) {
    if (typeof obj.bestTimeMs !== 'number' || !Number.isFinite(obj.bestTimeMs) || obj.bestTimeMs <= 0 || obj.bestTimeMs > 36_000_000) {
      return null;
    }
    bestTimeMs = Math.round(obj.bestTimeMs);
  }
  let bestPosition: number | null = null;
  if (obj.bestPosition !== null && obj.bestPosition !== undefined) {
    if (typeof obj.bestPosition !== 'number' || !Number.isInteger(obj.bestPosition) || obj.bestPosition < 1 || obj.bestPosition > 8) {
      return null;
    }
    bestPosition = obj.bestPosition;
  }
  return {
    bestStars: rawStars as 0 | 1 | 2 | 3,
    bestTimeMs,
    bestPosition,
    claimedStarsMask: rawMask,
  };
}

export function sanitizeLevelProgress(raw: unknown): LevelProgressState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const ul = obj.unlockedLevel;
  if (typeof ul !== 'number' || !Number.isInteger(ul) || ul < 1 || ul > TOTAL_LEVEL_COUNT) {
    return null;
  }
  const levelsOut: Record<number, LevelRecord> = {};
  if (obj.levels !== undefined) {
    if (!obj.levels || typeof obj.levels !== 'object' || Array.isArray(obj.levels)) {
      return null;
    }
    const rawLevels = obj.levels as Record<string, unknown>;
    for (const [k, val] of Object.entries(rawLevels)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > TOTAL_LEVEL_COUNT) {
        return null;
      }
      const cleanRec = sanitizeLevelRecord(val);
      if (!cleanRec) return null;
      levelsOut[id] = cleanRec;
    }
  }
  let claimedTierMask = 0;
  if (obj.claimedTierMask !== undefined) {
    if (
      typeof obj.claimedTierMask !== 'number' ||
      !Number.isInteger(obj.claimedTierMask) ||
      obj.claimedTierMask < 0 ||
      obj.claimedTierMask > MAX_TIER_MASK
    ) {
      return null;
    }
    claimedTierMask = obj.claimedTierMask;
  }
  return {
    unlockedLevel: ul,
    levels: levelsOut,
    claimedTierMask,
  };
}

export function loadLevelProgress(): LevelProgressState {
  const raw = storageGet(LEVEL_PROGRESS_KEY);
  if (!raw) return createDefaultLevelProgress();
  try {
    const parsed = JSON.parse(raw) as unknown;
    return sanitizeLevelProgress(parsed) ?? createDefaultLevelProgress();
  } catch {
    return createDefaultLevelProgress();
  }
}

export function saveLevelProgress(state: LevelProgressState): void {
  const clean = sanitizeLevelProgress(state) ?? createDefaultLevelProgress();
  storageSet(LEVEL_PROGRESS_KEY, JSON.stringify(clean));
}

export function getTotalEarnedStars(state: LevelProgressState): number {
  let sum = 0;
  for (let id = 1; id <= TOTAL_LEVEL_COUNT; id++) {
    sum += state.levels[id]?.bestStars ?? 0;
  }
  return sum;
}

export function clearAllTrackRecords(options?: {
  resetWallet?: boolean;
  resetLevels?: boolean;
  resetGarage?: boolean;
}): Record<TrackId, SavedTrackRecord> {
  for (const id of TRACK_IDS) {
    storageRemove(STORAGE_PREFIX + id);
  }
  if (options?.resetWallet) {
    storageRemove(STORAGE_PREFIX + 'wallet_coins');
  }
  if (options?.resetLevels) {
    storageRemove(LEVEL_PROGRESS_KEY);
  }
  if (options?.resetGarage) {
    storageRemove(OWNED_CARS_KEY);
    storageRemove(EQUIPPED_CAR_KEY);
    storageRemove(CAR_PAINTS_KEY);
  }
  return {
    sunburst: cloneEmptyRecord(),
    tangerine: cloneEmptyRecord(),
    alpine: cloneEmptyRecord(),
    'jade-terrace': cloneEmptyRecord(),
    'saffron-docks': cloneEmptyRecord(),
  };
}

const MAX_WALLET_COINS = 99_999_999;

export function sanitizeWalletCoins(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return 0;
  return Math.min(MAX_WALLET_COINS, Math.floor(v));
}

export function getWalletCoins(): number {
  const raw = storageGet(STORAGE_PREFIX + 'wallet_coins');
  if (!raw) return 0;
  const parsed = Number(raw);
  return sanitizeWalletCoins(parsed);
}

export function setWalletCoins(amount: number): number {
  const next = sanitizeWalletCoins(amount);
  storageSet(STORAGE_PREFIX + 'wallet_coins', String(next));
  return next;
}

export function addCoins(delta: number): number {
  const current = getWalletCoins();
  if (typeof delta !== 'number' || !Number.isFinite(delta) || delta <= 0) {
    return current;
  }
  const add = Math.floor(delta);
  if (add <= 0) return current;
  return setWalletCoins(current + add);
}

export function spendCoins(amount: number): { ok: boolean; balance: number } {
  const current = getWalletCoins();
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, balance: current };
  }
  const cost = Math.floor(amount);
  if (cost <= 0 || cost > current) {
    return { ok: false, balance: current };
  }
  const next = setWalletCoins(current - cost);
  return { ok: true, balance: next };
}

const LEGACY_LIVERY_MAP: Record<string, string> = {
  'signal-red': 'scuderia-vermilion',
  'cobalt-blue': 'riviera-cobalt',
  'racing-green': 'british-mint',
  'sunburst-gold': 'solar-ochre',
  'pearl-white': 'ceramic-ivory',
};

const OWNED_CARS_KEY = STORAGE_PREFIX + 'owned_cars';
const EQUIPPED_CAR_KEY = STORAGE_PREFIX + 'equipped_car';
const CAR_PAINTS_KEY = STORAGE_PREFIX + 'car_paints';

export function loadOwnedCarIds(): CarModelId[] {
  const raw = storageGet(OWNED_CARS_KEY);
  if (!raw) return [DEFAULT_CAR_ID];
  try {
    return sanitizeOwnedCarIds(JSON.parse(raw));
  } catch {
    return [DEFAULT_CAR_ID];
  }
}

export function saveOwnedCarIds(ids: readonly string[]): CarModelId[] {
  const clean = sanitizeOwnedCarIds(ids);
  storageSet(OWNED_CARS_KEY, JSON.stringify(clean));
  return clean;
}

export function loadEquippedCarId(ownedCarIds?: readonly string[]): CarModelId {
  const owned = ownedCarIds ? sanitizeOwnedCarIds(ownedCarIds) : loadOwnedCarIds();
  const raw = storageGet(EQUIPPED_CAR_KEY);
  return sanitizeEquippedCarId(raw, owned);
}

export function saveEquippedCarId(carId: string, ownedCarIds?: readonly string[]): CarModelId {
  const owned = ownedCarIds ? sanitizeOwnedCarIds(ownedCarIds) : loadOwnedCarIds();
  const clean = sanitizeEquippedCarId(carId, owned);
  storageSet(EQUIPPED_CAR_KEY, clean);
  return clean;
}

export function loadCarPaints(): Record<string, string> {
  const raw = storageGet(CAR_PAINTS_KEY);
  if (!raw) return {};
  try {
    return sanitizeCarPaints(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveCarPaints(paints: Record<string, string>): Record<string, string> {
  const clean = sanitizeCarPaints(paints);
  storageSet(CAR_PAINTS_KEY, JSON.stringify(clean));
  return clean;
}

export function setCarPaintChoice(carId: CarModelId, paintId: string): Record<string, string> {
  const next = { ...loadCarPaints(), [carId]: paintId };
  return saveCarPaints(next);
}

export function purchaseCarAtomic(carId: string): PurchaseCarResult {
  const currentWallet = getWalletCoins();
  const currentOwned = loadOwnedCarIds();
  const currentEquipped = loadEquippedCarId(currentOwned);
  const result = attemptCarPurchase(carId, currentWallet, currentOwned, currentEquipped);
  if (!result.ok) {
    return result;
  }
  const spec = getCarById(result.equippedCarId);
  const spend = spendCoins(spec.price);
  if (!spend.ok) {
    return {
      ok: false,
      reason: 'insufficient-funds',
      walletCoins: spend.balance,
      ownedCarIds: currentOwned,
      equippedCarId: currentEquipped,
    };
  }
  const savedOwned = saveOwnedCarIds(result.ownedCarIds);
  const savedEquipped = saveEquippedCarId(result.equippedCarId, savedOwned);
  return {
    ok: true,
    walletCoins: spend.balance,
    ownedCarIds: savedOwned,
    equippedCarId: savedEquipped,
  };
}

export function loadSelectedLiveryId(): string {
  const raw = storageGet(STORAGE_PREFIX + 'livery');
  if (!raw) return 'scuderia-vermilion';
  return LEGACY_LIVERY_MAP[raw] || raw;
}

export function saveSelectedLiveryId(id: string): void {
  storageSet(STORAGE_PREFIX + 'livery', id);
}

export function loadCameraMode(): CameraMode {
  const val = storageGet(STORAGE_PREFIX + 'camera_mode');
  if (val === 'rally' || val === 'top' || val === 'chase') return val;
  return 'chase';
}

export function saveCameraMode(mode: CameraMode): void {
  storageSet(STORAGE_PREFIX + 'camera_mode', mode);
}

export function loadMuted(): boolean {
  return storageGet(STORAGE_PREFIX + 'muted') === '1';
}

export function saveMuted(muted: boolean): void {
  storageSet(STORAGE_PREFIX + 'muted', muted ? '1' : '0');
}

export function detectDefaultGraphicsQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'high';
  try {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    if (coarse && cores < 4) return 'low';
    return 'high';
  } catch {
    return 'high';
  }
}

export function loadGraphicsQuality(): GraphicsQuality {
  const val = storageGet(STORAGE_PREFIX + 'graphics_quality');
  if (val === 'high' || val === 'low') return val;
  return detectDefaultGraphicsQuality();
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  storageSet(STORAGE_PREFIX + 'graphics_quality', quality);
}

export interface SaveBackupPayload {
  version: 1;
  exportedAt: string;
  walletCoins: number;
  levelProgress?: LevelProgressState;
  ownedCarIds?: CarModelId[];
  equippedCarId?: CarModelId;
  carPaints?: Record<string, string>;
  records: Record<TrackId, Omit<SavedTrackRecord, 'ghostFrames'>>;
  ghosts: Record<TrackId, SavedTrackRecord['ghostFrames']>;
  settings: {
    cameraMode: CameraMode;
    selectedLiveryId: string;
    muted: boolean;
    graphicsQuality: GraphicsQuality;
  };
}

export function createSaveBackup(
  records: Record<TrackId, SavedTrackRecord>,
  settings: SaveBackupPayload['settings'],
  walletCoins: number = getWalletCoins(),
  levelProgress: LevelProgressState = loadLevelProgress(),
  garage?: {
    ownedCarIds?: readonly string[];
    equippedCarId?: string;
    carPaints?: Record<string, string>;
  }
): SaveBackupPayload {
  const outRecords = {} as SaveBackupPayload['records'];
  const outGhosts = {} as SaveBackupPayload['ghosts'];
  for (const id of TRACK_IDS) {
    const rec = records[id] ?? cloneEmptyRecord();
    outRecords[id] = {
      bestRaceTime: rec.bestRaceTime,
      bestLapTime: rec.bestLapTime,
      bestSectorSplits: rec.bestSectorSplits.slice(),
      ghostLiveryId: rec.ghostLiveryId,
    };
    outGhosts[id] = rec.ghostFrames.slice(0, 1200);
  }
  const ownedClean = sanitizeOwnedCarIds(garage?.ownedCarIds ?? loadOwnedCarIds());
  const equippedClean = sanitizeEquippedCarId(garage?.equippedCarId ?? loadEquippedCarId(ownedClean), ownedClean);
  const paintsClean = sanitizeCarPaints(garage?.carPaints ?? loadCarPaints());
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    walletCoins: sanitizeWalletCoins(walletCoins),
    levelProgress: sanitizeLevelProgress(levelProgress) ?? createDefaultLevelProgress(),
    ownedCarIds: ownedClean,
    equippedCarId: equippedClean,
    carPaints: paintsClean,
    records: outRecords,
    ghosts: outGhosts,
    settings: { ...settings },
  };
}

export interface ParsedBackupResult {
  ok: true;
  records: Record<TrackId, SavedTrackRecord>;
  walletCoins: number;
  hasWalletField: boolean;
  levelProgress: LevelProgressState | null;
  hasLevelProgressField: boolean;
  ownedCarIds: CarModelId[] | null;
  equippedCarId: CarModelId | null;
  carPaints: Record<string, string> | null;
  hasGarageFields: boolean;
  settings: Partial<SaveBackupPayload['settings']>;
  importedTrackCount: number;
  importedGhostCount: number;
}

export interface ParsedBackupError {
  ok: false;
  error: string;
}

export function validateAndParseBackup(rawJson: string): ParsedBackupResult | ParsedBackupError {
  if (!rawJson || rawJson.trim().length === 0) {
    return { ok: false, error: 'Backup JSON is empty.' };
  }
  if (rawJson.length > 5_000_000) {
    return { ok: false, error: 'Backup file exceeds the 5 MB safety limit.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check the file or pasted text.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup must be a JSON object.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1) {
    return { ok: false, error: `Unsupported backup version (expected 1).` };
  }
  if (!obj.records || typeof obj.records !== 'object' || Array.isArray(obj.records)) {
    return { ok: false, error: 'Backup is missing a valid "records" object.' };
  }

  let walletCoins = 0;
  let hasWalletField = false;
  if (obj.walletCoins !== undefined) {
    if (typeof obj.walletCoins !== 'number' || !Number.isFinite(obj.walletCoins) || obj.walletCoins < 0) {
      return { ok: false, error: 'Invalid "walletCoins" value (must be a non-negative number).' };
    }
    walletCoins = sanitizeWalletCoins(obj.walletCoins);
    hasWalletField = true;
  }

  let levelProgress: LevelProgressState | null = null;
  let hasLevelProgressField = false;
  if (obj.levelProgress !== undefined) {
    const cleanProgress = sanitizeLevelProgress(obj.levelProgress);
    if (!cleanProgress) {
      return { ok: false, error: 'Invalid "levelProgress" structure in backup.' };
    }
    levelProgress = cleanProgress;
    hasLevelProgressField = true;
  }

  const rawRecords = obj.records as Record<string, unknown>;
  const rawGhosts =
    obj.ghosts && typeof obj.ghosts === 'object' && !Array.isArray(obj.ghosts)
      ? (obj.ghosts as Record<string, unknown>)
      : {};

  const outRecords: Record<TrackId, SavedTrackRecord> = {
    sunburst: cloneEmptyRecord(),
    tangerine: cloneEmptyRecord(),
    alpine: cloneEmptyRecord(),
    'jade-terrace': cloneEmptyRecord(),
    'saffron-docks': cloneEmptyRecord(),
  };

  let importedTrackCount = 0;
  let importedGhostCount = 0;

  for (const id of TRACK_IDS) {
    const recCandidate = rawRecords[id];
    if (recCandidate !== undefined) {
      if (!recCandidate || typeof recCandidate !== 'object' || Array.isArray(recCandidate)) {
        return { ok: false, error: `Invalid record entry for track "${id}".` };
      }
      const ghostArr = rawGhosts[id] ?? (recCandidate as Record<string, unknown>).ghostFrames;
      const sanitized = sanitizeRecordObject({
        ...(recCandidate as Record<string, unknown>),
        ghostFrames: Array.isArray(ghostArr) ? ghostArr : [],
      });
      outRecords[id] = sanitized;
      if (sanitized.bestRaceTime !== null || sanitized.bestLapTime !== null) {
        importedTrackCount++;
      }
      if (sanitized.ghostFrames.length > 2) {
        importedGhostCount++;
      }
    }
  }

  const settings: Partial<SaveBackupPayload['settings']> = {};
  if (obj.settings && typeof obj.settings === 'object' && !Array.isArray(obj.settings)) {
    const s = obj.settings as Record<string, unknown>;
    if (s.cameraMode === 'chase' || s.cameraMode === 'rally' || s.cameraMode === 'top') {
      settings.cameraMode = s.cameraMode;
    }
    if (typeof s.selectedLiveryId === 'string' && s.selectedLiveryId.length > 0 && s.selectedLiveryId.length <= 48) {
      settings.selectedLiveryId = LEGACY_LIVERY_MAP[s.selectedLiveryId] || s.selectedLiveryId;
    }
    if (typeof s.muted === 'boolean') {
      settings.muted = s.muted;
    }
    if (s.graphicsQuality === 'high' || s.graphicsQuality === 'low') {
      settings.graphicsQuality = s.graphicsQuality;
    }
  }

  let ownedCarIds: CarModelId[] | null = null;
  let equippedCarId: CarModelId | null = null;
  let carPaints: Record<string, string> | null = null;
  let hasGarageFields = false;
  if (obj.ownedCarIds !== undefined) {
    if (!Array.isArray(obj.ownedCarIds)) {
      return { ok: false, error: 'Invalid "ownedCarIds" value (expected an array).' };
    }
    ownedCarIds = sanitizeOwnedCarIds(obj.ownedCarIds);
    hasGarageFields = true;
  }
  if (obj.equippedCarId !== undefined) {
    if (typeof obj.equippedCarId !== 'string') {
      return { ok: false, error: 'Invalid "equippedCarId" value (expected a string).' };
    }
    const checkOwned = ownedCarIds ?? [DEFAULT_CAR_ID];
    equippedCarId = sanitizeEquippedCarId(obj.equippedCarId, checkOwned);
    hasGarageFields = true;
  }
  if (obj.carPaints !== undefined) {
    if (!obj.carPaints || typeof obj.carPaints !== 'object' || Array.isArray(obj.carPaints)) {
      return { ok: false, error: 'Invalid "carPaints" object in backup.' };
    }
    carPaints = sanitizeCarPaints(obj.carPaints);
    hasGarageFields = true;
  }

  return {
    ok: true,
    records: outRecords,
    walletCoins,
    hasWalletField,
    levelProgress,
    hasLevelProgressField,
    ownedCarIds,
    equippedCarId,
    carPaints,
    hasGarageFields,
    settings,
    importedTrackCount,
    importedGhostCount,
  };
}

export function flushAllRecordsAndSettings(
  records: Record<TrackId, SavedTrackRecord>,
  settings: SaveBackupPayload['settings'],
  walletCoins?: number,
  garage?: {
    ownedCarIds?: readonly string[];
    equippedCarId?: string;
    carPaints?: Record<string, string>;
  }
): void {
  for (const id of TRACK_IDS) {
    saveTrackRecord(id, records[id]);
  }
  saveCameraMode(settings.cameraMode);
  saveSelectedLiveryId(settings.selectedLiveryId);
  saveMuted(settings.muted);
  saveGraphicsQuality(settings.graphicsQuality);
  if (walletCoins !== undefined) {
    setWalletCoins(walletCoins);
  }
  if (garage?.ownedCarIds) {
    const savedOwned = saveOwnedCarIds(garage.ownedCarIds);
    if (garage.equippedCarId) {
      saveEquippedCarId(garage.equippedCarId, savedOwned);
    }
  }
  if (garage?.carPaints) {
    saveCarPaints(garage.carPaints);
  }
}

export function formatTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--.--';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hundredths = Math.floor((seconds * 100) % 100);
  return `${mins}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function formatDelta(delta: number): string {
  const sign = delta <= 0 ? '-' : '+';
  return `${sign}${Math.abs(delta).toFixed(2)}s`;
}
