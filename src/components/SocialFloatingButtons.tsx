import React from 'react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, normalizeInstagramUrl } from '../utils/security';

export const SocialFloatingButtons: React.FC = () => {
  const { storeSettings, route } = useStore();

  // Hide inside Admin console so management controls stay unobstructed
  if (route === 'admin') return null;

  const whatsappUrl = buildWhatsAppUrl(
    storeSettings.whatsappNumber ?? '9353466425',
    `Hi ${storeSettings.businessName || 'SELECTIVE ONE'}, I'd like to enquire about your collection.`
  );
  const instagramUrl = normalizeInstagramUrl(storeSettings.instagramUrl);

  if (!whatsappUrl && !instagramUrl) return null;

  return (
    <div
      aria-label="Direct social contact"
      className="print:hidden fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5"
    >
      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit SELECTIVE ONE on Instagram"
          className="group relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white shadow-[0_8px_20px_rgba(221,42,123,0.34)] hover:scale-105 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span className="hidden sm:block pointer-events-none opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute right-[calc(100%+10px)] px-3 py-1.5 rounded-full bg-cta text-ivory text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap shadow-lg">
            Follow on Instagram
          </span>
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 sm:w-[22px] sm:h-[22px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
        </a>
      )}

      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with SELECTIVE ONE on WhatsApp"
          className="social-pulse group relative flex items-center justify-center w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full bg-[#25D366] text-white shadow-[0_10px_24px_rgba(37,211,102,0.42)] hover:scale-105 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span className="hidden sm:block pointer-events-none opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute right-[calc(100%+10px)] px-3 py-1.5 rounded-full bg-cta text-ivory text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap shadow-lg">
            Chat on WhatsApp
          </span>
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 sm:w-[26px] sm:h-[26px] fill-current"
            aria-hidden="true"
          >
            <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.6 5.96L.05 24l6.26-1.64a11.9 11.9 0 0 0 5.75 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.72.97.99-3.62-.23-.37a9.88 9.88 0 0 1-1.51-5.27c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.88-9.94 9.88Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
          </svg>
        </a>
      )}
    </div>
  );
};
