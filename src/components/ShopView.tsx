import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  getSizesForCategory,
  isBottomsCategory,
  matchesFabricFilter,
  SIZES,
  WAIST_SIZES,
} from '../data/seed';
import { CategorySlug, Product, ShopSortOption, SizeCode } from '../types/store';
import { ProductCard } from './ProductCard';

interface PriceBucket {
  id: string;
  label: string;
  min: number;
  max: number;
}

const PRICE_BUCKETS: PriceBucket[] = [
  { id: 'under-1500', label: 'Under ₹1,500', min: 0, max: 1499 },
  { id: '1500-2500', label: '₹1,500 – ₹2,500', min: 1500, max: 2500 },
  { id: '2500-3500', label: '₹2,500 – ₹3,500', min: 2501, max: 3500 },
  { id: '3500-4500', label: '₹3,500 – ₹4,500', min: 3501, max: 4500 },
  { id: '4500-up', label: '₹4,500 & Up', min: 4501, max: Infinity },
];

const SORT_OPTIONS: { id: ShopSortOption; label: string }[] = [
  { id: 'default', label: 'DEFAULT' },
  { id: 'new-arrivals', label: 'NEW ARRIVALS' },
  { id: 'best-sellers', label: 'BEST SELLERS' },
  { id: 'price-asc', label: 'PRICE: LOW TO HIGH' },
  { id: 'price-desc', label: 'PRICE: HIGH TO LOW' },
];

type AccordionKey = 'price' | 'category' | 'fabric' | 'brand' | 'color' | 'size';

export const ShopView: React.FC = () => {
  const {
    products,
    brands,
    categories,
    activeCategory,
    setActiveCategory,
    activeBrandId,
    setActiveBrandId,
    shopSort,
    setShopSort,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const sortedCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.active)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const categoryOptions: { value: CategorySlug | 'all'; label: string }[] = useMemo(
    () => [
      { value: 'all', label: 'All Pieces' },
      ...sortedCategories.map((c) => ({
        value: c.slug,
        label: c.name.charAt(0) + c.name.slice(1).toLowerCase(),
      })),
    ],
    [sortedCategories]
  );

  const [selectedSize, setSelectedSize] = useState<SizeCode | 'all'>('all');
  const [selectedFabric, setSelectedFabric] = useState<string | 'all'>('all');
  const [selectedColor, setSelectedColor] = useState<string | 'all'>('all');
  const [selectedPriceIds, setSelectedPriceIds] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<AccordionKey, boolean>>({
    price: true,
    category: false,
    fabric: true,
    brand: false,
    color: false,
    size: false,
  });

  // Lock body scroll while Filter & Sort drawer is open
  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [filtersOpen]);

  // Reset incompatible size/fabric when switching category
  useEffect(() => {
    if (activeCategory === 'all') return;
    const allowedSizes = getSizesForCategory(activeCategory);
    if (selectedSize !== 'all' && !allowedSizes.includes(selectedSize)) {
      setSelectedSize('all');
    }
    const cat = sortedCategories.find((c) => c.slug === activeCategory);
    if (
      selectedFabric !== 'all' &&
      cat?.filters &&
      cat.filters.length > 0 &&
      !cat.filters.includes(selectedFabric)
    ) {
      setSelectedFabric('all');
    }
  }, [activeCategory, selectedSize, selectedFabric, sortedCategories]);

  // Dynamic fabric/style filters for the active category (or combined across all categories)
  const availableFabrics = useMemo(() => {
    if (activeCategory !== 'all') {
      const cat = sortedCategories.find((c) => c.slug === activeCategory);
      return cat?.filters ?? [];
    }
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of sortedCategories) {
      for (const f of cat.filters ?? []) {
        const key = f.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(f);
        }
      }
    }
    return list;
  }, [activeCategory, sortedCategories]);

  // Unique colour swatches from active products
  const colorOptions = useMemo(() => {
    const map = new Map<string, { name: string; hex: string; count: number }>();
    products
      .filter((p) => p.active && (activeCategory === 'all' || p.category === activeCategory))
      .forEach((p) => {
        const name = p.colorName.split('/')[0].trim();
        const key = name.toLowerCase();
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { name, hex: p.colorHex, count: 1 });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [products, activeCategory]);

  const activeProductsBase = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => activeCategory === 'all' || p.category === activeCategory)
      .filter((p) => activeBrandId === 'all' || p.brandId === activeBrandId)
      .filter((p) => !inStockOnly || p.variants.some((v) => v.stock > 0))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.colorName.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          (p.fabricTag || '').toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      });
  }, [products, activeCategory, activeBrandId, inStockOnly, searchQuery]);

  const matchesPriceBuckets = (p: Product, ids: string[]) => {
    if (ids.length === 0) return true;
    return ids.some((id) => {
      const bucket = PRICE_BUCKETS.find((b) => b.id === id);
      if (!bucket) return true;
      return p.price >= bucket.min && p.price <= bucket.max;
    });
  };

  const filtered = useMemo(() => {
    return activeProductsBase
      .filter((p) => matchesPriceBuckets(p, selectedPriceIds))
      .filter((p) => selectedFabric === 'all' || matchesFabricFilter(p, selectedFabric))
      .filter(
        (p) =>
          selectedColor === 'all' ||
          p.colorName.toLowerCase().includes(selectedColor.toLowerCase())
      )
      .filter((p) => {
        if (selectedSize === 'all') return true;
        return p.variants.some((v) => v.size === selectedSize && v.stock > 0);
      })
      .sort((a, b) => {
        if (shopSort === 'price-asc') return a.price - b.price;
        if (shopSort === 'price-desc') return b.price - a.price;
        if (shopSort === 'new-arrivals') {
          return Number(Boolean(b.newArrival)) - Number(Boolean(a.newArrival));
        }
        if (shopSort === 'best-sellers') {
          const bScore = Number(Boolean(b.bestSeller ?? b.featured));
          const aScore = Number(Boolean(a.bestSeller ?? a.featured));
          return bScore - aScore;
        }
        return a.railOrder - b.railOrder;
      });
  }, [
    activeProductsBase,
    selectedPriceIds,
    selectedFabric,
    selectedColor,
    selectedSize,
    shopSort,
  ]);

  const togglePriceBucket = (id: string) => {
    setSelectedPriceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSection = (key: AccordionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const clearAll = () => {
    setActiveCategory('all');
    setActiveBrandId('all');
    setSelectedSize('all');
    setSelectedFabric('all');
    setSelectedColor('all');
    setSelectedPriceIds([]);
    setInStockOnly(false);
    setShopSort('default');
    setSearchQuery('');
  };

  const activeFilterCount =
    (activeCategory !== 'all' ? 1 : 0) +
    (activeBrandId !== 'all' ? 1 : 0) +
    (selectedSize !== 'all' ? 1 : 0) +
    (selectedFabric !== 'all' ? 1 : 0) +
    (selectedColor !== 'all' ? 1 : 0) +
    selectedPriceIds.length +
    (inStockOnly ? 1 : 0) +
    (shopSort !== 'default' ? 1 : 0);

  const activeBrandLabel =
    activeBrandId !== 'all'
      ? brands.find((b) => b.id === activeBrandId)?.name
      : undefined;

  const isBottomsView =
    activeCategory !== 'all' && isBottomsCategory(activeCategory);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border-warm">
        <div>
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
            {shopSort === 'new-arrivals'
              ? 'FRESH DROP'
              : shopSort === 'best-sellers'
              ? 'MOST WANTED'
              : activeBrandLabel
              ? `CURATED LABEL · ${activeBrandLabel}`
              : 'CURATED ARCHIVE'}
          </p>
          <h1 className="mt-1 font-serif text-[32px] sm:text-[44px] leading-none text-ink">
            {activeCategory === 'all'
              ? shopSort === 'new-arrivals'
                ? 'New Arrivals'
                : shopSort === 'best-sellers'
                ? 'Best Sellers'
                : activeBrandLabel || 'All Pieces'
              : categoryOptions.find((c) => c.value === activeCategory)?.label || activeCategory}
          </h1>
          <p className="mt-2 text-[13px] text-taupe tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'garment' : 'garments'}
            {selectedFabric !== 'all' ? ` · ${selectedFabric}` : ''}
            {selectedSize !== 'all' ? ` · Size ${selectedSize}` : ''}
            {searchQuery ? ` for “${searchQuery}”` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="h-10 px-4 sm:px-5 rounded-full bg-ivory border border-ink/35 hover:border-ink text-[11px] font-semibold tracking-[0.14em] uppercase text-ink flex items-center gap-2 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter &amp; Sort</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-cta text-ivory text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="h-10 px-3.5 rounded-full border border-border-warm text-[10.5px] font-semibold uppercase tracking-[0.12em] text-bronze hover:border-bronze"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Scrolling Row 1: Category Pills */}
      <div className="flex items-center gap-2 pt-4 pb-2 overflow-x-auto no-scrollbar">
        {categoryOptions.map((cat) => (
          <button
            key={cat.value}
            type="button"
            onClick={() => setActiveCategory(cat.value)}
            className={`h-9 px-4 rounded-full text-[11px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors ${
              activeCategory === cat.value
                ? 'bg-cta text-ivory'
                : 'bg-tile/75 text-ink hover:bg-ivory'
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

      {/* Scrolling Row 2: Quick Fabric / Style & Collection Chips */}
      <div className="flex items-center gap-1.5 pb-4 overflow-x-auto no-scrollbar border-b border-border-warm/60 mb-4">
        <button
          type="button"
          onClick={() => setShopSort(shopSort === 'new-arrivals' ? 'default' : 'new-arrivals')}
          className={`h-8 px-3 rounded-md border text-[10.5px] font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors ${
            shopSort === 'new-arrivals'
              ? 'bg-navy border-navy text-ivory'
              : 'bg-ivory border-border-warm text-ink hover:border-ink/60'
          }`}
        >
          New Arrivals
        </button>
        <button
          type="button"
          onClick={() => setShopSort(shopSort === 'best-sellers' ? 'default' : 'best-sellers')}
          className={`h-8 px-3 rounded-md border text-[10.5px] font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors ${
            shopSort === 'best-sellers'
              ? 'bg-navy border-navy text-ivory'
              : 'bg-ivory border-border-warm text-ink hover:border-ink/60'
          }`}
        >
          Best Sellers
        </button>
        {availableFabrics.length > 0 && (
          <span className="h-4 w-px bg-border-warm mx-1 shrink-0" aria-hidden="true" />
        )}
        {availableFabrics.map((fabric) => {
          const active = selectedFabric === fabric;
          return (
            <button
              key={fabric}
              type="button"
              onClick={() => setSelectedFabric(active ? 'all' : fabric)}
              className={`h-8 px-3 rounded-md border text-[10.5px] font-semibold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-cta border-cta text-ivory'
                  : 'bg-transparent border-border-warm text-ink/85 hover:border-ink hover:bg-ivory'
              }`}
            >
              {fabric}
            </button>
          );
        })}
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center bg-ivory rounded-2xl border border-border-warm">
          <p className="font-serif text-[26px] text-ink">No matching garments</p>
          <p className="text-[13.5px] text-taupe mt-2">
            Try clearing your active filters or choosing another fabric or label.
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 mt-2">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Ralph Lauren Global-Style Full-Height Slide-Over Filter & Sort Drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-ink/45 transition-opacity"
            onClick={() => setFiltersOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Filter and Sort"
            className="relative w-full max-w-[420px] h-full bg-ivory border-l border-border-warm flex flex-col z-10 shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-border-warm flex items-center justify-between bg-ivory shrink-0">
              <h2 className="font-serif text-[28px] leading-none text-ink tracking-[0.01em]">
                Filter &amp; Sort
              </h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close Filter and Sort"
                className="w-9 h-9 flex items-center justify-center text-ink hover:text-bronze transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Scrollable Filter Sections */}
            <div className="flex-1 overflow-y-auto px-6 divide-y divide-border-warm">
              {/* SORT BY */}
              <section className="py-5">
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink mb-3">
                  Sort By
                </p>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {SORT_OPTIONS.map((opt) => {
                    const active = shopSort === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setShopSort(opt.id)}
                        className={`h-9 px-3.5 rounded-sm border text-[10.5px] font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-cta border-cta text-ivory'
                            : 'bg-ivory border-border-warm text-ink hover:border-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* PRICE */}
              <section className="py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('price')}
                  className="w-full py-1.5 flex items-center justify-between text-left"
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                    Price
                    {selectedPriceIds.length > 0 && (
                      <span className="ml-2 text-bronze">({selectedPriceIds.length})</span>
                    )}
                  </span>
                  {openSections.price ? (
                    <ChevronUp className="w-4 h-4 text-ink/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink/70" />
                  )}
                </button>
                {openSections.price && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    {PRICE_BUCKETS.map((bucket) => {
                      const count = activeProductsBase.filter(
                        (p) => p.price >= bucket.min && p.price <= bucket.max
                      ).length;
                      const active = selectedPriceIds.includes(bucket.id);
                      return (
                        <button
                          key={bucket.id}
                          type="button"
                          onClick={() => togglePriceBucket(bucket.id)}
                          className={`h-10 px-3.5 rounded-sm border text-[12px] font-medium tabular-nums transition-colors ${
                            active
                              ? 'bg-cta border-cta text-ivory'
                              : 'bg-ivory border-border-warm text-ink hover:border-ink'
                          }`}
                        >
                          {bucket.label}{' '}
                          <span className={active ? 'text-ivory/75' : 'text-taupe'}>
                            ({count})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* FABRIC / STYLE */}
              {availableFabrics.length > 0 && (
                <section className="py-4">
                  <button
                    type="button"
                    onClick={() => toggleSection('fabric')}
                    className="w-full py-1.5 flex items-center justify-between text-left"
                  >
                    <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                      Fabric &amp; Style
                      {selectedFabric !== 'all' && (
                        <span className="ml-2 text-bronze">· {selectedFabric}</span>
                      )}
                    </span>
                    {openSections.fabric ? (
                      <ChevronUp className="w-4 h-4 text-ink/70" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-ink/70" />
                    )}
                  </button>
                  {openSections.fabric && (
                    <div className="pt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedFabric('all')}
                        className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium transition-colors ${
                          selectedFabric === 'all'
                            ? 'bg-cta border-cta text-ivory'
                            : 'bg-ivory border-border-warm text-ink hover:border-ink'
                        }`}
                      >
                        All Fabrics
                      </button>
                      {availableFabrics.map((fabric) => {
                        const count = activeProductsBase.filter((p) =>
                          matchesFabricFilter(p, fabric)
                        ).length;
                        const active = selectedFabric === fabric;
                        return (
                          <button
                            key={fabric}
                            type="button"
                            onClick={() => setSelectedFabric(active ? 'all' : fabric)}
                            className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium tabular-nums transition-colors ${
                              active
                                ? 'bg-cta border-cta text-ivory'
                                : 'bg-ivory border-border-warm text-ink hover:border-ink'
                            }`}
                          >
                            {fabric}{' '}
                            <span className={active ? 'text-ivory/75' : 'text-taupe'}>
                              ({count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* CATEGORY */}
              <section className="py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('category')}
                  className="w-full py-1.5 flex items-center justify-between text-left"
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                    Category
                    {activeCategory !== 'all' && (
                      <span className="ml-2 text-bronze">
                        · {categoryOptions.find((c) => c.value === activeCategory)?.label}
                      </span>
                    )}
                  </span>
                  {openSections.category ? (
                    <ChevronUp className="w-4 h-4 text-ink/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink/70" />
                  )}
                </button>
                {openSections.category && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    {categoryOptions.map((cat) => {
                      const active = activeCategory === cat.value;
                      return (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setActiveCategory(cat.value)}
                          className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium transition-colors ${
                            active
                              ? 'bg-cta border-cta text-ivory'
                              : 'bg-ivory border-border-warm text-ink hover:border-ink'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* LABEL / BRAND */}
              <section className="py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('brand')}
                  className="w-full py-1.5 flex items-center justify-between text-left"
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                    Label / Brand
                    {activeBrandLabel && (
                      <span className="ml-2 text-bronze">· {activeBrandLabel}</span>
                    )}
                  </span>
                  {openSections.brand ? (
                    <ChevronUp className="w-4 h-4 text-ink/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink/70" />
                  )}
                </button>
                {openSections.brand && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveBrandId('all')}
                      className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium transition-colors ${
                        activeBrandId === 'all'
                          ? 'bg-cta border-cta text-ivory'
                          : 'bg-ivory border-border-warm text-ink hover:border-ink'
                      }`}
                    >
                      All Labels
                    </button>
                    {brands
                      .filter((b) => b.active)
                      .map((b) => {
                        const active = activeBrandId === b.id;
                        const count = products.filter(
                          (p) =>
                            p.active &&
                            p.brandId === b.id &&
                            (activeCategory === 'all' || p.category === activeCategory)
                        ).length;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setActiveBrandId(active ? 'all' : b.id)}
                            className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium tabular-nums transition-colors ${
                              active
                                ? 'bg-cta border-cta text-ivory'
                                : 'bg-ivory border-border-warm text-ink hover:border-ink'
                            }`}
                          >
                            {b.name}{' '}
                            <span className={active ? 'text-ivory/75' : 'text-taupe'}>
                              ({count})
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </section>

              {/* COLOUR */}
              <section className="py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('color')}
                  className="w-full py-1.5 flex items-center justify-between text-left"
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                    Colour
                    {selectedColor !== 'all' && (
                      <span className="ml-2 text-bronze">· {selectedColor}</span>
                    )}
                  </span>
                  {openSections.color ? (
                    <ChevronUp className="w-4 h-4 text-ink/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink/70" />
                  )}
                </button>
                {openSections.color && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedColor('all')}
                      className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium ${
                        selectedColor === 'all'
                          ? 'bg-cta border-cta text-ivory'
                          : 'bg-ivory border-border-warm text-ink hover:border-ink'
                      }`}
                    >
                      All Colours
                    </button>
                    {colorOptions.map((c) => {
                      const active = selectedColor === c.name;
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(active ? 'all' : c.name)}
                          className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium inline-flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-cta border-cta text-ivory'
                              : 'bg-ivory border-border-warm text-ink hover:border-ink'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-ink/20 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* SIZE (30–38 automatically for Bottoms, S–XXL for rest) */}
              <section className="py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('size')}
                  className="w-full py-1.5 flex items-center justify-between text-left"
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink">
                    {isBottomsView ? 'Waist Size (30–38)' : 'Size'}
                    {selectedSize !== 'all' && (
                      <span className="ml-2 text-bronze">· {selectedSize}</span>
                    )}
                  </span>
                  {openSections.size ? (
                    <ChevronUp className="w-4 h-4 text-ink/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink/70" />
                  )}
                </button>
                {openSections.size && (
                  <div className="pt-3 space-y-3">
                    {activeCategory === 'all' ? (
                      <>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedSize('all')}
                            className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium ${
                              selectedSize === 'all'
                                ? 'bg-cta border-cta text-ivory'
                                : 'bg-ivory border-border-warm text-ink hover:border-ink'
                            }`}
                          >
                            Any Size
                          </button>
                          {SIZES.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSelectedSize(selectedSize === sz ? 'all' : sz)}
                              className={`h-9 min-w-[44px] px-3 rounded-sm border text-[12px] font-semibold ${
                                selectedSize === sz
                                  ? 'bg-cta border-cta text-ivory'
                                  : 'bg-ivory border-border-warm text-ink hover:border-ink'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1.5">
                            Pants &amp; Bottoms Waist (Inches)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {WAIST_SIZES.map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => setSelectedSize(selectedSize === sz ? 'all' : sz)}
                                className={`h-9 min-w-[44px] px-3 rounded-sm border text-[12px] font-semibold tabular-nums ${
                                  selectedSize === sz
                                    ? 'bg-cta border-cta text-ivory'
                                    : 'bg-ivory border-border-warm text-ink hover:border-ink'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSize('all')}
                          className={`h-9 px-3 rounded-sm border text-[11.5px] font-medium ${
                            selectedSize === 'all'
                              ? 'bg-cta border-cta text-ivory'
                              : 'bg-ivory border-border-warm text-ink hover:border-ink'
                          }`}
                        >
                          Any
                        </button>
                        {getSizesForCategory(activeCategory).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(selectedSize === sz ? 'all' : sz)}
                            className={`h-9 min-w-[44px] px-3 rounded-sm border text-[12px] font-semibold tabular-nums ${
                              selectedSize === sz
                                ? 'bg-cta border-cta text-ivory'
                                : 'bg-ivory border-border-warm text-ink hover:border-ink'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    )}
                    <label className="pt-1 flex items-center gap-2.5 text-[12.5px] font-medium text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(e) => setInStockOnly(e.target.checked)}
                        className="w-4 h-4 accent-[#14191F]"
                      />
                      In stock only
                    </label>
                  </div>
                )}
              </section>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-border-warm bg-ivory shrink-0 space-y-2">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="w-full h-12 rounded-sm bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy transition-colors tabular-nums"
              >
                DONE ({filtered.length})
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="w-full h-8 text-[10.5px] font-semibold tracking-[0.14em] uppercase text-taupe hover:text-ink"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
