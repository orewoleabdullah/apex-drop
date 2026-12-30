import { TOKENS } from '../theme/tokens';
import type {
  CarClass,
  CarLivery,
  CarModelId,
  CarPaintOption,
  CarSpec,
  CarStatMultipliers,
  EngineAudioProfile,
  LevelTierId,
  PaintFinish,
} from './types';

export const DEFAULT_CAR_ID: CarModelId = 'apex-gtr';

export const BASELINE_CAR_STATS: CarStatMultipliers = {
  topSpeed: 1.0,
  accel: 1.0,
  grip: 1.0,
  driftControl: 1.0,
  boostPower: 1.0,
};

export const CAR_STAT_BOUNDS = {
  topSpeed: { min: 1.0, max: 1.13 },
  accel: { min: 1.0, max: 1.16 },
  grip: { min: 1.0, max: 1.12 },
  driftControl: { min: 1.0, max: 1.14 },
  boostPower: { min: 1.0, max: 1.15 },
} as const;

export const CAR_CLASSES: readonly CarClass[] = ['STREET', 'SPORT', 'TRACK', 'EXOTIC', 'HYPER'];

export const CAR_CLASS_LABELS: Record<CarClass, string> = {
  STREET: 'STREET',
  SPORT: 'SPORT',
  TRACK: 'TRACK',
  EXOTIC: 'EXOTIC',
  HYPER: 'HYPER',
};

export const CAR_CLASS_COLORS: Record<CarClass, string> = {
  STREET: TOKENS.mint,
  SPORT: TOKENS.cobalt,
  TRACK: '#D97706',
  EXOTIC: TOKENS.vermilion,
  HYPER: TOKENS.ink,
};

export const ENGINE_PROFILE_LABELS: Record<EngineAudioProfile, string> = {
  turbo4: '2.0L Turbo-4',
  inline6: '3.0L Twin-Turbo I6',
  turbo6: '3.0L High-Boost I6',
  flat6: '4.0L NA Flat-6',
  v8muscle: '5.5L Cross-Plane V8',
  v12exotic: '6.5L NA V12',
  flatplaneV8: '3.9L Flat-Plane V8',
  w16quad: '8.0L Quad-Turbo W16',
};

export const SHARED_CAR_PAINTS: readonly CarPaintOption[] = [
  {
    id: 'scuderia-vermilion',
    name: 'Scuderia Vermilion',
    body: TOKENS.vermilion,
    secondary: TOKENS.ivory,
    stripe: TOKENS.ivory,
    accent: TOKENS.gold,
    caliper: TOKENS.gold,
    finish: 'gloss',
    number: '01',
  },
  {
    id: 'riviera-cobalt',
    name: 'Riviera Cobalt',
    body: TOKENS.cobalt,
    secondary: TOKENS.ink,
    stripe: TOKENS.gold,
    accent: TOKENS.ivory,
    caliper: TOKENS.gold,
    finish: 'metallic',
    number: '07',
  },
  {
    id: 'british-mint',
    name: 'British Racing Mint',
    body: TOKENS.mint,
    secondary: TOKENS.ivory,
    stripe: TOKENS.ivory,
    accent: TOKENS.gold,
    caliper: TOKENS.vermilion,
    finish: 'gloss',
    number: '14',
  },
  {
    id: 'solar-ochre',
    name: 'Solar Ochre',
    body: TOKENS.gold,
    secondary: TOKENS.ink,
    stripe: TOKENS.ink,
    accent: TOKENS.vermilion,
    caliper: TOKENS.ink,
    finish: 'pearl',
    number: '22',
  },
  {
    id: 'ceramic-ivory',
    name: 'Ceramic Ivory',
    body: TOKENS.ivory,
    secondary: TOKENS.ink,
    stripe: TOKENS.vermilion,
    accent: TOKENS.cobalt,
    caliper: TOKENS.vermilion,
    finish: 'pearl',
    number: '88',
  },
  {
    id: 'graphite-satin',
    name: 'Graphite Satin',
    body: '#2C323D',
    secondary: '#171A21',
    stripe: TOKENS.vermilion,
    accent: TOKENS.gold,
    caliper: TOKENS.vermilion,
    finish: 'satin',
    number: '09',
  },
  {
    id: 'papaya-metallic',
    name: 'Papaya Metallic',
    body: '#EE6C1E',
    secondary: '#1E242E',
    stripe: TOKENS.ink,
    accent: TOKENS.ivory,
    caliper: '#1E4ED8',
    finish: 'metallic',
    number: '04',
  },
  {
    id: 'silver-arrow',
    name: 'Argent Silver',
    body: '#C9D0D8',
    secondary: '#1D222B',
    stripe: TOKENS.cobalt,
    accent: TOKENS.vermilion,
    caliper: TOKENS.vermilion,
    finish: 'metallic',
    number: '11',
  },
  {
    id: 'obsidian-pearl',
    name: 'Obsidian Pearl',
    body: '#1B1F27',
    secondary: '#101318',
    stripe: TOKENS.gold,
    accent: TOKENS.vermilion,
    caliper: TOKENS.gold,
    finish: 'pearl',
    number: '00',
  },
  {
    id: 'chalk-satin',
    name: 'Atelier Chalk',
    body: '#D8D2C5',
    secondary: '#1D2129',
    stripe: TOKENS.vermilion,
    accent: TOKENS.ink,
    caliper: TOKENS.gold,
    finish: 'satin',
    number: '27',
  },
];

export const CARS: readonly CarSpec[] = [
  {
    id: 'apex-gtr',
    name: 'Apex GT-R',
    shortName: 'GT-R',
    carClass: 'STREET',
    price: 0,
    tagline: 'Balanced club-spec coupe built for clean apex slides.',
    inspiredBy: 'Club Coupe',
    audioProfile: 'turbo4',
    drivetrain: 'RWD · 295 HP',
    weightKg: 1290,
    zeroToHundred: '4.6s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.0,
      accel: 1.0,
      grip: 1.0,
      driftControl: 1.0,
      boostPower: 1.0,
    },
    factoryPaint: {
      id: 'factory-apex-gtr',
      name: 'Scuderia Vermilion',
      body: TOKENS.vermilion,
      secondary: TOKENS.ivory,
      stripe: TOKENS.ivory,
      accent: TOKENS.gold,
      caliper: TOKENS.gold,
      finish: 'gloss',
      number: '01',
    },
    dimensions: { length: 4.38, width: 1.94, height: 1.46, wheelbase: 2.74 },
  },
  {
    id: 'bavaria-m4c',
    name: 'Bavaria M4-C',
    shortName: 'M4-C',
    carClass: 'SPORT',
    price: 350,
    tagline: 'Power-dome hood, ducktail aero, and silky inline-6 pull.',
    inspiredBy: 'Touring Coupe',
    audioProfile: 'inline6',
    drivetrain: 'RWD · 503 HP',
    weightKg: 1620,
    zeroToHundred: '3.8s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.03,
      accel: 1.04,
      grip: 1.02,
      driftControl: 1.04,
      boostPower: 1.03,
    },
    factoryPaint: {
      id: 'factory-bavaria-m4c',
      name: 'Isle Green Metallic',
      body: '#1A6B4D',
      secondary: '#171A21',
      stripe: TOKENS.gold,
      accent: TOKENS.ivory,
      caliper: TOKENS.gold,
      finish: 'metallic',
      number: '04',
    },
    dimensions: { length: 4.54, width: 1.96, height: 1.42, wheelbase: 2.82 },
  },
  {
    id: 'kuro-s15z',
    name: 'Kuro S15-Z',
    shortName: 'S15-Z',
    carClass: 'SPORT',
    price: 650,
    tagline: 'Long-hood drift icon with carbon wing and turbo flutter.',
    inspiredBy: 'Street Drift',
    audioProfile: 'turbo6',
    drivetrain: 'RWD · 560 HP',
    weightKg: 1245,
    zeroToHundred: '3.5s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.04,
      accel: 1.06,
      grip: 1.03,
      driftControl: 1.08,
      boostPower: 1.06,
    },
    factoryPaint: {
      id: 'factory-kuro-s15z',
      name: 'Midnight Pearl',
      body: '#1D4299',
      secondary: '#141923',
      stripe: TOKENS.ivory,
      accent: TOKENS.vermilion,
      caliper: TOKENS.vermilion,
      finish: 'pearl',
      number: '15',
    },
    dimensions: { length: 4.46, width: 1.96, height: 1.38, wheelbase: 2.72 },
  },
  {
    id: 'stuttgart-911rs',
    name: 'Stuttgart 911-RS',
    shortName: '911-RS',
    carClass: 'TRACK',
    price: 1100,
    tagline: 'Teardrop fastback with swan-neck wing and razor bite.',
    inspiredBy: 'Rear-Engine GT',
    audioProfile: 'flat6',
    drivetrain: 'RWD · 518 HP',
    weightKg: 1450,
    zeroToHundred: '3.2s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.06,
      accel: 1.08,
      grip: 1.09,
      driftControl: 1.07,
      boostPower: 1.07,
    },
    factoryPaint: {
      id: 'factory-stuttgart-911rs',
      name: 'Weissach Ivory',
      body: '#EAE4D8',
      secondary: '#1A1E26',
      stripe: TOKENS.vermilion,
      accent: TOKENS.vermilion,
      caliper: TOKENS.gold,
      finish: 'gloss',
      number: '11',
    },
    dimensions: { length: 4.48, width: 2.02, height: 1.35, wheelbase: 2.66 },
  },
  {
    id: 'vipera-c8r',
    name: 'Vipera C8-R',
    shortName: 'C8-R',
    carClass: 'TRACK',
    price: 1450,
    tagline: 'Mid-engine wedge with boomerang intakes and V8 thunder.',
    inspiredBy: 'Mid-Engine GT',
    audioProfile: 'v8muscle',
    drivetrain: 'RWD · 670 HP',
    weightKg: 1530,
    zeroToHundred: '2.9s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.08,
      accel: 1.10,
      grip: 1.07,
      driftControl: 1.09,
      boostPower: 1.09,
    },
    factoryPaint: {
      id: 'factory-vipera-c8r',
      name: 'Racing Saffron',
      body: '#E8A800',
      secondary: '#181B22',
      stripe: '#181B22',
      accent: TOKENS.vermilion,
      caliper: TOKENS.vermilion,
      finish: 'metallic',
      number: '08',
    },
    dimensions: { length: 4.62, width: 2.04, height: 1.29, wheelbase: 2.78 },
  },
  {
    id: 'toro-v12',
    name: 'Toro V12 Scuderia',
    shortName: 'Toro V12',
    carClass: 'EXOTIC',
    price: 2400,
    tagline: 'Stealth wedge, Y-blade lamps, and screaming V12 revs.',
    inspiredBy: 'Italian V12',
    audioProfile: 'v12exotic',
    drivetrain: 'AWD · 780 HP',
    weightKg: 1550,
    zeroToHundred: '2.8s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.10,
      accel: 1.12,
      grip: 1.09,
      driftControl: 1.11,
      boostPower: 1.11,
    },
    factoryPaint: {
      id: 'factory-toro-v12',
      name: 'Satin Grigio',
      body: '#4E5563',
      secondary: '#15181F',
      stripe: TOKENS.vermilion,
      accent: TOKENS.gold,
      caliper: TOKENS.gold,
      finish: 'satin',
      number: '12',
    },
    dimensions: { length: 4.72, width: 2.12, height: 1.21, wheelbase: 2.84 },
  },
  {
    id: 'modena-488',
    name: 'Modena 488-Pista',
    shortName: '488-Pista',
    carClass: 'EXOTIC',
    price: 3600,
    tagline: 'Aero S-duct, rear buttresses, and flat-plane V8 crescendo.',
    inspiredBy: 'Maranello Special',
    audioProfile: 'flatplaneV8',
    drivetrain: 'RWD · 720 HP',
    weightKg: 1385,
    zeroToHundred: '2.7s',
    hasActiveWing: false,
    stats: {
      topSpeed: 1.11,
      accel: 1.14,
      grip: 1.11,
      driftControl: 1.12,
      boostPower: 1.13,
    },
    factoryPaint: {
      id: 'factory-modena-488',
      name: 'Rosso Corsa Pearl',
      body: '#D92622',
      secondary: '#FAF6EE',
      stripe: TOKENS.cobalt,
      accent: TOKENS.ivory,
      caliper: TOKENS.gold,
      finish: 'pearl',
      number: '48',
    },
    dimensions: { length: 4.64, width: 2.08, height: 1.23, wheelbase: 2.78 },
  },
  {
    id: 'molsheim-w16',
    name: 'Molsheim W16 Veyra',
    shortName: 'W16 Veyra',
    carClass: 'HYPER',
    price: 5500,
    tagline: 'Horseshoe grille, C-line two-tone split, and active aero wing.',
    inspiredBy: 'French Hypercar',
    audioProfile: 'w16quad',
    drivetrain: 'AWD · 1500 HP',
    weightKg: 1995,
    zeroToHundred: '2.4s',
    hasActiveWing: true,
    stats: {
      topSpeed: 1.13,
      accel: 1.16,
      grip: 1.12,
      driftControl: 1.14,
      boostPower: 1.15,
    },
    factoryPaint: {
      id: 'factory-molsheim-w16',
      name: 'Atelier Azure Duo',
      body: '#1A52C4',
      secondary: '#151922',
      stripe: '#FAF6EE',
      accent: TOKENS.gold,
      caliper: TOKENS.cobalt,
      finish: 'metallic',
      number: '16',
    },
    dimensions: { length: 4.66, width: 2.16, height: 1.25, wheelbase: 2.82 },
  },
];

export const CAR_IDS: readonly CarModelId[] = CARS.map((c) => c.id);

export function isValidCarId(id: string): id is CarModelId {
  return CAR_IDS.includes(id as CarModelId);
}

export function getCarById(id: string | null | undefined): CarSpec {
  if (!id) return CARS[0];
  return CARS.find((c) => c.id === id) ?? CARS[0];
}

export function getCarPaintOptions(carId: CarModelId): CarPaintOption[] {
  const car = getCarById(carId);
  const out: CarPaintOption[] = [car.factoryPaint];
  for (const p of SHARED_CAR_PAINTS) {
    if (p.id !== car.factoryPaint.id && p.name !== car.factoryPaint.name) {
      out.push(p);
    }
  }
  return out;
}

export function resolveCarPaint(carId: CarModelId, paintId?: string | null): CarPaintOption {
  const options = getCarPaintOptions(carId);
  if (!paintId) return options[0];
  return options.find((p) => p.id === paintId) ?? options[0];
}

export function paintToLivery(car: CarSpec, paint: CarPaintOption, overrideNumber?: string): CarLivery {
  return {
    id: paint.id,
    name: `${car.name} · ${paint.name}`,
    body: paint.body,
    stripe: paint.stripe,
    accent: paint.accent,
    number: overrideNumber ?? paint.number,
  };
}

export function getFinishMaterialTuning(finish: PaintFinish): {
  clearcoat: number;
  clearcoatRoughness: number;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
} {
  switch (finish) {
    case 'metallic':
      return {
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        roughness: 0.24,
        metalness: 0.62,
        envMapIntensity: 1.15,
      };
    case 'pearl':
      return {
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        roughness: 0.22,
        metalness: 0.34,
        envMapIntensity: 1.05,
      };
    case 'satin':
      return {
        clearcoat: 0.28,
        clearcoatRoughness: 0.42,
        roughness: 0.56,
        metalness: 0.38,
        envMapIntensity: 0.72,
      };
    case 'gloss':
    default:
      return {
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        roughness: 0.20,
        metalness: 0.14,
        envMapIntensity: 0.98,
      };
  }
}

export function getAffordableUnownedCars(walletCoins: number, ownedCarIds: readonly string[]): CarSpec[] {
  const owned = new Set(ownedCarIds);
  const bal = Number.isFinite(walletCoins) ? Math.max(0, Math.floor(walletCoins)) : 0;
  return CARS.filter((c) => c.price > 0 && !owned.has(c.id) && bal >= c.price);
}

export function getNewlyAffordableCar(
  prevWalletCoins: number,
  nextWalletCoins: number,
  ownedCarIds: readonly string[]
): CarSpec | null {
  const owned = new Set(ownedCarIds);
  const prev = Math.max(0, Math.floor(prevWalletCoins));
  const next = Math.max(0, Math.floor(nextWalletCoins));
  if (next <= prev) return null;
  const crossed = CARS.filter(
    (c) => c.price > 0 && !owned.has(c.id) && prev < c.price && next >= c.price
  ).sort((a, b) => a.price - b.price);
  return crossed.length > 0 ? crossed[crossed.length - 1] : null;
}

export function normalizeStatBarValue(key: keyof CarStatMultipliers, value: number): number {
  const bounds = CAR_STAT_BOUNDS[key];
  // Display baseline 1.00 as ~52% so upgrades clearly climb toward 98%
  const frac = (value - bounds.min) / Math.max(0.0001, bounds.max - bounds.min);
  return Math.max(0.46, Math.min(1.0, 0.52 + frac * 0.46));
}

export function formatStatDeltaPct(candidate: number, equipped: number): string {
  const diff = (candidate - equipped) * 100;
  if (Math.abs(diff) < 0.05) return '0%';
  return `${diff > 0 ? '+' : ''}${diff.toFixed(0)}%`;
}

export function getBossCarModelId(tierId: LevelTierId): CarModelId {
  switch (tierId) {
    case 'club':
      return 'bavaria-m4c';
    case 'pro':
      return 'kuro-s15z';
    case 'grand-prix':
      return 'vipera-c8r';
    case 'apex-master':
      return 'toro-v12';
    case 'legend':
      return 'molsheim-w16';
  }
}

export function getRivalCarModelPool(levelId?: number | null): readonly CarModelId[] {
  if (!levelId) {
    return ['bavaria-m4c', 'kuro-s15z', 'stuttgart-911rs', 'vipera-c8r'];
  }
  if (levelId <= 6) {
    return ['apex-gtr', 'bavaria-m4c', 'kuro-s15z', 'bavaria-m4c'];
  }
  if (levelId <= 12) {
    return ['bavaria-m4c', 'kuro-s15z', 'stuttgart-911rs', 'kuro-s15z'];
  }
  if (levelId <= 18) {
    return ['kuro-s15z', 'stuttgart-911rs', 'vipera-c8r', 'stuttgart-911rs'];
  }
  if (levelId <= 24) {
    return ['stuttgart-911rs', 'vipera-c8r', 'toro-v12', 'modena-488'];
  }
  return ['vipera-c8r', 'toro-v12', 'modena-488', 'molsheim-w16'];
}

export function sanitizeOwnedCarIds(raw: unknown): CarModelId[] {
  const out = new Set<CarModelId>([DEFAULT_CAR_ID]);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && isValidCarId(item)) {
        out.add(item);
      }
    }
  }
  return CAR_IDS.filter((id) => out.has(id));
}

export function sanitizeEquippedCarId(raw: unknown, ownedCarIds: readonly string[]): CarModelId {
  if (typeof raw === 'string' && isValidCarId(raw) && ownedCarIds.includes(raw)) {
    return raw;
  }
  return DEFAULT_CAR_ID;
}

export function sanitizeCarPaints(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [carId, paintId] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidCarId(carId) || typeof paintId !== 'string') continue;
    const valid = getCarPaintOptions(carId).some((p) => p.id === paintId);
    if (valid) {
      out[carId] = paintId;
    }
  }
  return out;
}

export interface PurchaseCarResult {
  ok: boolean;
  reason?: 'invalid-car' | 'already-owned' | 'insufficient-funds';
  walletCoins: number;
  ownedCarIds: CarModelId[];
  equippedCarId: CarModelId;
}

/**
 * Pure atomic car purchase state transition.
 * Guarantees no negative balances, no double-charging, and automatic equip on success.
 */
export function attemptCarPurchase(
  carId: string,
  currentWallet: number,
  currentOwned: readonly string[],
  currentEquipped: CarModelId
): PurchaseCarResult {
  const safeWallet = Number.isFinite(currentWallet) ? Math.max(0, Math.floor(currentWallet)) : 0;
  const owned = sanitizeOwnedCarIds(currentOwned);
  if (!isValidCarId(carId)) {
    return {
      ok: false,
      reason: 'invalid-car',
      walletCoins: safeWallet,
      ownedCarIds: owned,
      equippedCarId: sanitizeEquippedCarId(currentEquipped, owned),
    };
  }
  if (owned.includes(carId)) {
    return {
      ok: false,
      reason: 'already-owned',
      walletCoins: safeWallet,
      ownedCarIds: owned,
      equippedCarId: sanitizeEquippedCarId(currentEquipped, owned),
    };
  }
  const spec = getCarById(carId);
  if (spec.price > 0 && safeWallet < spec.price) {
    return {
      ok: false,
      reason: 'insufficient-funds',
      walletCoins: safeWallet,
      ownedCarIds: owned,
      equippedCarId: sanitizeEquippedCarId(currentEquipped, owned),
    };
  }
  const nextWallet = safeWallet - Math.max(0, spec.price);
  const nextOwned = sanitizeOwnedCarIds([...owned, carId]);
  return {
    ok: true,
    walletCoins: nextWallet,
    ownedCarIds: nextOwned,
    equippedCarId: carId,
  };
}
