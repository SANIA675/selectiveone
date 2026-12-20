import React, { useState } from 'react';
import { Heart, LogOut, Menu, Search, Shield, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandWordmark } from './Icons';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    cartCount,
    wishlist,
    setCartOpen,
    menuOpen,
    setMenuOpen,
    searchOpen,
    setSearchOpen,
    searchQuery,
    setSearchQuery,
    addRecentSearch,
    recentSearches,
    user,
    brands,
    categories,
    signOut,
  } = useStore();
  const isVerifiedAdmin = Boolean(user.isSignedIn && user.isAdmin);
  const activeCategories = [...categories]
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order);
  const activeBrands = brands.filter((b) => b.active);
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addRecentSearch(localQuery);
    navigate('shop', { query: localQuery, category: 'all', brandId: 'all' });
  };

  return (
    <>
      <header className="w-full bg-beige/95 border-b border-border-warm/80 sticky top-0 z-30">
        {/* Top Row: Menu | Brand Wordmark | Search, Wishlist, Bag */}
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 h-[60px] sm:h-[78px] grid grid-cols-[auto_1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-4">
          {/* Left: Hamburger */}
          <div className="flex items-center justify-start gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-ink hover:text-bronze transition-colors rounded-full focus-visible:outline-2 focus-visible:outline-ink shrink-0"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.6} />
            </button>
            {isVerifiedAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-taupe hover:text-ink transition-colors whitespace-nowrap shrink-0 ml-2"
              >
                Admin
              </button>
            )}
          </div>

          {/* Center: SELECTIVE — ONE — wordmark */}
          <div className="flex items-center justify-center min-w-0 px-1">
            <button
              type="button"
              onClick={() => navigate('home')}
              aria-label="SELECTIVE ONE Home"
              className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-ink py-1"
            >
              <BrandWordmark />
            </button>
          </div>

          {/* Right: Search, Wishlist, Shopping Bag */}
          <div className="flex items-center justify-end gap-0 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalogue"
              className="w-[34px] h-9 sm:w-11 sm:h-11 flex items-center justify-center text-ink hover:text-bronze transition-colors rounded-full"
            >
              <Search className="w-[18px] h-[18px] sm:w-[21px] sm:h-[21px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => navigate('account')}
              aria-label="Wishlist and account"
              className="relative w-[34px] h-9 sm:w-11 sm:h-11 flex items-center justify-center text-ink hover:text-bronze transition-colors rounded-full"
            >
              <Heart className="w-[18px] h-[18px] sm:w-[21px] sm:h-[21px]" strokeWidth={1.6} />
              {wishlist.length > 0 && (
                <span className="sr-only">{wishlist.length} saved items</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className="relative w-[34px] h-9 sm:w-11 sm:h-11 flex items-center justify-center text-ink hover:text-bronze transition-colors rounded-full"
            >
              <ShoppingBag className="w-[18px] h-[18px] sm:w-[21px] sm:h-[21px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-cta text-ivory text-[9.5px] font-bold flex items-center justify-center tabular-nums leading-none">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Menu Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-ink/40 transition-opacity"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative w-[300px] sm:w-[340px] max-w-[88vw] h-full bg-ivory border-r border-border-warm flex flex-col justify-between p-6 z-10 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-border-warm">
                <BrandWordmark compact />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-10 h-10 flex items-center justify-center text-ink hover:text-bronze"
                >
                  <X className="w-5 h-5" strokeWidth={1.6} />
                </button>
              </div>

              <div className="py-5 flex flex-col gap-0.5 border-b border-border-warm">
                <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-taupe mb-2">
                  Explore
                </p>
                {[
                  { label: 'Home — On The Rail', onClick: () => navigate('home') },
                  {
                    label: 'Shop All Pieces',
                    onClick: () =>
                      navigate('shop', { category: 'all', brandId: 'all', query: '', sort: 'default' }),
                  },
                  {
                    label: 'New Arrivals',
                    onClick: () =>
                      navigate('shop', { category: 'all', brandId: 'all', query: '', sort: 'new-arrivals' }),
                  },
                  {
                    label: 'Best Sellers',
                    onClick: () =>
                      navigate('shop', { category: 'all', brandId: 'all', query: '', sort: 'best-sellers' }),
                  },
                ].map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={link.onClick}
                    className={`text-left py-2 font-serif text-[21px] transition-colors ${
                      link.label === 'Home — On The Rail' && route === 'home'
                        ? 'text-bronze'
                        : 'text-ink hover:text-bronze'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>

              <div className="py-5 flex flex-col gap-0.5 border-b border-border-warm">
                <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-taupe mb-2">
                  Categories
                </p>
                {activeCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate('shop', { category: c.slug, brandId: 'all', sort: 'default' })}
                    className="text-left py-1.5 text-[14px] font-medium text-ink/90 hover:text-bronze transition-colors"
                  >
                    {c.name.charAt(0) + c.name.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              {activeBrands.length > 0 && (
                <div className="py-5 border-b border-border-warm">
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-taupe">
                      Labels
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('shop', { category: 'all', brandId: 'all', sort: 'default' })}
                      className="text-[10px] font-semibold uppercase tracking-[0.12em] text-bronze hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {activeBrands.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => navigate('shop', { brandId: b.id, category: 'all', sort: 'default' })}
                        className="px-2.5 py-2 rounded-lg bg-beige/75 hover:bg-tile border border-border-warm/70 text-left transition-colors"
                      >
                        <span className="block font-serif text-[14px] leading-none text-ink">
                          {b.monogram}
                        </span>
                        <span className="block text-[10.5px] font-medium text-taupe truncate mt-0.5">
                          {b.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6 space-y-2">
              <button
                type="button"
                onClick={() => navigate('account')}
                className="w-full flex items-center gap-3 py-2.5 text-[13px] font-semibold tracking-[0.08em] uppercase text-ink hover:text-bronze transition-colors"
              >
                <User className="w-4 h-4" />
                {user.isSignedIn ? user.fullName : 'Account & Orders'}
              </button>
              {isVerifiedAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="w-full flex items-center gap-3 py-2.5 text-[13px] font-semibold tracking-[0.08em] uppercase text-navy hover:text-bronze transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  Admin Order Control
                </button>
              )}
              {user.isSignedIn && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                  className="w-full flex items-center gap-3 py-2.5 text-[13px] font-semibold tracking-[0.08em] uppercase text-taupe hover:text-ink transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              )}
              <p className="text-[11px] text-taupe pt-3">
                Curated Luxury Fashion · Bengaluru
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setSearchOpen(false)} />
          <div className="relative bg-ivory border-b border-border-warm w-full max-w-2xl mx-auto mt-0 sm:mt-16 p-6 z-10 sm:rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-taupe">
                Search Catalogue
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="w-9 h-9 flex items-center justify-center text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="flex gap-2 border-b border-ink pb-2">
              <Search className="w-5 h-5 text-taupe shrink-0 mt-1" />
              <input
                type="search"
                autoFocus
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Search shirts, Lacoste, polos, SKU…"
                className="w-full bg-transparent text-[16px] text-ink placeholder:text-taupe/70 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em] rounded-full shrink-0"
              >
                Search
              </button>
            </form>
            {recentSearches.length > 0 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-taupe mb-2.5">
                  Recent Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setLocalQuery(term);
                        setSearchQuery(term);
                        navigate('shop', { query: term, category: 'all', brandId: 'all' });
                      }}
                      className="px-3.5 py-1.5 text-[12px] font-medium bg-beige border border-border-warm rounded-full text-ink hover:border-ink transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
