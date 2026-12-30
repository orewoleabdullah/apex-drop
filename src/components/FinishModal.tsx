import React, { useState } from 'react';
import { Award, CarFront, Check, ChevronRight, Circle, Download, Image as ImageIcon, Map, RotateCcw } from 'lucide-react';
import {
  buildLapCardDataFromHud,
  downloadBlob,
  exportLapCardPng,
  loadDriverTag,
} from '../brand/lapCard';
import { BrandMark } from './BrandMark';
import { CoinIcon } from './CoinIcon';
import { EnamelStar } from './LevelSelect';
import { TOTAL_LEVEL_COUNT } from '../game/levels';
import { formatTime } from '../game/storage';
import type { HudSnapshot } from '../game/types';

interface FinishModalProps {
  hud: HudSnapshot;
  onRaceAgain: () => void;
  onNextLevel: () => void;
  onChangeTrack: () => void;
  onOpenShareCard: () => void;
  onOpenShowroom: (carId?: HudSnapshot['equippedCarId']) => void;
}

function ordinal(n: number): string {
  if (n === 1) return '1ST';
  if (n === 2) return '2ND';
  if (n === 3) return '3RD';
  return `${n}TH`;
}

export const FinishModal: React.FC<FinishModalProps> = ({
  hud,
  onRaceAgain,
  onNextLevel,
  onChangeTrack,
  onOpenShareCard,
  onOpenShowroom,
}) => {
  const isNewRecord = hud.newRaceRecord || hud.newLapRecord;
  const [downloading, setDownloading] = useState(false);
  const [quickSaved, setQuickSaved] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleQuickDownload = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const data = buildLapCardDataFromHud(hud, loadDriverTag());
      const { blob, filename } = await exportLapCardPng(data, 'card');
      downloadBlob(blob, filename);
      setQuickSaved(true);
      window.setTimeout(() => setQuickSaved(false), 2000);
    } catch {
      setDownloadError('Could not export lap card PNG.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#171A21]/38 p-4 backdrop-blur-[2px]">
      <div className="ceramic-card-solid my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 sm:p-6">
        {/* Official Rally Timing Slip Header */}
        <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#171A21]/20 pb-4">
          <div className="flex items-start gap-3">
            <BrandMark variant="badge" size={42} className="mt-0.5 h-10 w-10 shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-[#5A6170] uppercase">
                <span>
                  {hud.mode === 'levels'
                    ? `Championship · LV ${String(hud.activeLevelId ?? hud.selectedLevelId).padStart(2, '0')}`
                    : `Official Timing Slip · ${hud.mode === 'timetrial' ? 'Time Trial' : 'Grand Prix'}`}
                </span>
                {hud.layoutTag !== 'FWD' && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-display text-[9px] font-extrabold leading-none text-[#FAF6EE] ${
                      hud.layoutTag === 'M-REV'
                        ? 'bg-[#9B1C2E]'
                        : hud.layoutTag === 'MIR'
                        ? 'bg-[#1E4ED8]'
                        : 'bg-[#E6392E]'
                    }`}
                  >
                    {hud.layoutTag}
                  </span>
                )}
              </div>
              <h2
                className={`font-display mt-1 text-2xl font-extrabold leading-none sm:text-3xl ${
                  hud.mode === 'levels'
                    ? hud.levelPassed
                      ? 'text-[#1C9B68]'
                      : 'text-[#E6392E]'
                    : 'text-[#171A21]'
                }`}
              >
                {hud.mode === 'levels'
                  ? hud.playerEliminated
                    ? 'ELIMINATED'
                    : hud.levelPassed
                    ? 'LEVEL CLEARED'
                    : 'TRY AGAIN'
                  : hud.mode === 'timetrial'
                  ? 'FINISH'
                  : `${ordinal(hud.position)} PLACE`}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#5A6170]">
                {hud.mode === 'levels' && hud.activeLevelName
                  ? `${hud.activeLevelName} · ${hud.trackName}`
                  : hud.trackName}
              </p>
            </div>
          </div>

          {isNewRecord && hud.mode !== 'levels' && (
            <div className="flex items-center gap-1 rounded-full border border-[#C99600]/40 bg-[#F2B705] px-3 py-1 text-[10px] font-extrabold text-[#171A21] uppercase shadow-sm">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              New Record
            </div>
          )}
        </div>

        {/* Enamel Star seals & objective checklist in LEVELS mode */}
        {hud.mode === 'levels' && (
          <div className="mt-4 rounded-2xl border border-[#171A21]/10 bg-white/85 p-3.5">
            <div className="flex items-center justify-center gap-3 pb-2.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={hud.levelStarsEarned >= s ? 'animate-capsule-pop' : 'opacity-65'}
                  style={hud.levelStarsEarned >= s ? { animationDelay: `${(s - 1) * 90}ms` } : undefined}
                >
                  <EnamelStar filled={hud.levelStarsEarned >= s} size={34} />
                </div>
              ))}
            </div>
            {hud.levelUnlockedNext && (
              <div className="mb-2.5 rounded-full bg-[#1C9B68]/15 px-3 py-1 text-center font-display text-xs font-extrabold tracking-wide text-[#116443] uppercase">
                Next Level Unlocked!
              </div>
            )}
            <div className="space-y-1.5 border-t border-dashed border-[#171A21]/15 pt-2.5">
              {hud.levelStarCriteria.map((crit) => (
                <div
                  key={crit.star}
                  className={`flex items-center gap-2 text-xs font-bold ${
                    crit.met ? 'text-[#171A21]' : 'text-[#5A6170]'
                  }`}
                >
                  {crit.met ? (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1C9B68] text-[#FAF6EE]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#5A6170]/50" aria-hidden="true" />
                  )}
                  <span className="font-mono-tab text-[10px] text-[#5A6170]">★{crit.star}</span>
                  <span>{crit.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary stat wells */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="ceramic-well rounded-2xl p-3">
            <div className="text-[10px] font-bold tracking-[0.12em] text-[#5A6170] uppercase">
              Total Time
            </div>
            <div className="font-mono-tab mt-0.5 text-xl font-bold text-[#171A21]">
              {formatTime(hud.raceTime)}
            </div>
          </div>
          <div className="ceramic-well rounded-2xl p-3">
            <div className="text-[10px] font-bold tracking-[0.12em] text-[#5A6170] uppercase">
              Best Lap
            </div>
            <div className="font-mono-tab mt-0.5 text-xl font-bold text-[#E6392E]">
              {formatTime(hud.bestLapTime)}
            </div>
          </div>
        </div>

        {/* Standings slip with dotted leaders */}
        {hud.mode !== 'timetrial' && (
          <div className="mt-4 rounded-2xl border border-[#171A21]/10 bg-white/85 px-3.5 py-2">
            {hud.standings.map((row) => (
              <div
                key={row.id}
                className={`flex items-center gap-2 py-2 ${
                  row.isPlayer ? 'font-extrabold text-[#171A21]' : 'text-[#171A21]/85'
                }`}
              >
                <span className="font-display w-8 text-xs font-extrabold">
                  {ordinal(row.position)}
                </span>
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-[#171A21]/20"
                  style={{ backgroundColor: row.livery.body }}
                />
                <span className="text-xs font-bold whitespace-nowrap">
                  {row.name}
                  {row.isBoss ? ' ★' : ''}
                </span>
                <span className="timing-leader h-2 flex-1" aria-hidden="true" />
                <span className="font-mono-tab text-xs font-bold whitespace-nowrap">
                  {row.eliminated
                    ? 'OUT'
                    : row.finished
                    ? formatTime(row.finishTime)
                    : row.position === 1
                    ? 'LEADER'
                    : `+${row.gapSeconds.toFixed(1)}s`}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 4 Sector splits for Time Trial */}
        {hud.mode === 'timetrial' && (
          <div className="mt-4 rounded-2xl border border-[#171A21]/10 bg-white/85 p-3">
            <div className="mb-2 text-[10px] font-bold tracking-[0.14em] text-[#5A6170] uppercase">
              Best Sector Splits
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="ceramic-well rounded-xl p-2 text-center">
                  <div className="text-[10px] font-bold text-[#5A6170]">S{idx + 1}</div>
                  <div className="font-mono-tab text-xs font-bold text-[#171A21]">
                    {hud.bestSectorSplits[idx] ? `${hud.bestSectorSplits[idx].toFixed(2)}s` : '--'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Compact Dotted-Leader Coins Breakdown Timing Slip */}
        <div
          className="mt-3.5 rounded-2xl border border-[#171A21]/10 bg-white/85 px-3.5 py-2.5"
          aria-label="Coins earned breakdown"
        >
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-[#5A6170] uppercase">
            <span className="inline-flex items-center gap-1.5">
              <CoinIcon size={14} className="h-3.5 w-3.5 shrink-0" />
              Coins Breakdown
            </span>
            <span className="font-mono-tab text-[#171A21]">
              Wallet: {hud.walletCoins.toLocaleString()}
            </span>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2 text-[#171A21]/85">
              <span className="font-semibold whitespace-nowrap">Track Coins</span>
              <span className="timing-leader h-2 flex-1" aria-hidden="true" />
              <span className="font-mono-tab font-bold text-[#171A21]">+{hud.trackCoins}</span>
            </div>
            <div className="flex items-center gap-2 text-[#171A21]/85">
              <span className="font-semibold whitespace-nowrap">Drift Bonus</span>
              <span className="timing-leader h-2 flex-1" aria-hidden="true" />
              <span className="font-mono-tab font-bold text-[#C99600]">+{hud.driftBonusCoins}</span>
            </div>
            <div className="flex items-center gap-2 text-[#171A21]/85">
              <span className="font-semibold whitespace-nowrap">
                Finish Purse
                {hud.finishPursePbBonus > 0 ? ` (incl. +${hud.finishPursePbBonus} PB)` : ''}
              </span>
              <span className="timing-leader h-2 flex-1" aria-hidden="true" />
              <span className="font-mono-tab font-bold text-[#1C9B68]">+{hud.finishPurse}</span>
            </div>
            {hud.levelStarBounty > 0 && (
              <div className="flex items-center gap-2 text-[#171A21]/85">
                <span className="font-semibold whitespace-nowrap">Star Bounty</span>
                <span className="timing-leader h-2 flex-1" aria-hidden="true" />
                <span className="font-mono-tab font-bold text-[#C99600]">+{hud.levelStarBounty}</span>
              </div>
            )}
            {hud.levelTierCrownBounty > 0 && (
              <div className="flex items-center gap-2 text-[#171A21]">
                <span className="font-extrabold whitespace-nowrap">Tier Crown Bounty</span>
                <span className="timing-leader h-2 flex-1" aria-hidden="true" />
                <span className="font-mono-tab font-extrabold text-[#B87700]">+{hud.levelTierCrownBounty}</span>
              </div>
            )}
            <div className="mt-1.5 flex items-center gap-2 border-t border-dashed border-[#171A21]/18 pt-1.5 font-extrabold text-[#171A21]">
              <span className="font-display text-xs uppercase whitespace-nowrap">Run Total</span>
              <span className="timing-leader h-2 flex-1" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 font-mono-tab text-sm text-[#171A21]">
                <CoinIcon size={14} className="h-3.5 w-3.5 shrink-0" />
                +{hud.runCoins}
              </span>
            </div>
          </div>
        </div>

        {/* Newly Affordable Car Showroom Prompt */}
        {hud.newlyAffordableCarId && hud.newlyAffordableCarName && (
          <button
            type="button"
            onClick={() => onOpenShowroom(hud.newlyAffordableCarId ?? undefined)}
            data-testid="finish-new-car-prompt"
            className="mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-[#1C9B68]/40 bg-[#1C9B68]/12 px-3.5 py-2.5 text-left transition-colors hover:bg-[#1C9B68]/20"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C9B68] text-[#FAF6EE]">
                <CarFront className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-[10px] font-extrabold tracking-wider text-[#116443] uppercase">
                  New Car Affordable!
                </div>
                <div className="truncate text-xs font-extrabold text-[#171A21]">
                  {hud.newlyAffordableCarName}
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 font-display text-[11px] font-extrabold text-[#116443] uppercase">
              View
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        )}

        {/* Compact Share Card + One-Click PNG Download row */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenShareCard}
            className="ceramic-btn flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#171A21] uppercase"
          >
            <ImageIcon className="h-3.5 w-3.5 text-[#1E4ED8]" aria-hidden="true" />
            SHARE CARD
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleQuickDownload()}
            aria-label="Download lap card PNG"
            title="Download 1200×630 lap card PNG"
            className="ceramic-btn flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#171A21] disabled:opacity-60"
          >
            {quickSaved ? (
              <Check className="h-4 w-4 text-[#1C9B68]" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4 text-[#E6392E]" aria-hidden="true" />
            )}
          </button>
        </div>

        {downloadError && (
          <p className="mt-2 text-center text-[11px] font-bold text-[#9B1C14]" role="alert">
            {downloadError}
          </p>
        )}

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          {hud.mode === 'levels' && hud.levelPassed && (hud.activeLevelId ?? 0) < TOTAL_LEVEL_COUNT ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className="enamel-cta flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-3 font-display text-lg font-extrabold"
              >
                NEXT LEVEL
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onRaceAgain}
                className="ceramic-btn flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#ECE5D6] px-4 py-3 font-display text-base font-bold text-[#171A21]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                RETRY
              </button>
              <button
                type="button"
                onClick={onChangeTrack}
                className="ceramic-btn flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#ECE5D6] px-4 py-3 font-display text-base font-bold text-[#171A21]"
              >
                <Map className="h-4 w-4" aria-hidden="true" />
                LEVELS
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRaceAgain}
                className="enamel-cta flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-3 font-display text-lg font-extrabold"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {hud.mode === 'levels' ? 'RETRY' : 'RACE AGAIN'}
              </button>
              <button
                type="button"
                onClick={onChangeTrack}
                className="ceramic-btn flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ECE5D6] px-4 py-3 font-display text-lg font-bold text-[#171A21]"
              >
                <Map className="h-4 w-4" aria-hidden="true" />
                {hud.mode === 'levels' ? 'LEVELS' : 'TRACKS'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
