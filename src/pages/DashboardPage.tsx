import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  QrCode,
  Users,
  MoreHorizontal,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import { BankCard, BankSettings, Currency, MoneyRequest, Transaction, User } from '../types';
import { BankCard3D } from '../components/BankCard3D';
import { TransactionIcon } from '../components/TransactionIcon';
import { FriendsPayLogo } from '../components/BankIcons';
import { MobileDashboardView } from '../components/MobileDashboardView';
import { SbpLogo } from './TransfersPage';
import { api, formatMoney } from '../lib/api';

interface DashboardPageProps {
  user: User;
  cards: BankCard[];
  transactions: Transaction[];
  requests: MoneyRequest[];
  settings: BankSettings;
  privacyMode: boolean;
  onRefresh: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  cards,
  transactions,
  requests,
  settings,
  privacyMode,
  onRefresh,
}) => {
  const navigate = useNavigate();
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [activeCurrency, setActiveCurrency] = useState<Currency>('RUB');
  const [actionMsg, setActionMsg] = useState('');

  const activeCard = cards[selectedCardIdx] || cards[0];
  const incomingPending = requests.filter((r) => r.to_user_id === user.id && r.status === 'pending');

  const selectCardAt = (nextIdx: number, dir: 1 | -1) => {
    if (cards.length <= 1) return;
    const wrapped = (nextIdx + cards.length) % cards.length;
    setSlideDir(dir);
    setSelectedCardIdx(wrapped);
    if (cards[wrapped]?.currency) {
      setActiveCurrency(cards[wrapped].currency);
    }
  };

  const currentBalance =
    activeCurrency === 'USD'
      ? user.balance_usd
      : activeCurrency === 'FC'
      ? user.balance_fc
      : user.balance_rub;

  const handleRequestAction = async (id: number, action: 'pay' | 'decline') => {
    setActionMsg('');
    try {
      await api(`/api/requests/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setActionMsg(action === 'pay' ? 'Запрос оплачен' : 'Запрос отклонён');
      onRefresh();
    } catch (err: any) {
      setActionMsg(err.message);
    }
  };

  return (
    <>
      {/* ==================== MOBILE NATIVE APP HOME (ALFA-BANK STYLE, COMPLETELY DISTINCT FROM WEB) ==================== */}
      <div className="md:hidden">
        <MobileDashboardView
          user={user}
          cards={cards}
          transactions={transactions}
          requests={requests}
          settings={settings}
          privacyMode={privacyMode}
          onRequestAction={handleRequestAction}
        />
      </div>

      {/* ==================== DESKTOP WEB HOME ==================== */}
      <div className="hidden md:block max-w-5xl mx-auto space-y-6">
      {/* ==================== 1. МОЯ КАРТА (EXACT CLEAN REFERENCE LAPTOP LAYOUT) ==================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-extrabold tracking-tight text-[#0F3124]">Моя карта</h1>
          {cards.length > 1 && (
            <div className="flex items-center gap-1.5">
              {cards.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => selectCardAt(idx, idx >= selectedCardIdx ? 1 : -1)}
                  className={`h-1.5 transition-all ${
                    idx === selectedCardIdx ? 'w-6 bg-[#19694a]' : 'w-1.5 bg-[#0F3124]/20 hover:bg-[#0F3124]/40'
                  }`}
                  aria-label={`Карта ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="relative bg-white rounded-2xl p-4 sm:p-7 border border-[#0F3124]/10 grid md:grid-cols-12 gap-5 sm:gap-7 items-center">
          {/* Left: Frameless Creative Left Arrow + Clickable 3D Card */}
          {activeCard && (
            <div className="md:col-span-5 relative flex items-center gap-3">
              {cards.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectCardAt(selectedCardIdx - 1, -1);
                  }}
                  aria-label="Предыдущая карта"
                  className="group shrink-0 py-4 px-1 text-[#0F3124]/35 hover:text-[#19694a] transition-colors cursor-pointer"
                >
                  <svg
                    viewBox="0 0 28 48"
                    className="w-5 h-9 transition-transform duration-300 ease-out group-hover:-translate-x-1"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M21 6L7 24L21 42"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    />
                    <path
                      d="M15 16L9 24L15 32"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeOpacity="0.45"
                      strokeLinecap="square"
                    />
                  </svg>
                </button>
              )}

              <div
                onClick={() => navigate('/app/cards')}
                className="flex-1 min-w-0 cursor-pointer group overflow-hidden"
                title="Открыть управление картой"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeCard.id}
                    initial={{ opacity: 0, x: slideDir * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -slideDir * 24 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <BankCard3D card={activeCard} interactive={true} showSecrets={false} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Right: Clean Balance + Currency Switcher + Action Row + Far-Right Creative Arrow below Cashback */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-5 border-b border-[#0F3124]/10">
                {(
                  [
                    ['RUB', 'Рубли'],
                    ['USD', 'Доллары'],
                    ['FC', 'FriendCoins'],
                  ] as const
                ).map(([cur, label]) => {
                  const active = activeCurrency === cur;
                  return (
                    <button
                      key={cur}
                      onClick={() => setActiveCurrency(cur)}
                      className={`group relative pb-1.5 text-xs font-bold transition-colors ${
                        active ? 'text-[#0F3124]' : 'text-[#0F3124]/45 hover:text-[#0F3124]'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`pointer-events-none absolute left-0 right-0 -bottom-[1px] h-[2px] origin-left transition-transform duration-300 ease-out ${
                          active ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-bold text-[#19694a]">{user.cashback_category}</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#0F3124]/50">Баланс</div>
                <div className="text-4xl sm:text-[42px] font-mono font-extrabold tracking-tight leading-none mt-1">
                  {formatMoney(currentBalance, activeCurrency, privacyMode)}
                </div>
                {activeCurrency !== 'RUB' && (
                  <div className="text-[11px] font-mono text-[#0F3124]/45 mt-1.5">
                    {activeCurrency === 'USD'
                      ? `Курс банка: 1 $ = ${settings.usd_rate} ₽`
                      : `Курс банка: 1 F$ = ${settings.fc_rate} ₽`}
                  </div>
                )}
              </div>

              {cards.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectCardAt(selectedCardIdx + 1, 1);
                  }}
                  aria-label="Следующая карта"
                  className="group shrink-0 py-3 px-1 text-[#0F3124]/35 hover:text-[#19694a] transition-colors cursor-pointer"
                >
                  <svg
                    viewBox="0 0 28 48"
                    className="w-5 h-9 transition-transform duration-300 ease-out group-hover:translate-x-1"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 6L21 24L7 42"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    />
                    <path
                      d="M13 16L19 24L13 32"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeOpacity="0.45"
                      strokeLinecap="square"
                    />
                  </svg>
                </button>
              )}
            </div>

            {/* Reference Action Buttons: Пополнить | Перевести | ••• (Open Card Page) */}
            <div className="flex items-center gap-2.5 pt-1">
              <Link
                to="/app/transfers?tab=qr"
                className="flex-1 sm:flex-none sm:min-w-[140px] py-3 px-6 rounded-lg bg-[#0F3124] text-white text-sm font-bold text-center hover:bg-[#174634] transition-colors"
              >
                Пополнить
              </Link>
              <Link
                to="/app/transfers"
                className="flex-1 sm:flex-none sm:min-w-[140px] py-3 px-6 rounded-lg bg-[#F4F1EA] text-[#0F3124] text-sm font-bold text-center hover:bg-[#EAE5DB] transition-colors"
              >
                Перевести
              </Link>
              <button
                onClick={() => navigate('/app/cards')}
                title="Открыть страницу карты"
                className="p-3 rounded-lg bg-[#F4F1EA] text-[#0F3124] hover:bg-[#EAE5DB] transition-colors"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. БЫСТРЫЕ ДЕЙСТВИЯ (4-COLUMN CLEAN HORIZONTAL ROW LIKE REFERENCE) ==================== */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold tracking-tight text-[#0F3124]">Быстрые действия</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            to="/app/transfers?tab=qr"
            className="group bg-white rounded-xl p-4 border border-[#0F3124]/10 hover:border-[#19694a] transition-all flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#FAF9F6] group-hover:bg-[#0F3124] group-hover:text-white flex items-center justify-center text-[#0F3124] transition-colors shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="text-xs sm:text-sm font-bold leading-snug">Оплатить по QR</div>
          </Link>

          <Link
            to="/app/transfers?tab=sbp"
            className="group bg-white rounded-xl p-4 border border-[#0F3124]/10 hover:border-[#19694a] transition-all flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#FAF9F6] flex items-center justify-center shrink-0">
              <SbpLogo className="w-5 h-5" />
            </div>
            <div className="text-xs sm:text-sm font-bold leading-snug">Перевод по СБП</div>
          </Link>

          <Link
            to="/app/transfers"
            className="group bg-white rounded-xl p-4 border border-[#0F3124]/10 hover:border-[#19694a] transition-all flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#eef7f2] text-[#19694a] group-hover:bg-[#19694a] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs sm:text-sm font-bold leading-snug">Перевести друзьям</div>
          </Link>

          <Link
            to="/app/transfers?tab=friendspay"
            className="group bg-white rounded-xl p-4 border border-[#0F3124]/10 hover:border-[#19694a] transition-all flex items-center gap-3.5"
          >
            <FriendsPayLogo className="w-10 h-10 shrink-0" />
            <div className="text-xs sm:text-sm font-bold leading-snug">Friends Pay</div>
          </Link>
        </div>
      </section>

      {/* ==================== 3. INCOMING REQUESTS (ONLY SHOWN WHEN ACTIVE) ==================== */}
      {incomingPending.length > 0 && (
        <section className="bg-white rounded-xl p-5 border border-[#19694a]/30 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold">Входящие запросы ({incomingPending.length})</h2>
            {actionMsg && <span className="text-xs font-bold text-[#19694a]">{actionMsg}</span>}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {incomingPending.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">
                    {req.kind === 'split' ? 'Разделённый счёт' : 'Запрос денег'} от @{req.from_username}
                  </div>
                  <div className="text-sm font-mono font-extrabold text-[#19694a] mt-0.5">
                    {formatMoney(req.amount, req.currency)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRequestAction(req.id, 'pay')}
                    className="px-3.5 py-2 rounded-lg bg-[#0F3124] text-white text-xs font-bold"
                  >
                    Оплатить
                  </button>
                  <button
                    onClick={() => handleRequestAction(req.id, 'decline')}
                    className="px-3 py-2 rounded-lg border border-[#0F3124]/15 text-xs font-bold text-[#0F3124]/65"
                  >
                    Нет
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== 4. ПОСЛЕДНИЕ ОПЕРАЦИИ ==================== */}
      <section className="bg-white rounded-2xl p-6 border border-[#0F3124]/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold">Последние операции</h2>
          <Link
            to="/app/history"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#19694a] hover:underline"
          >
            Вся история <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {transactions.length === 0 ? (
          <div className="text-sm text-[#0F3124]/50 py-6 text-center">Операций пока нет</div>
        ) : (
          <div className="divide-y divide-[#0F3124]/8">
            {transactions.slice(0, 7).map((tx) => {
              const isIncoming = tx.to_user_id === user.id && tx.from_user_id !== user.id;
              const isExchange = tx.type === 'exchange';
              return (
                <button
                  key={tx.id}
                  onClick={() => navigate(`/app/receipt/${tx.id}`)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] px-2 transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TransactionIcon type={tx.type} isIncoming={isIncoming} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{tx.title}</div>
                      <div className="text-xs text-[#0F3124]/50 truncate">
                        {tx.comment || new Date(tx.created_at + 'Z').toLocaleString('ru-RU')}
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
                      <div className="text-[10px] text-[#0F3124]/45">
                        {new Date(tx.created_at + 'Z').toLocaleDateString('ru-RU', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#0F3124]/25" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </>
  );
};
