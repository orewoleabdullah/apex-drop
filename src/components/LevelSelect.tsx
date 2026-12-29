import React from 'react';
import { Lock } from 'lucide-react';
import {
  formatTimeMs,
  getLevelObjectiveLabel,
  LEVEL_TIERS,
  LEVELS,
  type LevelConfig,
} from '../game/levels';
import { getTotalEarnedStars } from '../game/storage';
import { getTrackVariant } from '../game/tracks';
import { TRACK_SWATCHES } from '../theme/tokens';
import type { LevelProgressState } from '../game/types';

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
}

function formatMultiplier(mult: number): string {
  const rounded = Math.round(mult * 100) / 100;
  return `×${Number.isInteger(rounded) ? rounded.toFixed(1) : rounded}`;
}

function buildModifierChips(level: LevelConfig): Array<{ label: string; tone: string }> {
  const chips: Array<{ label: string; tone: string }> = [
    { label: `${level.laps}L`, tone: 'bg-[#171A21]/8 text-[#171A21]' },
  ];
  if (level.reversed) {
    chips.push({ label: 'REV', tone: 'bg-[#E6392E] text-[#FAF6EE]' });
  }
  if (level.hasSlickZones) {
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
  if (level.carCount > 4) {
    chips.push({ label: `${level.carCount} CARS`, tone: 'bg-[#171A21]/10 text-[#171A21]' });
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
}) => {
  const totalStars = getTotalEarnedStars(progress);
  const maxStars = LEVELS.length * 3;
  const clearedCount = LEVELS.filter((l) => (progress.levels[l.id]?.bestStars ?? 0) >= 1).length;

  return (
    <div className="mt-2.5 flex flex-col gap-2" role="region" aria-label="Championship levels">
      {/* Compact ladder progress bar */}
      <div className="flex items-center justify-between gap-2 px-1 text-[10px] font-bold tracking-[0.12em] text-[#5A6170] uppercase">
        <span>Championship Ladder · {clearedCount}/{LEVELS.length} Cleared</span>
        <span className="inline-flex items-center gap-1 font-mono-tab text-[#171A21]">
          <EnamelStar filled size={13} />
          {totalStars}/{maxStars}
        </span>
      </div>

      {/* Scrollable frosted-ceramic tier grid */}
      <div
        className="max-h-[30vh] space-y-2.5 overflow-y-auto overscroll-contain pr-1 sm:max-h-[238px]"
        style={{ touchAction: 'pan-y' }}
        data-testid="level-ladder-scroll"
      >
        {LEVEL_TIERS.map((tier) => {
          const tierLevels = LEVELS.filter((l) => l.tier === tier.id);
          return (
            <div key={tier.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 border-b border-[#171A21]/10 px-1 pb-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-1 rounded-full"
                    style={{ backgroundColor: tier.accentHex }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-display text-[11px] font-extrabold tracking-[0.1em] uppercase"
                    style={{ color: tier.accentHex }}
                  >
                    {tier.label}
                  </span>
                </div>
                <span className="text-[9px] font-bold tracking-[0.1em] text-[#5A6170] uppercase">
                  {tier.moodLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2">
                {tierLevels.map((lvl) => {
                  const unlocked = lvl.id <= progress.unlockedLevel;
                  const selected = unlocked && selectedLevelId === lvl.id;
                  const rec = progress.levels[lvl.id];
                  const bestStars = rec?.bestStars ?? 0;
                  const variant = getTrackVariant(lvl.trackId, lvl.reversed);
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
                      {/* Top row: LV badge + 3 Star seals */}
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="rounded-md px-1.5 py-0.5 font-mono-tab text-[9px] font-extrabold leading-none text-[#FAF6EE]"
                          style={{ backgroundColor: unlocked ? tier.accentHex : '#73767E' }}
                        >
                          {lvl.code}
                        </span>
                        <div className="flex items-center gap-0.5" aria-hidden="true">
                          {[1, 2, 3].map((s) => (
                            <EnamelStar key={s} filled={bestStars >= s} size={13} />
                          ))}
                        </div>
                      </div>

                      {/* Name + Mini SVG loop */}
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
                            Clear Lv {lvl.id - 1} to unlock
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
