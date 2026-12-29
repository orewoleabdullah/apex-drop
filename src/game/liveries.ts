import { ENAMEL_LIVERIES, TOKENS } from '../theme/tokens';
import type { CarLivery } from './types';

export const PLAYER_LIVERIES: CarLivery[] = ENAMEL_LIVERIES.map((l) => ({
  id: l.id,
  name: l.name,
  body: l.body,
  stripe: l.stripe,
  accent: l.accent,
  number: l.number,
}));

export const AI_RIVALS: Array<{ id: string; name: string; skill: number; livery: CarLivery }> = [
  {
    id: 'ai-1',
    name: 'M. KOVACS',
    skill: 0.99,
    livery: {
      id: 'riviera-cobalt',
      name: 'Riviera Cobalt',
      body: TOKENS.cobalt,
      stripe: TOKENS.gold,
      accent: TOKENS.ivory,
      number: '07',
    },
  },
  {
    id: 'ai-2',
    name: 'S. TAKAHASHI',
    skill: 0.94,
    livery: {
      id: 'ceramic-ivory',
      name: 'Ceramic Ivory',
      body: TOKENS.ivory,
      stripe: TOKENS.vermilion,
      accent: TOKENS.cobalt,
      number: '14',
    },
  },
  {
    id: 'ai-3',
    name: 'L. MORETTI',
    skill: 0.90,
    livery: {
      id: 'british-mint',
      name: 'British Racing Mint',
      body: TOKENS.mint,
      stripe: TOKENS.ivory,
      accent: TOKENS.gold,
      number: '22',
    },
  },
  {
    id: 'ai-4',
    name: 'E. VOGEL',
    skill: 0.96,
    livery: {
      id: 'solar-ochre',
      name: 'Solar Ochre',
      body: TOKENS.gold,
      stripe: TOKENS.ink,
      accent: TOKENS.vermilion,
      number: '38',
    },
  },
];

// Graceful lookup supporting migrated legacy livery IDs from localStorage
export function getLiveryById(id: string): CarLivery {
  const direct = PLAYER_LIVERIES.find((l) => l.id === id);
  if (direct) return direct;
  const legacyMap: Record<string, string> = {
    'signal-red': 'scuderia-vermilion',
    marigold: 'solar-ochre',
    cobalt: 'riviera-cobalt',
    'racing-mint': 'british-mint',
    'cream-works': 'ceramic-ivory',
  };
  const mapped = legacyMap[id];
  return PLAYER_LIVERIES.find((l) => l.id === mapped) ?? PLAYER_LIVERIES[0];
}

export function getRivalLiveries(
  playerLiveryId: string,
  count = 3
): Array<{ id: string; name: string; skill: number; livery: CarLivery }> {
  const playerBody = getLiveryById(playerLiveryId).body;
  const fallbackPool: CarLivery[] = [
    {
      id: 'alt-vermilion',
      name: 'Scuderia Vermilion',
      body: TOKENS.vermilion,
      stripe: TOKENS.ivory,
      accent: TOKENS.gold,
      number: '01',
    },
    {
      id: 'alt-cobalt',
      name: 'Riviera Cobalt',
      body: TOKENS.cobalt,
      stripe: TOKENS.gold,
      accent: TOKENS.ivory,
      number: '07',
    },
    {
      id: 'alt-mint',
      name: 'British Racing Mint',
      body: TOKENS.mint,
      stripe: TOKENS.ivory,
      accent: TOKENS.gold,
      number: '22',
    },
    {
      id: 'alt-tangerine',
      name: 'Papaya Tangerine',
      body: TOKENS.tangerine,
      stripe: TOKENS.ivory,
      accent: TOKENS.ink,
      number: '38',
    },
  ];
  const wanted = Math.max(1, Math.min(AI_RIVALS.length, count));
  const usedBodies = new Set<string>([playerBody]);
  return AI_RIVALS.slice(0, wanted).map((rival) => {
    if (usedBodies.has(rival.livery.body)) {
      const replacement = fallbackPool.find((f) => !usedBodies.has(f.body)) ?? fallbackPool[0];
      usedBodies.add(replacement.body);
      return { ...rival, livery: replacement };
    }
    usedBodies.add(rival.livery.body);
    return rival;
  });
}
