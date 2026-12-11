import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ArrowDownLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import { Transaction, User } from '../types';
import { TransactionIcon } from '../components/TransactionIcon';
import { formatMoney } from '../lib/api';

interface HistoryPageProps {
  user: User;
  transactions: Transaction[];
  privacyMode: boolean;
}

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  transfer: { label: 'Переводы друзьям', color: '#0F3124' },
  sbp_transfer: { label: 'Переводы по СБП', color: '#19694a' },
  friends_pay: { label: 'Friends Pay', color: '#2F855A' },
  cashback: { label: 'Кешбэк и бонусы', color: '#76A962' },
  welcome_bonus: { label: 'Бонусы банка', color: '#A8D08D' },
  admin_credit: { label: 'Пополнения банка', color: '#3B7A57' },
  goal_contrib: { label: 'Общие копилки', color: '#2B6CB0' },
  deposit_open: { label: 'Вклады', color: '#1D5B6B' },
  deposit_claim: { label: 'Выплаты по вкладам', color: '#1D5B6B' },
  exchange: { label: 'Обмен валют', color: '#64748B' },
  split_pay: { label: 'Разделённые счета', color: '#B7791F' },
  qr_pay: { label: 'Оплата по QR', color: '#285E61' },
  loan_issue: { label: 'Займы', color: '#718096' },
  loan_repay: { label: 'Погашение займов', color: '#4A5568' },
  admin_debit: { label: 'Списания банка', color: '#9B2C2C' },
};

export const HistoryPage: React.FC<HistoryPageProps> = ({ user, transactions, privacyMode }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'in' | 'out' | 'exchange'>('all');
  const [chartMode, setChartMode] = useState<'all' | 'in' | 'out'>('all');
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      const isIn = tx.to_user_id === user.id && tx.from_user_id !== user.id;
      const isOut = tx.from_user_id === user.id && tx.to_user_id !== user.id;
      if (filter === 'in' && !isIn) return false;
      if (filter === 'out' && !isOut) return false;
      if (filter === 'exchange' && tx.type !== 'exchange') return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.comment.toLowerCase().includes(q) ||
          (tx.from_username || '').toLowerCase().includes(q) ||
          (tx.to_username || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, query, filter, user.id]);

  const rubIn = transactions
    .filter((t) => t.currency === 'RUB' && t.to_user_id === user.id && t.from_user_id !== user.id)
    .reduce((s, t) => s + t.amount, 0);
  const rubOut = transactions
    .filter((t) => t.currency === 'RUB' && t.from_user_id === user.id && t.to_user_id !== user.id)
    .reduce((s, t) => s + t.amount, 0);

  // Build interactive Donut Chart segments from real transactions (converted to RUB-equivalent weight)
  const segments = useMemo(() => {
    const rateMap: Record<string, number> = { RUB: 1, USD: 92.5, FC: 15 };
    const buckets: Record<string, { type: string; label: string; color: string; total: number; count: number }> = {};

    for (const tx of transactions) {
      const isIn = tx.to_user_id === user.id && tx.from_user_id !== user.id;
      const isOut = tx.from_user_id === user.id && tx.to_user_id !== user.id;
      if (chartMode === 'in' && !isIn) continue;
      if (chartMode === 'out' && !isOut) continue;

      const meta = CATEGORY_META[tx.type] || { label: 'Прочее', color: '#4A5568' };
      const val = tx.amount * (rateMap[tx.currency] || 1);
      if (!buckets[tx.type]) {
        buckets[tx.type] = { type: tx.type, label: meta.label, color: meta.color, total: 0, count: 0 };
      }
      buckets[tx.type].total += val;
      buckets[tx.type].count += 1;
    }

    const list = Object.values(buckets).sort((a, b) => b.total - a.total);
    const grandTotal = list.reduce((s, x) => s + x.total, 0);
    return { list, grandTotal };
  }, [transactions, chartMode, user.id]);

  const activeSegment = segments.list.find((s) => s.type === hoveredCat) || null;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;

  // Compute cumulative arc offsets
  let runningFraction = 0;
  const arcs = segments.list.map((seg) => {
    const fraction = segments.grandTotal > 0 ? seg.total / segments.grandTotal : 0;
    const dashLength = Math.max(0, fraction * circumference - 4);
    const offset = -runningFraction * circumference;
    runningFraction += fraction;
    return { ...seg, fraction, dashLength, offset };
  });

  return (
    <div className="space-y-6">
      {/* ==================== INTERACTIVE ANIMATED DONUT ANALYTICS ==================== */}
      <div className="bg-white p-6 sm:p-7 border border-[#0F3124]/14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0F3124]/10 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#19694a]">
              Финансовая аналитика
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">
              Структура операций
            </h1>
          </div>

          {/* Underline Mode Switcher */}
          <div className="flex items-center gap-6">
            {(
              [
                ['all', 'Весь оборот'],
                ['in', 'Поступления'],
                ['out', 'Списания'],
              ] as const
            ).map(([k, label]) => {
              const active = chartMode === k;
              return (
                <button
                  key={k}
                  onClick={() => {
                    setChartMode(k);
                    setHoveredCat(null);
                  }}
                  className={`group relative py-1 text-xs font-bold transition-colors ${
                    active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full origin-left transition-transform duration-300 ease-out ${
                      active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Animated SVG Donut Ring */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                {/* Base subtle track */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="#F0EDE6"
                  strokeWidth="18"
                />

                {arcs.map((arc, idx) => {
                  const isHighlighted = hoveredCat === arc.type;
                  const isDimmed = hoveredCat !== null && hoveredCat !== arc.type;
                  return (
                    <motion.circle
                      key={`${chartMode}-${arc.type}`}
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="none"
                      stroke={arc.color}
                      strokeLinecap="round"
                      strokeDasharray={`${arc.dashLength} ${circumference}`}
                      initial={{ strokeDashoffset: arc.offset + arc.dashLength, opacity: 0 }}
                      animate={{
                        strokeDashoffset: arc.offset,
                        opacity: isDimmed ? 0.28 : 1,
                        strokeWidth: isHighlighted ? 23 : 18,
                      }}
                      transition={{
                        strokeDashoffset: { duration: 0.75, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] },
                        strokeWidth: { duration: 0.2 },
                        opacity: { duration: 0.2 },
                      }}
                      onMouseEnter={() => setHoveredCat(arc.type)}
                      onMouseLeave={() => setHoveredCat(null)}
                      className="cursor-pointer"
                    />
                  );
                })}
              </svg>

              {/* Live Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8 pointer-events-none">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/50 truncate max-w-full">
                  {activeSegment ? activeSegment.label : 'Итого (экв. ₽)'}
                </div>
                <div className="text-xl font-mono font-extrabold tracking-tight mt-0.5">
                  {formatMoney(
                    Math.round(activeSegment ? activeSegment.total : segments.grandTotal),
                    'RUB',
                    privacyMode
                  )}
                </div>
                <div className="text-[11px] font-mono font-bold text-[#19694a] mt-0.5">
                  {activeSegment
                    ? `${Math.round((activeSegment.total / segments.grandTotal) * 100)}% (${activeSegment.count} оп.)`
                    : `${transactions.length} операций`}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive Category Breakdown + In/Out Summary */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-2 gap-3 pb-4 border-b border-[#0F3124]/8">
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#0F3124]/8 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                    Поступления
                  </div>
                  <div className="text-lg font-mono font-extrabold text-[#19694a] mt-0.5">
                    +{formatMoney(rubIn, 'RUB', privacyMode)}
                  </div>
                </div>
                <ArrowDownLeft className="w-4 h-4 text-[#19694a]" />
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#0F3124]/8 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                    Списания
                  </div>
                  <div className="text-lg font-mono font-extrabold text-[#0F3124] mt-0.5">
                    −{formatMoney(rubOut, 'RUB', privacyMode)}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#0F3124]" />
              </div>
            </div>

            {segments.list.length === 0 ? (
              <div className="text-xs text-[#0F3124]/50 py-4">Нет операций в выбранной категории</div>
            ) : (
              <div className="space-y-3">
                {segments.list.slice(0, 6).map((seg) => {
                  const pct = segments.grandTotal > 0 ? Math.round((seg.total / segments.grandTotal) * 100) : 0;
                  const active = hoveredCat === seg.type;
                  return (
                    <div
                      key={seg.type}
                      onMouseEnter={() => setHoveredCat(seg.type)}
                      onMouseLeave={() => setHoveredCat(null)}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        active ? 'bg-[#FAF9F6]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <div className="flex items-center gap-2 font-bold">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                          <span>{seg.label}</span>
                          <span className="text-[10px] font-mono text-[#0F3124]/45">{pct}%</span>
                        </div>
                        <div className="font-mono font-extrabold">
                          {formatMoney(Math.round(seg.total), 'RUB', privacyMode)}
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F0EDE6] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== FILTERABLE LEDGER (SHARP ARCHITECTURAL) ==================== */}
      <div className="bg-white p-6 border border-[#0F3124]/14 space-y-5">
        <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по операциям, комментариям или @нику..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/12 focus:border-[#19694a] text-sm font-medium outline-none"
            />
          </div>
          <div className="flex items-center gap-5">
            {(
              [
                ['all', 'Все'],
                ['in', 'Поступления'],
                ['out', 'Списания'],
                ['exchange', 'Обмен'],
              ] as const
            ).map(([k, label]) => {
              const active = filter === k;
              return (
                <button
                  key={k}
                  onClick={() => setFilter(k)}
                  className={`group relative py-1 text-xs font-bold transition-colors ${
                    active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full origin-left transition-transform duration-300 ease-out ${
                      active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-[#0F3124]/6">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#0F3124]/50">Ничего не найдено</div>
          ) : (
            filtered.map((tx) => {
              const isIncoming = tx.to_user_id === user.id && tx.from_user_id !== user.id;
              const isExchange = tx.type === 'exchange';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => navigate(`/app/receipt/${tx.id}`)}
                  className="w-full py-3.5 px-2 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TransactionIcon type={tx.type} isIncoming={isIncoming} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{tx.title}</div>
                      <div className="text-xs text-[#0F3124]/55 truncate">
                        {tx.comment || tx.type}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div
                        className={`text-sm font-mono font-extrabold ${
                          isExchange ? 'text-[#0F3124]' : isIncoming ? 'text-[#19694a]' : 'text-[#0F3124]'
                        }`}
                      >
                        {isExchange ? '' : isIncoming ? '+' : '−'}
                        {formatMoney(tx.amount, tx.currency, privacyMode)}
                      </div>
                      <div className="text-[11px] text-[#0F3124]/45">
                        {new Date(tx.created_at + 'Z').toLocaleString('ru-RU')}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/25" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
