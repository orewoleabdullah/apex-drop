import React from 'react';
import {
  Camera,
  CarFront,
  Flag,
  Maximize2,
  Minimize2,
  Palette,
  Play,
  Settings2,
  Timer,
  Trophy,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { CoinIcon } from './CoinIcon';
import { LevelSelect } from './LevelSelect';
import { PLAYER_LIVERIES } from '../game/liveries';
import { formatTime } from '../game/storage';
import { TRACKS } from '../game/tracks';
import { TRACK_SWATCHES } from '../theme/tokens';
import type { CameraMode, GraphicsQuality, HudSnapshot, RaceMode, TrackId } from '../game/types';

interface TitleScreenProps {
  hud: HudSnapshot;
  onSelectMode: (mode: RaceMode) => void;
  onSelectLevel: (levelId: number) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onSelectLivery: (liveryId: string) => void;
  onSetCameraMode: (mode: CameraMode) => void;
  onSetGraphicsQuality: (quality: GraphicsQuality) => void;
  onOpenSaveManager: () => void;
  onOpenShowroom: (carId?: HudSnapshot['equippedCarId']) => void;
  onToggleFullscreen: () => void;
  onStartRace: () => void;
}

const CAMERA_OPTIONS: Array<{ id: CameraMode; label: string }> = [
  { id: 'chase', label: 'CHASE' },
  { id: 'rally', label: 'RALLY' },
  { id: 'top', label: 'TOP' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hud,
  onSelectMode,
  onSelectLevel,
  onSelectTrack,
  onSelectLivery,
  onSetCameraMode,
  onSetGraphicsQuality,
  onOpenSaveManager,
  onOpenShowroom,
  onToggleFullscreen,
  onStartRace,
}) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
      }}
    >
      {/* Top editorial brand lockup floating cleanly over sunlit 3D demo */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="pointer-events-auto ceramic-card rounded-3xl px-3.5 py-2 sm:px-5 sm:py-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <BrandMark
              variant="badge"
              size={48}
              className="h-9 w-9 shrink-0 drop-shadow-[0_6px_14px_rgba(230,57,46,0.36)] sm:h-12 sm:w-12"
            />
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-display text-xl font-extrabold leading-none tracking-tight text-[#171A21] sm:text-4xl">
                  APEX DROP
                </h1>
                <span className="rounded-full bg-[#E6392E] px-2 py-0.5 font-display text-[11px] font-extrabold leading-none text-[#FAF6EE] shadow-[0_2px_8px_rgba(230,57,46,0.38)] sm:text-sm">
                  3D
                </span>
              </div>
              <p className="mt-0.5 text-[9px] font-bold tracking-[0.14em] text-[#5A6170] uppercase sm:mt-1 sm:text-[11px]">
                Die-Cast Studio Grand Prix
              </p>
            </div>
          </div>
        </div>

        {/* Top-right compact ceramic utility pills */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onOpenShowroom()}
            data-testid="open-showroom-btn"
            className="ceramic-card ceramic-btn relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold text-[#171A21] hover:text-[#E6392E]"
            aria-label={
              hud.affordableNewCarCount > 0
                ? `Open Garage and Marketplace (${hud.affordableNewCarCount} new car affordable)`
                : 'Open Garage and Marketplace'
            }
          >
            <CarFront className="h-3.5 w-3.5 text-[#E6392E]" aria-hidden="true" />
            <span className="hidden sm:inline">Garage</span>
            {hud.affordableNewCarCount > 0 && (
              <span
                className="rounded-full bg-[#1C9B68] px-1.5 py-0.5 font-display text-[8.5px] font-extrabold leading-none tracking-wide text-[#FAF6EE] uppercase"
                data-testid="new-car-badge"
              >
                New Car
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenShowroom()}
            className="ceramic-card ceramic-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-extrabold text-[#171A21]"
            aria-label={`Saved coin wallet: ${hud.walletCoins} coins. Open Showroom.`}
            title="Open Car Marketplace"
          >
            <CoinIcon size={17} className="h-[17px] w-[17px] shrink-0" />
            <span className="font-mono-tab leading-none">{hud.walletCoins.toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSaveManager}
            aria-label="Records and settings"
            className="ceramic-card ceramic-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-bold text-[#171A21]/85 hover:text-[#171A21]"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#171A21]" aria-hidden="true" />
            <span className="hidden sm:inline">Records</span>
          </button>
          {hud.fullscreenSupported && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={hud.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="ceramic-card ceramic-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#171A21]/85 hover:text-[#171A21]"
            >
              {hud.isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#1E4ED8]" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-[#1E4ED8]" aria-hidden="true" />
              )}
            </button>
          )}
          <a
            href="?brand=1"
            aria-label="Open brand assets preview"
            className="ceramic-card ceramic-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold text-[#171A21]/85 hover:text-[#171A21]"
          >
            <Palette className="h-3.5 w-3.5 text-[#E6392E]" aria-hidden="true" />
            <span className="hidden sm:inline">Brand</span>
          </a>
        </div>
      </div>

      {/* Bottom frosted ceramic setup dock keeping center stage wide open */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex w-full max-w-[1240px] flex-col items-stretch gap-2 md:flex-row md:items-stretch md:justify-center lg:gap-2.5">
          <div className="pointer-events-auto ceramic-card min-w-0 rounded-3xl p-2 sm:p-2.5 md:flex-1 lg:p-3.5">
            {/* Row 1: Mode segmented pill + Camera pill + Graphics pill + Enamel paint chips */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#171A21]/10 pb-2 md:flex-nowrap lg:gap-2 lg:pb-2.5">
              {/* Mode switcher */}
              <div
                className="ceramic-well inline-flex shrink-0 items-center rounded-full p-0.5"
                role="group"
                aria-label="Game mode"
              >
                <button
                  type="button"
                  onClick={() => onSelectMode('levels')}
                  data-testid="mode-btn-levels"
                  className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold whitespace-nowrap shrink-0 transition-all lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-[11px] ${
                    hud.mode === 'levels'
                      ? 'bg-[#E6392E] text-[#FAF6EE] shadow-sm'
                      : 'text-[#5A6170] hover:text-[#171A21]'
                  }`}
                >
                  <Trophy className="h-3 w-3 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
                  LEVELS
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('race')}
                  data-testid="mode-btn-race"
                  className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold whitespace-nowrap shrink-0 transition-all lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-[11px] ${
                    hud.mode === 'race'
                      ? 'bg-[#171A21] text-[#FAF6EE] shadow-sm'
                      : 'text-[#5A6170] hover:text-[#171A21]'
                  }`}
                >
                  <Flag className="h-3 w-3 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
                  Quick Race
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('timetrial')}
                  data-testid="mode-btn-timetrial"
                  className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold whitespace-nowrap shrink-0 transition-all lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-[11px] ${
                    hud.mode === 'timetrial'
                      ? 'bg-[#171A21] text-[#FAF6EE] shadow-sm'
                      : 'text-[#5A6170] hover:text-[#171A21]'
                  }`}
                >
                  <Timer className="h-3 w-3 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
                  Time Trial
                </button>
              </div>

              {/* Camera pill */}
              <div
                className="ceramic-well inline-flex shrink-0 items-center gap-0.5 rounded-full p-0.5"
                role="group"
                aria-label="Default camera mode"
              >
                <Camera className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#5A6170] lg:block" aria-hidden="true" />
                {CAMERA_OPTIONS.map((cam) => {
                  const active = hud.cameraMode === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onSetCameraMode(cam.id)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-full px-2 py-1 text-[9.5px] font-bold tracking-wide uppercase transition-all lg:px-2.5 lg:text-[10px] ${
                        active
                          ? 'bg-[#1E4ED8] text-[#FAF6EE] shadow-sm'
                          : 'text-[#5A6170] hover:text-[#171A21]'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>

              {/* Graphics HIGH/LOW pill */}
              <div
                className="ceramic-well hidden shrink-0 items-center rounded-full p-0.5 sm:inline-flex"
                role="group"
                aria-label="Graphics quality"
              >
                {(['high', 'low'] as const).map((q) => {
                  const active = hud.graphicsQuality === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSetGraphicsQuality(q)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-full px-1.5 py-1 text-[9px] font-extrabold uppercase transition-all lg:px-2 ${
                        active ? 'bg-[#171A21] text-[#FAF6EE] shadow-sm' : 'text-[#5A6170] hover:text-[#171A21]'
                      }`}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>

              {/* Glossy circular enamel paint swatches */}
              <div className="flex shrink-0 items-center gap-1.5 lg:gap-2" role="group" aria-label="Car paint">
                <span className="hidden text-[10px] font-bold tracking-wider text-[#5A6170] uppercase lg:inline">
                  Livery
                </span>
                <div className="flex items-center gap-1 lg:gap-1.5">
                  {PLAYER_LIVERIES.map((liv) => {
                    const selected = hud.selectedLiveryId === liv.id;
                    return (
                      <button
                        key={liv.id}
                        type="button"
                        onClick={() => onSelectLivery(liv.id)}
                        title={liv.name}
                        aria-label={`Select ${liv.name} livery`}
                        aria-pressed={selected}
                        className={`paint-swatch relative h-5 w-5 cursor-pointer rounded-full transition-transform lg:h-7 lg:w-7 ${
                          selected
                            ? 'scale-110 ring-2 ring-[#171A21] ring-offset-2 ring-offset-[#FAF6EE]'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: liv.body }}
                      >
                        <span
                          className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 opacity-90"
                          style={{ backgroundColor: liv.stripe }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Row 2: Championship Ladder (LEVELS) OR 5 Circuit cards (all unlocked in Free Play) */}
            {hud.mode === 'levels' ? (
              <LevelSelect
                selectedLevelId={hud.selectedLevelId}
                progress={hud.levelProgress}
                onSelectLevel={onSelectLevel}
                onOpenShowroom={() => onOpenShowroom()}
                onQuickPlayLevel={(lvlId) => {
                  onSelectLevel(lvlId);
                  onStartRace();
                }}
              />
            ) : (
              <div
                className="mt-2.5 flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:gap-2 sm:overflow-visible sm:pb-0"
                role="group"
                aria-label="Select circuit"
              >
                {TRACKS.map((track) => {
                  const selected = hud.trackId === track.id;
                  const rec = hud.trackRecords[track.id];
                  const swatch = TRACK_SWATCHES[track.id];
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectTrack(track.id)}
                      aria-pressed={selected}
                      data-testid={`track-card-${track.id}`}
                      className={`group flex min-w-[126px] shrink-0 cursor-pointer flex-col justify-between rounded-2xl border p-2 text-left transition-all sm:min-w-0 sm:p-2 ${
                        selected
                          ? 'border-[#171A21]/30 bg-white shadow-[0_8px_20px_-8px_rgba(23,26,33,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] ring-2 ring-[#E6392E]/85'
                          : 'border-[#171A21]/10 bg-[#ECE5D6]/65 hover:bg-white/85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="font-display truncate text-xs font-bold leading-tight text-[#171A21] sm:text-[10.5px] xl:text-[12px]">
                            <span className="sm:hidden">{track.name.split(' ')[0]}</span>
                            <span className="hidden sm:inline">{track.name}</span>
                          </div>
                          <div className="mt-0.5 truncate text-[8.5px] font-semibold text-[#5A6170] xl:text-[9px]">
                            <span className="lg:hidden">{track.difficulty}</span>
                            <span className="hidden lg:inline">
                              {track.region} · {track.difficulty}
                            </span>
                          </div>
                        </div>
                        <span
                          className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-[#171A21]/15"
                          style={{ backgroundColor: swatch.accent }}
                          aria-hidden="true"
                        />
                      </div>

                      {/* Mini SVG track silhouette */}
                      <div
                        className="my-1.5 flex h-9 w-full items-center justify-center rounded-xl border border-[#171A21]/8 sm:h-12"
                        style={{ backgroundColor: swatch.minimapBg }}
                      >
                        <svg viewBox={track.svgViewBox} className="h-full w-full p-1" aria-hidden="true">
                          <path
                            d={track.svgPath}
                            fill="none"
                            stroke={selected ? swatch.accent : '#171A21'}
                            strokeOpacity={selected ? 0.25 : 0.14}
                            strokeWidth="30"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                          <path
                            d={track.svgPath}
                            fill="none"
                            stroke={selected ? swatch.accent : swatch.minimapRoad}
                            strokeWidth="14"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>

                      <div className="flex items-center justify-between text-[9px] font-bold sm:text-[10px]">
                        <span className="text-[#5A6170] uppercase">Best</span>
                        <span className="font-mono-tab text-[#171A21]">{formatTime(rec?.bestLapTime)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sculpted Vermilion Lacquer primary CTA */}
          <div className="pointer-events-auto flex md:w-32 lg:w-44">
            <button
              type="button"
              data-start="true"
              onClick={onStartRace}
              className="enamel-cta flex w-full cursor-pointer items-center justify-center gap-2 rounded-3xl px-4 py-2.5 font-display text-xl font-extrabold tracking-tight md:flex-col md:gap-1.5 md:px-3 md:py-3 lg:px-6 lg:py-3.5 lg:text-2xl"
            >
              <Play className="h-6 w-6 fill-current lg:h-8 lg:w-8" aria-hidden="true" />
              <span>
                {hud.mode === 'levels'
                  ? `PLAY LV ${String(hud.selectedLevelId).padStart(2, '0')}`
                  : hud.mode === 'timetrial'
                  ? 'START TRIAL'
                  : 'PLAY RACE'}
              </span>
            </button>
          </div>
        </div>

        {/* Clean floating control legend pill */}
        <p className="hidden rounded-full bg-[#171A21]/78 px-4 py-1 text-[11px] font-semibold tracking-wide text-[#FAF6EE]/95 backdrop-blur-md lg:block">
          WASD / Arrows Drive · Space Drift &amp; Boost · Shift Turbo · C Camera · R Restart · P Pause · M Mute{hud.fullscreenSupported ? ' · F Fullscreen' : ''}
        </p>
      </div>
    </div>
  );
};
