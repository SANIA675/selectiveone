import React from 'react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, normalizeInstagramUrl } from '../utils/security';
import { BrandWordmark } from './Icons';

export const Footer: React.FC = () => {
  const { navigate, storeSettings, user, categories } = useStore();
  const isVerifiedAdmin = Boolean(user.isSignedIn && user.isAdmin);
  const activeCategories = [...categories]
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order);
  const whatsappUrl = buildWhatsAppUrl(
    storeSettings.whatsappNumber ?? '9353466425',
    `Hi ${storeSettings.businessName || 'SELECTIVE ONE'}, I'd like to enquire about your collection.`
  );
  const instagramUrl = normalizeInstagramUrl(storeSettings.instagramUrl);

  return (
    <footer className="w-full bg-beige-deep/55 border-t border-border-warm mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <BrandWordmark variant="stacked" />
          <p className="mt-3 text-[12.5px] leading-relaxed text-taupe max-w-xs">
            Curated luxury menswear, numbered 240 GSM house essentials, and authentic heritage labels.
          </p>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink mb-3">
            Shop
          </p>
          <ul className="space-y-2 text-[13px] text-ink/80">
            {activeCategories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate('shop', { category: cat.slug, brandId: 'all' })}
                  className="hover:text-bronze"
                >
                  {cat.name.charAt(0) + cat.name.slice(1).toLowerCase()}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink mb-3">
            Client Care
          </p>
          <ul className="space-y-2 text-[13px] text-ink/80">
            <li>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all', brandId: 'all', sort: 'new-arrivals' })}
                className="hover:text-bronze"
              >
                New Arrivals
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all', brandId: 'all', sort: 'best-sellers' })}
                className="hover:text-bronze"
              >
                Best Sellers
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('account')} className="hover:text-bronze">
                Track Order
              </button>
            </li>
            {isVerifiedAdmin && (
              <li>
                <button type="button" onClick={() => navigate('admin')} className="hover:text-bronze">
                  Admin Dashboard
                </button>
              </li>
            )}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink mb-3">
            Concierge
          </p>
          <p className="text-[13px] text-ink/80 leading-relaxed">
            {storeSettings.contactEmail}
            <br />
            {storeSettings.contactPhone}
            <br />
            <span className="text-taupe text-[12px]">Bengaluru · Mon–Sat 10–7 IST</span>
          </p>
          {(whatsappUrl || instagramUrl) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#25D366] text-white text-[10.5px] font-semibold uppercase tracking-[0.08em] hover:brightness-95 transition"
                >
                  WhatsApp
                </a>
              )}
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white text-[10.5px] font-semibold uppercase tracking-[0.08em] hover:brightness-95 transition"
                >
                  Instagram
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border-warm/80 py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-taupe">
        <span>© 2026 SELECTIVE ONE. All rights reserved.</span>
        <span>Shipping · Returns · Privacy Policy · Terms</span>
      </div>
    </footer>
  );
};
