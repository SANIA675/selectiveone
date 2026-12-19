import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Heart,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';
import { SizeCode } from '../types/store';
import { buildWhatsAppUrl } from '../utils/security';
import { ProductCard } from './ProductCard';
import { ProductReviewsSection } from './ProductReviewsSection';

export const ProductDetailView: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigate,
    addToCart,
    setCheckoutOpen,
    isWishlisted,
    toggleWishlist,
    setSizeGuideModalOpen,
    getProductRating,
    storeSettings,
  } = useStore();

  const product =
    products.find((p) => p.id === selectedProductId) ?? products[0];

  const [selectedSize, setSelectedSize] = useState<SizeCode | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    setSelectedSize(null);
    setActiveImgIdx(0);
    setSizeError(false);
  }, [product.id]);

  // Related colour siblings from the same product family or category
  const related = products
    .filter(
      (p) =>
        p.active &&
        p.id !== product.id &&
        (p.category === product.category || p.brandId === product.brandId)
    )
    .slice(0, 4);

  const selectedVariant = selectedSize
    ? product.variants.find((v) => v.size === selectedSize)
    : null;

  const saved = isWishlisted(product.id);
  const { average: ratingAvg, count: ratingCount } = getProductRating(product.id);
  const currentImage = product.gallery[activeImgIdx] ?? product.image;
  const isCutout =
    currentImage.endsWith('.png') ||
    currentImage.startsWith('data:image/png') ||
    currentImage.startsWith('data:image/webp');

  const handleAdd = (buyNow = false) => {
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const ok = addToCart(product, selectedSize, !buyNow);
    if (ok && buyNow) {
      setCheckoutOpen(true);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase text-ink hover:text-bronze"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Rail
        </button>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-taupe uppercase tracking-[0.14em]">
          <span>{product.brandName}</span>
          <ChevronRight className="w-3 h-3" />
          <span>{product.category}</span>
        </div>
      </div>

      {/* Main Split Editorial PDP */}
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/5] sm:aspect-[4/4] w-full rounded-2xl showroom-wall border border-border-warm/70 overflow-hidden flex items-center justify-center">
            <img
              src={currentImage}
              alt={`${product.name} — ${product.colorName}`}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${
                isCutout
                  ? 'object-contain p-6 sm:p-10 drop-shadow-[0_24px_30px_rgba(23,20,17,0.22)]'
                  : 'object-cover'
              }`}
            />
          </div>
          {product.gallery.length > 1 && (
            <div className="flex gap-3">
              {product.gallery.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden bg-tile border transition-colors ${
                    activeImgIdx === idx ? 'border-ink' : 'border-border-warm'
                  }`}
                >
                  <img
                    src={src}
                    alt={`View ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      src.endsWith('.png') ||
                      src.startsWith('data:image/png') ||
                      src.startsWith('data:image/webp')
                        ? 'object-contain p-1.5'
                        : 'object-cover object-top'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-[136px] space-y-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-taupe">
              {product.brandName} · SKU {product.sku}
            </p>
            <h1 className="mt-1.5 font-serif text-[34px] sm:text-[42px] leading-[1.06] text-ink">
              {product.name}
            </h1>
            <p className="mt-1 text-[13px] text-taupe tracking-[0.12em] uppercase">
              {product.colorName} · {product.fit}
            </p>
            <button
              type="button"
              onClick={() =>
                document.getElementById('client-reviews')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink/85 hover:text-bronze transition-colors"
            >
              <Star
                className={`w-3.5 h-3.5 ${ratingCount > 0 ? 'text-bronze fill-bronze' : 'text-ink/25'}`}
                strokeWidth={1.6}
              />
              {ratingCount > 0 ? (
                <span className="tabular-nums font-medium">
                  {ratingAvg.toFixed(1)} · {ratingCount}{' '}
                  {ratingCount === 1 ? 'review' : 'reviews'}
                </span>
              ) : (
                <span className="text-taupe underline underline-offset-4">
                  No reviews yet · Be the first
                </span>
              )}
            </button>

            <div className="mt-4 flex flex-wrap items-center gap-3 tabular-nums">
              <span className="text-[26px] font-extrabold text-ink">
                {formatINR(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="price-strike text-[16px] font-medium text-taupe">
                    {formatINR(product.originalPrice)}
                  </span>
                  <span className="discount-sticker inline-flex items-center px-2.5 py-1 rounded-md bg-[#991B1B] text-ivory text-[10.5px] font-extrabold tracking-[0.12em] uppercase">
                    {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF · Save {formatINR(product.originalPrice - product.price)}
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-[11.5px] text-taupe">
              Inclusive of all taxes · Free express shipping over ₹2,500
            </p>
          </div>

          {/* Colour Swatch */}
          <div className="pt-4 border-t border-border-warm">
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-ink mb-2.5">
              Colour: <span className="text-taupe font-medium">{product.colorName}</span>
            </p>
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-full border-2 border-ink ring-2 ring-beige ring-inset"
                style={{ backgroundColor: product.colorHex }}
                aria-label={product.colorName}
              />
              {product.onRail &&
                products
                  .filter((p) => p.onRail && p.id !== product.id)
                  .slice(0, 6)
                  .map((sibling) => (
                    <button
                      key={sibling.id}
                      type="button"
                      onClick={() => navigate('product', { productId: sibling.id })}
                      aria-label={`Switch to ${sibling.colorName}`}
                      title={sibling.colorName}
                      className="w-7 h-7 rounded-full border border-border-warm hover:border-ink transition-colors"
                      style={{ backgroundColor: sibling.colorHex }}
                    />
                  ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-ink">
                Select Size
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-taupe hover:text-ink underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" />
                Size Guide
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {product.variants.map((variant) => {
                const disabled = variant.stock <= 0;
                const active = selectedSize === variant.size;
                return (
                  <button
                    key={variant.size}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedSize(variant.size);
                      setSizeError(false);
                    }}
                    className={`h-12 rounded-xl border text-[13px] font-semibold transition-all ${
                      disabled
                        ? 'bg-tile/40 border-border-warm/50 text-taupe/50 line-through cursor-not-allowed'
                        : active
                        ? 'bg-cta border-cta text-ivory'
                        : 'bg-ivory border-border-warm text-ink hover:border-ink'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>

            {sizeError && (
              <p className="mt-2 text-[12px] font-medium text-[#9A3412]">
                Please select a size before adding to your bag.
              </p>
            )}
            {selectedVariant && (
              <p className="mt-2 text-[12px] text-taupe tabular-nums">
                {selectedVariant.stock <= 3
                  ? `Only ${selectedVariant.stock} left in size ${selectedVariant.size}.`
                  : `In stock (${selectedVariant.stock} available in size ${selectedVariant.size}).`}
              </p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => handleAdd(false)}
                className="flex-1 h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy active:scale-[0.99] transition-all"
              >
                Add to Bag
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                className="w-12 h-12 rounded-full border border-ink/40 flex items-center justify-center text-ink hover:border-ink transition-colors"
              >
                <Heart className="w-5 h-5" strokeWidth={1.6} fill={saved ? '#171717' : 'none'} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleAdd(true)}
              className="w-full h-12 rounded-full border border-ink text-ink text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-ink hover:text-ivory transition-colors"
            >
              Buy Now
            </button>
            {(() => {
              const waLink = buildWhatsAppUrl(
                storeSettings.whatsappNumber ?? '9353466425',
                `Hi ${storeSettings.businessName || 'SELECTIVE ONE'}, I'm interested in ${product.brandName} — ${product.name} (${product.colorName})${selectedSize ? `, Size ${selectedSize}` : ''} priced at ${formatINR(product.price)}.`
              );
              return waLink ? (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-full bg-[#25D366]/12 border border-[#25D366]/45 text-[#128C4A] hover:bg-[#25D366] hover:text-white text-[11.5px] font-bold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Order / Enquire on WhatsApp
                </a>
              ) : null;
            })()}
          </div>

          {/* Description & Details */}
          <div className="pt-5 border-t border-border-warm space-y-4">
            <p className="text-[14px] leading-[1.7] text-ink/85">{product.description}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px] pt-2">
              <div>
                <dt className="text-taupe uppercase tracking-[0.12em] text-[10.5px]">Fabric</dt>
                <dd className="mt-0.5 text-ink font-medium">{product.fabric}</dd>
              </div>
              <div>
                <dt className="text-taupe uppercase tracking-[0.12em] text-[10.5px]">Fit</dt>
                <dd className="mt-0.5 text-ink font-medium">{product.fit}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-taupe uppercase tracking-[0.12em] text-[10.5px]">Care</dt>
                <dd className="mt-0.5 text-ink font-medium">{product.care}</dd>
              </div>
            </dl>
            <div className="pt-3 space-y-2 text-[12.5px] text-ink/80">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-bronze shrink-0" />
                <span>Estimated delivery within 3–5 business days across India.</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-bronze shrink-0" />
                <span>Automatic tax invoice with barcode &amp; QR verification included.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Authentic Client Reviews & Fit Notes */}
      <ProductReviewsSection product={product} />

      {/* Related Pieces */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-border-warm">
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
            YOU MAY ALSO LIKE
          </p>
          <h2 className="mt-1 font-serif text-[30px] text-ink mb-6">
            Related Pieces
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-8 sm:gap-x-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
