import React from 'react';
import { Heart, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';
import { Product } from '../types/store';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { navigate, isWishlisted, toggleWishlist, getProductRating } = useStore();
  const saved = isWishlisted(product.id);
  const { average: ratingAvg, count: ratingCount } = getProductRating(product.id);
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const isGarmentCutout =
    product.image.endsWith('.png') ||
    product.image.startsWith('data:image/png') ||
    product.image.startsWith('data:image/webp');
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col">
      <div
        role="button"
        tabIndex={0}
        onClick={() => navigate('product', { productId: product.id })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') navigate('product', { productId: product.id });
        }}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-tile/80 border border-border-warm/50 cursor-pointer flex items-center justify-center"
      >
        <img
          src={product.image}
          alt={`${product.brandName} ${product.name}`}
          referrerPolicy="no-referrer"
          className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
            isGarmentCutout
              ? 'object-contain p-4 sm:p-6 drop-shadow-[0_14px_18px_rgba(32,26,20,0.16)]'
              : 'object-cover object-top'
          }`}
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-ivory/90 border border-border-warm/60 flex items-center justify-center text-ink hover:text-bronze transition-colors"
        >
          <Heart className="w-4 h-4" strokeWidth={1.6} fill={saved ? '#171717' : 'none'} />
        </button>

        {discountPct > 0 && (
          <div className="discount-sticker absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#991B1B] text-ivory text-[10px] font-extrabold tracking-[0.12em] uppercase tabular-nums">
            {discountPct}% OFF
          </div>
        )}

        {totalStock === 0 && (
          <div className="absolute bottom-2.5 left-2.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-ivory bg-ink/80 px-2.5 py-1 rounded">
            Sold Out
          </div>
        )}
      </div>

      <div className="pt-3 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold tracking-[0.14em] uppercase text-taupe">
          <span className="truncate">{product.brandName}</span>
          <span>{product.colorName}</span>
        </div>

        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="mt-1 text-left font-serif text-[19px] sm:text-[21px] leading-snug text-ink hover:text-bronze transition-colors"
        >
          {product.name}
        </button>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span className="text-[14.5px] font-bold text-ink">
            {formatINR(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <>
              <span className="price-strike text-[12px] font-medium text-taupe">
                {formatINR(product.originalPrice)}
              </span>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#991B1B]">
                Save {formatINR(product.originalPrice - product.price)}
              </span>
            </>
          )}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-taupe tracking-[0.06em]">
          <span className="truncate">
            Sizes{' '}
            {product.variants
              .filter((v) => v.stock > 0)
              .map((v) => v.size)
              .join(' · ') || 'Waitlist'}
          </span>
          {ratingCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-ink font-medium tabular-nums shrink-0">
              <Star className="w-3 h-3 text-bronze fill-bronze" strokeWidth={1.6} />
              {ratingAvg.toFixed(1)}
              <span className="text-taupe font-normal">({ratingCount})</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
};
