import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const SIZE_CHART = [
  { size: 'S', chest: '42"', length: '27.5"', shoulder: '20.5"' },
  { size: 'M', chest: '44"', length: '28.5"', shoulder: '21.5"' },
  { size: 'L', chest: '46"', length: '29.5"', shoulder: '22.5"' },
  { size: 'XL', chest: '48"', length: '30.5"', shoulder: '23.5"' },
  { size: 'XXL', chest: '50"', length: '31.0"', shoulder: '24.5"' },
];

export const SizeGuideTable: React.FC = () => (
  <div className="overflow-x-auto">
    <table className="w-full text-left border-collapse text-[13.5px] tabular-nums">
      <thead>
        <tr className="border-y border-ink/20 text-[11px] uppercase tracking-[0.16em] text-taupe">
          <th className="py-3 pr-4">Size</th>
          <th className="py-3 pr-4">Chest (Garment)</th>
          <th className="py-3 pr-4">Length</th>
          <th className="py-3">Dropped Shoulder</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border-warm/70">
        {SIZE_CHART.map((row) => (
          <tr key={row.size}>
            <td className="py-3.5 pr-4 font-bold text-ink">{row.size}</td>
            <td className="py-3.5 pr-4 text-ink/85">{row.chest}</td>
            <td className="py-3.5 pr-4 text-ink/85">{row.length}</td>
            <td className="py-3.5 text-ink/85">{row.shoulder}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="mt-4 text-[12.5px] text-taupe leading-relaxed">
      Drop 01 tees are cut with an intentionally relaxed, boxy drape. Choose your regular size for an oversized silhouette, or size down one for a closer shoulder line.
    </p>
  </div>
);

export const SizeGuideModal: React.FC = () => {
  const { sizeGuideModalOpen, setSizeGuideModalOpen } = useStore();
  if (!sizeGuideModalOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-ink/45" onClick={() => setSizeGuideModalOpen(false)} />
      <div className="relative w-full max-w-xl bg-ivory rounded-2xl border border-border-warm p-6 sm:p-8 z-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif text-[28px] text-ink">Size Guide</h2>
          <button
            type="button"
            onClick={() => setSizeGuideModalOpen(false)}
            aria-label="Close size guide"
            className="w-9 h-9 flex items-center justify-center text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <SizeGuideTable />
      </div>
    </div>
  );
};

export const SizeGuideView: React.FC = () => (
  <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
    <div className="border-b border-border-warm pb-6">
      <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
        FIT &amp; MEASUREMENTS
      </p>
      <h1 className="mt-1 font-serif text-[36px] sm:text-[46px] text-ink leading-none">
        Size Guide
      </h1>
    </div>
    <div className="bg-ivory border border-border-warm rounded-2xl p-6 sm:p-8">
      <h2 className="font-serif text-[24px] text-ink mb-4">
        Drop 01 — Oversized 240 GSM Tees
      </h2>
      <SizeGuideTable />
    </div>
  </main>
);

export const LookbookView: React.FC = () => {
  const { navigate } = useStore();
  const frames = [
    {
      src: '/assets/editorial/ax-capsule-9.jpg',
      title: 'A|X 9-Colour Capsule',
      sub: 'ARMANI EXCHANGE · SHIRTS',
      id: 'p-ax-forest',
    },
    {
      src: '/assets/editorial/aston-polo-studio.jpg',
      title: 'Gold-Trim Heritage Polo',
      sub: 'ASTON MARTIN · POLOS',
      id: 'p-aston-polo',
    },
    {
      src: '/assets/editorial/boss-charcoal-polo.jpg',
      title: 'Contrast-Collar Piqué',
      sub: 'BOSS · POLOS',
      id: 'p-boss-charcoal-polo',
    },
    {
      src: '/assets/editorial/ps-espresso-polo.jpg',
      title: 'Zebra Signature Polo',
      sub: 'PAUL SMITH · POLOS',
      id: 'p-ps-espresso-polo',
    },
    {
      src: '/assets/editorial/55dsl-emerald-polo.jpg',
      title: 'Sport Jacquard Emerald',
      sub: 'DIESEL 55DSL · POLOS',
      id: 'p-55dsl-emerald-polo',
    },
    {
      src: '/assets/editorial/superdry-white-oxford.jpg',
      title: 'Optic White Oxford',
      sub: 'SUPERDRY · OXFORDS',
      id: 'p-superdry-white',
    },
  ];
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-border-warm pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
            SEASON 01 · EDITORIAL
          </p>
          <h1 className="mt-1 font-serif text-[36px] sm:text-[48px] text-ink leading-none">
            Lookbook
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
          className="inline-flex items-center gap-2 text-[11.5px] font-semibold tracking-[0.16em] uppercase text-ink hover:text-bronze"
        >
          Shop Collection <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {frames.map((frame) => (
          <button
            key={frame.id}
            type="button"
            onClick={() => navigate('product', { productId: frame.id })}
            className="group text-left space-y-3"
          >
            <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-tile border border-border-warm/60">
              <img
                src={frame.src}
                alt={frame.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div>
              <p className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-taupe">
                {frame.sub}
              </p>
              <p className="font-serif text-[24px] text-ink mt-0.5 group-hover:text-bronze transition-colors">
                {frame.title}
              </p>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
};

export const StoryView: React.FC = () => {
  const { navigate } = useStore();
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="border-b border-border-warm pb-6">
        <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
          ABOUT SELECTIVE ONE
        </p>
        <h1 className="mt-1 font-serif text-[38px] sm:text-[50px] text-ink leading-[1.04]">
          Curated luxury, stripped of excess.
        </h1>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-center">
        <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-tile border border-border-warm/60">
          <img
            src="/assets/editorial/ax-capsule-9.jpg"
            alt="SELECTIVE ONE curated Armani Exchange shirting study"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-4 text-[14.5px] leading-[1.75] text-ink/85">
          <p>
            Founded in Bengaluru, SELECTIVE ONE operates like a private showroom rail rather than an endless warehouse. Every silhouette is selected for fabric density, collar architecture, and quiet longevity.
          </p>
          <p>
            Our rail brings together authenticated shirting and heritage piqué polos from Lacoste, Armani Exchange, Fred Perry, Superdry, Aston Martin, BOSS, Paul Smith, Diesel 55DSL, Scotch &amp; Soda, Brooks Brothers, and Calvin Klein alongside our house essentials.
          </p>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="mt-2 h-11 px-7 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.18em] uppercase"
          >
            Back to the Rail
          </button>
        </div>
      </div>
    </main>
  );
};
