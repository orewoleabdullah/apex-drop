import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Gauge,
  Lightbulb,
  Lock,
  Palette,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { CoinIcon } from './CoinIcon';
import {
  CAR_CLASSES,
  CAR_CLASS_COLORS,
  CARS,
  ENGINE_PROFILE_LABELS,
  formatStatDeltaPct,
  getCarById,
  getCarPaintOptions,
  normalizeStatBarValue,
  resolveCarPaint,
} from '../game/cars';
import type { CarClass, CarModelId, CarStatMultipliers, HudSnapshot, PaintFinish } from '../game/types';

interface MarketplaceModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectCar: (carId: CarModelId) => void;
  onToggleLights: () => void;
  onSetPaint: (carId: CarModelId, paintId: string) => void;
  onRevEngine: () => void;
  onOrbit: (deltaYaw: number, deltaPitch?: number, deltaDist?: number) => void;
  onPurchaseCar: (carId: CarModelId) => { ok: boolean; reason?: string };
  onEquipCar: (carId: CarModelId) => boolean;
}

type FilterClass = 'ALL' | CarClass;

const STAT_ROWS: Array<{ key: keyof CarStatMultipliers; label: string }> = [
  { key: 'topSpeed', label: 'TOP SPEED' },
  { key: 'accel', label: 'ACCEL' },
  { key: 'grip', label: 'GRIP' },
  { key: 'driftControl', label: 'DRIFT' },
  { key: 'boostPower', label: 'BOOST' },
];

const FINISH_LABELS: Record<PaintFinish, string> = {
  gloss: 'GLOSS',
  metallic: 'METALLIC',
  pearl: 'PEARL',
  satin: 'SATIN',
};

export const MarketplaceModal: React.FC<MarketplaceModalProps> = ({
  hud,
  onClose,
  onSelectCar,
  onToggleLights,
  onSetPaint,
  onRevEngine,
  onOrbit,
  onPurchaseCar,
  onEquipCar,
}) => {
  const [classFilter, setClassFilter] = useState<FilterClass>('ALL');
  const [confirmingPurchaseId, setConfirmingPurchaseId] = useState<CarModelId | null>(null);
  const [previewPaintByCar, setPreviewPaintByCar] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; pointerId: number | null }>({
    active: false,
    x: 0,
    y: 0,
    pointerId: null,
  });

  const activeCar = useMemo(() => getCarById(hud.showroomCarId), [hud.showroomCarId]);
  const equippedCar = useMemo(() => getCarById(hud.equippedCarId), [hud.equippedCarId]);
  const ownedSet = useMemo(() => new Set<string>(hud.ownedCarIds), [hud.ownedCarIds]);
  const isOwned = ownedSet.has(activeCar.id);
  const isEquipped = hud.equippedCarId === activeCar.id;
  const canAfford = hud.walletCoins >= activeCar.price;
  const coinsNeeded = Math.max(0, activeCar.price - hud.walletCoins);

  const filteredCars = useMemo(() => {
    if (classFilter === 'ALL') return CARS;
    return CARS.filter((c) => c.carClass === classFilter);
  }, [classFilter]);

  const paintOptions = useMemo(() => getCarPaintOptions(activeCar.id), [activeCar.id]);
  const selectedPaintId = isOwned
    ? hud.carPaints[activeCar.id] ?? activeCar.factoryPaint.id
    : previewPaintByCar[activeCar.id] ?? activeCar.factoryPaint.id;
  const selectedPaint = useMemo(
    () => resolveCarPaint(activeCar.id, selectedPaintId),
    [activeCar.id, selectedPaintId]
  );

  // Clear inline confirm & transient feedback when switching cars
  useEffect(() => {
    setConfirmingPurchaseId(null);
    setFeedback(null);
  }, [hud.showroomCarId]);

  // Clear feedback toast automatically
  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 2800);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const handleSelectPaint = (paintId: string) => {
    if (!isOwned) {
      setPreviewPaintByCar((prev) => ({ ...prev, [activeCar.id]: paintId }));
    }
    onSetPaint(activeCar.id, paintId);
  };

  const handleConfirmPurchase = () => {
    const res = onPurchaseCar(activeCar.id);
    setConfirmingPurchaseId(null);
    if (res.ok) {
      setFeedback({ kind: 'success', text: `${activeCar.name} purchased & equipped!` });
    } else if (res.reason === 'insufficient-funds') {
      setFeedback({ kind: 'error', text: 'Not enough coins for this vehicle.' });
    } else if (res.reason === 'already-owned') {
      setFeedback({ kind: 'error', text: 'Already owned in your garage.' });
    } else {
      setFeedback({ kind: 'error', text: 'Purchase could not be completed.' });
    }
  };

  const handleEquip = () => {
    if (onEquipCar(activeCar.id)) {
      setFeedback({ kind: 'success', text: `${activeCar.name} equipped for your next race.` });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    onOrbit(-dx * 0.008, dy * 0.004, 0);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 0.5) return;
    onOrbit(0, 0, Math.sign(e.deltaY) * 0.45);
  };

  const classColor = CAR_CLASS_COLORS[activeCar.carClass];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex h-[100dvh] flex-col justify-between overflow-hidden"
      style={{
        paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
        paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Die-Cast Showroom and Car Marketplace"
      data-testid="marketplace-modal"
    >
      {/* Interactive transparent turntable drag layer filling the viewport behind UI panels */}
      <div
        className="pointer-events-auto absolute inset-0 cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        aria-label="Drag to rotate car turntable"
        data-testid="showroom-orbit-surface"
      />

      {/* Top Ceramic Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[#171A21]/14 bg-[#FAF6EE]/94 px-3.5 py-1.5 shadow-[0_10px_28px_-10px_rgba(23,26,33,0.22)]">
          <ShoppingBag className="h-4 w-4 text-[#E6392E]" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-sm font-extrabold tracking-tight text-[#171A21] sm:text-base">
              SHOWROOM
            </h2>
            <span className="font-mono-tab text-[10px] font-bold text-[#5A6170]">
              {hud.ownedCarIds.length}/{CARS.length} OWNED
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#171A21]/14 bg-[#FAF6EE]/94 px-3 text-xs font-extrabold text-[#171A21] shadow-[0_8px_20px_-8px_rgba(23,26,33,0.2)]"
            aria-label={`Wallet balance: ${hud.walletCoins} coins`}
            data-testid="showroom-wallet-coins"
          >
            <CoinIcon size={16} className="h-4 w-4 shrink-0" />
            <span className="font-mono-tab leading-none">{hud.walletCoins.toLocaleString()}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="showroom-close-btn"
            aria-label="Close Showroom"
            className="ceramic-btn inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#171A21]/16 bg-[#171A21] px-3 text-[11px] font-extrabold tracking-wide text-[#FAF6EE] uppercase hover:bg-[#E6392E]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Done</span>
          </button>
        </div>
      </div>

      {/* Middle Row: Open Turntable Space + Floating Quick Actions + Responsive Spec Panel */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-stretch justify-end gap-1.5 py-1.5 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:py-2 lg:items-center">
        {/* Quick Inspection Floating Controls */}
        <div className="flex flex-row items-center gap-1.5 self-start sm:flex-col sm:items-start sm:self-end lg:self-center">
          <div className="pointer-events-auto flex flex-row gap-1.5 rounded-2xl border border-[#171A21]/14 bg-[#FAF6EE]/94 p-1.5 shadow-[0_10px_24px_-12px_rgba(23,26,33,0.25)] sm:flex-col sm:p-2">
            <button
              type="button"
              onClick={onRevEngine}
              data-testid="showroom-rev-btn"
              className="ceramic-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ECE5D6] px-2.5 py-1.5 text-[10px] font-extrabold tracking-wide text-[#171A21] uppercase hover:bg-[#F2B705]"
              title={`Preview ${ENGINE_PROFILE_LABELS[activeCar.audioProfile]}`}
            >
              <Volume2 className="h-3.5 w-3.5 text-[#E6392E]" aria-hidden="true" />
              <span>Rev</span>
            </button>
            <button
              type="button"
              onClick={onToggleLights}
              aria-pressed={hud.showroomLightsOn}
              data-testid="showroom-lights-btn"
              className={`ceramic-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold tracking-wide uppercase transition-colors ${
                hud.showroomLightsOn
                  ? 'bg-[#171A21] text-[#F2B705]'
                  : 'bg-[#ECE5D6] text-[#5A6170] hover:text-[#171A21]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{hud.showroomLightsOn ? 'Lights On' : 'Lights Off'}</span>
            </button>
          </div>
          <span className="hidden rounded-full bg-[#171A21]/78 px-2.5 py-0.5 text-[9.5px] font-bold tracking-wide text-[#FAF6EE] uppercase lg:inline-block">
            Drag to orbit · Scroll to zoom
          </span>
        </div>

        {/* Right / Bottom Compact Spec & Paint Ceramic Card */}
        <aside
          className="pointer-events-auto flex max-h-[34dvh] w-full flex-col gap-2 overflow-y-auto overscroll-contain rounded-3xl border border-[#171A21]/14 bg-[#FAF6EE]/95 p-3 shadow-[0_14px_34px_-14px_rgba(23,26,33,0.28)] sm:max-h-full sm:w-[320px] lg:w-[330px] lg:p-3.5"
          style={{ touchAction: 'pan-y' }}
        >
          {/* Car Header */}
          <div className="flex items-start justify-between gap-2 border-b border-[#171A21]/10 pb-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="rounded-md px-1.5 py-0.5 font-display text-[9px] font-extrabold leading-none tracking-wider text-[#FAF6EE] uppercase"
                  style={{ backgroundColor: classColor }}
                >
                  {activeCar.carClass}
                </span>
                {isEquipped && (
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-[#1C9B68] px-1.5 py-0.5 font-display text-[9px] font-extrabold leading-none text-[#FAF6EE] uppercase">
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    EQUIPPED
                  </span>
                )}
                {!isEquipped && isOwned && (
                  <span className="rounded-md bg-[#171A21]/12 px-1.5 py-0.5 font-display text-[9px] font-extrabold leading-none text-[#171A21] uppercase">
                    OWNED
                  </span>
                )}
                {activeCar.hasActiveWing && (
                  <span className="rounded-md bg-[#F2B705]/30 px-1.5 py-0.5 font-display text-[8.5px] font-extrabold leading-none text-[#5F4500] uppercase">
                    ACTIVE AERO
                  </span>
                )}
              </div>
              <h3
                className="font-display mt-1 truncate text-base font-extrabold leading-tight text-[#171A21] sm:text-lg"
                data-testid="showroom-car-name"
              >
                {activeCar.name}
              </h3>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#5A6170]">
                {activeCar.tagline}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono-tab text-[9.5px] font-bold text-[#5A6170] uppercase">
                {activeCar.zeroToHundred}
              </div>
              <div className="font-mono-tab text-[9px] font-semibold text-[#5A6170]">
                {activeCar.weightKg}kg
              </div>
            </div>
          </div>

          {/* Engine & Drivetrain strip */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#ECE5D6]/80 px-2.5 py-1.5 text-[10px] font-bold text-[#171A21]">
            <span className="inline-flex items-center gap-1 truncate">
              <Gauge className="h-3.5 w-3.5 shrink-0 text-[#E6392E]" aria-hidden="true" />
              {ENGINE_PROFILE_LABELS[activeCar.audioProfile]}
            </span>
            <span className="font-mono-tab shrink-0 text-[9.5px] text-[#5A6170]">
              {activeCar.drivetrain}
            </span>
          </div>

          {/* 5 Performance Comparison Bars vs Equipped Car */}
          <div className="space-y-1.5" aria-label="Performance comparison against equipped car">
            {STAT_ROWS.map(({ key, label }) => {
              const cand = activeCar.stats[key];
              const eq = equippedCar.stats[key];
              const candPct = Math.round(normalizeStatBarValue(key, cand) * 100);
              const eqPct = Math.round(normalizeStatBarValue(key, eq) * 100);
              const delta = cand - eq;
              const deltaStr = formatStatDeltaPct(cand, eq);
              const barColor =
                delta > 0.0005 ? '#1C9B68' : delta < -0.0005 ? '#D97706' : '#1E4ED8';
              return (
                <div key={key} className="grid grid-cols-[62px_1fr_34px] items-center gap-1.5">
                  <span className="text-[9px] font-extrabold tracking-wider text-[#5A6170]">
                    {label}
                  </span>
                  <div className="relative h-2 overflow-hidden rounded-full bg-[#E2DAC8]">
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{ width: `${candPct}%`, backgroundColor: barColor }}
                    />
                    {/* Tick showing currently equipped car's value */}
                    <span
                      className="absolute top-0 bottom-0 w-0.5 bg-[#171A21]"
                      style={{ left: `${eqPct}%` }}
                      title={`Equipped (${equippedCar.shortName})`}
                      aria-hidden="true"
                    />
                  </div>
                  <span
                    className={`font-mono-tab text-right text-[9.5px] font-extrabold ${
                      delta > 0.0005
                        ? 'text-[#116443]'
                        : delta < -0.0005
                        ? 'text-[#9A5300]'
                        : 'text-[#5A6170]'
                    }`}
                  >
                    {isEquipped ? 'BASE' : deltaStr}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Paint & Finish Swatches */}
          <div className="border-t border-[#171A21]/10 pt-2">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[9.5px] font-bold tracking-wider text-[#5A6170] uppercase">
              <span className="inline-flex items-center gap-1">
                <Palette className="h-3 w-3 text-[#1E4ED8]" aria-hidden="true" />
                {selectedPaint.name}
              </span>
              <span className="font-mono-tab rounded bg-[#ECE5D6] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#171A21]">
                {FINISH_LABELS[selectedPaint.finish]}
                {!isOwned ? ' · PREVIEW' : ''}
              </span>
            </div>
            <div className="grid grid-cols-6 justify-items-center gap-1.5" role="group" aria-label="Car paint options">
              {paintOptions.slice(0, 12).map((opt) => {
                const selected = selectedPaint.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPaint(opt.id)}
                    title={`${opt.name} (${FINISH_LABELS[opt.finish]})`}
                    aria-label={`Select ${opt.name} ${opt.finish} paint`}
                    aria-pressed={selected}
                    className={`paint-swatch relative h-5 w-5 cursor-pointer rounded-full transition-transform sm:h-6 sm:w-6 ${
                      selected
                        ? 'scale-110 ring-2 ring-[#171A21] ring-offset-1 ring-offset-[#FAF6EE]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: opt.body }}
                  >
                    <span
                      className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 opacity-90"
                      style={{ backgroundColor: opt.stripe }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline feedback notice */}
          {feedback && (
            <div
              role="status"
              className={`rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold ${
                feedback.kind === 'success'
                  ? 'border-[#1C9B68]/30 bg-[#1C9B68]/14 text-[#116443]'
                  : 'border-[#E6392E]/30 bg-[#E6392E]/10 text-[#9B1C14]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Action CTA: Equipped / Equip / Two-step Buy / Locked Unaffordable */}
          <div className="pt-0.5">
            {isEquipped ? (
              <div
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#1C9B68]/16 px-4 py-2 font-display text-xs font-extrabold tracking-wide text-[#116443] uppercase"
                data-testid="showroom-equipped-badge"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Equipped
              </div>
            ) : isOwned ? (
              <button
                type="button"
                onClick={handleEquip}
                data-testid="showroom-equip-btn"
                className="ceramic-btn flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#171A21] px-4 py-2.5 font-display text-xs font-extrabold tracking-wide text-[#FAF6EE] uppercase hover:bg-[#1E4ED8]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Equip {activeCar.shortName}
              </button>
            ) : confirmingPurchaseId === activeCar.id ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  data-testid="showroom-confirm-buy-btn"
                  className="enamel-cta flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 font-display text-[11px] font-extrabold tracking-wide uppercase"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm · {activeCar.price.toLocaleString()}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingPurchaseId(null)}
                  data-testid="showroom-cancel-buy-btn"
                  className="ceramic-btn cursor-pointer rounded-full bg-[#ECE5D6] px-3 py-2 text-[11px] font-extrabold text-[#171A21] uppercase"
                >
                  Cancel
                </button>
              </div>
            ) : canAfford ? (
              <button
                type="button"
                onClick={() => setConfirmingPurchaseId(activeCar.id)}
                data-testid="showroom-buy-btn"
                className="enamel-cta flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2.5 font-display text-xs font-extrabold tracking-wide uppercase"
              >
                <CoinIcon size={15} className="h-[15px] w-[15px] shrink-0" />
                <span>Buy · {activeCar.price.toLocaleString()}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                data-testid="showroom-need-coins-btn"
                className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-[#171A21]/14 bg-[#E6DFCE] px-4 py-2.5 font-display text-[11px] font-extrabold tracking-wide text-[#5A6170] uppercase"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Need {coinsNeeded.toLocaleString()} more coins</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom Ceramic Class Filter + Scrollable Car Selector Dock */}
      <div className="pointer-events-auto relative z-10 flex flex-col gap-1.5 rounded-3xl border border-[#171A21]/14 bg-[#FAF6EE]/95 p-2 shadow-[0_12px_30px_-14px_rgba(23,26,33,0.28)] sm:p-2.5">
        {/* Class Filter Tabs */}
        <div
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Filter cars by class"
          data-testid="showroom-class-tabs"
        >
          {(['ALL', ...CAR_CLASSES] as FilterClass[]).map((cls) => {
            const active = classFilter === cls;
            return (
              <button
                key={cls}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`showroom-filter-${cls.toLowerCase()}`}
                onClick={() => setClassFilter(cls)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 font-display text-[10px] font-extrabold tracking-wider uppercase transition-all ${
                  active
                    ? 'bg-[#171A21] text-[#FAF6EE] shadow-sm'
                    : 'bg-[#ECE5D6]/85 text-[#5A6170] hover:text-[#171A21]'
                }`}
              >
                {cls}
              </button>
            );
          })}
        </div>

        {/* Car Roster Cards */}
        <div
          className="flex gap-2 overflow-x-auto pb-0.5"
          style={{ touchAction: 'pan-x' }}
          role="listbox"
          aria-label="Showroom vehicles"
        >
          {filteredCars.map((car) => {
            const selected = car.id === activeCar.id;
            const owned = ownedSet.has(car.id);
            const equipped = hud.equippedCarId === car.id;
            const affordable = !owned && hud.walletCoins >= car.price;
            const carColor = CAR_CLASS_COLORS[car.carClass];
            const swatchBody = owned
              ? resolveCarPaint(car.id, hud.carPaints[car.id]).body
              : car.factoryPaint.body;

            return (
              <button
                key={car.id}
                type="button"
                role="option"
                aria-selected={selected}
                data-testid={`showroom-car-${car.id}`}
                onClick={() => onSelectCar(car.id)}
                className={`relative flex min-w-[144px] shrink-0 cursor-pointer flex-col justify-between rounded-2xl border p-2 text-left transition-all sm:min-w-[156px] ${
                  selected
                    ? 'border-[#171A21]/30 bg-white shadow-[0_8px_18px_-8px_rgba(23,26,33,0.24)] ring-2 ring-[#E6392E]/85'
                    : affordable
                    ? 'border-[#1C9B68]/40 bg-[#F2FBF7] hover:bg-white'
                    : 'border-[#171A21]/10 bg-[#ECE5D6]/75 hover:bg-white/90'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="rounded px-1.5 py-0.5 font-display text-[8px] font-extrabold leading-none tracking-wider text-[#FAF6EE] uppercase"
                    style={{ backgroundColor: carColor }}
                  >
                    {car.carClass}
                  </span>
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#171A21]/25 shadow-inner"
                    style={{ backgroundColor: swatchBody }}
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-1.5 font-display truncate text-xs font-extrabold leading-tight text-[#171A21]">
                  {car.name}
                </div>

                <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-bold">
                  {equipped ? (
                    <span className="inline-flex items-center gap-0.5 text-[#116443] uppercase">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Equipped
                    </span>
                  ) : owned ? (
                    <span className="text-[#5A6170] uppercase">Owned</span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tab ${
                        affordable ? 'text-[#116443]' : 'text-[#171A21]'
                      }`}
                    >
                      <CoinIcon size={12} className="h-3 w-3 shrink-0" />
                      {car.price.toLocaleString()}
                    </span>
                  )}
                  <span className="font-mono-tab text-[9px] text-[#5A6170]">
                    {car.zeroToHundred}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
