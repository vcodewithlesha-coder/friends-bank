import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dices,
  Plus,
  Snowflake,
  Trash2,
  Star,
  RotateCw,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Copy,
  Check,
  ArrowUp,
  Info,
  FileText,
  Bell,
  CreditCard,
  SlidersHorizontal,
  XCircle,
  Pin,
} from 'lucide-react';
import { BankCard, BackStyle, CardEdition, Currency, CustomCardDesign, Transaction, User } from '../types';
import {
  BankCard3D,
  CARD_EDITIONS_META,
  BACK_STYLES_META,
  generateRandomCustomDesign,
} from '../components/BankCard3D';
import { TransactionIcon } from '../components/TransactionIcon';
import { api, formatMoney } from '../lib/api';
import { BankToast } from '../components/BankToast';

interface CardsStudioPageProps {
  user: User;
  cards: BankCard[];
  transactions?: Transaction[];
  onRefresh: () => void;
}

const EDITIONS: Array<Exclude<CardEdition, 'custom'>> = [
  'friends',
  'duo',
  'crew',
  'freelance',
  'student',
  'travel',
];

const PATTERNS: Array<{ id: CustomCardDesign['pattern']; label: string }> = [
  { id: 'aurora', label: 'Аврора' },
  { id: 'topo', label: 'Топография' },
  { id: 'hugging', label: 'Friends Art' },
  { id: 'holo', label: 'Голография' },
  { id: 'doodle', label: 'Дудл' },
  { id: 'waves', label: 'Волны' },
  { id: 'grid', label: 'Сетка' },
];

function randomDigits(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) out += Math.floor(Math.random() * 10);
  return out;
}

function getCardMiniGradient(card: BankCard): string {
  switch (card.edition) {
    case 'friends':
      return 'linear-gradient(135deg, #164432 0%, #092117 100%)';
    case 'duo':
      return 'linear-gradient(135deg, #F2ECE0 0%, #DDD1B8 100%)';
    case 'crew':
      return 'linear-gradient(135deg, #1B1E1D 0%, #070808 100%)';
    case 'freelance':
      return 'linear-gradient(135deg, #D5E2EA 0%, #E7D5E8 55%, #D3EAE0 100%)';
    case 'student':
      return 'linear-gradient(135deg, #DCF0A8 0%, #C5DF82 100%)';
    case 'travel':
      return 'linear-gradient(135deg, #11586D 0%, #062531 100%)';
    case 'custom':
      return `linear-gradient(135deg, ${card.custom_design?.bgFrom || '#0F3124'} 0%, ${
        card.custom_design?.bgTo || '#19694a'
      } 100%)`;
  }
}

export const CardsStudioPage: React.FC<CardsStudioPageProps> = ({
  user,
  cards,
  transactions = [],
  onRefresh,
}) => {
  // Alfa-Bank view modes: 'wallet' (list + full Alfa card detail) | 'create' (2-step studio)
  const [view, setView] = useState<'wallet' | 'create'>('wallet');
  const [selectedCardId, setSelectedCardId] = useState<number | null>(cards[0]?.id ?? null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [detailFlipped, setDetailFlipped] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);
  const [copiedNum, setCopiedNum] = useState(false);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [openDrawer, setOpenDrawer] = useState<'none' | 'requisites' | 'limits' | 'about'>('none');

  // 2-step create wizard state
  const [step, setStep] = useState<0 | 1>(0);
  const [edition, setEdition] = useState<CardEdition>('friends');
  const [customDesign, setCustomDesign] = useState<CustomCardDesign>(() => generateRandomCustomDesign());
  const [backStyle, setBackStyle] = useState<BackStyle>('eink');
  const [currency, setCurrency] = useState<Currency>('RUB');
  const [engravingText, setEngravingText] = useState('Там, где мои люди');
  const [holderName, setHolderName] = useState(user.full_name);
  const [previewFlipped, setPreviewFlipped] = useState(false);

  // Rolling digits issuance animation state
  const [issuing, setIssuing] = useState(false);
  const [rollingNumber, setRollingNumber] = useState('4237 8100 0000 0000');
  const [rollingCvc, setRollingCvc] = useState('•••');
  const [issueStage, setIssueStage] = useState('');

  // Floating top toast
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedCard = cards.find((c) => c.id === selectedCardId) || cards[0] || null;

  const getBalanceForCurrency = (cur: Currency) =>
    cur === 'USD' ? user.balance_usd : cur === 'FC' ? user.balance_fc : user.balance_rub;

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3400);
  };

  const handleRandomize = () => {
    setCustomDesign(generateRandomCustomDesign());
    setEdition('custom');
    setPreviewFlipped(false);
  };

  const handleCreateCard = async () => {
    if (issuing) return;
    setIssuing(true);
    setPreviewFlipped(false);
    setIssueStage('Генерация уникального номера карты');

    try {
      const res = await api<{ card: BankCard }>('/api/cards', {
        method: 'POST',
        body: JSON.stringify({
          edition,
          custom_design: edition === 'custom' ? customDesign : null,
          back_style: backStyle,
          engraving_text: engravingText,
          eink_message: 'GOOD PEOPLE BRIGHTER DAYS',
          currency,
          holder_name: holderName,
        }),
      });

      const finalNum = res.card.card_number;
      const parts = finalNum.split(' ');
      let tick = 0;

      const interval = setInterval(() => {
        tick++;
        const p1 = parts[0];
        const p2 = tick > 6 ? parts[1] : randomDigits(4);
        const p3 = tick > 12 ? parts[2] : randomDigits(4);
        const p4 = tick > 18 ? parts[3] : randomDigits(4);
        setRollingNumber(`${p1} ${p2} ${p3} ${p4}`);
        setRollingCvc(tick > 20 ? res.card.cvc : randomDigits(3));

        if (tick === 10) setIssueStage('Шифрование CVC и выпуск чипа');
        if (tick === 18) setIssueStage('Активация карты в Friends Bank');

        if (tick >= 24) {
          clearInterval(interval);
          setTimeout(() => {
            setIssuing(false);
            setStep(0);
            setSelectedCardId(res.card.id);
            setView('wallet');
            showToast('ok', `Карта •••• ${parts[3]} выпущена`);
            onRefresh();
          }, 420);
        }
      }, 65);
    } catch (err: any) {
      setIssuing(false);
      showToast('err', err.message);
    }
  };

  const toggleFreeze = async (card: BankCard) => {
    await api(`/api/cards/${card.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_frozen: !card.is_frozen }),
    });
    showToast('ok', card.is_frozen ? 'Карта разморожена' : 'Карта заморожена');
    onRefresh();
  };

  const setPrimary = async (card: BankCard) => {
    await api(`/api/cards/${card.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_primary: true }),
    });
    showToast('ok', 'Карта сделана основной');
    onRefresh();
  };

  const deleteCard = async (card: BankCard) => {
    if (!confirm('Закрыть эту виртуальную карту?')) return;
    try {
      await api(`/api/cards/${card.id}`, { method: 'DELETE' });
      setSelectedCardId(null);
      showToast('ok', 'Карта закрыта');
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const copyCardNum = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedNum(true);
    showToast('ok', 'Номер карты скопирован');
    setTimeout(() => setCopiedNum(false), 1800);
  };

  const updateLimit = async (card: BankCard, newLimit: number) => {
    await api(`/api/cards/${card.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ spending_limit: newLimit }),
    });
    showToast('ok', `Лимит обновлён: ${newLimit.toLocaleString('ru-RU')} ₽`);
    onRefresh();
  };

  return (
    <div className="min-h-[calc(100vh-116px)] flex flex-col gap-5">
      {/* iOS / Alfa-Bank Push Notification Overlay */}
      <BankToast toast={toast} onClose={() => setToast(null)} />

      {/* Top Bar: Clean Back Link only when creating a new card */}
      {view === 'create' && (
        <div className="flex items-center justify-between border-b border-[#0F3124]/12 pb-3">
          <button
            onClick={() => setView('wallet')}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0F3124]/70 hover:text-[#0F3124]"
          >
            <ArrowLeft className="w-4 h-4" /> Назад к моим картам
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col">
      <AnimatePresence mode="wait">
        {/* ==================== VIEW 1: FULL-SCREEN ALFA-BANK WALLET LIST + ICON-FIRST CARD DETAIL ==================== */}
        {view === 'wallet' ? (
          <motion.div
            key="wallet-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="flex-1 grid lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Left Column: Full-Height Sharp Minimal Wallet List */}
            <div className={`lg:col-span-5 bg-white border border-[#0F3124]/15 overflow-hidden flex-col justify-between ${mobileShowDetail ? 'hidden lg:flex' : 'flex'}`}>
              <div>
                <div className="px-5 py-4 border-b border-[#0F3124]/10 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#0F3124]/50">
                    Мои карты ({cards.length})
                  </span>
                </div>

                <div className="divide-y divide-[#0F3124]/8">
                  {cards.map((c) => {
                    const isSelected = selectedCard?.id === c.id;
                    const title =
                      c.edition === 'custom'
                        ? c.custom_design?.title || 'Custom'
                        : CARD_EDITIONS_META[c.edition].name;
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCardId(c.id);
                          setDetailFlipped(false);
                          setShowSecrets(false);
                          setMobileShowDetail(true);
                        }}
                        className={`w-full px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors ${
                          isSelected ? 'bg-[#FAF9F6] border-l-2 border-[#19694a]' : 'hover:bg-[#FAF9F6]/70'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-12 h-8 rounded-[5px] shadow-sm border border-black/10 shrink-0 relative overflow-hidden"
                            style={{ background: getCardMiniGradient(c) }}
                          >
                            <div className="absolute bottom-1 left-1.5 text-[7px] font-mono text-white/85">
                              {c.card_number.slice(-4)}
                            </div>
                          </div>
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-sm font-extrabold truncate">{title}</span>
                            <span className="text-[11px] font-mono text-[#0F3124]/45">
                              {c.card_number.slice(-4)}
                            </span>
                            {c.is_primary ? (
                              <Star className="w-3.5 h-3.5 text-[#19694a] fill-[#19694a] shrink-0" />
                            ) : null}
                            {c.is_frozen ? (
                              <Snowflake className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-mono font-extrabold">
                            {formatMoney(getBalanceForCurrency(c.currency), c.currency)}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single New Card Button at the Bottom */}
              <div className="p-4 border-t border-[#0F3124]/10 bg-[#FAF9F6]">
                <button
                  onClick={() => setView('create')}
                  className="w-full py-3.5 bg-[#0F3124] hover:bg-[#174634] text-xs font-bold text-white inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Выпустить новую карту
                </button>
              </div>
            </div>

            {/* Right Column: Sharp Architectural Card Screen + Full-Screen Split Modals */}
            {selectedCard && (
              <motion.div
                key={selectedCard.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22 }}
                className={`lg:col-span-7 bg-white border border-[#0F3124]/15 flex-col divide-y divide-[#0F3124]/12 ${mobileShowDetail ? 'flex' : 'hidden lg:flex'}`}
              >
                {/* Mobile Back Bar (like Alfa-Bank mobile card screen) */}
                <div className="lg:hidden px-4 py-3 bg-[#FAF9F6] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3124]"
                  >
                    <ArrowLeft className="w-4 h-4" /> Все карты ({cards.length})
                  </button>
                  <span className="text-[11px] font-mono text-[#0F3124]/50">
                    {selectedCard.card_number.slice(-4)}
                  </span>
                </div>
                {/* 1. TOP ACCOUNT HERO: Balance + 3D Card + Sharp Rectangular Buttons */}
                <div className="p-6 space-y-6">
                  <div className="grid sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-6 space-y-1">
                      <div className="text-xs font-bold uppercase tracking-widest text-[#0F3124]/50">
                        {selectedCard.edition === 'custom'
                          ? selectedCard.custom_design?.title || 'Карта'
                          : CARD_EDITIONS_META[selectedCard.edition].name}
                      </div>
                      <div className="text-3xl sm:text-4xl font-mono font-extrabold tracking-tight">
                        {formatMoney(getBalanceForCurrency(selectedCard.currency), selectedCard.currency)}
                      </div>
                    </div>

                    <div className="sm:col-span-6">
                      <BankCard3D
                        card={selectedCard}
                        flipped={detailFlipped}
                        onFlipChange={setDetailFlipped}
                        showSecrets={showSecrets}
                        compact
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      to="/app/transfers?tab=qr"
                      className="py-3.5 bg-[#0F3124] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#174634]"
                    >
                      <Plus className="w-4 h-4" /> Пополнить
                    </Link>
                    <Link
                      to="/app/transfers"
                      className="py-3.5 bg-[#0F3124] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#174634]"
                    >
                      <ArrowUp className="w-4 h-4" /> Оплатить
                    </Link>
                  </div>
                </div>

                {/* 2. ИСТОРИЯ ОПЕРАЦИЙ (Sharp, Zero Round Corners) */}
                <div className="p-6 space-y-3 bg-[#FAF9F6]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#0F3124]/50">
                      История операций
                    </span>
                    <Link to="/app/history" className="text-xs font-bold text-[#19694a] hover:underline">
                      Посмотреть все
                    </Link>
                  </div>
                  {transactions.length === 0 ? (
                    <div className="text-xs text-[#0F3124]/45 py-2">Операций пока нет</div>
                  ) : (
                    <div className="divide-y divide-[#0F3124]/10 border-t border-[#0F3124]/10">
                      {transactions.slice(0, 2).map((tx) => {
                        const isIn = tx.to_user_id === user.id && tx.from_user_id !== user.id;
                        return (
                          <Link
                            key={tx.id}
                            to={`/app/receipt/${tx.id}`}
                            className="py-3 px-1 flex items-center justify-between gap-3 hover:bg-white transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <TransactionIcon type={tx.type} isIncoming={isIn} />
                              <div className="min-w-0">
                                <div className="text-sm font-bold truncate">{tx.title}</div>
                                <div className="text-[11px] text-[#0F3124]/45">
                                  {new Date(tx.created_at + 'Z').toLocaleDateString('ru-RU', {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div
                                className={`text-sm font-mono font-extrabold ${
                                  isIn ? 'text-[#19694a]' : 'text-[#0F3124]'
                                }`}
                              >
                                {isIn ? '+' : '−'}
                                {formatMoney(tx.amount, tx.currency)}
                              </div>
                              <ChevronRight className="w-4 h-4 text-[#0F3124]/25" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. CLEAN SINGLE-LINE ACTIONS (NO SUBTITLE NOISE — EACH OPENS FULL-SCREEN ARCHITECTURAL MODAL) */}
                <div className="divide-y divide-[#0F3124]/10">
                  <button
                    type="button"
                    onClick={() => setOpenDrawer('requisites')}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FAF9F6] text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <FileText className="w-4 h-4 text-[#0F3124]/55 shrink-0" />
                      <span className="text-sm font-bold">Открыть реквизиты</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOn((v) => !v);
                      showToast('ok', !notificationsOn ? 'Уведомления подключены' : 'Уведомления отключены');
                    }}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FAF9F6] text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <Bell className="w-4 h-4 text-[#0F3124]/55 shrink-0" />
                      <span className="text-sm font-bold">Уведомления</span>
                    </div>
                    <span
                      className={`w-9 h-5 p-0.5 transition-colors flex items-center ${
                        notificationsOn ? 'bg-[#19694a] justify-end' : 'bg-[#0F3124]/20 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 bg-white shadow-sm" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrimary(selectedCard)}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FAF9F6] text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <Star
                        className={`w-4 h-4 shrink-0 ${
                          selectedCard.is_primary ? 'text-[#19694a] fill-[#19694a]' : 'text-[#0F3124]/55'
                        }`}
                      />
                      <span className="text-sm font-bold">Настроить счёт для переводов</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenDrawer('limits')}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FAF9F6] text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <SlidersHorizontal className="w-4 h-4 text-[#0F3124]/55 shrink-0" />
                      <span className="text-sm font-bold">Посмотреть лимиты</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenDrawer('about')}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FAF9F6] text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <Info className="w-4 h-4 text-[#0F3124]/55 shrink-0" />
                      <span className="text-sm font-bold">Тарифы и условия</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                  </button>
                </div>

                {/* 4. BOTTOM UTILITY BAR */}
                <div className="grid grid-cols-3 divide-x divide-[#0F3124]/10 bg-[#FAF9F6] text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => toggleFreeze(selectedCard)}
                    className="py-4 flex items-center justify-center gap-2 hover:bg-white transition-colors"
                  >
                    <Snowflake className={`w-4 h-4 ${selectedCard.is_frozen ? 'text-sky-600' : 'text-[#0F3124]/60'}`} />
                    <span>{selectedCard.is_frozen ? 'Разморозить' : 'Заморозить'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailFlipped((v) => !v)}
                    className="py-4 flex items-center justify-center gap-2 hover:bg-white transition-colors"
                  >
                    <Pin className="w-4 h-4 text-[#0F3124]/60" />
                    <span>Перевернуть</span>
                  </button>
                  {cards.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => deleteCard(selectedCard)}
                      className="py-4 flex items-center justify-center gap-2 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Закрыть</span>
                    </button>
                  ) : (
                    <div className="py-4 flex items-center justify-center text-[#0F3124]/35">Основная</div>
                  )}
                </div>

                {/* ==================== FULL-SCREEN ARCHITECTURAL SPLIT OVERLAY MODAL ==================== */}
                <AnimatePresence>
                  {openDrawer !== 'none' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="fixed inset-0 z-[130] bg-white grid lg:grid-cols-12"
                    >
                      {/* Left Dark Architectural Card Showcase */}
                      <div className="hidden lg:flex lg:col-span-5 bg-[#0B231A] text-white p-12 flex-col justify-between relative overflow-hidden">
                        <img
                          src="/images/auth-stage-bg.jpg"
                          alt="Studio"
                          className="absolute inset-0 w-full h-full object-cover opacity-35"
                        />
                        <div className="relative z-10 text-xs font-mono uppercase tracking-[0.2em] text-[#A8D08D]">
                          Friends Bank Vault
                        </div>
                        <div className="relative z-10 max-w-sm mx-auto w-full">
                          <BankCard3D
                            card={selectedCard}
                            flipped={openDrawer === 'requisites'}
                            showSecrets={openDrawer === 'requisites'}
                          />
                        </div>
                        <div className="relative z-10 text-xs font-mono text-white/50">
                          {selectedCard.holder_name}
                        </div>
                      </div>

                      {/* Right Sharp Full-Height Functional Workspace */}
                      <motion.div
                        initial={{ x: 32, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 24, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-12 bg-white overflow-y-auto"
                      >
                        <div className="flex items-center justify-between border-b border-[#0F3124]/12 pb-5">
                          <button
                            type="button"
                            onClick={() => setOpenDrawer('none')}
                            className="inline-flex items-center gap-2 text-sm font-bold text-[#0F3124]/70 hover:text-[#0F3124]"
                          >
                            <ArrowLeft className="w-4 h-4" /> Назад к карте
                          </button>
                          <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#19694a]">
                            {openDrawer === 'requisites'
                              ? 'Реквизиты'
                              : openDrawer === 'limits'
                              ? 'Лимиты'
                              : 'Тарифы'}
                          </span>
                        </div>

                        <div className="max-w-xl w-full mx-auto py-10 space-y-8">
                          {openDrawer === 'requisites' && (
                            <>
                              <h2 className="text-3xl font-extrabold tracking-tight">Реквизиты карты</h2>
                              <div className="divide-y divide-[#0F3124]/12 border-y border-[#0F3124]/12">
                                <div className="py-5 flex items-center justify-between gap-4">
                                  <div>
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                                      Номер карты
                                    </div>
                                    <div className="text-xl font-mono font-extrabold mt-1">
                                      {selectedCard.card_number}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => copyCardNum(selectedCard.card_number)}
                                    className="px-4 py-2.5 bg-[#0F3124] text-white text-xs font-bold inline-flex items-center gap-1.5"
                                  >
                                    {copiedNum ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copiedNum ? 'Скопировано' : 'Копировать'}
                                  </button>
                                </div>
                                <div className="py-5 grid grid-cols-3 gap-6">
                                  <div>
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                                      Valid Thru
                                    </div>
                                    <div className="text-xl font-mono font-extrabold mt-1">{selectedCard.expiry}</div>
                                  </div>
                                  <div>
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                                      CVC
                                    </div>
                                    <div className="text-xl font-mono font-extrabold mt-1">{selectedCard.cvc}</div>
                                  </div>
                                  <div>
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                                      PIN-код
                                    </div>
                                    <div className="text-xl font-mono font-extrabold mt-1">{selectedCard.pin}</div>
                                  </div>
                                </div>
                                <div className="py-5">
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                                    Владелец
                                  </div>
                                  <div className="text-lg font-mono font-bold mt-1">{selectedCard.holder_name}</div>
                                </div>
                              </div>
                            </>
                          )}

                          {openDrawer === 'limits' && (
                            <>
                              <h2 className="text-3xl font-extrabold tracking-tight">Лимиты операций</h2>
                              <div className="space-y-6 border-y border-[#0F3124]/12 py-8">
                                <div className="flex items-baseline justify-between">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/50">
                                    Месячный лимит
                                  </span>
                                  <span className="text-3xl font-mono font-extrabold text-[#19694a]">
                                    {selectedCard.spending_limit.toLocaleString('ru-RU')} ₽
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={10000}
                                  max={500000}
                                  step={10000}
                                  defaultValue={selectedCard.spending_limit}
                                  onMouseUp={(e) =>
                                    updateLimit(selectedCard, Number((e.target as HTMLInputElement).value))
                                  }
                                  onTouchEnd={(e) =>
                                    updateLimit(selectedCard, Number((e.target as HTMLInputElement).value))
                                  }
                                  className="w-full h-1.5 bg-[#E6E2D8] appearance-none cursor-pointer accent-[#0F3124]"
                                />
                                <div className="flex justify-between text-xs font-mono text-[#0F3124]/45">
                                  <span>10 000 ₽</span>
                                  <span>250 000 ₽</span>
                                  <span>500 000 ₽</span>
                                </div>
                              </div>
                            </>
                          )}

                          {openDrawer === 'about' && (
                            <>
                              <h2 className="text-3xl font-extrabold tracking-tight">Тарифы и условия</h2>
                              <div className="divide-y divide-[#0F3124]/12 border-y border-[#0F3124]/12 text-sm">
                                <div className="py-4 flex justify-between">
                                  <span className="text-[#0F3124]/55">Обслуживание карты</span>
                                  <span className="font-mono font-extrabold text-[#19694a]">0 ₽ / год</span>
                                </div>
                                <div className="py-4 flex justify-between">
                                  <span className="text-[#0F3124]/55">Переводы по СБП</span>
                                  <span className="font-mono font-extrabold">0 ₽ до 100 000 ₽</span>
                                </div>
                                <div className="py-4 flex justify-between">
                                  <span className="text-[#0F3124]/55">Переводы внутри Friends Bank</span>
                                  <span className="font-mono font-extrabold text-[#19694a]">0 ₽ без лимита</span>
                                </div>
                                <div className="py-4 flex justify-between">
                                  <span className="text-[#0F3124]/55">Активный кешбэк</span>
                                  <span className="font-bold">{user.cashback_category}</span>
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="border-t border-[#0F3124]/12 pt-5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setOpenDrawer('none')}
                            className="px-8 py-3.5 bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
                          >
                            Готово
                          </button>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </motion.div>
        ) : (
          /* ==================== VIEW 2: 2-STEP CARD ISSUANCE STUDIO ==================== */
          <motion.div
            key="create-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="flex-1 bg-white rounded-xl border border-[#0F3124]/12 overflow-hidden grid lg:grid-cols-12"
          >
            {/* Left: Live 3D Card Stage */}
            <div className="lg:col-span-5 bg-[#0B231A] p-6 sm:p-8 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="w-full max-w-sm relative z-10 space-y-5">
                <motion.div
                  animate={
                    issuing
                      ? {
                          scale: [1, 1.05, 1.02],
                          rotateY: [0, 12, -12, 0],
                        }
                      : { scale: 1, rotateY: 0 }
                  }
                  transition={{ duration: 1.4, repeat: issuing ? Infinity : 0, ease: 'easeInOut' }}
                >
                  <BankCard3D
                    card={{
                      edition,
                      custom_design: customDesign,
                      back_style: backStyle,
                      holder_name: holderName.toUpperCase() || 'FRIENDS MEMBER',
                      card_number: issuing ? rollingNumber : '4237 8100 0000 0000',
                      expiry: '12/31',
                      cvc: issuing ? rollingCvc : '123',
                      currency,
                      engraving_text: engravingText,
                    }}
                    flipped={previewFlipped}
                    onFlipChange={setPreviewFlipped}
                    showSecrets={true}
                  />
                </motion.div>

                {issuing ? (
                  <div className="text-center space-y-2">
                    <div className="text-xs font-mono font-bold text-[#A8D08D] tracking-wider">
                      {issueStage}
                    </div>
                    <div className="h-[2px] w-48 mx-auto bg-white/15 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 1.6, ease: 'linear' }}
                        className="h-full bg-[#A8D08D] origin-left"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-5 text-xs font-bold text-white/65">
                    <button
                      type="button"
                      onClick={() => setPreviewFlipped((v) => !v)}
                      className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {previewFlipped ? 'Лицевая сторона' : 'Обратная сторона'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right: 2-Step Single-Row Controls */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0F3124]/10 pb-4">
                  <h1 className="text-xl font-extrabold tracking-tight">Выпуск новой карты</h1>
                  <div className="flex items-center gap-6">
                    {(
                      [
                        [0, '1. Лицевая сторона'],
                        [1, '2. Обратная сторона'],
                      ] as const
                    ).map(([idx, label]) => {
                      const active = step === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setStep(idx);
                            setPreviewFlipped(idx === 1);
                          }}
                          className={`group relative py-1 text-xs font-bold transition-colors ${
                            active ? 'text-[#0F3124]' : 'text-[#0F3124]/45 hover:text-[#0F3124]'
                          }`}
                        >
                          <span>{label}</span>
                          <span
                            className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left transition-transform duration-300 ease-out ${
                              active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {step === 0 ? (
                    <motion.div
                      key="studio-step-0"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45 mb-2.5">
                          Дизайн карты
                        </div>
                        <div className="flex items-center gap-5 overflow-x-auto pb-2 border-b border-[#0F3124]/10">
                          {EDITIONS.map((ed) => {
                            const active = edition === ed;
                            return (
                              <button
                                key={ed}
                                type="button"
                                onClick={() => {
                                  setEdition(ed);
                                  setPreviewFlipped(false);
                                }}
                                className={`group relative shrink-0 py-1 text-xs font-extrabold tracking-wider transition-colors ${
                                  active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
                                }`}
                              >
                                <span>{CARD_EDITIONS_META[ed].name}</span>
                                <span
                                  className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left transition-transform duration-300 ease-out ${
                                    active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                                  }`}
                                />
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={handleRandomize}
                            className={`group relative shrink-0 py-1 text-xs font-extrabold tracking-wider inline-flex items-center gap-1 transition-colors ${
                              edition === 'custom' ? 'text-[#19694a]' : 'text-[#19694a]/70 hover:text-[#19694a]'
                            }`}
                          >
                            <Dices className="w-3.5 h-3.5" />
                            <span>СЛУЧАЙНАЯ</span>
                            <span
                              className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left transition-transform duration-300 ease-out ${
                                edition === 'custom' ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {edition === 'custom' && (
                        <div className="p-4 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/10 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[#0F3124]/60">Свой стиль</span>
                            <button
                              type="button"
                              onClick={handleRandomize}
                              className="font-bold text-[#19694a] hover:underline"
                            >
                              Перемешать
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <label className="text-[11px] font-bold text-[#0F3124]/60">
                              Цвет 1
                              <input
                                type="color"
                                value={customDesign.bgFrom}
                                onChange={(e) => setCustomDesign({ ...customDesign, bgFrom: e.target.value })}
                                className="mt-1 w-full h-8 rounded cursor-pointer"
                              />
                            </label>
                            <label className="text-[11px] font-bold text-[#0F3124]/60">
                              Цвет 2
                              <input
                                type="color"
                                value={customDesign.bgTo}
                                onChange={(e) => setCustomDesign({ ...customDesign, bgTo: e.target.value })}
                                className="mt-1 w-full h-8 rounded cursor-pointer"
                              />
                            </label>
                            <label className="text-[11px] font-bold text-[#0F3124]/60">
                              Акцент
                              <input
                                type="color"
                                value={customDesign.accent}
                                onChange={(e) => setCustomDesign({ ...customDesign, accent: e.target.value })}
                                className="mt-1 w-full h-8 rounded cursor-pointer"
                              />
                            </label>
                          </div>
                          <div className="flex items-center gap-4 overflow-x-auto pt-1">
                            {PATTERNS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setCustomDesign({ ...customDesign, pattern: p.id })}
                                className={`shrink-0 text-xs font-bold pb-0.5 border-b-2 transition-colors ${
                                  customDesign.pattern === p.id
                                    ? 'border-[#19694a] text-[#0F3124]'
                                    : 'border-transparent text-[#0F3124]/50 hover:text-[#0F3124]'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-4">
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                            Валюта
                          </span>
                          <select
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value as Currency)}
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-bold outline-none"
                          >
                            <option value="RUB">₽ Рубли (RUB)</option>
                            <option value="USD">$ Доллары (USD)</option>
                            <option value="FC">F$ FriendCoins</option>
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                            Имя на карте
                          </span>
                          <input
                            type="text"
                            value={holderName}
                            onChange={(e) => setHolderName(e.target.value)}
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-semibold outline-none"
                          />
                        </label>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="studio-step-1"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45 mb-2.5">
                          Вариант обратной стороны
                        </div>
                        <div className="flex items-center gap-6 overflow-x-auto pb-2 border-b border-[#0F3124]/10">
                          {(
                            [
                              ['eink', 'Классическая'],
                              ['nfc', 'NFC-кнопка'],
                              ['transparent', 'Прозрачная'],
                              ['engraving', 'Гравировка'],
                            ] as const
                          ).map(([bs, label]) => {
                            const active = backStyle === bs;
                            return (
                              <button
                                key={bs}
                                type="button"
                                onClick={() => {
                                  setBackStyle(bs);
                                  setPreviewFlipped(true);
                                }}
                                className={`group relative shrink-0 py-1 text-xs font-extrabold transition-colors ${
                                  active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
                                }`}
                              >
                                <span>{label}</span>
                                <span
                                  className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left transition-transform duration-300 ease-out ${
                                    active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <p className="text-xs text-[#0F3124]/60">{BACK_STYLES_META[backStyle].desc}</p>

                      {backStyle === 'engraving' && (
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                            Фраза для лазерной гравировки
                          </span>
                          <input
                            type="text"
                            value={engravingText}
                            onChange={(e) => setEngravingText(e.target.value)}
                            maxLength={40}
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-semibold outline-none"
                          />
                        </label>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#0F3124]/10">
                {step === 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStep(0);
                      setPreviewFlipped(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-[#0F3124]/15 text-xs font-bold hover:bg-[#FAF9F6]"
                  >
                    <ArrowLeft className="w-4 h-4" /> Назад
                  </button>
                ) : (
                  <div />
                )}

                {step === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setPreviewFlipped(true);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F3124] text-white text-xs font-bold hover:bg-[#174634]"
                  >
                    Выбрать оборот <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCreateCard}
                    disabled={issuing}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-[#0F3124] text-white text-xs font-bold hover:bg-[#174634] disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {issuing ? 'Выпускаем карту...' : 'Выпустить карту'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};
