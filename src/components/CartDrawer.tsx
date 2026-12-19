import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    cartShipping,
    cartTotal,
    storeSettings,
    updateCartQuantity,
    removeFromCart,
    setCheckoutOpen,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const remainingForFree = Math.max(0, storeSettings.freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-ink/45"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative w-full max-w-[420px] h-full bg-ivory border-l border-border-warm flex flex-col z-10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border-warm flex items-center justify-between">
          <div>
            <h2 className="font-serif text-[26px] leading-none text-ink">
              Shopping Bag
            </h2>
            <p className="text-[11px] text-taupe mt-1 tracking-[0.12em] uppercase tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} piece(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-ink hover:text-bronze"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <ShoppingBag className="w-10 h-10 text-taupe/70 mb-4" strokeWidth={1.3} />
            <p className="font-serif text-[24px] text-ink">Your bag is empty</p>
            <p className="text-[13px] text-taupe mt-2 leading-relaxed">
              Explore our curated Drop 01 rail and heavyweight essentials to build your wardrobe.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('shop', { category: 'all', brandId: 'all' });
              }}
              className="mt-6 h-11 px-7 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.18em] uppercase"
            >
              Explore Pieces
            </button>
          </div>
        ) : (
          <>
            {remainingForFree > 0 ? (
              <div className="px-6 py-3 bg-beige border-b border-border-warm/70 text-[12px] text-ink/85 tabular-nums">
                Add {formatINR(remainingForFree)} more for complimentary express shipping.
              </div>
            ) : (
              <div className="px-6 py-3 bg-beige border-b border-border-warm/70 text-[12px] text-ink/85">
                Complimentary express shipping unlocked.
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 divide-y divide-border-warm/70">
              {cart.map((item) => (
                <div key={`${item.productId}-${item.size}`} className="py-5 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('product', { productId: item.productId });
                    }}
                    className="w-20 h-24 rounded-xl bg-tile shrink-0 overflow-hidden flex items-center justify-center border border-border-warm/60"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${
                        item.image.endsWith('.png') ? 'object-contain p-1.5' : 'object-cover'
                      }`}
                    />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-taupe truncate">
                          {item.brandName}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.size)}
                          aria-label={`Remove ${item.name}`}
                          className="text-taupe hover:text-ink"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-serif text-[18px] text-ink leading-tight mt-0.5 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-taupe mt-0.5">
                        {item.colorName} · Size {item.size}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-border-warm rounded-full h-8">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.size, item.quantity - 1)
                          }
                          className="w-8 h-full flex items-center justify-center text-ink hover:text-bronze"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-[12px] font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.size, item.quantity + 1)
                          }
                          className="w-8 h-full flex items-center justify-center text-ink hover:text-bronze"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-[14px] font-semibold text-ink tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Totals */}
            <div className="px-6 py-5 border-t border-border-warm bg-beige/70 space-y-3">
              <div className="space-y-1.5 text-[13px] tabular-nums">
                <div className="flex justify-between text-ink/80">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-ink/80">
                  <span>Shipping</span>
                  <span>{cartShipping === 0 ? 'Complimentary' : formatINR(cartShipping)}</span>
                </div>
                <div className="flex justify-between text-[15px] font-bold text-ink pt-2 border-t border-border-warm/80">
                  <span>Total</span>
                  <span>{formatINR(cartTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
                className="w-full h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy transition-colors"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
