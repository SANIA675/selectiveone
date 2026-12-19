import React from 'react';
import { CategoryIconKey } from '../types/store';

export const BrandWordmark: React.FC<{
  className?: string;
  compact?: boolean;
  variant?: 'inline' | 'stacked';
}> = ({ className = '', compact = false, variant = 'inline' }) => {
  if (variant === 'stacked') {
    return (
      <span className={`inline-flex items-center select-none ${className}`}>
        <img
          src="/assets/brand/selective-one-logo-full.png"
          alt="SELECTIVE ONE — Rare by Choice"
          className="h-[104px] sm:h-[118px] w-auto object-contain"
          draggable={false}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center select-none leading-none ${
        compact ? 'gap-2 sm:gap-2.5' : 'gap-1.5 min-[390px]:gap-2 sm:gap-3'
      } ${className}`}
    >
      <img
        src="/assets/brand/s1-monogram.png"
        alt="S1 monogram"
        className={`w-auto object-contain shrink-0 ${
          compact
            ? 'h-[30px] sm:h-[34px]'
            : 'h-[28px] min-[390px]:h-[32px] sm:h-[40px] md:h-[44px]'
        }`}
        draggable={false}
      />
      <span
        aria-hidden="true"
        className={`w-[1px] bg-[#142B4D]/25 shrink-0 ${
          compact ? 'h-6 sm:h-7' : 'h-6 min-[390px]:h-7 sm:h-8 md:h-9'
        }`}
      />
      <span className="inline-flex flex-col items-center leading-none">
        <span
          className={`font-serif font-medium uppercase text-[#142B4D] ${
            compact
              ? 'text-[14.5px] sm:text-[17px] tracking-[0.15em] sm:tracking-[0.2em] pl-[0.15em] sm:pl-[0.2em]'
              : 'text-[13.5px] min-[390px]:text-[15.5px] sm:text-[20px] md:text-[23px] tracking-[0.12em] min-[390px]:tracking-[0.15em] sm:tracking-[0.22em] pl-[0.12em] min-[390px]:pl-[0.15em] sm:pl-[0.22em]'
          }`}
        >
          SELECTIVE
        </span>
        <span className="mt-0.5 sm:mt-1 flex items-center gap-1 min-[390px]:gap-1.5 sm:gap-2">
          <span
            className={`h-[1px] bg-[#142B4D]/40 ${
              compact ? 'w-4 sm:w-5' : 'w-3 min-[390px]:w-4 sm:w-7 md:w-9'
            }`}
          />
          <span
            className={`font-serif font-semibold uppercase text-[#142B4D] ${
              compact
                ? 'text-[8.5px] sm:text-[9.5px] tracking-[0.28em] sm:tracking-[0.34em] pl-[0.28em] sm:pl-[0.34em]'
                : 'text-[8.5px] sm:text-[10.5px] md:text-[11.5px] tracking-[0.28em] sm:tracking-[0.38em] pl-[0.28em] sm:pl-[0.38em]'
            }`}
          >
            ONE
          </span>
          <span
            className={`h-[1px] bg-[#142B4D]/40 ${
              compact ? 'w-4 sm:w-5' : 'w-3 min-[390px]:w-4 sm:w-7 md:w-9'
            }`}
          />
        </span>
      </span>
    </span>
  );
};

export const CategoryGarmentIcon: React.FC<{ slug: CategoryIconKey | string; className?: string }> = ({
  slug,
  className = 'w-7 h-7',
}) => {
  const stroke = 'currentColor';
  switch (slug) {
    case 't-shirts':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M12.5 6.5C13.6 8.3 15.6 9.3 18 9.3C20.4 9.3 22.4 8.3 23.5 6.5L30.5 9.8L28.5 16L25 14.4V29.5H11V14.4L7.5 16L5.5 9.8L12.5 6.5Z"
            stroke={stroke}
            strokeWidth="1.45"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M12.5 6.5L15 11.2L18 9.3L21 11.2L23.5 6.5" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );
    case 'shirts':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M13 6.5L18 9.5L23 6.5L29.5 10L28.5 28.5H25V15.5M13 6.5L6.5 10L7.5 28.5H11V15.5M11 28.5H25V12.5M18 9.5V28.5M13 6.5L14.5 11.8L18 9.5L21.5 11.8L23 6.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M11 15.5V28.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'polos':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M12.5 6.5L18 9.8L23.5 6.5L30.5 10L28.5 16L25 14.5V29.5H11V14.5L7.5 16L5.5 10L12.5 6.5Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M12.5 6.5L14.2 11.8L18 9.8L21.8 11.8L23.5 6.5" stroke={stroke} strokeWidth="1.15" strokeLinejoin="round" />
          <path d="M18 9.8V16.8" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" />
          <circle cx="18" cy="12.5" r="0.7" fill={stroke} />
          <circle cx="18" cy="15.2" r="0.7" fill={stroke} />
        </svg>
      );
    case 'hoodies':
    case 'outerwear':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M13.5 11.5C13.5 8 15.3 5.5 18 5.5C20.7 5.5 22.5 8 22.5 11.5M13.5 11.5L7.5 14.5L6 27.5H9.8L10.8 18.5V29.5H25.2V18.5L26.2 27.5H30L28.5 14.5L22.5 11.5M13.5 11.5C14.8 13.5 21.2 13.5 22.5 11.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M16.2 13V17.5M19.8 13V17.5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M13.5 23.5H22.5L23.5 26.8H12.5L13.5 23.5Z" stroke={stroke} strokeWidth="1.15" strokeLinejoin="round" />
        </svg>
      );
    case 'bottoms':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M10.5 6.5H25.5L26.8 29.5H20.8L18 14.2L15.2 29.5H9.2L10.5 6.5Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M10.5 10.5H25.5" stroke={stroke} strokeWidth="1.2" />
          <path d="M18 10.5V14.5M15.2 6.5V10.5M20.8 6.5V10.5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'accessories':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 22.5C7 15.8 11.6 11 17.5 11C23.4 11 27.5 15.4 27.5 21.8L29.5 22.5C29.5 24 27 24.8 22 24.8H8.5C7.4 24.8 7 23.9 7 22.5Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M17.5 11C17.5 11 15 16.5 14.5 22.5" stroke={stroke} strokeWidth="1.15" strokeLinecap="round" />
          <path d="M27.5 21.8C22 21.4 14.5 21.6 7.5 22.8" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'footwear':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 23V14.5L12 16L16 11L20.5 17C22.5 18.8 26 19.5 29 20.2C30.2 20.5 30.8 21.6 30.5 23L30 24.8H6V23Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M6 22.5H30.2" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 10H20L28 18L19 27L11 19V10Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="14.5" r="1.5" fill={stroke} />
        </svg>
      );
  }
};
