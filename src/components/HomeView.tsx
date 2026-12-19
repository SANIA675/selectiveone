import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CategorySlug } from '../types/store';
import { ClothingRail } from './ClothingRail';
import { CategoryGarmentIcon } from './Icons';
import { ProductCard } from './ProductCard';

const ESSENTIALS_CARDS = [
  {
    id: 'ess-ax-capsule',
    image: '/assets/editorial/ax-capsule-9.jpg',
    label: 'A|X 9-Colour Edit',
    sub: 'Armani Exchange',
    alt: 'Armani Exchange nine-colour tailored shirt capsule flatlay',
    category: 'shirts' as CategorySlug,
    brandId: 'b-ax',
  },
  {
    id: 'ess-polos',
    image: '/assets/editorial/aston-polo-studio.jpg',
    label: 'Heritage Piqué Polos',
    sub: 'BOSS · Paul Smith · AM',
    alt: 'Aston Martin jet black and gold-trim heritage piqué polo',
    category: 'polos' as CategorySlug,
    brandId: 'all',
  },
  {
    id: 'ess-oxfords',
    image: '/assets/editorial/fredperry-sage-studio.jpg',
    label: 'Oxford & Stripe Edit',
    sub: 'Fred Perry · Lacoste · CK',
    alt: 'Fred Perry sage and ivory vertical striped button-down Oxford shirt',
    category: 'shirts' as CategorySlug,
    brandId: 'all',
  },
];

export const HomeView: React.FC = () => {
  const { brands, categories, products, navigate } = useStore();

  const featuredProducts = products
    .filter((p) => p.active && p.featured)
    .slice(0, 9);

  const activeBrands = brands.filter((b) => b.active);
  const activeCategories = [...categories]
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order);

  return (
    <main className="w-full bg-beige">
      {/* 1. Signature Interactive 3D Clothing Rail */}
      <ClothingRail />

      {/* 2. Category Tile Row (dynamic, managed in Admin) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-3">
        <div
          className={`grid gap-2 sm:gap-4 lg:gap-5 ${
            activeCategories.length === 1
              ? 'grid-cols-1 max-w-xs mx-auto'
              : activeCategories.length === 2
              ? 'grid-cols-2 max-w-md mx-auto'
              : activeCategories.length === 3
              ? 'grid-cols-3'
              : activeCategories.length === 4
              ? 'grid-cols-4'
              : activeCategories.length === 5
              ? 'grid-cols-5'
              : 'grid-cols-3 sm:grid-cols-6'
          }`}
        >
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate('shop', { category: cat.slug, brandId: 'all', query: '' })}
              className="group bg-tile/90 hover:bg-ivory border border-border-warm/50 rounded-xl sm:rounded-2xl py-3.5 sm:py-5 lg:py-6 px-1 sm:px-3 flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 transition-all active:scale-[0.98] min-w-0"
            >
              <CategoryGarmentIcon
                slug={cat.iconKey}
                className="w-6 h-6 sm:w-8 sm:h-8 text-ink/90 group-hover:text-bronze transition-colors shrink-0"
              />
              <span className="text-[7.5px] min-[390px]:text-[8.5px] sm:text-[10.5px] lg:text-[11px] font-bold tracking-[0.02em] min-[390px]:tracking-[0.06em] sm:tracking-[0.14em] uppercase text-ink whitespace-nowrap truncate max-w-full">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Collection — ESSENTIALS (exact editorial match) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-12 sm:pb-16">
        <div className="flex items-end justify-between mb-4 sm:mb-6">
          <div>
            <p className="text-[10.5px] sm:text-[11.5px] font-semibold tracking-[0.26em] uppercase text-ink/70">
              FEATURED COLLECTION
            </p>
            <h2 className="mt-1 font-serif font-normal text-[32px] sm:text-[42px] lg:text-[48px] tracking-[0.06em] leading-none text-ink uppercase">
              ESSENTIALS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', brandId: 'all', query: '' })}
            aria-label="Explore Essentials collection"
            className="w-11 h-11 flex items-center justify-end text-ink hover:text-bronze transition-colors"
          >
            <ArrowRight className="w-7 h-7" strokeWidth={1.15} />
          </button>
        </div>

        {/* 3 Rounded Macro Editorial Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-5 lg:gap-6">
          {ESSENTIALS_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => navigate('shop', { category: card.category, brandId: card.brandId, query: '' })}
              className="group relative aspect-[4/3] sm:aspect-[5/4] w-full overflow-hidden rounded-xl sm:rounded-2xl bg-tile text-left focus-visible:outline-2 focus-visible:outline-ink"
            >
              <img
                src={card.image}
                alt={card.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="hidden sm:flex absolute inset-x-0 bottom-0 p-4 lg:p-5 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent flex-col justify-end">
                <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-ivory/80">
                  {card.sub}
                </span>
                <span className="mt-0.5 font-serif text-[20px] lg:text-[24px] text-ivory leading-tight">
                  {card.label}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Curated Houses (Shop by Brand) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-border-warm/80">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
              CURATED HOUSES
            </p>
            <h2 className="mt-1 font-serif text-[28px] sm:text-[36px] tracking-[0.04em] text-ink">
              Shop by Label
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
            className="text-[11px] font-semibold tracking-[0.16em] uppercase text-ink hover:text-bronze underline underline-offset-4"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {activeBrands.map((brand) => {
            const count = products.filter((p) => p.active && p.brandId === brand.id).length;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => navigate('shop', { brandId: brand.id, category: 'all' })}
                className="group bg-ivory hover:bg-white/75 border border-border-warm/70 rounded-xl p-4 sm:p-6 text-left transition-colors flex flex-col justify-between min-h-[126px] sm:min-h-[132px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`font-serif leading-none text-ink tracking-[0.04em] ${
                      brand.monogram.length >= 4
                        ? 'text-[20px] sm:text-[24px]'
                        : 'text-[26px] sm:text-[32px]'
                    }`}
                  >
                    {brand.monogram}
                  </span>
                  <span className="text-[11px] font-medium text-taupe tabular-nums">
                    {count} {count === 1 ? 'piece' : 'pieces'}
                  </span>
                </div>
                <div className="mt-5">
                  <p className="text-[13px] font-bold tracking-[0.06em] uppercase text-ink group-hover:text-bronze transition-colors">
                    {brand.name}
                  </p>
                  <p className="text-[11.5px] text-taupe mt-0.5">{brand.origin}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Featured Pieces Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-border-warm/80">
        <div className="flex items-end justify-between mb-6 sm:mb-8">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
              SELECTED FOR YOU
            </p>
            <h2 className="mt-1 font-serif text-[28px] sm:text-[36px] tracking-[0.04em] text-ink">
              Featured Pieces
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
            className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase text-ink hover:text-bronze"
          >
            All Pieces
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-10">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. Editorial Brand Story Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-border-warm/80">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="overflow-hidden rounded-2xl aspect-[4/3] bg-tile">
            <img
              src="/assets/editorial/ax-capsule-9.jpg"
              alt="Armani Exchange curated nine-colour shirt capsule"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="max-w-lg">
            <p className="text-[10.5px] font-semibold tracking-[0.26em] uppercase text-taupe">
              THE HOUSE PHILOSOPHY
            </p>
            <h2 className="mt-2 font-serif text-[32px] sm:text-[42px] leading-[1.08] text-ink">
              Fewer pieces, chosen with conviction.
            </h2>
            <p className="mt-4 text-[14.5px] leading-[1.7] text-ink/80">
              SELECTIVE ONE brings together authentic curated shirting and heritage piqué polos from Lacoste, Armani Exchange, Fred Perry, Superdry, Aston Martin, BOSS, Paul Smith, Diesel 55DSL, Scotch &amp; Soda, Brooks Brothers, and Calvin Klein alongside our house essentials. Every piece is inspected, steamed, and hung to order.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('story')}
                className="h-11 px-7 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.18em] uppercase hover:bg-navy transition-colors"
              >
                Read Our Story
              </button>
              <button
                type="button"
                onClick={() => navigate('lookbook')}
                className="text-[11.5px] font-semibold tracking-[0.16em] uppercase text-ink hover:text-bronze underline underline-offset-4"
              >
                View Lookbook
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
