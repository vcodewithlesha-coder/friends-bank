import React from 'react';
import { FriendsLogo } from './FriendsLogo';

export type SupportedBankId =
  | 'Friends Bank'
  | 'СберБанк'
  | 'Т-Банк'
  | 'Альфа-Банк'
  | 'ВТБ'
  | 'Озон Банк'
  | 'Яндекс Пэй'
  | 'Райффайзен';

export const SUPPORTED_BANKS: SupportedBankId[] = [
  'Friends Bank',
  'СберБанк',
  'Т-Банк',
  'Альфа-Банк',
  'ВТБ',
  'Озон Банк',
  'Яндекс Пэй',
  'Райффайзен',
];

export const FriendsPayLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-label="Friends Pay">
    <rect width="36" height="36" rx="10" fill="#0F3124" />
    {/* Minimalist interlocking Friends Pay mark + contactless wave */}
    <circle cx="12.5" cy="11.5" r="3" fill="#FFFFFF" />
    <circle cx="21.5" cy="11.5" r="3" fill="#A8D08D" />
    <path
      d="M8.5 21.5C8.5 17.5 11 16 14 16C16.2 16 17.5 17.5 19 19.5C17.2 20.8 16 22.3 16 24.4C16 26.7 18.2 28 20.6 28C18.8 29.8 15.8 30.6 13.4 30C10.2 29.2 8.5 26.2 8.5 21.5Z"
      fill="#FFFFFF"
    />
    <path
      d="M25.5 21.5C25.5 17.5 23 16 20 16C17.8 16 16.5 17.5 15 19.5C16.8 20.8 18 22.3 18 24.4C18 26.7 15.8 28 13.4 28C15.2 29.8 18.2 30.6 20.6 30C23.8 29.2 25.5 26.2 25.5 21.5Z"
      fill="#A8D08D"
    />
    <path d="M27.8 11.5a5.5 5.5 0 0 1 0 7" stroke="#A8D08D" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M30.4 9.5a8.5 8.5 0 0 1 0 11" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.7" />
  </svg>
);

export const BankBrandIcon: React.FC<{ bank: SupportedBankId; size?: number }> = ({
  bank,
  size = 44,
}) => {
  const style: React.CSSProperties = { width: size, height: size };

  switch (bank) {
    case 'Friends Bank':
      return (
        <div
          style={style}
          className="rounded-2xl bg-[#0F3124] flex items-center justify-center shadow-sm shrink-0"
          title="Friends Bank"
        >
          <FriendsLogo variant="light" size="sm" showText={false} className="scale-90" />
        </div>
      );

    case 'СберБанк':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="СберБанк">
          <defs>
            <linearGradient id="sber-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1DB954" />
              <stop offset="55%" stopColor="#21A038" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="14" fill="url(#sber-grad)" />
          <circle cx="24" cy="24" r="13" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeDasharray="68 18" />
          <path
            d="M17.5 23.5L23.5 28L34.5 19"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'Т-Банк':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="Т-Банк">
          <rect width="48" height="48" rx="14" fill="#FFDD2D" />
          <path
            d="M14 14H34V25.5C34 31.8 29.5 35.8 24 38C18.5 35.8 14 31.8 14 25.5V14Z"
            fill="#FFFFFF"
          />
          <path d="M18.5 18.5H29.5V21.5H25.7V32H22.3V21.5H18.5V18.5Z" fill="#1A1A1A" />
        </svg>
      );

    case 'Альфа-Банк':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="Альфа-Банк">
          <rect width="48" height="48" rx="14" fill="#EF3124" />
          <path
            d="M24 11L15.5 31H19.4L21.2 26.5H26.8L28.6 31H32.5L24 11ZM22.4 23.4L24 19L25.6 23.4H22.4Z"
            fill="#FFFFFF"
          />
          <rect x="15.5" y="34" width="17" height="3.2" rx="1.6" fill="#FFFFFF" />
        </svg>
      );

    case 'ВТБ':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="ВТБ">
          <rect width="48" height="48" rx="14" fill="#0A2896" />
          <path d="M15 16H35L33.2 20H13.2L15 16Z" fill="#00AAFF" />
          <path d="M13.5 22.5H33.5L31.7 26.5H11.7L13.5 22.5Z" fill="#00AAFF" />
          <path d="M12 29H32L30.2 33H10.2L12 29Z" fill="#00AAFF" />
        </svg>
      );

    case 'Озон Банк':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="Озон Банк">
          <defs>
            <linearGradient id="ozon-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#005BFF" />
              <stop offset="100%" stopColor="#003EC6" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="14" fill="url(#ozon-grad)" />
          <circle cx="24" cy="24" r="10.5" fill="none" stroke="#FFFFFF" strokeWidth="4.2" />
          <circle cx="34" cy="14" r="3.2" fill="#F91155" />
        </svg>
      );

    case 'Яндекс Пэй':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="Яндекс Пэй">
          <rect width="48" height="48" rx="14" fill="#1A1A1A" />
          <circle cx="24" cy="24" r="14" fill="#FC3F1D" />
          <path
            d="M27.8 33H24.6V25.7H23L19.4 33H16L20 25C17.8 24.1 16.7 22.3 16.7 19.9C16.7 16.5 19.2 14.5 23.2 14.5H27.8V33ZM24.6 17.2H23.1C21.1 17.2 19.9 18.2 19.9 20C19.9 21.9 21 23 23.1 23H24.6V17.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'Райффайзен':
      return (
        <svg viewBox="0 0 48 48" style={style} className="rounded-2xl shadow-sm shrink-0" aria-label="Райффайзен">
          <rect width="48" height="48" rx="14" fill="#FEE600" />
          <g stroke="#111111" strokeWidth="4.2" strokeLinecap="round">
            <line x1="15" y1="15" x2="33" y2="33" />
            <line x1="33" y1="15" x2="15" y2="33" />
          </g>
          <circle cx="24" cy="15" r="2.8" fill="#111111" />
        </svg>
      );
  }
};
