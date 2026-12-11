import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  CheckCircle2,
  TrendingUp,
  Wallet,
  X,
  ShieldCheck,
  ArrowUpRight,
  Coffee,
  Plane,
  Banknote,
  DollarSign,
  Coins,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { BankCard, BankSettings, Currency, Deposit, Goal, Loan, User } from '../types';
import { BankToast } from '../components/BankToast';
import { api, formatMoney } from '../lib/api';

interface FinancePageProps {
  user: User;
  cards: BankCard[];
  onRefresh: () => void;
}

type FinanceTab = 'goals' | 'wheel' | 'products';

const REEL_PRIZES = [
  { label: '+150 ₽', sub: 'На рублёвый счёт', icon: 'rub', accent: '#19694a', cardBg: '#DDF5E8', iconBg: '#FFFFFF' },
  { label: '+50 F$', sub: 'FriendCoins', icon: 'fc', accent: '#0F3124', cardBg: '#E6F0DF', iconBg: '#FFFFFF' },
  { label: '10%', sub: 'Кафе и друзья', icon: 'cafe', accent: '#C25E00', cardBg: '#FCE0BA', iconBg: '#FFFFFF' },
  { label: '+500 ₽', sub: 'Суперприз', icon: 'jackpot', accent: '#15803D', cardBg: '#D9F9E6', iconBg: '#FFFFFF' },
  { label: '+120 F$', sub: 'FriendCoins', icon: 'fc', accent: '#0F3124', cardBg: '#E8E4F8', iconBg: '#FFFFFF' },
  { label: '15%', sub: 'Путешествия', icon: 'travel', accent: '#0284C7', cardBg: '#D8F3F8', iconBg: '#FFFFFF' },
  { label: '+10 $', sub: 'Валютный бонус', icon: 'usd', accent: '#15803D', cardBg: '#DCFCE7', iconBg: '#FFFFFF' },
  { label: '+250 ₽', sub: 'На рублёвый счёт', icon: 'rub', accent: '#19694a', cardBg: '#EFE7FA', iconBg: '#FFFFFF' },
];

const VAULT_COVERS = [
  '/images/vault-mountains.jpg',
  '/images/vault-wealth.jpg',
  '/images/eco-basin.jpg',
];

const PrizeIcon: React.FC<{ kind: string; color: string; size?: string }> = ({
  kind,
  color,
  size = 'w-5 h-5',
}) => {
  switch (kind) {
    case 'cafe':
      return <Coffee className={size} style={{ color }} />;
    case 'travel':
      return <Plane className={size} style={{ color }} />;
    case 'usd':
      return <DollarSign className={size} style={{ color }} />;
    case 'fc':
      return <Coins className={size} style={{ color }} />;
    case 'jackpot':
      return <Sparkles className={size} style={{ color }} />;
    default:
      return <Banknote className={size} style={{ color }} />;
  }
};

export const FinancePage: React.FC<FinancePageProps> = ({ user, cards, onRefresh }) => {
  const [tab, setTab] = useState<FinanceTab>('goals');
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedGoalId, setSelectedGoalId] = useState<number | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [cardDropdownOpen, setCardDropdownOpen] = useState(false);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [settings, setSettings] = useState<BankSettings>({
    usd_rate: 92.5,
    fc_rate: 15,
    deposit_apy: 16.5,
    loan_rate: 12,
    announcement: '',
  });

  // Create Goal Modal
  const [showCreateGoal, setShowCreateGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrency, setGoalCurrency] = useState<Currency>('RUB');
  const [contribAmount, setContribAmount] = useState('2500');

  // Deposit & Loan interactive workbenches
  const [depTitle, setDepTitle] = useState('Вклад «Близкий круг»');
  const [depAmount, setDepAmount] = useState(25000);
  const [depCurrency, setDepCurrency] = useState<Currency>('RUB');
  const [confirmCloseDepId, setConfirmCloseDepId] = useState<number | null>(null);

  const [loanAmount, setLoanAmount] = useState(25000);
  const [liveTickSec, setLiveTickSec] = useState(0);

  // Vertical 3D Alfa-Bank Drum state
  const [spinning, setSpinning] = useState(false);
  const [drumPos, setDrumPos] = useState(2);
  const [wonIdx, setWonIdx] = useState<number | null>(null);
  const [spinHistory, setSpinHistory] = useState<string[]>([]);

  // Floating Top Toast
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  };

  const loadFinance = async () => {
    try {
      const data = await api('/api/finance');
      setGoals(data.goals);
      if (data.goals.length > 0 && !selectedGoalId) {
        setSelectedGoalId(data.goals[0].id);
      }
      setDeposits(data.deposits);
      setLoans(data.loans);
      setSettings(data.settings);
    } catch {}
  };

  useEffect(() => {
    loadFinance();
    const id = setInterval(() => setLiveTickSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || goals[0] || null;
  const selectedGoalIdx = Math.max(0, goals.findIndex((g) => g.id === selectedGoal?.id));

  const getBalanceByCurrency = (cur: Currency) =>
    cur === 'USD' ? user.balance_usd : cur === 'FC' ? user.balance_fc : user.balance_rub;

  const getCardMiniBg = (edition: string) => {
    switch (edition) {
      case 'duo':
        return 'bg-gradient-to-br from-[#F06449] to-[#E53935] text-white';
      case 'crew':
        return 'bg-gradient-to-br from-[#1C1D21] to-[#0B0C0E] text-white';
      case 'freelance':
        return 'bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white';
      case 'student':
        return 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white';
      case 'travel':
        return 'bg-gradient-to-br from-[#0284C7] to-[#0F766E] text-white';
      default:
        return 'bg-gradient-to-br from-[#19694A] to-[#0B231A] text-white';
    }
  };

  useEffect(() => {
    if (!selectedGoal || cards.length === 0) return;
    const currentValid = cards.find((c) => c.id === selectedCardId && c.currency === selectedGoal.currency);
    if (currentValid) return;
    const preferred =
      cards.find((c) => c.currency === selectedGoal.currency && !c.is_frozen && c.is_primary) ||
      cards.find((c) => c.currency === selectedGoal.currency && !c.is_frozen) ||
      cards.find((c) => !c.is_frozen) ||
      cards[0];
    if (preferred) setSelectedCardId(preferred.id);
  }, [selectedGoal?.id, selectedGoal?.currency, cards]);

  const selectedSourceCard = cards.find((c) => c.id === selectedCardId) || cards[0] || null;

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ id: number }>('/api/goals', {
        method: 'POST',
        body: JSON.stringify({
          title: goalTitle,
          emoji: '',
          target_amount: Number(goalTarget),
          currency: goalCurrency,
          is_shared: true,
        }),
      });
      setGoalTitle('');
      setGoalTarget('');
      setShowCreateGoal(false);
      setSelectedGoalId(res.id);
      showToast('ok', 'Новая копилка создана');
      loadFinance();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleContribute = async (goalId: number, explicitAmount?: number) => {
    const val = explicitAmount ?? Number(contribAmount);
    if (!val || val <= 0) return;
    if (selectedSourceCard?.is_frozen) {
      showToast('err', 'Выбранная карта заморожена, выберите другую');
      return;
    }
    try {
      await api(`/api/goals/${goalId}/contribute`, {
        method: 'POST',
        body: JSON.stringify({ amount: val, card_id: selectedSourceCard?.id }),
      });
      const last4 = selectedSourceCard ? selectedSourceCard.card_number.slice(-4) : '';
      const cardTag = selectedSourceCard ? ` с карты ${selectedSourceCard.edition.toUpperCase()} ${last4}` : '';
      showToast('ok', `Внесено ${formatMoney(val, selectedGoal?.currency || 'RUB')}${cardTag}`);
      loadFinance();
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleOpenDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/deposits', {
        method: 'POST',
        body: JSON.stringify({ title: depTitle, amount: Number(depAmount), currency: depCurrency }),
      });
      showToast('ok', `Вклад открыт под ${settings.deposit_apy}%`);
      loadFinance();
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleCloseDeposit = async (id: number) => {
    try {
      const res = await api(`/api/deposits/${id}/close`, { method: 'POST' });
      setConfirmCloseDepId(null);
      showToast('ok', `Вклад закрыт, начислено ${res.payout}`);
      loadFinance();
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleTakeLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/loans', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(loanAmount), currency: 'RUB' }),
      });
      showToast('ok', `Займ ${loanAmount.toLocaleString('ru-RU')} ₽ зачислен`);
      loadFinance();
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleRepayLoan = async (id: number) => {
    try {
      await api(`/api/loans/${id}/repay`, { method: 'POST' });
      showToast('ok', 'Займ полностью погашен');
      loadFinance();
      onRefresh();
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleSpinReel = async () => {
    if (spinning) return;
    setSpinning(true);
    setWonIdx(null);

    try {
      const res = await api('/api/wheel/spin', { method: 'POST' });
      const winIndex: number = res.index;
      const startPos = drumPos;
      const currentMod = ((Math.round(startPos) % REEL_PRIZES.length) + REEL_PRIZES.length) % REEL_PRIZES.length;
      const deltaToWin = (winIndex - currentMod + REEL_PRIZES.length) % REEL_PRIZES.length;
      const targetPos =
        Math.round(startPos) + REEL_PRIZES.length * 3 + (deltaToWin === 0 ? REEL_PRIZES.length : deltaToWin);

      const duration = 3800;
      const t0 = performance.now();

      const stepFrame = (now: number) => {
        const elapsed = now - t0;
        const p = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        setDrumPos(startPos + (targetPos - startPos) * eased);

        if (p < 1) {
          requestAnimationFrame(stepFrame);
        } else {
          setDrumPos(targetPos);
          setSpinning(false);
          setWonIdx(winIndex);
          const prizeObj = REEL_PRIZES[winIndex];
          setSpinHistory((prev) => [`${prizeObj.label} ${prizeObj.sub}`, ...prev].slice(0, 6));
          showToast('ok', `Суперкэшбэк: ${prizeObj.label} (${prizeObj.sub})`);
          onRefresh();
        }
      };

      requestAnimationFrame(stepFrame);
    } catch (err: any) {
      setSpinning(false);
      showToast('err', err.message);
    }
  };

  // Calculations for Wealth & Credit Workbench
  const activeDeposits = deposits.filter((d) => d.status === 'active');
  const activeLoans = loans.filter((l) => l.status === 'active');
  const totalDepositedRub = activeDeposits
    .filter((d) => d.currency === 'RUB')
    .reduce((s, d) => s + d.amount, 0);
  const liveInterestBonus = ((totalDepositedRub * (settings.deposit_apy / 100)) / (365 * 86400)) * liveTickSec;
  const creditScore = Math.max(540, 820 - activeLoans.length * 45);
  const usedCredit = activeLoans.reduce((s, l) => s + l.principal, 0);
  const creditLimit = Math.max(50000, 250000 - usedCredit);

  const depProfit30 = Math.round(depAmount * (settings.deposit_apy / 100) * (30 / 365));
  const depProfit90 = Math.round(depAmount * (settings.deposit_apy / 100) * (90 / 365));
  const depProfit365 = Math.round(depAmount * (settings.deposit_apy / 100));

  const loanInterest = Math.round(loanAmount * (settings.loan_rate / 100));
  const loanTotalDue = loanAmount + loanInterest;

  const userBalanceForDep =
    depCurrency === 'USD' ? user.balance_usd : depCurrency === 'FC' ? user.balance_fc : user.balance_rub;

  return (
    <div className="min-h-[calc(100vh-116px)] flex flex-col gap-5">
      {/* iOS / Alfa-Bank Push Notification Overlay */}
      <BankToast toast={toast} onClose={() => setToast(null)} />

      {/* Top Underline Navigation */}
      <div className="flex items-center justify-between gap-3 border-b border-[#0F3124]/12 pb-2 shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-5 sm:gap-7 shrink-0">
          {(
            [
              ['goals', `Копилки (${goals.length})`],
              ['wheel', 'Кешбэк-барабан'],
              ['products', 'Вклады и займы'],
            ] as const
          ).map(([id, label]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`group relative py-1.5 text-sm font-bold transition-colors ${
                  active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`pointer-events-none absolute left-0 right-0 -bottom-[9px] h-[2px] origin-left transition-transform duration-300 ease-out ${
                    active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {tab === 'goals' && (
          <button
            onClick={() => setShowCreateGoal(true)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 bg-[#0F3124] text-white text-xs font-bold hover:bg-[#174634]"
          >
            <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Новая копилка</span><span className="sm:hidden">Создать</span>
          </button>
        )}
      </div>

      {/* ==================== FULL-HEIGHT CONTENT AREA ==================== */}
      <div className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {/* ==================== TAB 1: FULL-SCREEN SPLIT VAULT STUDIO ==================== */}
          {tab === 'goals' && (
            <motion.div
              key="fin-goals"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex-1 grid lg:grid-cols-12 gap-6 items-stretch"
            >
              {/* Left Full-Height Vaults Directory */}
              <div className="lg:col-span-5 bg-white border border-[#0F3124]/12 rounded-xl overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-[#0F3124]/10 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/50">
                    Все копилки
                  </span>
                  <span className="text-xs font-mono font-extrabold text-[#19694a]">
                    {formatMoney(
                      goals.filter((g) => g.currency === 'RUB').reduce((s, g) => s + g.current_amount, 0),
                      'RUB'
                    )}
                  </span>
                </div>

                <div className="divide-y divide-[#0F3124]/8 flex-1 overflow-y-auto">
                  {goals.map((g, idx) => {
                    const pct = Math.min(100, Math.round((g.current_amount / g.target_amount) * 100));
                    const active = selectedGoal?.id === g.id;
                    return (
                      <button
                        key={g.id}
                        onClick={() => {
                          setSelectedGoalId(g.id);
                          setCardDropdownOpen(false);
                        }}
                        className={`w-full p-4 flex items-center justify-between gap-3 text-left transition-colors ${
                          active ? 'bg-[#FAF9F6] border-l-2 border-[#19694a]' : 'hover:bg-[#FAF9F6]/70'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={VAULT_COVERS[idx % VAULT_COVERS.length]}
                            alt={g.title}
                            className="w-14 h-14 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold truncate">{g.title}</div>
                            <div className="text-xs font-mono text-[#0F3124]/60 mt-0.5">
                              {formatMoney(g.current_amount, g.currency)} / {formatMoney(g.target_amount, g.currency)}
                            </div>
                            <div className="w-32 h-1 bg-[#EAE6DD] mt-2 overflow-hidden">
                              <div className="h-full bg-[#19694a]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono font-extrabold text-[#19694a]">{pct}%</span>
                          <ChevronRight className="w-4 h-4 text-[#0F3124]/30" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 border-t border-[#0F3124]/10 bg-[#FAF9F6]">
                  <button
                    onClick={() => setShowCreateGoal(true)}
                    className="w-full py-3 rounded-lg border border-dashed border-[#0F3124]/25 hover:border-[#19694a] text-xs font-bold text-[#0F3124]/75 hover:text-[#19694a] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Создать общую цель с друзьями
                  </button>
                </div>
              </div>

              {/* Right Full-Height Selected Vault Showcase */}
              {selectedGoal && (
                <motion.div
                  key={selectedGoal.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22 }}
                  className="lg:col-span-7 bg-white border border-[#0F3124]/12 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  {/* Large Full-Bleed Editorial Cover */}
                  <div className="relative h-64 sm:h-72 bg-[#0B231A] p-6 sm:p-8 flex flex-col justify-between text-white overflow-hidden">
                    <img
                      src={VAULT_COVERS[selectedGoalIdx % VAULT_COVERS.length]}
                      alt={selectedGoal.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-75"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/95 via-[#081C15]/40 to-transparent" />

                    <div className="relative z-10 flex items-center justify-between text-xs font-mono">
                      <span className="uppercase tracking-widest text-[#A8D08D] font-bold">
                        Создал @{selectedGoal.creator_username}
                      </span>
                      <span className="text-base font-extrabold">
                        {Math.min(100, Math.round((selectedGoal.current_amount / selectedGoal.target_amount) * 100))}%
                      </span>
                    </div>

                    <div className="relative z-10 space-y-3">
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{selectedGoal.title}</h2>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono">
                        <span className="text-2xl sm:text-3xl font-extrabold">
                          {formatMoney(selectedGoal.current_amount, selectedGoal.currency)}
                        </span>
                        <span className="text-xs text-white/75">
                          Осталось {formatMoney(Math.max(0, selectedGoal.target_amount - selectedGoal.current_amount), selectedGoal.currency)}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-white/20 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.min(100, Math.round((selectedGoal.current_amount / selectedGoal.target_amount) * 100))}%`,
                          }}
                          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full bg-[#A8D08D]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Compact 3-Column Vault Telemetry Strip */}
                  <div className="grid grid-cols-3 divide-x divide-[#0F3124]/10 border-b border-[#0F3124]/10 bg-[#FAF9F6]">
                    <div className="px-5 py-3.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                        Цель
                      </div>
                      <div className="text-sm font-mono font-extrabold text-[#0F3124] mt-0.5">
                        {formatMoney(selectedGoal.target_amount, selectedGoal.currency)}
                      </div>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                        Мой вклад
                      </div>
                      <div className="text-sm font-mono font-extrabold text-[#19694a] mt-0.5">
                        {formatMoney(
                          selectedGoal.contributors.find((c) => c.username === user.username)?.total || 0,
                          selectedGoal.currency
                        )}
                      </div>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                        Участников
                      </div>
                      <div className="text-sm font-mono font-extrabold text-[#0F3124] mt-0.5">
                        {selectedGoal.contributors.length}
                      </div>
                    </div>
                  </div>

                  {/* Proportional Friends Leaderboard */}
                  <div className="p-6 sm:px-7 sm:py-5 space-y-3 border-b border-[#0F3124]/10">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                      Доли участников
                    </div>
                    {selectedGoal.contributors.length > 0 ? (
                      <>
                        <div className="h-2 w-full overflow-hidden flex gap-[2px] bg-[#EFECE5]">
                          {selectedGoal.contributors.map((c) => {
                            const w =
                              selectedGoal.current_amount > 0
                                ? (c.total / selectedGoal.current_amount) * 100
                                : 0;
                            return (
                              <div
                                key={c.username}
                                style={{ width: `${w}%`, backgroundColor: c.avatar_color || '#19694a' }}
                                className="h-full transition-all duration-500"
                              />
                            );
                          })}
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
                          {selectedGoal.contributors.map((c) => {
                            const share =
                              selectedGoal.current_amount > 0
                                ? Math.round((c.total / selectedGoal.current_amount) * 100)
                                : 0;
                            return (
                              <div
                                key={c.username}
                                className="px-3.5 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/10 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold truncate">@{c.username}</div>
                                  <div className="text-[11px] font-mono text-[#0F3124]/55 mt-0.5">
                                    {formatMoney(c.total, selectedGoal.currency)}
                                  </div>
                                </div>
                                <span className="font-mono font-extrabold text-[#19694a] shrink-0">{share}%</span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#0F3124]/50">Пока никто не пополнил эту цель</div>
                    )}
                  </div>

                  {/* Unified Contribution Console with Source Card Dropdown */}
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5 bg-[#FAF9F6]/60">
                    {/* Source Card Selector Dropdown */}
                    <div className="space-y-2 relative">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                          Списать с карты
                        </label>
                        <span className="text-[11px] font-mono text-[#0F3124]/55">
                          Доступно: {formatMoney(getBalanceByCurrency(selectedGoal.currency), selectedGoal.currency)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setCardDropdownOpen((v) => !v)}
                        className="w-full px-4 py-3 bg-white border border-[#0F3124]/15 hover:border-[#19694a] flex items-center justify-between gap-3 text-left transition-colors"
                      >
                        {selectedSourceCard ? (
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-11 h-7 shrink-0 flex items-end justify-end px-1.5 py-1 text-[9px] font-mono font-bold tracking-wider ${getCardMiniBg(
                                selectedSourceCard.edition
                              )}`}
                            >
                              {selectedSourceCard.card_number.slice(-4)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-[#0F3124] flex items-center gap-2">
                                <span>{selectedSourceCard.edition.toUpperCase()}</span>
                                <span className="font-mono text-xs font-semibold text-[#0F3124]/45">
                                  {selectedSourceCard.card_number.slice(-4)}
                                </span>
                                {selectedSourceCard.is_frozen === 1 && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600">
                                    <Lock className="w-3 h-3" /> Заморожена
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-mono text-[#19694a] font-bold">
                                {formatMoney(
                                  getBalanceByCurrency(selectedSourceCard.currency),
                                  selectedSourceCard.currency
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-[#0F3124]/50">Основной счёт ({selectedGoal.currency})</span>
                        )}
                        <ChevronDown
                          className={`w-4 h-4 text-[#0F3124]/50 shrink-0 transition-transform duration-200 ${
                            cardDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {cardDropdownOpen && cards.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#0F3124]/20 shadow-lg z-30 divide-y divide-[#0F3124]/8 max-h-56 overflow-y-auto"
                          >
                            {cards.map((c) => {
                              const active = selectedSourceCard?.id === c.id;
                              const cardBal = getBalanceByCurrency(c.currency);
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCardId(c.id);
                                    setCardDropdownOpen(false);
                                  }}
                                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                                    active ? 'bg-[#E9F3EE]' : 'hover:bg-[#FAF9F6]'
                                  } ${c.is_frozen ? 'opacity-60' : ''}`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      className={`w-10 h-6 shrink-0 flex items-end justify-end px-1 py-0.5 text-[8px] font-mono font-bold ${getCardMiniBg(
                                        c.edition
                                      )}`}
                                    >
                                      {c.card_number.slice(-4)}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-extrabold text-[#0F3124] flex items-center gap-1.5">
                                        <span>{c.edition.toUpperCase()}</span>
                                        <span className="font-mono text-[#0F3124]/45">
                                          {c.card_number.slice(-4)}
                                        </span>
                                        {c.is_frozen === 1 && <Lock className="w-3 h-3 text-red-600" />}
                                      </div>
                                      <div className="text-[11px] text-[#0F3124]/50">
                                        Счёт в {c.currency}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-xs font-mono font-extrabold text-[#0F3124] shrink-0">
                                    {formatMoney(cardBal, c.currency)}
                                  </div>
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Quick Amounts & Submit */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                          Сумма пополнения
                        </span>
                        {selectedGoal.target_amount > selectedGoal.current_amount && (
                          <button
                            type="button"
                            onClick={() =>
                              setContribAmount(
                                String(Math.max(1, selectedGoal.target_amount - selectedGoal.current_amount))
                              )
                            }
                            className="text-[11px] font-bold text-[#19694a] hover:underline"
                          >
                            Закрыть остаток ({formatMoney(selectedGoal.target_amount - selectedGoal.current_amount, selectedGoal.currency)})
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {[500, 1000, 5000, 10000].map((quick) => (
                          <button
                            key={quick}
                            type="button"
                            onClick={() => handleContribute(selectedGoal.id, quick)}
                            className="py-2.5 bg-white border border-[#0F3124]/15 hover:border-[#19694a] hover:text-[#19694a] text-xs font-mono font-bold transition-colors"
                          >
                            +{quick.toLocaleString('ru-RU')}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2.5">
                        <input
                          type="number"
                          min="1"
                          value={contribAmount}
                          onChange={(e) => setContribAmount(e.target.value)}
                          placeholder={`Сумма (${selectedGoal.currency})`}
                          className="flex-1 px-4 py-3 bg-white border border-[#0F3124]/15 font-mono text-sm font-extrabold outline-none focus:border-[#19694a]"
                        />
                        <button
                          onClick={() => handleContribute(selectedGoal.id)}
                          className="px-7 py-3 bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634] transition-colors"
                        >
                          Пополнить цель
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* ==================== TAB 2: FULL-SCREEN ALFA-BANK 3D DRUM + PRIZES STUDIO ==================== */}
          {tab === 'wheel' && (
            <motion.div
              key="fin-wheel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex-1 grid lg:grid-cols-12 border border-[#0F3124]/12 rounded-xl bg-white overflow-hidden"
            >
              {/* Left 7 Cols: Pure White Full-Height Alfa-Bank 3D Vertical Drum */}
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col items-center justify-between bg-white">
                <div className="text-center">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug text-[#0F3124]">
                    Крутите барабан и получите
                    <br />
                    суперкэшбэк
                  </h2>
                </div>

                {/* 3D Vertical Cylinder Drum Stage */}
                <div className="relative w-full max-w-md h-[410px] my-4 flex items-center justify-center overflow-hidden perspective-1200 select-none">
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-white to-transparent z-20" />
                  <div className="pointer-events-none absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-white to-transparent z-20" />

                  <svg
                    viewBox="0 0 36 40"
                    className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-9 h-10 z-30 drop-shadow-sm"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 20 L34 5 C35.5 4.2 36 5.2 36 7 V33 C36 34.8 35.5 35.8 34 35 L3 20 Z"
                      fill="#0F3124"
                    />
                  </svg>

                  {Array.from({ length: 7 }, (_, i) => {
                    const centerSlot = Math.round(drumPos);
                    const slotIndex = centerSlot - 3 + i;
                    const dist = slotIndex - drumPos;
                    const absDist = Math.abs(dist);
                    const prizeIdx = ((slotIndex % REEL_PRIZES.length) + REEL_PRIZES.length) % REEL_PRIZES.length;
                    const item = REEL_PRIZES[prizeIdx];

                    const y = dist * 92;
                    const scale = Math.max(0.7, 1 - absDist * 0.115);
                    const opacity = Math.max(0, 1 - absDist * 0.36);
                    const rotateX = -dist * 14;
                    const zIndex = 10 - Math.round(absDist);

                    return (
                      <div
                        key={slotIndex}
                        style={{
                          transform: `translateY(${y}px) scale(${scale}) rotateX(${rotateX}deg)`,
                          opacity,
                          zIndex,
                          backgroundColor: item.cardBg,
                        }}
                        className="absolute w-[88%] max-w-[380px] h-[88px] rounded-[22px] px-5 flex items-center gap-4 will-change-transform"
                      >
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: item.iconBg }}
                        >
                          <PrizeIcon kind={item.icon} color={item.accent} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-2xl font-extrabold tracking-tight text-[#0F3124] leading-none">
                            {item.label}
                          </div>
                          <div className="text-xs font-semibold text-[#0F3124]/70 mt-1 truncate">
                            {item.sub}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleSpinReel}
                  disabled={spinning}
                  className="w-full max-w-md py-4 rounded-xl bg-[#0F3124] text-white font-bold text-base hover:bg-[#174634] transition-colors disabled:opacity-55"
                >
                  {spinning ? 'Барабан крутится...' : 'Крутить скорее!'}
                </button>
              </div>

              {/* Right 5 Cols: Full-Height Dark Emerald Friends Club Telemetry & Prize Matrix */}
              <div className="lg:col-span-5 bg-[#0B231A] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-6">
                  <div className="border-l-2 border-[#A8D08D] pl-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                      Активный кешбэк
                    </div>
                    <div className="text-lg font-extrabold mt-0.5">{user.cashback_category}</div>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-[#A8D08D] mb-3">
                      Все призы барабана
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {REEL_PRIZES.map((p, idx) => {
                        const active = wonIdx === idx;
                        return (
                          <div
                            key={`${p.label}-${idx}`}
                            className={`p-3 rounded-lg border transition-all flex items-center gap-2.5 ${
                              active
                                ? 'bg-[#19694a] border-[#A8D08D] shadow-lg'
                                : 'bg-white/6 border-white/10'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-md bg-white flex items-center justify-center shrink-0">
                              <PrizeIcon kind={p.icon} color={p.accent} size="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-mono font-extrabold truncate">{p.label}</div>
                              <div className="text-[10px] text-white/60 truncate">{p.sub}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/45">
                    История вращений за сессию
                  </div>
                  {spinHistory.length === 0 ? (
                    <div className="text-xs text-white/45">Нажмите «Крутить скорее!», чтобы получить приз</div>
                  ) : (
                    <div className="space-y-1.5 text-xs font-mono">
                      {spinHistory.map((h, i) => (
                        <div key={i} className="text-[#A8D08D] font-bold">
                          {h}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 3: FULL-SCREEN PRIVATE BANK WEALTH & CREDIT WORKBENCH ==================== */}
          {tab === 'products' && (
            <motion.div
              key="fin-products"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex-1 flex flex-col gap-5"
            >
              {/* Full-Width Wealth & Credit Score Banner */}
              <div className="relative rounded-xl overflow-hidden bg-[#0B231A] text-white border border-[#0F3124] shrink-0">
                <img
                  src="/images/vault-wealth.jpg"
                  alt="Wealth Vault"
                  className="absolute inset-0 w-full h-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#081C15]/95 via-[#081C15]/75 to-[#081C15]/60" />

                <div className="relative z-10 p-6 sm:p-7 grid sm:grid-cols-3 gap-6 items-center">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-[#A8D08D]">
                      Капитал во вкладах
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold mt-1">
                      {formatMoney(totalDepositedRub, 'RUB')}
                    </div>
                    {totalDepositedRub > 0 && (
                      <div className="text-[11px] font-mono text-[#A8D08D] mt-1">
                        +{liveInterestBonus.toFixed(4)} ₽ начислено онлайн
                      </div>
                    )}
                  </div>

                  <div className="sm:border-l border-white/15 sm:pl-6 flex items-center gap-4">
                    <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
                        <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="5" />
                        <circle
                          cx="30"
                          cy="30"
                          r="24"
                          fill="none"
                          stroke="#A8D08D"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={150.8}
                          strokeDashoffset={150.8 - (creditScore / 900) * 150.8}
                        />
                      </svg>
                      <span className="absolute text-[11px] font-mono font-extrabold">{creditScore}</span>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-white/55">
                        Кредитный рейтинг
                      </div>
                      <div className="text-sm font-extrabold mt-0.5 inline-flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4 text-[#A8D08D]" /> Отличный (из 900)
                      </div>
                    </div>
                  </div>

                  <div className="sm:border-l border-white/15 sm:pl-6">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-white/55">
                      Доступный лимит займа
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold mt-1">
                      {formatMoney(creditLimit, 'RUB')}
                    </div>
                    <div className="text-[11px] font-mono text-white/60 mt-0.5">Ставка {settings.loan_rate}%</div>
                  </div>
                </div>
              </div>

              {/* Full-Height 2-Column Interactive Financial Workbench */}
              <div className="flex-1 grid lg:grid-cols-2 border border-[#0F3124]/12 rounded-xl bg-white overflow-hidden">
                {/* Left: Interactive Deposit Simulator & Ledger */}
                <div className="p-6 sm:p-7 lg:border-r border-b lg:border-b-0 border-[#0F3124]/12 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <TrendingUp className="w-5 h-5 text-[#19694a]" />
                        <h2 className="text-lg font-extrabold">Вклады</h2>
                      </div>
                      <span className="text-xl font-mono font-extrabold text-[#19694a]">
                        {settings.deposit_apy}%
                      </span>
                    </div>

                    <form onSubmit={handleOpenDeposit} className="space-y-4">
                      {/* Presets + Title */}
                      <div className="flex flex-wrap gap-2">
                        {['Вклад «Близкий круг»', 'Финансовая подушка', 'На отпуск'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDepTitle(preset)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                              depTitle === preset
                                ? 'bg-[#0F3124] text-white border-[#0F3124]'
                                : 'bg-[#FAF9F6] text-[#0F3124]/70 border-[#0F3124]/12'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      {/* Currency segmented switcher + Slider */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="inline-flex border border-[#0F3124]/15 rounded-lg overflow-hidden">
                            {(['RUB', 'USD', 'FC'] as const).map((cur) => (
                              <button
                                key={cur}
                                type="button"
                                onClick={() => setDepCurrency(cur)}
                                className={`px-3 py-1.5 text-xs font-mono font-bold ${
                                  depCurrency === cur ? 'bg-[#0F3124] text-white' : 'bg-white text-[#0F3124]/60'
                                }`}
                              >
                                {cur === 'FC' ? 'F$' : cur}
                              </button>
                            ))}
                          </div>
                          <span className="text-xl font-mono font-extrabold">
                            {formatMoney(depAmount, depCurrency)}
                          </span>
                        </div>

                        <input
                          type="range"
                          min={100}
                          max={Math.max(1000, Math.floor(userBalanceForDep))}
                          step={100}
                          value={Math.min(depAmount, Math.max(1000, Math.floor(userBalanceForDep)))}
                          onChange={(e) => setDepAmount(Number(e.target.value))}
                          className="w-full h-1.5 bg-[#E6E2D8] appearance-none cursor-pointer accent-[#19694a]"
                        />

                        {/* Live 3-Horizon Yield Forecast */}
                        <div className="grid grid-cols-3 divide-x divide-[#0F3124]/10 bg-[#FAF9F6] border border-[#0F3124]/10 rounded-lg p-3 text-center">
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">30 дней</div>
                            <div className="text-xs font-mono font-extrabold text-[#19694a] mt-0.5">
                              +{formatMoney(depProfit30, depCurrency)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">90 дней</div>
                            <div className="text-xs font-mono font-extrabold text-[#19694a] mt-0.5">
                              +{formatMoney(depProfit90, depCurrency)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">1 год</div>
                            <div className="text-xs font-mono font-extrabold text-[#19694a] mt-0.5">
                              +{formatMoney(depProfit365, depCurrency)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
                      >
                        Открыть вклад на {formatMoney(depAmount, depCurrency)}
                      </button>
                    </form>
                  </div>

                  {/* Active Deposits Ledger */}
                  <div className="pt-4 border-t border-[#0F3124]/10 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                      Мои вклады ({deposits.length})
                    </div>
                    <div className="divide-y divide-[#0F3124]/8 max-h-48 overflow-y-auto">
                      {deposits.map((d) => (
                        <div key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold">{d.title}</div>
                            <div className="text-xs font-mono text-[#0F3124]/60">
                              {formatMoney(d.amount, d.currency)} (+{formatMoney(d.accrued_interest, d.currency)})
                            </div>
                          </div>
                          {d.status === 'active' ? (
                            confirmCloseDepId === d.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleCloseDeposit(d.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#19694a] text-white text-xs font-bold"
                                >
                                  Подтвердить
                                </button>
                                <button
                                  onClick={() => setConfirmCloseDepId(null)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#0F3124]/15 text-xs font-bold"
                                >
                                  Нет
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmCloseDepId(d.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#0F3124] text-white text-xs font-bold inline-flex items-center gap-1"
                              >
                                Забрать <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            )
                          ) : (
                            <span className="text-xs font-bold text-[#0F3124]/40">Закрыт</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Interactive Instant Loans Workbench */}
                <div className="p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Wallet className="w-5 h-5 text-[#0F3124]" />
                        <h2 className="text-lg font-extrabold">Мгновенные займы</h2>
                      </div>
                      <span className="text-sm font-mono font-extrabold text-[#0F3124]/65">
                        Ставка {settings.loan_rate}%
                      </span>
                    </div>

                    <form onSubmit={handleTakeLoan} className="space-y-4">
                      {/* Quick Loan Amount Presets */}
                      <div className="grid grid-cols-4 gap-2">
                        {[5000, 15000, 50000, 100000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setLoanAmount(Math.min(preset, creditLimit))}
                            className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                              loanAmount === preset
                                ? 'bg-[#0F3124] text-white border-[#0F3124]'
                                : 'bg-[#FAF9F6] text-[#0F3124]/75 border-[#0F3124]/12'
                            }`}
                          >
                            {preset.toLocaleString('ru-RU')}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-semibold text-[#0F3124]/55">Сумма займа</span>
                          <span className="text-xl font-mono font-extrabold">
                            {loanAmount.toLocaleString('ru-RU')} ₽
                          </span>
                        </div>
                        <input
                          type="range"
                          min={500}
                          max={creditLimit}
                          step={500}
                          value={Math.min(loanAmount, creditLimit)}
                          onChange={(e) => setLoanAmount(Number(e.target.value))}
                          className="w-full h-1.5 bg-[#E6E2D8] appearance-none cursor-pointer accent-[#0F3124]"
                        />

                        {/* Transparent 3-column repayment breakdown */}
                        <div className="grid grid-cols-3 divide-x divide-[#0F3124]/10 bg-[#FAF9F6] border border-[#0F3124]/10 rounded-lg p-3 text-center">
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">На счёт</div>
                            <div className="text-xs font-mono font-extrabold mt-0.5">
                              {loanAmount.toLocaleString('ru-RU')} ₽
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">Проценты</div>
                            <div className="text-xs font-mono font-extrabold text-[#0F3124]/70 mt-0.5">
                              +{loanInterest.toLocaleString('ru-RU')} ₽
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#0F3124]/45">К возврату</div>
                            <div className="text-xs font-mono font-extrabold text-[#19694a] mt-0.5">
                              {loanTotalDue.toLocaleString('ru-RU')} ₽
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
                      >
                        Зачислить {loanAmount.toLocaleString('ru-RU')} ₽ мгновенно
                      </button>
                    </form>
                  </div>

                  {/* Active Loans Ledger */}
                  <div className="pt-4 border-t border-[#0F3124]/10 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                      Мои займы ({loans.length})
                    </div>
                    <div className="divide-y divide-[#0F3124]/8 max-h-48 overflow-y-auto">
                      {loans.length === 0 ? (
                        <div className="text-xs text-[#0F3124]/50 py-3">Активных займов нет</div>
                      ) : (
                        loans.map((l) => (
                          <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold">{formatMoney(l.principal, l.currency)}</div>
                              <div className="text-xs font-mono text-[#0F3124]/60">
                                К возврату: {formatMoney(l.total_due, l.currency)}
                              </div>
                            </div>
                            {l.status === 'active' ? (
                              <button
                                onClick={() => handleRepayLoan(l.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#19694a] text-white text-xs font-bold"
                              >
                                Погасить
                              </button>
                            ) : (
                              <span className="text-xs font-bold text-[#19694a]">Погашен</span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== NEW GOAL MODAL ==================== */}
      <AnimatePresence>
        {showCreateGoal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCreateGoal(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateGoal}
              className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-[#0F3124]/12"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold">Новая общая копилка</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateGoal(false)}
                  className="p-1.5 rounded-lg hover:bg-[#FAF9F6]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                  Название цели
                </span>
                <input
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Поездка на выходные"
                  className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/15 text-sm font-semibold outline-none focus:border-[#19694a]"
                />
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-2 block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                    Сумма цели
                  </span>
                  <input
                    type="number"
                    required
                    min="100"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="50000"
                    className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/15 font-mono text-sm font-extrabold outline-none focus:border-[#19694a]"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                    Валюта
                  </span>
                  <select
                    value={goalCurrency}
                    onChange={(e) => setGoalCurrency(e.target.value as Currency)}
                    className="mt-1.5 w-full px-3 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/15 text-sm font-bold outline-none"
                  >
                    <option value="RUB">₽ RUB</option>
                    <option value="USD">$ USD</option>
                    <option value="FC">F$ FC</option>
                  </select>
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
              >
                Создать копилку
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
