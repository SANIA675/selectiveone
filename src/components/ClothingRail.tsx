import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';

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
  const [dims, setDims] = useState<{ w: number; vh: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const el = stageRef.current;
    const updateDims = () => {
      const nextW = el?.clientWidth || window.innerWidth || 1280;
      const nextVh = window.innerHeight || 800;
      setDims((prev) =>
        Math.abs(prev.w - nextW) > 1 || Math.abs(prev.vh - nextVh) > 1
          ? { w: nextW, vh: nextVh }
          : prev
      );
    };
    updateDims();

    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateDims);
      ro.observe(el);
    }
    window.addEventListener('resize', updateDims);
    window.addEventListener('orientationchange', updateDims);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateDims);
      window.removeEventListener('orientationchange', updateDims);
    };
  }, [count, railSettings.enabled]);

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
    const threshold = 44;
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

  // Auto-computed garment & stage sizing proportional to container width and viewport height
  const isCompact = dims.w < 640;
  const itemW = Math.round(
    isCompact
      ? Math.max(148, Math.min(dims.w * 0.48, dims.vh * 0.30, 212))
      : Math.max(176, Math.min(dims.w * 0.22, dims.vh * 0.31, 248))
  );
  const itemH = Math.round(itemW * (760 / 580));
  const hangerTop = isCompact ? 12 : 16;
  const barTop = hangerTop + Math.round(itemH * 0.032);
  const stageH = itemH + hangerTop + (isCompact ? 26 : 30);

  // Smoothly proportional 3D horizontal spacing for side garments
  const firstSpread = isCompact
    ? Math.max(82, Math.min(dims.w * 0.245, itemW * 0.56))
    : Math.max(132, Math.min(dims.w * 0.165, itemW * 0.86));
  const extraSpread = isCompact
    ? Math.max(36, Math.min(dims.w * 0.115, itemW * 0.26))
    : Math.max(58, Math.min(dims.w * 0.08, itemW * 0.42));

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
      className="relative isolate w-full showroom-wall overflow-hidden select-none focus:outline-none pt-4 sm:pt-6 pb-5 sm:pb-7 border-b border-border-warm/50"
    >
      {/* Top kicker + ON THE RAIL heading */}
      <div className="relative z-20 text-center px-3">
        <p className="text-[9.5px] min-[390px]:text-[10.5px] sm:text-[11.5px] font-semibold tracking-[0.22em] sm:tracking-[0.28em] uppercase text-ink/80">
          {railSettings.kicker}
        </p>
        <h1 className="mt-0.5 font-sans font-extrabold text-[clamp(1.75rem,5.5vw,3.2rem)] tracking-[0.04em] leading-[0.98] text-ink uppercase">
          {railSettings.heading}
        </h1>
      </div>

      {/* Ceiling Downlight Puck + Soft Atmospheric Spotlight Beam (behind garments) */}
      <div className="relative w-full h-[22px] sm:h-[32px] z-0 pointer-events-none flex justify-center">
        <div className="relative flex flex-col items-center">
          <div className="w-[3px] h-[6px] bg-ink/80" />
          <div className="w-[34px] sm:w-[44px] h-[13px] sm:h-[14px] rounded-full bg-gradient-to-b from-[#1A1B1D] to-[#2B2D30] shadow-md flex items-end justify-center overflow-hidden border border-ink/50 z-10">
            <div className="w-[24px] sm:w-[32px] h-[5px] sm:h-[6px] rounded-full bg-[#FFFDF6] shadow-[0_2px_14px_rgba(255,250,235,0.95)]" />
          </div>
          <div
            className="spotlight-cone absolute top-[8px] left-1/2 -translate-x-1/2 opacity-95"
            style={{ width: `${Math.round(itemW * 2.2)}px`, height: `${Math.round(stageH * 1.15)}px` }}
          />
        </div>
      </div>

      {/* 3D Clothing Rail Stage (auto-sized from viewport width & height) */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ height: `${stageH}px` }}
        className="relative z-10 w-full mt-0 cursor-grab active:cursor-grabbing touch-pan-y"
      >
        {/* Brushed Stainless Metallic Hanger Rail Bar (edge-to-edge) */}
        <div
          className="metallic-rail absolute left-0 right-0 h-[5.5px] sm:h-[6.5px] z-10 pointer-events-none"
          style={{ top: `${barTop}px` }}
          aria-hidden="true"
        />

        {/* Suspended Garments positioned in true 3D perspective */}
        <div className="relative z-20 w-full h-full flex items-start justify-center">
          {railProducts.map((product, idx) => {
            const rawOffset = getCyclicOffset(idx);
            const eff = rawOffset + dragShift;
            const absEff = Math.abs(eff);

            if (absEff > 3.6) return null;

            const isCenter = Math.abs(rawOffset) === 0 && !isDragging;

            const sign = eff < 0 ? -1 : eff > 0 ? 1 : 0;
            const spreadX =
              absEff <= 1
                ? eff * firstSpread
                : sign * (firstSpread + (Math.min(absEff, 3.5) - 1) * extraSpread);

            const scale =
              absEff < 0.01
                ? 1.0
                : Math.max(0.75, 0.94 - Math.min(absEff, 3) * 0.065);
            const rotateY =
              absEff < 0.05
                ? 0
                : -sign * Math.min(64, 46 + (absEff - 0.5) * 9);
            const translateZ = -Math.min(180, absEff * 48);
            const opacity = absEff > 3.1 ? Math.max(0, 1 - (absEff - 3.1) * 2) : 1;
            const zIndex = Math.round(50 - absEff * 10);
            const brightness =
              absEff < 0.25 ? 1.02 : Math.max(0.78, 0.95 - absEff * 0.055);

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
                className="rail-garment-slot absolute origin-top"
                style={{
                  top: `${hangerTop}px`,
                  transform: `perspective(1250px) translate3d(${spreadX.toFixed(1)}px, ${absEff > 0.3 ? (8 + absEff * 2).toFixed(1) : 0}px, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                  WebkitTransform: `perspective(1250px) translate3d(${spreadX.toFixed(1)}px, ${absEff > 0.3 ? (8 + absEff * 2).toFixed(1) : 0}px, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                  opacity,
                  zIndex,
                  filter: `brightness(${brightness})`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 420ms ease',
                }}
              >
                <div
                  style={{ width: `${itemW}px`, height: `${itemH}px` }}
                  className="relative flex items-start justify-center group cursor-pointer"
                >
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
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2 tabular-nums">
          <span className="text-[14px] sm:text-[15px] font-extrabold text-ink">
            {formatINR(selected.price)}
          </span>
          {selected.originalPrice && selected.originalPrice > selected.price && (
            <>
              <span className="price-strike text-[12px] sm:text-[12.5px] font-medium text-ink/55">
                {formatINR(selected.originalPrice)}
              </span>
              <span className="discount-sticker inline-flex items-center px-2 py-0.5 rounded bg-[#991B1B] text-ivory text-[9.5px] font-extrabold tracking-[0.1em] uppercase">
                {Math.round(((selected.originalPrice - selected.price) / selected.originalPrice) * 100)}% OFF
              </span>
            </>
          )}
        </div>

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
