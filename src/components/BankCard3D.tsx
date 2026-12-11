import React, { useState } from 'react';
import { Snowflake, Sparkles, Compass, Smile } from 'lucide-react';
import { BankCard, BackStyle, CardEdition, CustomCardDesign } from '../types';
import { FriendsLogo } from './FriendsLogo';

export interface CardPreviewProps {
  card: Partial<BankCard> & {
    edition: CardEdition;
    back_style?: BackStyle;
    custom_design?: CustomCardDesign | null;
  };
  interactive?: boolean;
  flipped?: boolean;
  onFlipChange?: (flipped: boolean) => void;
  showSecrets?: boolean;
  liveBalanceText?: string;
  compact?: boolean;
  className?: string;
}

export const CARD_EDITIONS_META: Record<
  Exclude<CardEdition, 'custom'>,
  { name: string; subtitle: string; badge: string }
> = {
  friends: { name: 'FRIENDS', subtitle: 'Для тех, кто всегда рядом', badge: 'Хит' },
  duo: { name: 'DUO', subtitle: 'Для двоих. Вместе выгоднее', badge: 'Парная' },
  crew: { name: 'CREW', subtitle: 'Для компании и общих целей', badge: 'Неон' },
  freelance: { name: 'FREELANCE', subtitle: 'Свобода создавать', badge: 'Голография' },
  student: { name: 'STUDENT', subtitle: 'Больше, чем учёба', badge: 'Дудл' },
  travel: { name: 'TRAVEL', subtitle: 'Мир ближе с друзьями', badge: 'Океан' },
};

export const BACK_STYLES_META: Record<BackStyle, { name: string; desc: string }> = {
  eink: { name: 'E-Ink дисплей', desc: 'Показывает баланс или мотивацию на обороте' },
  nfc: { name: 'NFC-кнопка', desc: 'Быстрый доступ к друзьям и разделению счёта' },
  transparent: { name: 'Прозрачная карта', desc: 'Уникальный минимализм и матовое стекло' },
  engraving: { name: 'Персональная гравировка', desc: 'Твои координаты, топография и фраза' },
};

export function generateRandomCustomDesign(): CustomCardDesign {
  const palettes: Array<{
    bgFrom: string;
    bgVia: string;
    bgTo: string;
    accent: string;
    textColor: 'light' | 'dark';
    title: string;
    tagline: string;
  }> = [
    { bgFrom: '#0B2B20', bgVia: '#134E3A', bgTo: '#071D15', accent: '#9BF09B', textColor: 'light', title: 'EMERALD PULSE', tagline: 'STAY TRUE STAY CLOSE' },
    { bgFrom: '#171525', bgVia: '#2C1F4A', bgTo: '#0F172A', accent: '#C084FC', textColor: 'light', title: 'MIDNIGHT VIBE', tagline: 'NIGHT CREW EDITION' },
    { bgFrom: '#F5EFE6', bgVia: '#E8DFCF', bgTo: '#D9CBB4', accent: '#0F3124', textColor: 'dark', title: 'TRAVERTINE', tagline: 'CRAFTED FOR FRIENDS' },
    { bgFrom: '#0C2D3D', bgVia: '#125B6B', bgTo: '#07222E', accent: '#5EEAD4', textColor: 'light', title: 'ARCTIC DRIFT', tagline: 'NO BORDERS NO LIMITS' },
    { bgFrom: '#1C1917', bgVia: '#3F2E21', bgTo: '#0C0A09', accent: '#FBBF24', textColor: 'light', title: 'OBSIDIAN GOLD', tagline: 'FOUNDERS CIRCLE' },
    { bgFrom: '#E3F2C1', bgVia: '#C9E4A2', bgTo: '#A7D388', accent: '#0F3124', textColor: 'dark', title: 'MATCHA CLUB', tagline: 'GOOD VIBES ONLY' },
    { bgFrom: '#241418', bgVia: '#521C2A', bgTo: '#160B0E', accent: '#FDA4AF', textColor: 'light', title: 'VELVET RUBY', tagline: 'LIMITED DROP 2026' },
    { bgFrom: '#0E1A2B', bgVia: '#1E3A5F', bgTo: '#0B1320', accent: '#38BDF8', textColor: 'light', title: 'COBALT FLOW', tagline: 'FUTURE TOGETHER' },
  ];
  const patterns: CustomCardDesign['pattern'][] = ['hugging', 'topo', 'doodle', 'holo', 'grid', 'waves', 'aurora'];
  const p = palettes[Math.floor(Math.random() * palettes.length)];
  const pattern = patterns[Math.floor(Math.random() * patterns.length)];
  return { ...p, pattern };
}

/** Realistic contactless NFC wave icon matching reference screenshot */
const ContactlessIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M6.5 9.2a4.6 4.6 0 0 1 0 5.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M10.2 6.8a8.2 8.2 0 0 1 0 10.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M13.9 4.5a11.8 11.8 0 0 1 0 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M17.6 2.5a15.2 15.2 0 0 1 0 19" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

/** Realistic metallic silver/champagne EMV chip matching reference screenshot */
const EmvChip: React.FC<{ tone?: 'silver' | 'gold' }> = ({ tone = 'silver' }) => (
  <svg viewBox="0 0 52 38" className="w-[14.5%] h-auto rounded-[5px] shadow-sm" aria-hidden="true">
    <defs>
      <linearGradient id={`chip-${tone}`} x1="0" y1="0" x2="1" y2="1">
        {tone === 'gold' ? (
          <>
            <stop offset="0%" stopColor="#ECE3C9" />
            <stop offset="48%" stopColor="#CFC09B" />
            <stop offset="100%" stopColor="#AFA07A" />
          </>
        ) : (
          <>
            <stop offset="0%" stopColor="#E4E2DC" />
            <stop offset="50%" stopColor="#C9C5BC" />
            <stop offset="100%" stopColor="#AAA69D" />
          </>
        )}
      </linearGradient>
    </defs>
    <rect x="0.5" y="0.5" width="51" height="37" rx="6" fill={`url(#chip-${tone})`} stroke="rgba(0,0,0,0.22)" />
    <g stroke="rgba(35,35,35,0.42)" strokeWidth="1.15" fill="none">
      <line x1="17" y1="1" x2="17" y2="37" />
      <line x1="35" y1="1" x2="35" y2="37" />
      <line x1="1" y1="13" x2="17" y2="13" />
      <line x1="1" y1="25" x2="17" y2="25" />
      <line x1="35" y1="13" x2="51" y2="13" />
      <line x1="35" y1="25" x2="51" y2="25" />
      <rect x="17" y="10" width="18" height="18" rx="3" />
      <line x1="26" y1="1" x2="26" y2="10" />
      <line x1="26" y1="28" x2="26" y2="37" />
    </g>
  </svg>
);

/** Crisp overlapping Mastercard-style dual circles */
const DualCirclesMark: React.FC = () => (
  <svg viewBox="0 0 54 34" className="w-[14.5%] h-auto drop-shadow-sm" aria-hidden="true">
    <circle cx="19" cy="17" r="14" fill="#EB001B" />
    <circle cx="35" cy="17" r="14" fill="#F79E1B" />
    <path
      d="M27 6.1A14 14 0 0 0 27 27.9A14 14 0 0 0 27 6.1Z"
      fill="#FF5F00"
    />
  </svg>
);

export const BankCard3D: React.FC<CardPreviewProps> = ({
  card,
  interactive = true,
  flipped: controlledFlipped,
  onFlipChange,
  showSecrets = false,
  liveBalanceText,
  compact = false,
  className = '',
}) => {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const isFlipped = controlledFlipped !== undefined ? controlledFlipped : internalFlipped;
  const toggleFlip = () => {
    if (!interactive) return;
    if (onFlipChange) onFlipChange(!isFlipped);
    else setInternalFlipped((v) => !v);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (!hovered) setHovered(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 18,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const edition = card.edition || 'friends';
  const backStyle: BackStyle = card.back_style || 'eink';
  const custom = card.custom_design;
  const isLightText =
    edition === 'friends' ||
    edition === 'crew' ||
    edition === 'travel' ||
    (edition === 'custom' && (custom?.textColor ?? 'light') === 'light');

  const rawNumber = card.card_number || '4237 8100 2345 6789';
  const displayNumber = showSecrets
    ? rawNumber
    : `${rawNumber.slice(0, 4)} •••• •••• ${rawNumber.slice(-4)}`;

  const holder = card.holder_name || 'ALEXEY PETROV';
  const expiry = card.expiry || '08/30';
  const cvc = showSecrets ? card.cvc || '123' : '•••';

  const getFrontBackground = (): React.CSSProperties => {
    switch (edition) {
      case 'friends':
        return {
          background:
            'radial-gradient(circle at 22% 18%, #1A4B37 0%, #0F3425 48%, #092117 100%)',
        };
      case 'duo':
        return {
          background:
            'linear-gradient(135deg, #F3EEE4 0%, #EAE1D0 55%, #E1D5BF 100%)',
        };
      case 'crew':
        return {
          background:
            'radial-gradient(circle at 18% 15%, #1D211F 0%, #0E100F 58%, #070808 100%)',
        };
      case 'freelance':
        return {
          background:
            'linear-gradient(125deg, #CED4DA 0%, #E7EEF2 20%, #BFE3F2 35%, #E8D5E8 52%, #D7ECE2 68%, #EDE2CE 84%, #C6CDD4 100%)',
        };
      case 'student':
        return {
          background:
            'linear-gradient(135deg, #DCF0A8 0%, #D2E997 55%, #C6DF85 100%)',
        };
      case 'travel':
        return {
          background:
            'radial-gradient(circle at 75% 25%, #126279 0%, #0B4052 50%, #062531 100%)',
        };
      case 'custom':
        if (custom?.pattern === 'holo') return {};
        return {
          background: `linear-gradient(135deg, ${custom?.bgFrom || '#0F3124'} 0%, ${
            custom?.bgVia || custom?.bgTo || '#19694a'
          } 55%, ${custom?.bgTo || '#081d15'} 100%)`,
        };
    }
  };

  return (
    <div
      className={`perspective-1200 w-full aspect-[1.586/1] select-none ${interactive ? 'cursor-pointer' : ''} ${className}`}
      onClick={toggleFlip}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="relative w-full h-full preserve-3d will-change-transform"
        style={{
          transform: `scale(${hovered ? 1.028 : 1}) rotateX(${tilt.rx}deg) rotateY(${isFlipped ? 180 + tilt.ry : tilt.ry}deg)`,
          transition: hovered
            ? 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* ==================== FRONT SIDE (1:1 REFERENCE ACCURATE) ==================== */}
        <div
          style={getFrontBackground()}
          className={`absolute inset-0 backface-hidden rounded-[20px] overflow-hidden shadow-card-soft border border-black/10 ${
            edition === 'custom' && custom?.pattern === 'holo' ? 'holo-card-bg' : ''
          } ${isLightText ? 'text-white' : 'text-[#12261E]'}`}
        >
          {/* Subtle holographic sheen for Freelance */}
          {edition === 'freelance' && (
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  'linear-gradient(112deg, transparent 15%, rgba(165,225,255,0.45) 32%, rgba(245,195,235,0.4) 48%, rgba(255,240,195,0.35) 62%, transparent 80%)',
              }}
            />
          )}

          {/* Realistic metallic foil diagonal glint sweeping smoothly with tilt */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: hovered ? 0.5 : 0,
              background: `linear-gradient(${108 + (tilt.gx - 50) * 0.45}deg, transparent ${
                Math.max(0, tilt.gx - 32)
              }%, rgba(255,255,255,0.28) ${tilt.gx}%, transparent ${Math.min(100, tilt.gx + 32)}%)`,
            }}
          />

          {/* ==================== 1:1 EDITION ARTWORK SVG LAYER ==================== */}

          {/* 1. FRIENDS — Iconic big sage-green hugging figures + stacked GOOD PEOPLE BRIGHTER DAYS */}
          {edition === 'friends' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Top-right stacked motto */}
              <g
                fill="#C7DDD0"
                opacity="0.82"
                fontSize="8.5"
                fontWeight="500"
                letterSpacing="1.1"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              >
                <text x="292" y="34">GOOD</text>
                <text x="292" y="45">PEOPLE</text>
                <text x="292" y="56">BRIGHTER</text>
                <text x="292" y="67">DAYS</text>
              </g>

              {/* Left figure head (medium sage) */}
              <circle cx="222" cy="84" r="19" fill="#5D925B" />
              {/* Right figure head (light sage) */}
              <circle cx="312" cy="112" r="18.5" fill="#9EC785" />

              {/* Left figure sweeping body & embracing arm */}
              <path
                d="M168 158
                   C160 112, 198 92, 232 118
                   C254 135, 286 142, 312 135
                   C302 156, 272 168, 240 158
                   C224 152, 210 154, 208 172
                   C206 196, 232 212, 268 208
                   C252 226, 218 232, 192 218
                   C173 206, 171 182, 168 158 Z"
                fill="#5D925B"
              />

              {/* Right figure sweeping lower smile-arc & interlocking arm */}
              <path
                d="M206 168
                   C226 155, 256 154, 284 148
                   C310 142, 336 148, 344 174
                   C352 200, 326 232, 274 234
                   C234 236, 202 220, 196 198
                   C212 206, 246 212, 278 204
                   C304 198, 316 184, 306 174
                   C294 164, 260 174, 224 172 Z"
                fill="#9EC785"
              />
            </svg>
          )}

          {/* 2. DUO — Warm cream card with dark forest & sandy gold interlocking heart-embrace */}
          {edition === 'duo' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Left dark-forest figure */}
              <circle cx="204" cy="64" r="20" fill="#173729" />
              <path
                d="M158 140
                   C156 96, 192 84, 224 106
                   C242 118, 244 138, 226 142
                   C210 146, 202 134, 194 148
                   C186 164, 200 186, 224 198
                   C236 204, 238 220, 222 226
                   C186 232, 160 192, 158 140 Z"
                fill="#173729"
              />

              {/* Right warm-sand figure */}
              <circle cx="272" cy="66" r="20" fill="#C9B28B" />
              <path
                d="M318 142
                   C320 98, 284 84, 252 108
                   C236 120, 234 140, 252 144
                   C268 148, 276 136, 284 150
                   C292 166, 276 190, 246 202
                   C234 208, 230 222, 248 228
                   C286 232, 316 192, 318 142 Z"
                fill="#C9B28B"
              />

              {/* Contactless near right edge of figure */}
              <g transform="translate(328, 134)" stroke="#23382E" strokeWidth="1.8" strokeLinecap="round" fill="none">
                <path d="M2 5a4 4 0 0 1 0 6" />
                <path d="M5.5 3a7.2 7.2 0 0 1 0 10" />
                <path d="M9 1a10.4 10.4 0 0 1 0 14" />
              </g>

              {/* Bottom-right BETTER TOGETHER */}
              <g
                fill="#1E362A"
                fontSize="9"
                fontWeight="700"
                letterSpacing="0.8"
                textAnchor="middle"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              >
                <text x="315" y="198">BETTER</text>
                <text x="315" y="210">TOGETHER</text>
              </g>
            </svg>
          )}

          {/* 3. CREW — Matte black with neon-lime hand-drawn crew line-art, crown & slanted doodle text */}
          {edition === 'crew' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              <g stroke="#8CE050" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
                {/* Sketchy Crown above center friend */}
                <path d="M226 52 L222 33 L236 44 L245 28 L254 44 L268 34 L262 52 Z" strokeWidth="3.2" />

                {/* 4 Doodle Friends standing arm-in-arm */}
                {/* Friend 1 (leftmost) */}
                <circle cx="174" cy="112" r="10.5" />
                <path d="M150 185 C154 146, 165 130, 178 134 C188 138, 188 158, 184 180" />
                {/* Friend 2 */}
                <circle cx="212" cy="96" r="11.5" />
                <path d="M185 162 C192 126, 206 112, 222 118 C234 123, 232 148, 224 176" />
                {/* Friend 3 (crowned) */}
                <circle cx="250" cy="82" r="12" />
                <path d="M228 156 C236 116, 252 100, 268 106 C280 112, 274 144, 264 174" />
                {/* Friend 4 (rightmost, arm waving) */}
                <circle cx="288" cy="68" r="11" />
                <path d="M268 136 C280 98, 298 86, 316 94 C326 98, 336 88, 344 74" />
                {/* Connecting embracing arms */}
                <path d="M168 146 Q194 134 218 136" strokeWidth="3.6" />
                <path d="M214 132 Q242 118 266 120" strokeWidth="3.6" />
                <path d="M262 116 Q286 102 308 106" strokeWidth="3.6" />
              </g>

              {/* Hand-lettered tilted neon lime text */}
              <g
                fill="#8CE050"
                fontSize="11.5"
                fontWeight="800"
                fontStyle="italic"
                letterSpacing="0.5"
                fontFamily="Plus Jakarta Sans, Comic Sans MS, sans-serif"
                transform="rotate(-9 325 142)"
              >
                <text x="305" y="122">MORE</text>
                <text x="296" y="136">FRIENDS</text>
                <text x="300" y="150">BIGGER</text>
                <text x="306" y="164">PLANS</text>
              </g>
            </svg>
          )}

          {/* 4. FREELANCE — Minimalist pearl holographic with clean stacked IDEAS PAY OFF */}
          {edition === 'freelance' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              <g
                fill="#24312C"
                fontSize="10.5"
                fontWeight="700"
                letterSpacing="1"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              >
                <text x="292" y="128">IDEAS</text>
                <text x="292" y="142">PAY OFF</text>
              </g>
            </svg>
          )}

          {/* 5. STUDENT — Pastel lime with hand-drawn smiley, tilted bold doodle text & crown */}
          {edition === 'student' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Hand-drawn Smiley face */}
              <g stroke="#111A14" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <circle cx="158" cy="128" r="29" />
                <circle cx="147" cy="120" r="3" fill="#111A14" stroke="none" />
                <circle cx="169" cy="120" r="3" fill="#111A14" stroke="none" />
                <path d="M144 134 C150 144, 166 144, 172 134" />
              </g>

              {/* Bold hand-drawn tilted GOOD IDEAS BRIGHTER PEOPLE */}
              <g
                fill="#111A14"
                fontSize="14.5"
                fontWeight="900"
                letterSpacing="0.2"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                transform="rotate(-11 245 86)"
              >
                <text x="215" y="64">GOOD</text>
                <text x="217" y="80">IDEAS</text>
                <text x="210" y="96">BRIGHTER</text>
                <text x="218" y="112">PEOPLE</text>
              </g>

              {/* Hand-drawn tilted 3-point crown */}
              <path
                d="M272 162 L264 138 L280 149 L290 132 L300 149 L314 137 L308 162 Z"
                stroke="#111A14"
                strokeWidth="4"
                strokeLinejoin="round"
                fill="none"
                transform="rotate(-10 289 148)"
              />
            </svg>
          )}

          {/* 6. TRAVEL — Deep ocean teal with wireframe globe, crisp white airplane & EXPLORE TOGETHER */}
          {edition === 'travel' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Wireframe Globe on right */}
              <g stroke="#4FC3D4" fill="none" opacity="0.42">
                <circle cx="272" cy="122" r="102" strokeWidth="1.4" />
                <ellipse cx="272" cy="122" rx="58" ry="102" strokeWidth="1.1" />
                <ellipse cx="272" cy="122" rx="22" ry="102" strokeWidth="1" />
                <ellipse cx="272" cy="122" rx="102" ry="42" strokeWidth="1.1" />
                <ellipse cx="272" cy="122" rx="102" ry="74" strokeWidth="0.9" />
                <line x1="170" y1="122" x2="374" y2="122" strokeWidth="1.1" />
                <line x1="272" y1="20" x2="272" y2="224" strokeWidth="1.1" />
              </g>

              {/* Dashed flight arc */}
              <path
                d="M110 156 Q165 82 212 96"
                stroke="#7CE3EE"
                strokeWidth="1.4"
                strokeDasharray="4 4"
                fill="none"
                opacity="0.7"
              />

              {/* Crisp White Commercial Airplane Silhouette */}
              <g transform="translate(174, 86) rotate(-28)" fill="#FFFFFF">
                <path d="M26 11 L15 11 L7 0 L3 0 L8 11 L2 11 L-1 7 L-4 7 L-2 13 L-4 19 L-1 19 L2 15 L8 15 L3 26 L7 26 L15 15 L26 15 C29 15 31 14 31 13 C31 12 29 11 26 11 Z" />
              </g>

              {/* EXPLORE TOGETHER text */}
              <g
                fill="#D7F3F7"
                fontSize="10.5"
                fontWeight="600"
                letterSpacing="1.3"
                textAnchor="middle"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              >
                <text x="314" y="114">EXPLORE</text>
                <text x="314" y="128">TOGETHER</text>
              </g>
            </svg>
          )}

          {/* 7. CUSTOM — Procedural random designer patterns */}
          {edition === 'custom' && custom && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none">
              {custom.pattern === 'aurora' && (
                <>
                  <circle cx="305" cy="48" r="102" fill={custom.accent} opacity="0.28" />
                  <circle cx="95" cy="220" r="90" fill={custom.accent} opacity="0.18" />
                </>
              )}
              {custom.pattern === 'topo' && (
                <g stroke={custom.accent} strokeWidth="1.3" opacity="0.3" fill="none">
                  <path d="M120 -10 C180 40, 140 90, 220 120 C290 145, 270 210, 380 240" />
                  <path d="M165 -10 C215 35, 185 80, 255 105 C325 130, 310 190, 390 210" />
                  <path d="M210 -10 C255 30, 230 70, 295 92 C350 112, 340 170, 395 185" />
                  <path d="M75 -10 C135 50, 95 105, 185 138 C255 165, 235 220, 330 250" />
                </g>
              )}
              {custom.pattern === 'grid' && (
                <g stroke={custom.accent} strokeWidth="0.8" opacity="0.22">
                  {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => (
                    <line key={x} x1={x} y1="0" x2={x} y2="240" />
                  ))}
                  {[48, 96, 144, 192].map((y) => (
                    <line key={y} x1="0" y1={y} x2="380" y2={y} />
                  ))}
                </g>
              )}
              {custom.pattern === 'waves' && (
                <g stroke={custom.accent} strokeWidth="2.5" opacity="0.32" fill="none">
                  <path d="M0 170 Q95 125 190 170 T380 170" />
                  <path d="M0 192 Q95 147 190 192 T380 192" />
                  <path d="M0 214 Q95 169 190 214 T380 214" />
                </g>
              )}
              {custom.pattern === 'doodle' && (
                <g stroke={custom.accent} strokeWidth="3.8" strokeLinecap="round" fill="none" opacity="0.78">
                  <path d="M250 62 L262 42 L274 62 L286 44 L296 62" />
                  <circle cx="274" cy="116" r="25" />
                  <path d="M262 120 Q274 132 286 120" />
                </g>
              )}
              {custom.pattern === 'hugging' && (
                <>
                  <circle cx="236" cy="88" r="19" fill={custom.accent} opacity="0.65" />
                  <circle cx="316" cy="114" r="18" fill={custom.accent} opacity="0.45" />
                  <path
                    d="M175 186 C175 130, 228 112, 260 144 C285 168, 320 154, 336 178 C346 204, 310 232, 258 232 C206 232, 175 210, 175 186 Z"
                    fill={custom.accent}
                    opacity="0.52"
                  />
                </>
              )}
              <text
                x="354"
                y="130"
                textAnchor="end"
                fill={isLightText ? '#FFFFFF' : '#0F3124'}
                opacity="0.72"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="1.2"
                fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              >
                {custom.tagline}
              </text>
            </svg>
          )}

          {/* ==================== CLEAN FRONT OVERLAY (EXACT REFERENCE POSITIONS) ==================== */}
          <div className={`relative z-10 h-full flex flex-col justify-between ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
            {/* Top row: Friends Bank logo (left) + Contactless icon (right, except FRIENDS & DUO which match screenshot) */}
            <div className="flex items-start justify-between">
              <FriendsLogo variant={isLightText ? 'light' : 'dark'} size="sm" />
              {edition !== 'friends' && edition !== 'duo' && (
                <ContactlessIcon className="w-5 h-5 opacity-85 mt-0.5" />
              )}
            </div>

            {/* Middle-left: EMV Chip */}
            <div className="my-auto pt-1">
              <EmvChip tone={edition === 'friends' || edition === 'travel' ? 'gold' : 'silver'} />
            </div>

            {/* Bottom: Card Number + Holder Name + Mastercard circles */}
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div
                  className={`font-mono tracking-[0.11em] font-normal leading-none ${
                    compact ? 'text-[12px] sm:text-[13px]' : 'text-[14px] sm:text-[16px]'
                  }`}
                >
                  {displayNumber}
                </div>
                <div
                  className={`mt-2.5 font-medium tracking-[0.12em] uppercase truncate opacity-90 ${
                    compact ? 'text-[10px]' : 'text-[11px] sm:text-[12px]'
                  }`}
                >
                  {holder}
                </div>
              </div>
              {edition !== 'duo' && <DualCirclesMark />}
            </div>
          </div>

          {/* Frozen Frost Overlay */}
          {card.is_frozen ? (
            <div className="absolute inset-0 z-20 bg-sky-950/55 backdrop-blur-[2px] flex flex-col items-center justify-center text-white">
              <Snowflake className="w-8 h-8 text-sky-200 mb-1 animate-pulse" />
              <span className="text-xs font-bold tracking-widest uppercase">Карта заморожена</span>
            </div>
          ) : null}
        </div>

        {/* ==================== BACK SIDE (UNIQUE PER EDITION + PIXEL-ALIGNED HARDWARE) ==================== */}
        <div
          style={
            backStyle === 'transparent'
              ? {
                  background:
                    'linear-gradient(135deg, rgba(236,240,243,0.92) 0%, rgba(214,222,228,0.88) 50%, rgba(232,237,242,0.94) 100%)',
                }
              : backStyle === 'engraving'
              ? {
                  background:
                    edition === 'travel'
                      ? 'linear-gradient(135deg, #072936 0%, #041922 100%)'
                      : 'linear-gradient(135deg, #161918 0%, #0A0C0B 100%)',
                }
              : getFrontBackground()
          }
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-[20px] overflow-hidden shadow-card-soft border ${
            backStyle === 'transparent'
              ? 'border-white/80 text-[#12261E]'
              : backStyle === 'engraving'
              ? 'border-white/15 text-white'
              : isLightText
              ? 'border-white/15 text-white'
              : 'border-black/10 text-[#12261E]'
          }`}
        >
          {/* Realistic diagonal metallic glint on back */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: hovered ? 0.42 : 0,
              background: `linear-gradient(${108 - (tilt.gx - 50) * 0.45}deg, transparent ${
                Math.max(0, 100 - tilt.gx - 32)
              }%, rgba(255,255,255,0.26) ${100 - tilt.gx}%, transparent ${Math.min(100, 100 - tilt.gx + 32)}%)`,
            }}
          />

          {/* Subtle edition-specific background pattern on back */}
          {edition === 'travel' && backStyle !== 'transparent' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-25">
              <g stroke="#5CC8D7" strokeWidth="1" fill="none">
                <circle cx="70" cy="180" r="90" />
                <ellipse cx="70" cy="180" rx="44" ry="90" />
                <ellipse cx="70" cy="180" rx="90" ry="34" />
              </g>
            </svg>
          )}

          {edition === 'student' && backStyle !== 'transparent' && backStyle !== 'engraving' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-25">
              <g stroke="#111A14" strokeWidth="3.2" strokeLinecap="round" fill="none">
                <path d="M292 178 L286 158 L300 167 L308 152 L316 167 L328 158 L323 178 Z" />
                <circle cx="62" cy="166" r="16" />
                <path d="M54 169 Q62 176 70 169" />
              </g>
            </svg>
          )}

          {edition === 'crew' && backStyle !== 'transparent' && (
            <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
              <g stroke="#8CE050" strokeWidth="1.2" fill="none">
                <path d="M-10 45 C70 15, 130 95, 215 65 C285 40, 325 100, 390 75" />
                <path d="M-10 95 C75 65, 135 145, 220 115 C290 90, 330 150, 390 125" />
                <path d="M-10 145 C80 115, 140 195, 225 165 C295 140, 335 200, 390 175" />
              </g>
            </svg>
          )}

          {/* ==================== 1. CLASSIC BACK (EXACT POSTER #1 SIGNATURE STRIP WITH CVC & VALID INSIDE + HOLOGRAM) ==================== */}
          {backStyle === 'eink' && (
            <div className="relative z-10 h-full flex flex-col justify-between py-4 sm:py-5">
              {/* Subtle embossed security watermark on card back surface */}
              <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.07]">
                <circle cx="310" cy="185" r="78" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="310" cy="185" r="56" fill="none" stroke="currentColor" strokeWidth="1" />
                <circle cx="310" cy="185" r="34" fill="none" stroke="currentColor" strokeWidth="0.9" />
              </svg>

              {/* Full-width matte obsidian magnetic stripe */}
              <div className="relative z-10 w-full h-10 sm:h-11 bg-[#0A0D0C] flex items-center justify-end px-5 shadow-inner">
                <ContactlessIcon className="w-4 h-4 text-white/85" />
              </div>

              {/* Single sleek metallic signature strip with VALID & CVC cleanly INSIDE the right end (exact Poster #1) */}
              <div className="relative z-10 px-5 sm:px-6">
                <div
                  className="w-full h-9 sm:h-10 rounded-[5px] overflow-hidden shadow-inner border border-black/15 flex items-stretch"
                  style={{
                    background:
                      'linear-gradient(135deg, #D2D7D3 0%, #E1E5E2 45%, #C6CDC8 100%)',
                  }}
                >
                  {/* Left micro-diamond security weave area */}
                  <div
                    className="flex-1 h-full"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(15,49,36,0.12) 1px, transparent 1px), radial-gradient(rgba(15,49,36,0.08) 1px, transparent 1px)',
                      backgroundSize: '8px 8px',
                      backgroundPosition: '0 0, 4px 4px',
                    }}
                  />

                  {/* Right security panel INSIDE the strip with crisp VALID & CVC */}
                  <div className="h-full px-3.5 sm:px-4 bg-[#EEF1EF] border-l border-[#0F3124]/15 flex items-center gap-4 text-[#11241C] font-mono">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[8px] font-sans font-bold uppercase tracking-wider text-[#11241C]/50">
                        VALID
                      </span>
                      <span className="text-xs sm:text-[13px] font-bold tracking-wider">{expiry}</span>
                    </div>
                    <div className="w-[1px] h-4 bg-[#11241C]/15" />
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[8px] font-sans font-bold uppercase tracking-wider text-[#11241C]/50">
                        CVC
                      </span>
                      <span className="text-xs sm:text-[13px] font-bold tracking-wider italic">{cvc}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom support & metallic hologram seal */}
              <div className="relative z-10 px-5 sm:px-6 flex items-end justify-between text-[10px] sm:text-[11px]">
                <div className="leading-snug opacity-80">
                  <div className="font-semibold">Нужна помощь?</div>
                  <div className="opacity-70">Мы всегда рядом в приложении</div>
                </div>
                <div className="flex items-end gap-3">
                  <div className="text-right font-mono opacity-80 leading-snug">
                    <div>friendsbank.ru</div>
                    <div>8 800 777 88 00</div>
                  </div>
                  {/* Metallic holographic security seal */}
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#9AA8A0] via-[#E5EFEA] to-[#6E8A7A] border border-white/40 flex items-center justify-center shadow-sm shrink-0">
                    <FriendsLogo variant="dark" size="sm" showText={false} className="scale-[0.55] opacity-75" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. NFC BUTTON BACK (SCULPTED BUTTON + VALID THRU / CVC) ==================== */}
          {backStyle === 'nfc' && (
            <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <FriendsLogo variant={isLightText ? 'light' : 'dark'} size="sm" />
                <ContactlessIcon className="w-4 h-4 opacity-75" />
              </div>

              {/* Center: Sculpted machined metallic NFC button */}
              <div className="flex items-center justify-between gap-4 my-auto">
                <div className="w-[70px] h-[70px] rounded-full p-[5px] bg-gradient-to-br from-black/15 via-white/35 to-black/25 shadow-inner flex items-center justify-center shrink-0">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-[#F1ECE2] via-[#D8CFC0] to-[#B7AB97] border border-white/70 shadow-md flex items-center justify-center">
                    <FriendsLogo variant="dark" size="sm" showText={false} className="scale-90" />
                  </div>
                </div>

                <div className="text-right space-y-2">
                  <div className="inline-flex items-center gap-4">
                    <div>
                      <div className="text-[7px] uppercase tracking-widest opacity-55">Valid Thru</div>
                      <div className="text-xs font-mono font-bold">{expiry}</div>
                    </div>
                    <div>
                      <div className="text-[7px] uppercase tracking-widest opacity-55">CVC</div>
                      <div className="text-xs font-mono font-bold">{cvc}</div>
                    </div>
                  </div>
                  <div className="text-[8px] font-bold tracking-[0.16em] uppercase opacity-70">
                    TAP CONNECT BE FRIENDS
                  </div>
                </div>
              </div>

              <div className="flex items-end justify-between text-[8.5px] font-mono opacity-70">
                <span>friendsbank.ru</span>
                <span>8 800 777 88 00</span>
              </div>
            </div>
          )}

          {/* ==================== 3. TRANSPARENT FROSTED GLASS BACK (NFC COIL + VALID THRU / CVC) ==================== */}
          {backStyle === 'transparent' && (
            <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between">
              <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
                <rect x="16" y="16" width="348" height="208" rx="14" fill="none" stroke="#8C99A3" strokeWidth="1.2" />
                <rect x="22" y="22" width="336" height="196" rx="11" fill="none" stroke="#8C99A3" strokeWidth="0.9" />
                <rect x="28" y="28" width="324" height="184" rx="9" fill="none" stroke="#8C99A3" strokeWidth="0.7" />
              </svg>

              <div className="relative z-10 flex items-start justify-between">
                <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-[#12261E]/55">
                  Frosted Glass
                </span>
                <ContactlessIcon className="w-4 h-4 text-[#12261E]/70" />
              </div>

              {/* Clean translucent center with watermark + VALID/CVC */}
              <div className="relative z-10 my-auto flex items-center justify-between">
                <div className="opacity-25">
                  <FriendsLogo variant="dark" size="lg" showText={false} />
                </div>
                <div className="flex items-center gap-4 bg-white/55 backdrop-blur-md border border-white/80 rounded-md px-3.5 py-2">
                  <div>
                    <div className="text-[7px] uppercase tracking-widest text-[#12261E]/50">Valid Thru</div>
                    <div className="text-xs font-mono font-bold text-[#12261E]">{expiry}</div>
                  </div>
                  <div className="w-[1px] h-5 bg-[#12261E]/15" />
                  <div>
                    <div className="text-[7px] uppercase tracking-widest text-[#12261E]/50">CVC</div>
                    <div className="text-xs font-mono font-bold text-[#12261E]">{cvc}</div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between">
                <FriendsLogo variant="dark" size="sm" />
                <div className="text-right text-[8px] font-mono text-[#12261E]/65 leading-tight">
                  <div>friendsbank.ru</div>
                  <div>8 800 777 88 00</div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 4. LASER ENGRAVING TOPOGRAPHY BACK (COORDINATES + VALID THRU / CVC) ==================== */}
          {backStyle === 'engraving' && (
            <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between">
              <svg viewBox="0 0 380 240" className="absolute inset-0 w-full h-full pointer-events-none opacity-28">
                <g stroke={edition === 'crew' ? '#8CE050' : edition === 'travel' ? '#5CC8D7' : '#D4DCD7'} strokeWidth="1.15" fill="none">
                  <path d="M-15 35 C55 5, 115 80, 190 50 C255 25, 295 85, 395 55" />
                  <path d="M-15 65 C60 35, 120 110, 195 80 C260 55, 300 115, 395 85" />
                  <path d="M-15 95 C65 65, 125 140, 200 110 C265 85, 305 145, 395 115" />
                  <path d="M-15 125 C70 95, 130 170, 205 140 C270 115, 310 175, 395 145" />
                  <path d="M-15 155 C75 125, 135 200, 210 170 C275 145, 315 205, 395 175" />
                </g>
              </svg>

              {/* Top row: Laser-etched VALID THRU & CVC + Contactless */}
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-[7px] uppercase tracking-widest text-white/50">Valid Thru</div>
                    <div className="text-xs font-mono font-bold text-white">{expiry}</div>
                  </div>
                  <div>
                    <div className="text-[7px] uppercase tracking-widest text-white/50">CVC</div>
                    <div className="text-xs font-mono font-bold text-white">{cvc}</div>
                  </div>
                </div>
                <ContactlessIcon className="w-4 h-4 text-white/80" />
              </div>

              {/* Center-right: Coordinates + Custom Laser Engraving (no duplicate card number) */}
              <div className="relative z-10 text-right my-auto space-y-1">
                <div className="text-[9px] font-mono text-white/55">55.7558° N   37.6176° E</div>
                <div className="text-xs sm:text-sm font-bold tracking-wide text-white">
                  {card.engraving_text || 'Там, где мои люди'}
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between">
                <FriendsLogo variant="light" size="sm" />
                <div className="text-right text-[8.5px] font-mono text-white/55 leading-tight">
                  <div>friendsbank.ru</div>
                  <div>8 800 777 88 00</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
