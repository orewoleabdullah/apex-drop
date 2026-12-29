import { addCoins, getWalletCoins, setWalletCoins, spendCoins } from './storage';
import type { CarState, RaceMode, Track, TrackId } from './types';

export { addCoins, getWalletCoins, setWalletCoins, spendCoins };

export const COIN_PICKUP_RADIUS = 2.65;
export const COIN_MAGNET_DURATION = 0.14;
export const COIN_STREAK_WINDOW = 2.2;
export const COIN_BASE_Y = 0.95;
export const COIN_BOB_AMP = 0.18;
export const COIN_BOB_FREQ = 3.2;
export const COIN_SHADOW_Y = 0.045;
export const COIN_SAFE_EDGE_MARGIN = 2.0;
export const COIN_MIN_START_CLEARANCE = 30;
export const COIN_MIN_END_CLEARANCE = 32;
export const COIN_MIN_ARC_SPACING = 7.4;

export type CoinKind = 'standard' | 'apex';

export interface CoinState {
  id: number;
  trackId: TrackId;
  kind: CoinKind;
  value: 1 | 3;
  sampleIndex: number;
  s: number;
  offset: number;
  x: number;
  z: number;
  collected: boolean;
  magnetActive: boolean;
  magnetTimer: number;
  magnetStartX: number;
  magnetStartY: number;
  magnetStartZ: number;
  spawnScale: number;
  phase: number;
}

export interface CoinPickupEvent {
  coin: CoinState;
  baseValue: number;
  awardedValue: number;
  driftBonus: number;
  isDrift: boolean;
  isApex: boolean;
  streak: number;
}

export interface CoinRunState {
  coins: CoinState[];
  trackCoins: number;
  driftBonusCoins: number;
  finishPurse: number;
  finishPurseBase: number;
  finishPursePbBonus: number;
  purseAwarded: boolean;
  streak: number;
  streakTimer: number;
  lastPickupSeq: number;
}

export interface FinishPurseBreakdown {
  basePurse: number;
  pbBonus: number;
  totalPurse: number;
}

interface PlacedCandidate {
  kind: CoinKind;
  value: 1 | 3;
  sampleIndex: number;
  s: number;
  offset: number;
  x: number;
  z: number;
}

function clampOffset(offset: number, roadHalfWidth: number): number {
  const maxOff = Math.max(0, roadHalfWidth - COIN_SAFE_EDGE_MARGIN);
  return Math.max(-maxOff, Math.min(maxOff, offset));
}

function findSampleIndexForS(track: Track, sTarget: number): number {
  const n = track.samples.length;
  const wrapped = ((sTarget % track.totalLength) + track.totalLength) % track.totalLength;
  const approx = Math.floor((wrapped / track.totalLength) * n) % n;
  return Math.max(0, Math.min(n - 1, approx));
}

function getWorldAt(track: Track, sampleIndex: number, offset: number): { x: number; z: number; clamped: number; s: number } {
  const sp = track.samples[sampleIndex];
  const clamped = clampOffset(offset, sp.roadHalfWidth);
  return {
    x: sp.x + sp.rx * clamped,
    z: sp.z + sp.rz * clamped,
    clamped,
    s: sp.s,
  };
}

function isFarEnough(existing: PlacedCandidate[], x: number, z: number, minDist: number): boolean {
  const minSq = minDist * minDist;
  for (const c of existing) {
    const dx = c.x - x;
    const dz = c.z - z;
    if (dx * dx + dz * dz < minSq) return false;
  }
  return true;
}

function isInClearanceZone(s: number, totalLength: number): boolean {
  return s < COIN_MIN_START_CLEARANCE || s > totalLength - COIN_MIN_END_CLEARANCE;
}

/**
 * Generates deterministic racing-line coin arcs and high-value apex/drift coins
 * strictly inside the drivable road corridor of each circuit's spline table.
 */
export function generateTrackCoins(track: Track): CoinState[] {
  const samples = track.samples;
  const n = samples.length;
  const totalLen = track.totalLength;
  const placed: PlacedCandidate[] = [];

  // 1. Detect local curvature peaks for high-value Apex Bonus Coins (value: 3)
  const apexCandidates: Array<{ idx: number; absCurv: number; sign: number }> = [];
  for (let i = 0; i < n; i++) {
    const sp = samples[i];
    if (isInClearanceZone(sp.s, totalLen)) continue;
    const absC = Math.abs(sp.curvature);
    if (absC < 0.0135) continue;
    const prev = Math.abs(samples[(i - 1 + n) % n].curvature);
    const next = Math.abs(samples[(i + 1) % n].curvature);
    const prev2 = Math.abs(samples[(i - 2 + n) % n].curvature);
    const next2 = Math.abs(samples[(i + 2) % n].curvature);
    if (absC >= prev && absC >= next && absC >= prev2 && absC >= next2) {
      apexCandidates.push({ idx: i, absCurv: absC, sign: sp.curvature >= 0 ? 1 : -1 });
    }
  }

  // Sort strongest hairpins first and keep peaks separated by >= 72 units along the spline
  apexCandidates.sort((a, b) => b.absCurv - a.absCurv);
  const selectedApex: typeof apexCandidates = [];
  for (const cand of apexCandidates) {
    if (selectedApex.length >= 5) break;
    const s = samples[cand.idx].s;
    const tooClose = selectedApex.some((prev) => {
      const ds = Math.abs(s - samples[prev.idx].s);
      return Math.min(ds, totalLen - ds) < 72;
    });
    if (!tooClose) selectedApex.push(cand);
  }

  // Sort chronologically along circuit
  selectedApex.sort((a, b) => a.idx - b.idx);

  for (let k = 0; k < selectedApex.length; k++) {
    const apex = selectedApex[k];
    const sp = samples[apex.idx];
    // Inside apex curb (positive curvature turns RIGHT => +rx inside)
    const insideOffset = apex.sign * Math.min(sp.roadHalfWidth - COIN_SAFE_EDGE_MARGIN, sp.roadHalfWidth * 0.64);
    const world = getWorldAt(track, apex.idx, insideOffset);
    if (isFarEnough(placed, world.x, world.z, 10)) {
      placed.push({
        kind: 'apex',
        value: 3,
        sampleIndex: apex.idx,
        s: world.s,
        offset: world.clamped,
        x: world.x,
        z: world.z,
      });
    }

    // On the sharpest hairpin, add a secondary outer drift clip-zone apex coin on exit
    if (apex.absCurv > 0.0195 && k < 2) {
      const exitS = sp.s + 22;
      if (!isInClearanceZone(exitS, totalLen)) {
        const exitIdx = findSampleIndexForS(track, exitS);
        const exitSp = samples[exitIdx];
        const outerOffset = -apex.sign * Math.min(exitSp.roadHalfWidth - COIN_SAFE_EDGE_MARGIN, exitSp.roadHalfWidth * 0.56);
        const outerWorld = getWorldAt(track, exitIdx, outerOffset);
        if (isFarEnough(placed, outerWorld.x, outerWorld.z, 10)) {
          placed.push({
            kind: 'apex',
            value: 3,
            sampleIndex: exitIdx,
            s: outerWorld.s,
            offset: outerWorld.clamped,
            x: outerWorld.x,
            z: outerWorld.z,
          });
        }
      }
    }
  }

  // 2. Place curved racing-line arcs of 3–5 Standard Coins (value: 1) across straights & sweepers
  const arcCount = 6;
  const usableStart = COIN_MIN_START_CLEARANCE + 12;
  const usableEnd = totalLen - COIN_MIN_END_CLEARANCE - 16;
  const span = usableEnd - usableStart;
  const targetCoinsPerArc = 4;

  for (let a = 0; a < arcCount; a++) {
    const centerFrac = (a + 0.35) / arcCount;
    const baseS = usableStart + centerFrac * span;
    const count = a % 2 === 0 ? 5 : targetCoinsPerArc;
    const spacing = 8.0;
    const halfSpan = ((count - 1) * spacing) * 0.5;

    // Sample curvature around arc to bias gently along a smooth racing line
    const midIdx = findSampleIndexForS(track, baseS);
    const midCurv = samples[midIdx].curvature;
    const lineSign = Math.abs(midCurv) > 0.004 ? (midCurv > 0 ? 1 : -1) : a % 2 === 0 ? 1 : -1;

    for (let j = 0; j < count; j++) {
      const sPos = baseS - halfSpan + j * spacing;
      if (isInClearanceZone(sPos, totalLen)) continue;
      const idx = findSampleIndexForS(track, sPos);
      const sp = samples[idx];
      const arcT = count > 1 ? j / (count - 1) : 0.5;
      // Smooth bell curve guiding toward inside of curve / sweeping arc
      const bow = Math.sin(arcT * Math.PI);
      const baseOff = Math.abs(midCurv) > 0.004 ? lineSign * sp.roadHalfWidth * (0.14 + bow * 0.32) : lineSign * bow * 2.2;
      const world = getWorldAt(track, idx, baseOff);
      if (!isFarEnough(placed, world.x, world.z, COIN_MIN_ARC_SPACING - 0.6)) continue;
      placed.push({
        kind: 'standard',
        value: 1,
        sampleIndex: idx,
        s: world.s,
        offset: world.clamped,
        x: world.x,
        z: world.z,
      });
    }
  }

  // Ensure readable first straight arc immediately past gantry launch zone
  const firstArcS = [42, 50, 58];
  for (let i = 0; i < firstArcS.length; i++) {
    const sPos = firstArcS[i];
    const idx = findSampleIndexForS(track, sPos);
    const offset = (i - 1) * 0.0; // clean center welcome line straight ahead from grid!
    const world = getWorldAt(track, idx, offset);
    if (isFarEnough(placed, world.x, world.z, 6.8)) {
      placed.push({
        kind: 'standard',
        value: 1,
        sampleIndex: idx,
        s: world.s,
        offset: world.clamped,
        x: world.x,
        z: world.z,
      });
    }
  }

  // 3. Keep total count balanced cleanly within [24, 36]
  if (placed.length < 24) {
    for (let s = usableStart + 6; s < usableEnd && placed.length < 28; s += 16) {
      const idx = findSampleIndexForS(track, s);
      const world = getWorldAt(track, idx, 0);
      if (isFarEnough(placed, world.x, world.z, 6.8)) {
        placed.push({
          kind: 'standard',
          value: 1,
          sampleIndex: idx,
          s: world.s,
          offset: world.clamped,
          x: world.x,
          z: world.z,
        });
      }
    }
  }

  // Sort along spline and cap cleanly at 36 (prioritizing apex coins if trimming)
  let finalList = placed.slice().sort((a, b) => a.s - b.s);
  if (finalList.length > 36) {
    const apexes = finalList.filter((c) => c.kind === 'apex');
    const stds = finalList.filter((c) => c.kind === 'standard');
    const keepStd = Math.max(0, 36 - apexes.length);
    const trimmedStd = stds.filter((_, i) => i < keepStd);
    finalList = [...apexes, ...trimmedStd].sort((a, b) => a.s - b.s);
  }

  return finalList.map((c, idx) => ({
    id: idx + 1,
    trackId: track.id,
    kind: c.kind,
    value: c.value,
    sampleIndex: c.sampleIndex,
    s: c.s,
    offset: c.offset,
    x: c.x,
    z: c.z,
    collected: false,
    magnetActive: false,
    magnetTimer: 0,
    magnetStartX: c.x,
    magnetStartY: COIN_BASE_Y,
    magnetStartZ: c.z,
    spawnScale: 1,
    phase: c.sampleIndex * 0.6,
  }));
}

export function createCoinRunState(track: Track): CoinRunState {
  return {
    coins: generateTrackCoins(track),
    trackCoins: 0,
    driftBonusCoins: 0,
    finishPurse: 0,
    finishPurseBase: 0,
    finishPursePbBonus: 0,
    purseAwarded: false,
    streak: 0,
    streakTimer: 0,
    lastPickupSeq: 0,
  };
}

/**
 * Respawns all coins cleanly with a crisp pop-in scale animation on a valid new lap.
 * Caller must tie this strictly to forward ordered checkpoint lap completion.
 */
export function respawnTrackCoins(run: CoinRunState): void {
  for (const c of run.coins) {
    c.collected = false;
    c.magnetActive = false;
    c.magnetTimer = 0;
    c.spawnScale = 0.01;
  }
}

export function isPlayerActivelyDrifting(car: CarState): boolean {
  if (car.drifting && car.speed > 12 && Math.abs(car.slipAngle) > 0.12) {
    return true;
  }
  return car.speed > 15 && Math.abs(car.slipAngle) > 0.25;
}

export function getCoinBobOffset(elapsedTime: number, phase: number): number {
  return Math.sin(elapsedTime * COIN_BOB_FREQ + phase) * COIN_BOB_AMP;
}

/**
 * Fixed-timestep planar (x, z) coin pickup & animation state update.
 * ONLY the player car can collect coins; AI rivals and demo cars never trigger pickups.
 */
export function stepCoins(
  run: CoinRunState,
  player: CarState | null,
  allowPickup: boolean,
  elapsedTime: number,
  dt: number,
  coinMultiplier = 1
): CoinPickupEvent[] {
  const events: CoinPickupEvent[] = [];

  if (run.streakTimer > 0) {
    run.streakTimer = Math.max(0, run.streakTimer - dt);
    if (run.streakTimer === 0) {
      run.streak = 0;
    }
  }

  const canCollect = Boolean(allowPickup && player && player.isPlayer && !player.finished);
  const px = player?.x ?? 0;
  const pz = player?.z ?? 0;
  const radiusSq = COIN_PICKUP_RADIUS * COIN_PICKUP_RADIUS;

  for (const c of run.coins) {
    if (c.spawnScale < 1) {
      c.spawnScale = Math.min(1, c.spawnScale + dt * 5.2);
    }

    if (c.magnetActive) {
      c.magnetTimer = Math.max(0, c.magnetTimer - dt);
      if (c.magnetTimer === 0) {
        c.magnetActive = false;
      }
      continue;
    }

    if (c.collected || !canCollect) continue;

    const dx = px - c.x;
    const dz = pz - c.z;
    if (dx * dx + dz * dz <= radiusSq) {
      c.collected = true;
      c.magnetActive = true;
      c.magnetTimer = COIN_MAGNET_DURATION;
      c.magnetStartX = c.x;
      c.magnetStartY = COIN_BASE_Y + getCoinBobOffset(elapsedTime, c.phase);
      c.magnetStartZ = c.z;

      if (run.streakTimer > 0) {
        run.streak = Math.min(99, run.streak + 1);
      } else {
        run.streak = 1;
      }
      run.streakTimer = COIN_STREAK_WINDOW;

      const isDrift = isPlayerActivelyDrifting(player!);
      const mult = Math.max(1, Number.isFinite(coinMultiplier) ? coinMultiplier : 1);
      const rawBase = c.value;
      const baseValue = Math.max(rawBase, Math.round(rawBase * mult));
      const awardedValue = isDrift ? baseValue * 2 : baseValue;
      const driftBonus = awardedValue - baseValue;

      run.trackCoins += baseValue;
      run.driftBonusCoins += driftBonus;
      run.lastPickupSeq += 1;

      events.push({
        coin: c,
        baseValue,
        awardedValue,
        driftBonus,
        isDrift,
        isApex: c.kind === 'apex',
        streak: run.streak,
      });
    }
  }

  return events;
}

export function computeFinishPurse(
  mode: RaceMode,
  position: number,
  isNewPersonalBest: boolean,
  coinMultiplier = 1
): FinishPurseBreakdown {
  if (mode === 'timetrial') {
    const basePurse = 10;
    const pbBonus = isNewPersonalBest ? 15 : 0;
    return { basePurse, pbBonus, totalPurse: basePurse + pbBonus };
  }
  const byPos: Record<number, number> = { 1: 25, 2: 15, 3: 10, 4: 5, 5: 3 };
  const rawBase = byPos[position] ?? 5;
  const mult = mode === 'levels' ? Math.max(1, Number.isFinite(coinMultiplier) ? coinMultiplier : 1) : 1;
  const basePurse = Math.round(rawBase * mult);
  return { basePurse, pbBonus: 0, totalPurse: basePurse };
}

/**
 * Single-payout guarded finish purse reward.
 * Calling again after race finish safely returns null to prevent double-counting.
 */
export function awardFinishPurse(
  run: CoinRunState,
  mode: RaceMode,
  position: number,
  isNewPersonalBest: boolean,
  coinMultiplier = 1
): FinishPurseBreakdown | null {
  if (run.purseAwarded) return null;
  const breakdown = computeFinishPurse(mode, position, isNewPersonalBest, coinMultiplier);
  run.purseAwarded = true;
  run.finishPurse = breakdown.totalPurse;
  run.finishPurseBase = breakdown.basePurse;
  run.finishPursePbBonus = breakdown.pbBonus;
  return breakdown;
}

export function getCoinPopupText(ev: CoinPickupEvent): string {
  if (ev.isApex && ev.isDrift) return `+${ev.awardedValue} APEX DRIFT`;
  if (ev.isApex) return `+${ev.awardedValue} APEX`;
  if (ev.isDrift) return `+${ev.awardedValue} DRIFT`;
  return `+${ev.awardedValue}`;
}
