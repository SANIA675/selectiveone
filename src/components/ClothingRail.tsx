import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

/**
 * Interactive 3D perspective showroom clothing rail matching the reference image.
 * Supports touch swipe, mouse drag, clicking any side garment, arrow buttons, and keyboard arrows.
 */
export const ClothingRail: React.FC = () => {
  const { railProducts, railSettings, navigate } = useStore();
  const count = railProducts.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragDeltaPx, setDragDeltaPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const draggedRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  const goPrev = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goPrev();
    if (e.key === 'ArrowRight') goNext();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button[data-nav-btn="true"]')) return;
    pointerStartX.current = e.clientX;
    draggedRef.current = false;
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    if (Math.abs(dx) > 6) draggedRef.current = true;
    setDragDeltaPx(dx);
  };

  const onPointerUp = () => {
    if (pointerStartX.current === null) return;
    const threshold = 48;
    if (dragDeltaPx < -threshold) {
      goNext();
    } else if (dragDeltaPx > threshold) {
      goPrev();
    }
    pointerStartX.current = null;
    setIsDragging(false);
    setDragDeltaPx(0);
  };

  if (!railSettings.enabled || count === 0) return null;

  const selected = railProducts[activeIndex] ?? railProducts[0];

  // Calculate shortest cyclic offset in [-floor(n/2), +floor(n/2)]
  const getCyclicOffset = (index: number) => {
    let diff = index - activeIndex;
    const half = count / 2;
    if (diff > half) diff -= count;
    if (diff < -half) diff += count;
    return diff;
  };

  // Drag contribution in fractional slot units
  const dragShift = isDragging ? Math.max(-1.2, Math.min(1.2, dragDeltaPx / 150)) : 0;
  const progressPct = ((activeIndex + 1) / count) * 100;

  return (
    <section
      aria-label="Interactive Clothing Rail"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative w-full showroom-wall overflow-hidden select-none focus:outline-none pt-5 sm:pt-6 pb-6 sm:pb-7 border-b border-border-warm/50"
    >
      {/* Top kicker + ON THE RAIL heading */}
      <div className="relative z-20 text-center px-3">
        <p className="text-[9.5px] min-[390px]:text-[10.5px] sm:text-[11.5px] font-semibold tracking-[0.22em] sm:tracking-[0.28em] uppercase text-ink/80">
          {railSettings.kicker}
        </p>
        <h1 className="mt-0.5 font-sans font-extrabold text-[clamp(1.9rem,6vw,3.3rem)] tracking-[0.04em] leading-[0.98] text-ink uppercase">
          {railSettings.heading}
        </h1>
      </div>

      {/* Ceiling Downlight Puck + Soft Atmospheric Spotlight Beam (behind garments!) */}
      <div className="relative w-full h-[22px] sm:h-[34px] z-0 pointer-events-none flex justify-center">
        <div className="relative flex flex-col items-center">
          <div className="w-[3px] h-[6px] bg-ink/80" />
          <div className="w-[34px] sm:w-[44px] h-[13px] sm:h-[14px] rounded-full bg-gradient-to-b from-[#1A1B1D] to-[#2B2D30] shadow-md flex items-end justify-center overflow-hidden border border-ink/50 z-10">
            <div className="w-[24px] sm:w-[32px] h-[5px] sm:h-[6px] rounded-full bg-[#FFFDF6] shadow-[0_2px_14px_rgba(255,250,235,0.95)]" />
          </div>
          {/* Atmospheric spotlight cone washing the wall behind the center garment */}
          <div
            className="spotlight-cone absolute top-[8px] left-1/2 -translate-x-1/2 w-[320px] sm:w-[520px] h-[270px] sm:h-[380px] opacity-95"
          />
        </div>
      </div>

      {/* 3D Clothing Rail Stage */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
        className="relative z-10 w-full h-[255px] min-[390px]:h-[272px] sm:h-[clamp(245px,42vh,340px)] mt-0 cursor-grab active:cursor-grabbing touch-pan-y"
      >
        {/* Brushed Stainless Metallic Hanger Rail Bar (edge-to-edge) */}
        <div
          className="metallic-rail absolute left-0 right-0 top-[20px] sm:top-[24px] h-[5.5px] sm:h-[6.5px] z-10 pointer-events-none"
          aria-hidden="true"
        />

        {/* Suspended Garments positioned in true 3D perspective (explicit z-20 above bar/wall) */}
        <div className="relative z-20 w-full h-full flex items-start justify-center">
          {railProducts.map((product, idx) => {
            const rawOffset = getCyclicOffset(idx);
            const eff = rawOffset + dragShift;
            const absEff = Math.abs(eff);

            if (absEff > 3.6) return null;

            const isCenter = Math.abs(rawOffset) === 0 && !isDragging;

            const sign = eff < 0 ? -1 : eff > 0 ? 1 : 0;
            const desktopSpread =
              absEff <= 1
                ? eff * 195
                : sign * (195 + (Math.min(absEff, 3.5) - 1) * 96);
            const mobileSpread =
              absEff <= 1
                ? eff * 96
                : sign * (96 + (Math.min(absEff, 3.5) - 1) * 44);

            const scale =
              absEff < 0.01
                ? 1.0
                : Math.max(0.76, 0.94 - Math.min(absEff, 3) * 0.065);
            const rotateY =
              absEff < 0.05
                ? 0
                : -sign * Math.min(64, 46 + (absEff - 0.5) * 9);
            const translateZ = -Math.min(180, absEff * 48);
            const opacity = absEff > 3.1 ? Math.max(0, 1 - (absEff - 3.1) * 2) : 1;
            const zIndex = Math.round(50 - absEff * 10);

            const brightness =
              absEff < 0.25 ? 1.02 : Math.max(0.78, 0.95 - absEff * 0.055);

            const preferredVw = desktopSpread / 10.5;
            const clampMin = Math.min(mobileSpread, desktopSpread);
            const clampMax = Math.max(mobileSpread, desktopSpread);

            return (
              <div
                key={product.id}
                role="button"
                tabIndex={-1}
                aria-label={`${product.brandName} ${product.name} in ${product.colorName}`}
                onClick={() => {
                  if (draggedRef.current) return;
                  if (isCenter) {
                    navigate('product', { productId: product.id });
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                className="rail-garment-slot absolute top-[14px] sm:top-[18px] origin-top"
                style={{
                  transform: `perspective(1250px) translate3d(clamp(${clampMin}px, ${preferredVw.toFixed(2)}vw, ${clampMax}px), ${absEff > 0.3 ? 10 + absEff * 2 : 0}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  filter: `brightness(${brightness})`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 420ms ease',
                }}
              >
                <div className="relative w-[180px] min-[390px]:w-[192px] sm:w-[clamp(178px,29vh,242px)] aspect-[580/760] flex items-start justify-center group cursor-pointer">
                  <img
                    src={product.image}
                    alt={`${product.name} — ${product.colorName}`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full pointer-events-none select-none ${
                      product.image.startsWith('data:image/jpeg') ||
                      product.image.endsWith('.jpg') ||
                      product.image.endsWith('.jpeg')
                        ? 'object-cover object-top rounded-xl shadow-[0_16px_26px_rgba(32,26,20,0.2)]'
                        : `object-contain ${
                            isCenter
                              ? 'drop-shadow-[0_22px_28px_rgba(32,26,20,0.22)]'
                              : 'drop-shadow-[0_10px_14px_rgba(32,26,20,0.18)] group-hover:brightness-105'
                          }`
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Garment Label + Arrow Navigation + VIEW PIECE CTA */}
      <div className="relative z-20 max-w-xl mx-auto px-4 sm:px-6 mt-1.5 sm:mt-2 text-center">
        <p className="text-[11px] sm:text-[11.5px] font-medium tracking-[0.22em] uppercase text-ink/75">
          {selected.shortLabel}
        </p>

        <div className="mt-2.5 flex items-center justify-between sm:justify-center sm:gap-12 gap-3 px-2 sm:px-0">
          <button
            type="button"
            data-nav-btn="true"
            onClick={goPrev}
            aria-label="Previous garment"
            className="w-10 h-10 rounded-full border border-ink/55 flex items-center justify-center text-ink hover:bg-ink hover:text-ivory transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            data-nav-btn="true"
            onClick={() => navigate('product', { productId: selected.id })}
            className="h-[44px] sm:h-[46px] px-7 sm:px-9 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase inline-flex items-center justify-center gap-3 hover:bg-navy active:scale-[0.98] transition-all shadow-[0_8px_22px_rgba(20,25,31,0.18)] whitespace-nowrap shrink-0"
          >
            VIEW PIECE
            <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            data-nav-btn="true"
            onClick={goNext}
            aria-label="Next garment"
            className="w-10 h-10 rounded-full border border-ink/55 flex items-center justify-center text-ink hover:bg-ink hover:text-ivory transition-colors shrink-0"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.6} />
          </button>
        </div>

        <p className="mt-3 text-[10.5px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-ink/65">
          {selected.specLine}
        </p>

        {/* Counter & Progress Track */}
        <div className="mt-2.5 flex items-center justify-center gap-4 max-w-[300px] sm:max-w-[360px] mx-auto">
          <span className="text-[12px] font-bold tracking-[0.1em] text-ink tabular-nums shrink-0">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <div className="flex-1 h-[2.5px] bg-ink/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-ink rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
