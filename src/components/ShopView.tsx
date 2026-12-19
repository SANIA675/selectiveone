import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SIZES } from '../data/seed';
import { CategorySlug, SizeCode } from '../types/store';
import { ProductCard } from './ProductCard';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'name';

export const ShopView: React.FC = () => {
  const {
    products,
    brands,
    categories,
    activeCategory,
    setActiveCategory,
    activeBrandId,
    setActiveBrandId,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const categoryOptions: { value: CategorySlug | 'all'; label: string }[] = useMemo(
    () => [
      { value: 'all', label: 'All Pieces' },
      ...[...categories]
        .filter((c) => c.active)
        .sort((a, b) => a.order - b.order)
        .map((c) => ({
          value: c.slug,
          label: c.name.charAt(0) + c.name.slice(1).toLowerCase(),
        })),
    ],
    [categories]
  );

  const [selectedSize, setSelectedSize] = useState<SizeCode | 'all'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(12000);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => activeCategory === 'all' || p.category === activeCategory)
      .filter((p) => activeBrandId === 'all' || p.brandId === activeBrandId)
      .filter((p) => p.price <= maxPrice)
      .filter((p) => {
        if (!inStockOnly) return true;
        return p.variants.some((v) => v.stock > 0);
      })
      .filter((p) => {
        if (selectedSize === 'all') return true;
        return p.variants.some((v) => v.size === selectedSize && v.stock > 0);
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.colorName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return Number(b.newArrival) - Number(a.newArrival);
      });
  }, [products, activeCategory, activeBrandId, maxPrice, inStockOnly, selectedSize, searchQuery, sortBy]);

  const clearAll = () => {
    setActiveCategory('all');
    setActiveBrandId('all');
    setSelectedSize('all');
    setInStockOnly(false);
    setMaxPrice(12000);
    setSearchQuery('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border-warm">
        <div>
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
            CURATED ARCHIVE
          </p>
          <h1 className="mt-1 font-serif text-[34px] sm:text-[44px] leading-none text-ink">
            {activeCategory === 'all'
              ? 'All Pieces'
              : categoryOptions.find((c) => c.value === activeCategory)?.label || activeCategory}
          </h1>
          <p className="mt-2 text-[13px] text-taupe tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'garment' : 'garments'}
            {searchQuery ? ` for “${searchQuery}”` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="h-10 px-4 rounded-full border border-ink/30 text-[11px] font-semibold tracking-[0.14em] uppercase text-ink flex items-center gap-2 hover:border-ink"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-10 px-4 rounded-full bg-ivory border border-border-warm text-[12px] font-medium text-ink focus:outline-none focus:border-ink"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-2 py-4 overflow-x-auto no-scrollbar">
        {categoryOptions.map((cat) => (
          <button
            key={cat.value}
            type="button"
            onClick={() => setActiveCategory(cat.value)}
            className={`h-9 px-4 rounded-full text-[11px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors ${
              activeCategory === cat.value
                ? 'bg-cta text-ivory'
                : 'bg-tile/70 text-ink hover:bg-ivory'
            }`}
          >
            {cat.label}
          </button>
        ))}
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="h-9 px-3 rounded-full border border-bronze text-[11px] font-semibold text-bronze flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            Clear “{searchQuery}”
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Expandable Filter Panel */}
      {filtersOpen && (
        <div className="bg-ivory border border-border-warm rounded-2xl p-5 sm:p-6 mb-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-taupe mb-2.5">
              Label
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveBrandId('all')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium ${
                  activeBrandId === 'all' ? 'bg-cta text-ivory' : 'bg-beige text-ink'
                }`}
              >
                All
              </button>
              {brands.filter((b) => b.active).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveBrandId(b.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium ${
                    activeBrandId === b.id ? 'bg-cta text-ivory' : 'bg-beige text-ink'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-taupe mb-2.5">
              Available Size
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSize('all')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium ${
                  selectedSize === 'all' ? 'bg-cta text-ivory' : 'bg-beige text-ink'
                }`}
              >
                Any
              </button>
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium ${
                    selectedSize === sz ? 'bg-cta text-ivory' : 'bg-beige text-ink'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-taupe mb-2.5">
              Max Price · ₹{maxPrice.toLocaleString('en-IN')}
            </label>
            <input
              type="range"
              min={1500}
              max={12000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#14191F]"
            />
          </div>

          <div className="flex flex-col justify-between gap-3">
            <label className="flex items-center gap-2.5 text-[13px] font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#14191F]"
              />
              In stock only
            </label>
            <button
              type="button"
              onClick={clearAll}
              className="self-start text-[11px] font-semibold tracking-[0.14em] uppercase text-bronze hover:underline"
            >
              Reset all filters
            </button>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center bg-ivory rounded-2xl border border-border-warm">
          <p className="font-serif text-[26px] text-ink">No matching garments</p>
          <p className="text-[13.5px] text-taupe mt-2">
            Try clearing your active filters or searching another label.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-6 h-10 px-6 rounded-full bg-cta text-ivory text-[11px] font-semibold tracking-[0.16em] uppercase"
          >
            View All Pieces
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 mt-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
};
