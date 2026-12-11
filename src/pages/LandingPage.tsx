import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
} from 'lucide-react';
import { FriendsLogo } from '../components/FriendsLogo';
import {
  BankCard3D,
  CARD_EDITIONS_META,
  BACK_STYLES_META,
  generateRandomCustomDesign,
} from '../components/BankCard3D';
import { SbpLogo } from './TransfersPage';
import { BankBrandIcon, SUPPORTED_BANKS } from '../components/BankIcons';
import { LivingHeroBg } from '../components/LivingHeroBg';
import { BackStyle, CardEdition, CustomCardDesign } from '../types';
import { api, getToken } from '../lib/api';

type PortalTab = 'overview' | 'cards' | 'transfers' | 'rates' | 'tech';

const EDITIONS: Array<Exclude<CardEdition, 'custom'>> = [
  'friends',
  'duo',
  'crew',
  'freelance',
  'student',
  'travel',
];

const BACK_STYLES: BackStyle[] = ['eink', 'nfc', 'transparent', 'engraving'];

const PORTAL_TABS: Array<{ id: PortalTab; label: string }> = [
  { id: 'overview', label: 'Личный банк' },
  { id: 'cards', label: 'Карты' },
  { id: 'transfers', label: 'СБП и переводы' },
  { id: 'rates', label: 'Вклады и валюта' },
  { id: 'tech', label: 'Технологии' },
];

const LIVE_FEED = [
  { name: 'Алина Соколова', sub: 'СБП без комиссии', amount: '+3 450 ₽', positive: true },
  { name: 'Макс Волков', sub: 'Перевод по никнейму', amount: '+1 200 ₽', positive: true },
  { name: 'Кешбэк Friends Club', sub: 'Бонус за активность', amount: '+490 FC', positive: true },
  { name: 'Вклад Близкий круг', sub: 'Начисление процентов', amount: '+680 ₽', positive: true },
];

export const LandingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [hoveredTab, setHoveredTab] = useState<PortalTab | null>(null);
  const [heroEdition, setHeroEdition] = useState<CardEdition>('friends');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardsSide, setCardsSide] = useState<'front' | 'back'>('front');
  const [customDesign, setCustomDesign] = useState<CustomCardDesign>(() => generateRandomCustomDesign());
  const [feedIdx, setFeedIdx] = useState(0);
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 85]);
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, -36]);

  useEffect(() => {
    const id = setInterval(() => {
      setFeedIdx((i) => (i + 1) % LIVE_FEED.length);
    }, 3400);
    return () => clearInterval(id);
  }, []);

  // Interactive calculators
  const [calcAmount, setCalcAmount] = useState(150000);
  const [calcMonths, setCalcMonths] = useState(12);
  const [fxRub, setFxRub] = useState(10000);
  const [fxTarget, setFxTarget] = useState<'USD' | 'FC'>('USD');
  const [rates, setRates] = useState({ usd_rate: 92.5, fc_rate: 15, deposit_apy: 16.5, loan_rate: 12 });

  const isLoggedIn = Boolean(getToken());

  useEffect(() => {
    api('/api/public/stats')
      .then((d) => {
        if (d.settings) setRates(d.settings);
      })
      .catch(() => {});
  }, []);

  const calcProfit = Math.round(calcAmount * (rates.deposit_apy / 100) * (calcMonths / 12));
  const fxUsd = (fxRub / rates.usd_rate).toFixed(2);
  const fxFc = Math.round(fxRub / rates.fc_rate);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F3124] flex flex-col overflow-x-hidden">
      {/* ==================== CLEAN ARCHITECTURAL HEADER WITH GREEN UNDERLINE TABS ==================== */}
      <header className="sticky top-0 z-50 bg-[#FAF9F6]/92 backdrop-blur-xl border-b border-[#0F3124]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-10 h-full">
            <button
              onClick={() => setActiveTab('overview')}
              className="shrink-0 text-left focus:outline-none"
            >
              <FriendsLogo variant="dark" size="sm" />
            </button>

            {/* Architectural Underline Tabs (gradual smooth green line close under the word) */}
            <nav className="hidden lg:flex items-center gap-7">
              {PORTAL_TABS.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`group relative py-1 text-sm font-semibold transition-colors ${
                      isActive ? 'text-[#0F3124]' : 'text-[#0F3124]/60 hover:text-[#0F3124]'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span
                      className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full origin-left transition-transform duration-300 ease-out ${
                        isActive
                          ? 'bg-[#19694a] scale-x-100'
                          : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-5">
            {isLoggedIn ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F3124] text-white text-xs sm:text-sm font-bold hover:bg-[#174634]"
              >
                Открыть банк <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-bold text-[#0F3124]/80 hover:text-[#19694a] transition-colors"
                >
                  Войти
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0F3124] text-white text-xs sm:text-sm font-bold hover:bg-[#174634]"
                >
                  Открыть счёт
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile underline tab strip */}
        <div className="lg:hidden px-4 py-2.5 flex items-center gap-5 overflow-x-auto border-t border-[#0F3124]/6">
          {PORTAL_TABS.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`group relative shrink-0 py-0.5 text-xs font-bold transition-colors ${
                  isActive ? 'text-[#0F3124]' : 'text-[#0F3124]/55'
                }`}
              >
                {t.label}
                <span
                  className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#19694a] origin-left transition-transform duration-300 ease-out ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================== TABBED CONTENT VIEWPORT ==================== */}
      <main className="flex-1 w-full">
        <AnimatePresence mode="wait">
          {/* ==================== TAB 1: OVERVIEW (FULL-BLEED CINEMATIC REVOLUT HERO) ==================== */}
          {activeTab === 'overview' && (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              {/* Full-bleed architectural hero with living 60fps animated background & scroll parallax */}
              <section
                ref={heroRef}
                className="relative min-h-[600px] lg:min-h-[660px] flex items-center overflow-hidden bg-[#0B231A]"
              >
                <LivingHeroBg src="/images/revolut-hero-bg.jpg" bgScale={bgScale} bgY={bgY} />
                <div className="absolute inset-0 bg-gradient-to-r from-[#081C15]/92 via-[#0B261C]/62 to-transparent" />

                <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-12 gap-12 items-center">
                  {/* Left Monumental Typography */}
                  <div className="lg:col-span-6 space-y-6 text-white">
                    <h1 className="text-4xl sm:text-5xl lg:text-[64px] font-extrabold tracking-tight leading-[1.02]">
                      Меняйте взгляд <br />
                      на личные деньги
                    </h1>

                    <p className="text-base sm:text-lg text-white/78 max-w-sm leading-relaxed font-normal">
                      Счёт в трёх валютах, СБП без комиссии и умные карты для своих.
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <Link
                        to={isLoggedIn ? '/app' : '/login'}
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-[#0F3124] font-bold text-sm sm:text-base hover:bg-[#EFECE5]"
                      >
                        {isLoggedIn ? 'Перейти в личный банк' : 'Войти в Friends Онлайн'}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setActiveTab('cards')}
                        className="inline-flex items-center gap-2 px-6 py-4 rounded-full border border-white/30 text-white font-bold text-sm sm:text-base hover:bg-white/10"
                      >
                        Смотреть карты
                      </button>
                    </div>
                  </div>

                  {/* Right Floating Minimalist Glass Stage with subtle scroll parallax */}
                  <motion.div
                    style={{ y: cardParallaxY }}
                    className="lg:col-span-6 flex flex-col items-center lg:items-end gap-5 will-change-transform"
                  >
                    <div className="w-full max-w-md">
                      <BankCard3D
                        card={{
                          edition: heroEdition,
                          back_style: 'eink',
                          card_number: '4237 8100 2345 6789',
                          holder_name: 'ALEXEY PETROV',
                          cvc: '123',
                          eink_message: 'GOOD PEOPLE BRIGHTER DAYS',
                        }}
                        flipped={heroFlipped}
                        onFlipChange={setHeroFlipped}
                        showSecrets={true}
                      />
                    </div>

                    {/* Minimalist underline edition switcher right under hero card */}
                    <div className="w-full max-w-md flex items-center justify-between text-[11px] font-bold tracking-wider uppercase text-white/60 px-1">
                      {EDITIONS.map((ed) => (
                        <button
                          key={ed}
                          onClick={() => {
                            setHeroEdition(ed);
                            setHeroFlipped(false);
                          }}
                          className={`pb-1 border-b-2 transition-colors ${
                            heroEdition === ed
                              ? 'text-white border-[#A8D08D]'
                              : 'border-transparent hover:text-white/90'
                          }`}
                        >
                          {CARD_EDITIONS_META[ed].name}
                        </button>
                      ))}
                    </div>

                    {/* Live animated glass transaction feed */}
                    <div className="w-full max-w-md backdrop-blur-xl bg-white/12 border border-white/20 rounded-2xl p-4 text-white overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={feedIdx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.3 }}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#A8D08D]/20 text-[#A8D08D] flex items-center justify-center">
                              <ArrowDownLeft className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-sm font-bold">{LIVE_FEED[feedIdx].name}</div>
                              <div className="text-xs text-white/65">{LIVE_FEED[feedIdx].sub}</div>
                            </div>
                          </div>
                          <div className="text-base font-extrabold text-[#A8D08D]">
                            {LIVE_FEED[feedIdx].amount}
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </div>
              </section>

              {/* Concise Editorial Metrics Strip (zero repetition) */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-[#0F3124]/12 pt-8">
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">{rates.deposit_apy}%</div>
                    <div className="text-xs font-bold text-[#0F3124]/60 mt-1.5">Доход по вкладам</div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">0 ₽</div>
                    <div className="text-xs font-bold text-[#0F3124]/60 mt-1.5">Комиссия по СБП</div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">6 серий</div>
                    <div className="text-xs font-bold text-[#0F3124]/60 mt-1.5">Фирменные карты</div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#19694a]">Friends Pay</div>
                    <div className="text-xs font-bold text-[#0F3124]/60 mt-1.5">Оплата счетов в 1 клик</div>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {/* ==================== TAB 2: CARDS (CINEMATIC BANNER + CLEAN GALLERY) ==================== */}
          {activeTab === 'cards' && (
            <motion.div
              key="tab-cards"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="space-y-12 pb-16"
            >
              {/* Full-bleed Revolut Metal style dark studio banner */}
              <div className="relative h-72 sm:h-80 overflow-hidden bg-[#0A1F17] flex items-end">
                <img
                  src="/images/revolut-cards-stage.jpg"
                  alt="Friends Bank Cards Studio"
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081A13] via-[#081A13]/40 to-transparent" />
                <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 pb-8 flex flex-wrap items-end justify-between gap-4 text-white">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8D08D]">
                      Коллекция Friends Bank
                    </div>
                    <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-1">
                      Карты, которые отражают вас
                    </h2>
                  </div>

                  {/* Clean underline side switcher */}
                  <div className="flex items-center gap-6">
                    <button
                      onClick={() => setCardsSide('front')}
                      className={`pb-1.5 text-sm font-bold border-b-2 transition-colors ${
                        cardsSide === 'front' ? 'border-[#A8D08D] text-white' : 'border-transparent text-white/60 hover:text-white'
                      }`}
                    >
                      Лицевая сторона
                    </button>
                    <button
                      onClick={() => setCardsSide('back')}
                      className={`pb-1.5 text-sm font-bold border-b-2 transition-colors ${
                        cardsSide === 'back' ? 'border-[#A8D08D] text-white' : 'border-transparent text-white/60 hover:text-white'
                      }`}
                    >
                      Обратная сторона
                    </button>
                    <button
                      onClick={() => {
                        setCustomDesign(generateRandomCustomDesign());
                        setHeroEdition('custom');
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A8D08D] hover:text-white"
                    >
                      <RefreshCw className="w-4 h-4" /> Случайный дизайн
                    </button>
                  </div>
                </div>
              </div>

              <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
                {heroEdition === 'custom' && (
                  <div className="grid md:grid-cols-12 gap-8 items-center pb-10 border-b border-[#0F3124]/10">
                    <div className="md:col-span-5">
                      <BankCard3D
                        card={{
                          edition: 'custom',
                          custom_design: customDesign,
                          back_style: 'engraving',
                          card_number: '4237 8100 7777 2026',
                          holder_name: 'CUSTOM EDITION',
                        }}
                        showSecrets={true}
                      />
                    </div>
                    <div className="md:col-span-7 space-y-3">
                      <div className="text-xs font-bold uppercase tracking-widest text-[#19694a]">
                        Генератор дизайна
                      </div>
                      <h3 className="text-2xl font-extrabold">{customDesign.title}</h3>
                      <p className="text-sm text-[#0F3124]/65 max-w-lg">
                        Выпустите карту с уникальной палитрой, узором и персональной гравировкой внутри
                        приложения Friends Bank.
                      </p>
                      <div className="flex items-center gap-5 pt-2">
                        <button
                          onClick={() => setCustomDesign(generateRandomCustomDesign())}
                          className="text-sm font-bold text-[#0F3124] underline underline-offset-4 hover:text-[#19694a]"
                        >
                          Сгенерировать другой вариант
                        </button>
                        <Link
                          to={isLoggedIn ? '/app/cards' : '/login'}
                          className="px-6 py-2.5 rounded-full bg-[#0F3124] text-white text-xs font-bold"
                        >
                          Открыть Студию карт
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {/* Open breathable 3x2 gallery without heavy card frames */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-9 gap-y-12">
                  {EDITIONS.map((ed) => (
                    <div key={ed} className="space-y-4">
                      <BankCard3D
                        card={{
                          edition: ed,
                          back_style:
                            ed === 'crew' || ed === 'travel'
                              ? 'engraving'
                              : ed === 'duo'
                              ? 'nfc'
                              : ed === 'freelance'
                              ? 'transparent'
                              : 'eink',
                          card_number: '4237 8100 2345 6789',
                          holder_name:
                            ed === 'duo'
                              ? 'ALINA & MAX'
                              : ed === 'crew'
                              ? 'CREW MEMBER'
                              : ed === 'freelance'
                              ? 'DREAMER'
                              : ed === 'student'
                              ? 'STUDENT'
                              : ed === 'travel'
                              ? 'WORLD FRIEND'
                              : 'ALEXEY PETROV',
                          cvc: '123',
                          engraving_text: 'Там, где мои люди',
                          eink_message: 'GOOD PEOPLE BRIGHTER DAYS',
                        }}
                        flipped={cardsSide === 'back'}
                        showSecrets={true}
                      />
                      <div className="flex items-baseline justify-between border-t border-[#0F3124]/10 pt-3">
                        <div>
                          <h3 className="font-extrabold text-sm tracking-wider uppercase">
                            {CARD_EDITIONS_META[ed].name}
                          </h3>
                          <p className="text-xs text-[#0F3124]/60 mt-0.5">{CARD_EDITIONS_META[ed].subtitle}</p>
                        </div>
                        <span className="text-xs font-bold text-[#19694a]">0 ₽ в год</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 3: SBP & TRANSFERS (ASYMMETRIC EDITORIAL LAYOUT) ==================== */}
          {activeTab === 'transfers' && (
            <motion.div
              key="tab-transfers"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14"
            >
              <div className="grid lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-[#19694a]">
                    <SbpLogo className="w-5 h-5" /> Система Быстрых Платежей
                  </div>
                  <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
                    Переводите друзьям и в любые банки за секунду
                  </h2>
                  <p className="text-base text-[#0F3124]/65 leading-relaxed">
                    По номеру телефона через СБП, по никнейму внутри Friends Bank или по персональному
                    QR-коду. Без комиссии и с мгновенным цифровым чеком.
                  </p>
                  <div className="pt-2">
                    <Link
                      to={isLoggedIn ? '/app/transfers?tab=sbp' : '/login'}
                      className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
                    >
                      Сделать перевод по СБП <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6 border-l border-[#0F3124]/12 pl-0 lg:pl-12 space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-bold uppercase tracking-widest text-[#0F3124]/45">
                      Поддерживаемые банки
                    </div>
                    <div className="flex flex-wrap items-center gap-3.5">
                      {SUPPORTED_BANKS.map((bank) => (
                        <motion.div
                          key={bank}
                          whileHover={{ y: -4, scale: 1.06 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                          className="cursor-pointer"
                          title={bank}
                        >
                          <BankBrandIcon bank={bank} size={50} />
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 border-t border-[#0F3124]/10 pt-6">
                    <div>
                      <div className="text-3xl font-extrabold">0 ₽</div>
                      <div className="text-xs text-[#0F3124]/60 mt-1">Комиссия по СБП до 100 000 ₽</div>
                    </div>
                    <div>
                      <div className="text-3xl font-extrabold text-[#19694a]">0.4 сек</div>
                      <div className="text-xs text-[#0F3124]/60 mt-1">Среднее время зачисления</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 4: DEPOSITS & CURRENCY (SWISS ARCHITECTURAL FINANCIAL WORKSPACE) ==================== */}
          {activeTab === 'rates' && (
            <motion.div
              key="tab-rates"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10"
            >
              {/* Top Architectural Header + Live Ticker Bar */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#0F3124]/12">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#19694a]">
                    Инструменты доходности
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
                    Вклады и обмен валют
                  </h2>
                </div>

                {/* Crisp Monospace Live Market Strip */}
                <div className="grid grid-cols-3 divide-x divide-[#0F3124]/12 border border-[#0F3124]/12 rounded-lg bg-white">
                  <div className="px-4 py-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">USD / RUB</div>
                    <div className="text-sm font-mono font-extrabold mt-0.5">{rates.usd_rate.toFixed(2)} ₽</div>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">FC / RUB</div>
                    <div className="text-sm font-mono font-extrabold mt-0.5">{rates.fc_rate.toFixed(2)} ₽</div>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">Ставка</div>
                    <div className="text-sm font-mono font-extrabold text-[#19694a] mt-0.5">
                      {rates.deposit_apy}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Unified 2-Column Swiss Grid (clean 1px border, no mismatched dark blob) */}
              <div className="grid lg:grid-cols-12 border border-[#0F3124]/12 rounded-xl bg-white overflow-hidden">
                {/* Left Column: Deposit Calculator + Dynamic Growth Bar Chart */}
                <div className="lg:col-span-7 p-6 sm:p-8 lg:border-r border-b lg:border-b-0 border-[#0F3124]/12 flex flex-col justify-between gap-8">
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold text-[#0F3124]/50 uppercase tracking-wider">
                          Калькулятор вклада
                        </div>
                        <div className="text-2xl font-extrabold tracking-tight mt-0.5">
                          {rates.deposit_apy}% годовых
                        </div>
                      </div>

                      {/* Sharp segmented term selector */}
                      <div className="inline-flex border border-[#0F3124]/15 rounded-lg overflow-hidden">
                        {[3, 6, 12, 24].map((m) => (
                          <button
                            key={m}
                            onClick={() => setCalcMonths(m)}
                            className={`px-3.5 py-2 text-xs font-bold transition-colors ${
                              calcMonths === m
                                ? 'bg-[#0F3124] text-white'
                                : 'bg-white text-[#0F3124]/65 hover:bg-[#FAF9F6]'
                            }`}
                          >
                            {m} мес
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Amount control */}
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-[#0F3124]/60">Сумма размещения</span>
                        <span className="text-2xl font-mono font-extrabold tracking-tight">
                          {calcAmount.toLocaleString('ru-RU')} ₽
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10000}
                        max={1000000}
                        step={10000}
                        value={calcAmount}
                        onChange={(e) => setCalcAmount(Number(e.target.value))}
                        className="w-full h-1.5 bg-[#E6E2D8] rounded-none appearance-none cursor-pointer accent-[#0F3124]"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-[#0F3124]/40">
                        <span>10 000 ₽</span>
                        <span>500 000 ₽</span>
                        <span>1 000 000 ₽</span>
                      </div>
                    </div>

                    {/* Dynamic Monthly Growth Chart */}
                    <div className="pt-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45 mb-3">
                        Динамика накопления по месяцам
                      </div>
                      <div className="h-28 flex items-end gap-1.5">
                        {Array.from({ length: Math.min(calcMonths, 12) }).map((_, i, arr) => {
                          const stepRatio = (i + 1) / arr.length;
                          const principalH = 52;
                          const profitH = Math.round(stepRatio * (calcMonths >= 24 ? 46 : calcMonths >= 12 ? 36 : 22));
                          return (
                            <div key={i} className="flex-1 h-full flex flex-col justify-end gap-0.5">
                              <div
                                className="w-full bg-[#76A962] transition-all duration-300"
                                style={{ height: `${profitH}%` }}
                              />
                              <div
                                className="w-full bg-[#0F3124]/15"
                                style={{ height: `${principalH}%` }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Clean tabular summary footer */}
                  <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#0F3124]/10">
                    <div>
                      <div className="text-[11px] text-[#0F3124]/50 font-medium">Вложено</div>
                      <div className="text-base sm:text-lg font-mono font-bold mt-0.5">
                        {calcAmount.toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#0F3124]/50 font-medium">Доход</div>
                      <div className="text-base sm:text-lg font-mono font-extrabold text-[#19694a] mt-0.5">
                        +{calcProfit.toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#0F3124]/50 font-medium">К выплате</div>
                      <div className="text-base sm:text-lg font-mono font-extrabold mt-0.5">
                        {(calcAmount + calcProfit).toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Clean Wise/Revolut-style Architectural FX Converter */}
                <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAF9F6] flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div>
                      <div className="text-xs font-bold text-[#0F3124]/50 uppercase tracking-wider">
                        Конвертер валют
                      </div>
                      <div className="text-2xl font-extrabold tracking-tight mt-0.5">
                        Обмен без комиссии
                      </div>
                    </div>

                    {/* Input Row: Send RUB */}
                    <div className="bg-white border border-[#0F3124]/15 rounded-lg p-4 space-y-1.5 focus-within:border-[#19694a] transition-colors">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#0F3124]/50">
                        <span>Вы отдаёте</span>
                        <span className="font-mono text-[#0F3124]">RUB</span>
                      </div>
                      <input
                        type="number"
                        min={100}
                        value={fxRub}
                        onChange={(e) => setFxRub(Math.max(0, Number(e.target.value)))}
                        className="w-full text-2xl font-mono font-extrabold text-[#0F3124] bg-transparent outline-none"
                      />
                    </div>

                    {/* Rate breakdown hairline */}
                    <div className="pl-4 border-l-2 border-[#19694a] space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#0F3124]/55">Курс конвертации</span>
                        <span className="font-mono font-bold">
                          {fxTarget === 'USD'
                            ? `1 USD = ${rates.usd_rate} ₽`
                            : `1 FC = ${rates.fc_rate} ₽`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#0F3124]/55">Комиссия банка</span>
                        <span className="font-mono font-bold text-[#19694a]">0 ₽</span>
                      </div>
                    </div>

                    {/* Output Row: Receive USD or FC */}
                    <div className="bg-white border border-[#0F3124]/15 rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#0F3124]/50">Вы получаете</span>
                        <div className="inline-flex border border-[#0F3124]/15 rounded overflow-hidden">
                          {(['USD', 'FC'] as const).map((cur) => (
                            <button
                              key={cur}
                              type="button"
                              onClick={() => setFxTarget(cur)}
                              className={`px-2.5 py-1 text-[11px] font-mono font-bold transition-colors ${
                                fxTarget === cur
                                  ? 'bg-[#0F3124] text-white'
                                  : 'bg-white text-[#0F3124]/60 hover:bg-[#FAF9F6]'
                              }`}
                            >
                              {cur}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="text-2xl font-mono font-extrabold text-[#19694a]">
                        {fxTarget === 'USD' ? `$${fxUsd}` : `${fxFc} FC`}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={isLoggedIn ? '/app/transfers?tab=exchange' : '/login'}
                    className="w-full py-3.5 rounded-lg bg-[#0F3124] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#174634] transition-colors"
                  >
                    Обменять в приложении <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 5: TECHNOLOGIES (EDITORIAL VISUAL SHOWCASE) ==================== */}
          {activeTab === 'tech' && (
            <motion.div
              key="tab-tech"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14"
            >
              <div className="max-w-2xl">
                <div className="text-xs font-bold uppercase tracking-widest text-[#19694a]">
                  Инновации Friends Bank
                </div>
                <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-1">
                  Технологии на обратной стороне карты
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-7">
                {BACK_STYLES.map((bs) => (
                  <div key={bs} className="space-y-3">
                    <BankCard3D
                      card={{
                        edition: 'friends',
                        back_style: bs,
                        card_number: '4237 8100 2345 6789',
                        cvc: '123',
                        engraving_text: 'Там, где мои люди',
                        eink_message: '72 340 ₽',
                      }}
                      flipped={true}
                      interactive={false}
                      showSecrets={true}
                      compact
                    />
                    <div className="border-t border-[#0F3124]/10 pt-3">
                      <div className="font-extrabold text-sm">{BACK_STYLES_META[bs].name}</div>
                      <div className="text-xs text-[#0F3124]/60 mt-0.5">{BACK_STYLES_META[bs].desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Large clean editorial photography strip */}
              <div className="grid md:grid-cols-2 gap-8 pt-4">
                <div className="space-y-3">
                  <img
                    src="/images/hero-living-card.jpg"
                    alt="Living Card"
                    className="w-full h-72 object-cover rounded-[24px]"
                  />
                  <div className="font-extrabold text-lg">Живая экосистема карты</div>
                  <p className="text-sm text-[#0F3124]/65">
                    Чем активнее вы пользуетесь картой, тем выше кешбэк и бонусы в FriendCoins.
                  </p>
                </div>
                <div className="space-y-3">
                  <img
                    src="/images/nfc-card.jpg"
                    alt="NFC Smart Touch"
                    className="w-full h-72 object-cover rounded-[24px]"
                  />
                  <div className="font-extrabold text-lg">One Tap NFC</div>
                  <p className="text-sm text-[#0F3124]/65">
                    Одно касание для обмена реквизитами, QR-оплаты и разделения счёта в компании.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ==================== MINIMAL FOOTER ==================== */}
      <footer className="border-t border-[#0F3124]/10 py-6 bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-bold tracking-[0.16em] uppercase text-[#0F3124]/50">
          <div>FRIENDS BANK</div>
          <div className="flex items-center gap-5">
            <span>ЛЮДИ</span>
            <span className="w-[1px] h-3 bg-[#0F3124]/20" />
            <span>ВОЗМОЖНОСТИ</span>
            <span className="w-[1px] h-3 bg-[#0F3124]/20" />
            <span>БОЛЬШЕ ЗАВТРА</span>
          </div>
          <div>8 800 777 88 00</div>
        </div>
      </footer>
    </div>
  );
};
