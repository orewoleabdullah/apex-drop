import React, { useEffect, useState } from 'react';
import { CarFront, Crown, Lock, Play } from 'lucide-react';
import {
  formatTimeMs,
  getDefaultSelectedLevelId,
  getLevelObjectiveLabel,
  getModeBadgeLabel,
  getTierForLevel,
  getTierStars,
  LEVEL_TIERS,
  LEVELS,
  TOTAL_LEVEL_COUNT,
  TOTAL_MAX_STARS,
  type LevelConfig,
} from '../game/levels';
import { getTotalEarnedStars } from '../game/storage';
import { getTrackVariant } from '../game/tracks';
import { TRACK_SWATCHES } from '../theme/tokens';
import type { LevelMode, LevelProgressState, LevelTierId } from '../game/types';

interface EnamelStarProps {
  filled: boolean;
  size?: number;
  className?: string;
}

export const EnamelStar: React.FC<EnamelStarProps> = ({ filled, size = 14, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
  >
    <polygon
      points="12,2.2 15.05,8.4 21.9,9.38 16.95,14.2 18.12,21.02 12,17.8 5.88,21.02 7.05,14.2 2.1,9.38 8.95,8.4"
      fill={filled ? '#F2B705' : '#E5DEC9'}
      stroke={filled ? '#171A21' : '#8C897E'}
      strokeWidth={filled ? '1.8' : '1.4'}
      strokeLinejoin="round"
    />
    {filled && (
      <polygon
        points="12,4.9 13.7,8.7 17.8,9.25 14.8,12.1 15.55,16.1 12,14.2"
        fill="#FFE36E"
        opacity="0.5"
      />
    )}
  </svg>
);

interface LevelSelectProps {
  selectedLevelId: number;
  progress: LevelProgressState;
  onSelectLevel: (levelId: number) => void;
  onQuickPlayLevel?: (levelId: number) => void;
  onOpenShowroom?: () => void;
}

function formatMultiplier(mult: number): string {
  const rounded = Math.round(mult * 100) / 100;
  return `×${Number.isInteger(rounded) ? rounded.toFixed(1) : rounded}`;
}

function modeBadgeClasses(mode: LevelMode): string {
  switch (mode) {
    case 'duel':
      return 'bg-[#E6392E] text-[#FAF6EE]';
    case 'elimination':
      return 'bg-[#F26B1D] text-[#FAF6EE]';
    case 'time-attack':
      return 'bg-[#1E4ED8] text-[#FAF6EE]';
    case 'endurance':
      return 'bg-[#171A21] text-[#F2B705]';
    default:
      return 'bg-[#171A21]/10 text-[#171A21]';
  }
}

function buildModifierChips(level: LevelConfig): Array<{ label: string; tone: string }> {
  const chips: Array<{ label: string; tone: string }> = [
    { label: `${level.laps}L`, tone: 'bg-[#171A21]/8 text-[#171A21]' },
  ];
  if (level.layoutTag !== 'FWD') {
    chips.push({
      label: level.layoutTag,
      tone:
        level.layoutTag === 'M-REV'
          ? 'bg-[#9B1C2E] text-[#FAF6EE]'
          : level.layoutTag === 'MIR'
          ? 'bg-[#1E4ED8] text-[#FAF6EE]'
          : 'bg-[#E6392E] text-[#FAF6EE]',
    });
  }
  if (level.modifiers.includes('heavySlick')) {
    chips.push({
      label: level.slickKind === 'wet' ? 'HEAVY WET' : 'HEAVY DUST',
      tone: 'bg-[#173AA8]/18 text-[#122D80]',
    });
  } else if (level.hasSlickZones) {
    chips.push({
      label: level.slickKind === 'wet' ? 'WET' : 'DUST',
      tone:
        level.slickKind === 'wet'
          ? 'bg-[#1E4ED8]/15 text-[#173AA8]'
          : 'bg-[#C87D28]/18 text-[#7B470D]',
    });
  }
  if (level.hasConeGates) {
    chips.push({ label: 'CONES', tone: 'bg-[#F26B1D]/16 text-[#A33E06]' });
  }
  if (level.hasBoostRush) {
    chips.push({ label: 'BOOST+', tone: 'bg-[#1C9B68]/18 text-[#116443]' });
  }
  if (level.coinMultiplier > 1) {
    chips.push({
      label: formatMultiplier(level.coinMultiplier),
      tone: 'bg-[#F2B705]/28 text-[#5F4500]',
    });
  }
  return chips;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  selectedLevelId,
  progress,
  onSelectLevel,
  onQuickPlayLevel,
  onOpenShowroom,
}) => {
  const [activeTierId, setActiveTierId] = useState<LevelTierId>(
    () => getTierForLevel(selectedLevelId).id
  );

  // Sync active tier tab cleanly whenever selectedLevelId shifts externally (e.g. URL param)
  useEffect(() => {
    setActiveTierId(getTierForLevel(selectedLevelId).id);
  }, [selectedLevelId]);

  const totalStars = getTotalEarnedStars(progress);
  const starPct = Math.min(100, Math.round((totalStars / TOTAL_MAX_STARS) * 100));
  const clearedCount = LEVELS.filter((l) => (progress.levels[l.id]?.bestStars ?? 0) >= 1).length;
  const quickLaunchId = getDefaultSelectedLevelId(progress);
  const activeTier = LEVEL_TIERS.find((t) => t.id === activeTierId) ?? LEVEL_TIERS[0];
  const tierLevels = LEVELS.filter((l) => l.tier === activeTier.id);

  return (
    <div className="mt-2.5 flex flex-col gap-2" role="region" aria-label="Championship levels">
      {/* Compact overall ladder progress bar + one-tap resume CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#5A6170] uppercase">
            <span>{clearedCount}/{TOTAL_LEVEL_COUNT} Cleared</span>
            <span className="inline-flex items-center gap-1 font-mono-tab text-[#171A21]">
              <EnamelStar filled size={13} />
              {totalStars}/{TOTAL_MAX_STARS}
            </span>
          </div>
          <div className="hidden h-2 min-w-[72px] flex-1 overflow-hidden rounded-full bg-[#DFD6C3] sm:block">
            <div
              className="h-full rounded-full bg-[#F2B705] transition-[width] duration-300"
              style={{ width: `${starPct}%` }}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenShowroom && (
            <button
              type="button"
              onClick={onOpenShowroom}
              data-testid="levelselect-garage-btn"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#171A21]/14 bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#171A21] uppercase transition-colors hover:border-[#E6392E] hover:text-[#E6392E]"
            >
              <CarFront className="h-3 w-3 text-[#E6392E]" aria-hidden="true" />
              <span>Garage</span>
            </button>
          )}
          {onQuickPlayLevel && (
            <button
              type="button"
              data-testid="quick-play-level-btn"
              onClick={() => onQuickPlayLevel(quickLaunchId)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#171A21] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#FAF6EE] uppercase transition-colors hover:bg-[#E6392E]"
            >
              <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              <span>PLAY LV {String(quickLaunchId).padStart(2, '0')}</span>
            </button>
          )}
        </div>
      </div>

      {/* 5-Tier horizontal scrollable ceramic tab strip */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-0.5"
        role="tablist"
        aria-label="Championship tiers"
        data-testid="level-tier-tabs"
      >
        {LEVEL_TIERS.map((tier) => {
          const stats = getTierStars(progress, tier.id);
          const isActive = tier.id === activeTier.id;
          const tierCleared = stats.allCleared;
          const tierPerfect = stats.allGilded;
          const hasUnlocked = tier.levelIds.some((lid) => lid <= progress.unlockedLevel);

          return (
            <button
              key={tier.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`tier-tab-${tier.id}`}
              onClick={() => setActiveTierId(tier.id)}
              className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                isActive
                  ? 'border-[#171A21]/28 bg-white shadow-[0_6px_14px_-6px_rgba(23,26,33,0.22)] ring-2 ring-[#171A21]/15'
                  : 'border-[#171A21]/10 bg-[#ECE5D6]/70 hover:bg-white/85'
              } ${!hasUnlocked ? 'opacity-70' : ''}`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: tier.accentHex }}
                aria-hidden="true"
              />
              <span
                className="font-display text-[10px] font-extrabold tracking-[0.08em] whitespace-nowrap uppercase"
                style={{ color: isActive ? tier.accentHex : '#171A21' }}
              >
                {tier.label}
              </span>
              <span className="inline-flex items-center gap-0.5 font-mono-tab text-[9px] font-bold text-[#5A6170]">
                {tierCleared && (
                  <Crown
                    className={`h-3 w-3 ${tierPerfect ? 'fill-[#F2B705] text-[#B87700]' : 'text-[#1C9B68]'}`}
                    aria-label={tierPerfect ? 'Tier perfected' : 'Tier cleared'}
                  />
                )}
                {stats.earned}/{stats.max}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active tier caption */}
      <div className="flex items-center justify-between border-b border-[#171A21]/10 px-1 pb-0.5">
        <div className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-1 rounded-full"
            style={{ backgroundColor: activeTier.accentHex }}
            aria-hidden="true"
          />
          <span
            className="font-display text-[11px] font-extrabold tracking-[0.1em] uppercase"
            style={{ color: activeTier.accentHex }}
          >
            {activeTier.label} · {activeTier.moodLabel}
          </span>
        </div>
        <span className="font-mono-tab text-[9px] font-bold text-[#5A6170] uppercase">
          Crown +{activeTier.crownBounty}
        </span>
      </div>

      {/* 2x3 compact grid for active tier's 6 handcrafted levels */}
      <div
        className="grid max-h-[30vh] grid-cols-1 gap-1.5 overflow-y-auto overscroll-contain pr-0.5 pb-0.5 sm:max-h-[320px] sm:grid-cols-3 sm:gap-2"
        style={{ touchAction: 'pan-y' }}
        data-testid="level-ladder-scroll"
      >
        {tierLevels.map((lvl) => {
          const unlocked = lvl.id <= progress.unlockedLevel;
          const selected = unlocked && selectedLevelId === lvl.id;
          const rec = progress.levels[lvl.id];
          const bestStars = rec?.bestStars ?? 0;
          const variant = getTrackVariant(lvl.trackId, {
            reversed: lvl.reversed,
            mirrored: lvl.mirrored,
          });
          const swatch = TRACK_SWATCHES[lvl.trackId];
          const chips = buildModifierChips(lvl);

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!unlocked}
              aria-pressed={selected}
              aria-label={
                unlocked
                  ? `${lvl.code} ${lvl.name}, ${bestStars} of 3 stars`
                  : `${lvl.code} ${lvl.name}, locked. Clear Lv ${lvl.id - 1} to unlock`
              }
              data-testid={`level-card-${lvl.id}`}
              onClick={() => onSelectLevel(lvl.id)}
              className={`relative flex flex-col justify-between rounded-2xl border p-2 text-left transition-all ${
                !unlocked
                  ? 'cursor-not-allowed border-[#171A21]/10 bg-[#E6DFCE]/70 opacity-75'
                  : selected
                  ? 'cursor-pointer border-[#171A21]/30 bg-white shadow-[0_8px_18px_-8px_rgba(23,26,33,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] ring-2 ring-[#E6392E]/85'
                  : 'cursor-pointer border-[#171A21]/10 bg-[#ECE5D6]/65 hover:bg-white/90'
              }`}
            >
              {/* Top row: LV badge + Mode badge + 3 Star seals */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex min-w-0 items-center gap-1">
                  <span
                    className="shrink-0 rounded-md px-1.5 py-0.5 font-mono-tab text-[9px] font-extrabold leading-none text-[#FAF6EE]"
                    style={{ backgroundColor: unlocked ? activeTier.accentHex : '#73767E' }}
                  >
                    {lvl.code}
                  </span>
                  <span
                    className={`truncate rounded-md px-1 py-0.5 font-display text-[8px] font-extrabold leading-none uppercase ${modeBadgeClasses(lvl.mode)}`}
                  >
                    {getModeBadgeLabel(lvl.mode)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                  {[1, 2, 3].map((s) => (
                    <EnamelStar key={s} filled={bestStars >= s} size={12} />
                  ))}
                </div>
              </div>

              {/* Name + 4-way Mini SVG loop */}
              <div className="mt-1.5 flex items-center gap-2">
                <div
                  className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl border border-[#171A21]/10"
                  style={{ backgroundColor: swatch.minimapBg }}
                >
                  <svg
                    viewBox={variant.svgViewBox}
                    className="h-full w-full p-1"
                    aria-hidden="true"
                  >
                    <path
                      d={variant.svgPath}
                      fill="none"
                      stroke={selected ? swatch.accent : '#171A21'}
                      strokeOpacity={selected ? 0.25 : 0.14}
                      strokeWidth="32"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    <path
                      d={variant.svgPath}
                      fill="none"
                      stroke={selected ? swatch.accent : swatch.minimapRoad}
                      strokeWidth="15"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-display truncate text-[11px] font-extrabold leading-tight text-[#171A21]">
                    {lvl.name}
                  </div>
                  <div className="mt-0.5 truncate text-[9px] font-semibold text-[#5A6170]">
                    {getLevelObjectiveLabel(lvl)}
                  </div>
                  <div className="mt-0.5 font-mono-tab text-[9px] font-bold text-[#171A21]/85">
                    {rec?.bestTimeMs ? formatTimeMs(rec.bestTimeMs) : '--:--.-'}
                  </div>
                </div>
              </div>

              {/* Modifier chips */}
              <div className="mt-1.5 flex flex-wrap gap-1">
                {chips.map((chip) => (
                  <span
                    key={chip.label}
                    className={`rounded-md px-1.5 py-0.5 text-[8px] font-extrabold leading-none tracking-wide uppercase ${chip.tone}`}
                  >
                    {chip.label}
                  </span>
                ))}
              </div>

              {/* Lock overlay for locked levels */}
              {!unlocked && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[#FAF6EE]/68 backdrop-blur-[1px]">
                  <div className="inline-flex items-center gap-1 rounded-full border border-[#171A21]/18 bg-[#171A21]/88 px-2.5 py-1 text-[9px] font-extrabold tracking-wide text-[#FAF6EE] uppercase shadow-sm">
                    <Lock className="h-3 w-3 text-[#F2B705]" aria-hidden="true" />
                    Clear Lv {lvl.id - 1}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
