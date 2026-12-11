import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  QrCode,
  Users,
  Sparkles,
  Copy,
  Check,
  Shield,
  ArrowUpRight,
} from 'lucide-react';
import { BankCard, BankSettings, MoneyRequest, Transaction, User } from '../types';
import { TransactionIcon } from './TransactionIcon';
import { FriendsPayLogo } from './BankIcons';
import { SbpLogo } from '../pages/TransfersPage';
import { formatMoney, getPublicOrigin } from '../lib/api';

interface MobileDashboardViewProps {
  user: User;
  cards: BankCard[];
  transactions: Transaction[];
  requests: MoneyRequest[];
  settings: BankSettings;
  privacyMode: boolean;
  onRequestAction: (id: number, action: 'pay' | 'decline') => void;
}

const getMiniCardStyle = (edition: string) => {
  switch (edition) {
    case 'duo':
      return 'linear-gradient(135deg, #F06449 0%, #D93829 100%)';
    case 'crew':
      return 'linear-gradient(135deg, #1E2024 0%, #090A0C 100%)';
    case 'freelance':
      return 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)';
    case 'student':
      return 'linear-gradient(135deg, #B5D95E 0%, #7CA832 100%)';
    case 'travel':
      return 'linear-gradient(135deg, #0D5E75 0%, #062A36 100%)';
    default:
      return 'linear-gradient(135deg, #18513B 0%, #0A251B 100%)';
  }
};

export const MobileDashboardView: React.FC<MobileDashboardViewProps> = ({
  user,
  cards,
  transactions,
  requests,
  settings,
  privacyMode,
  onRequestAction,
}) => {
  const navigate = useNavigate();
  const [copiedInvite, setCopiedInvite] = useState(false);

  const incomingPending = requests.filter((r) => r.to_user_id === user.id && r.status === 'pending');
  const rubCards = cards.filter((c) => c.currency === 'RUB');
  const displayStackCards = (rubCards.length > 0 ? rubCards : cards).slice(0, 2);

  const handleCopyInvite = () => {
    const url = `${getPublicOrigin()}/register?ref=FRIENDS-2026`;
    navigator.clipboard?.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2200);
  };

  return (
    <div className="space-y-3.5 pb-4">
      {/* ==================== 1. ALFA-STYLE TOP PROFILE + FRIENDCOINS BADGE ==================== */}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <button
          type="button"
          onClick={() => navigate('/app/cards')}
          className="flex items-center gap-2.5 text-left min-w-0"
        >
          <span className="text-xl font-extrabold tracking-tight text-[#0F3124] truncate">
            {user.full_name.split(' ')[0]}
          </span>
          <ChevronRight className="w-4 h-4 text-[#0F3124]/45 shrink-0" />
        </button>

        <Link
          to="/app/finance"
          className="px-3.5 py-1.5 bg-[#A8D08D] text-[#0B231A] text-xs font-mono font-extrabold inline-flex items-center gap-1.5 shrink-0"
        >
          <span>{formatMoney(user.balance_fc, 'FC', privacyMode)}</span>
        </Link>
      </div>

      {/* ==================== 2. ACCOUNT CARD 1: ТЕКУЩИЙ СЧЁТ + STACKED MINI CARDS ==================== */}
      <div
        onClick={() => navigate('/app/cards')}
        className="bg-white border border-[#0F3124]/12 overflow-hidden active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#0F3124]/50">Текущий счёт</div>
            <div className="text-2xl font-mono font-extrabold tracking-tight text-[#0F3124] mt-1">
              {formatMoney(user.balance_rub, 'RUB', privacyMode)}
            </div>
          </div>

          {/* Stacked mini cards (Alfa-Bank mobile style) */}
          <div className="relative w-24 h-14 shrink-0 flex items-center justify-end">
            {displayStackCards.map((c, idx) => (
              <div
                key={c.id}
                style={{
                  background: getMiniCardStyle(c.edition),
                  transform: idx === 0 ? 'translateY(-4px)' : 'translateY(8px) translateX(-4px)',
                  zIndex: 10 - idx,
                }}
                className="absolute right-0 w-20 h-11 px-2 py-1.5 text-white flex flex-col justify-between shadow-sm border border-white/15"
              >
                <div className="text-[7px] font-extrabold uppercase tracking-wider opacity-75 leading-none">
                  FB
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono font-bold leading-none">
                  <span>{c.card_number.slice(-4)}</span>
                  <span className="text-[7px] opacity-80">{c.currency}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[#E9F3EE] flex items-center justify-between text-xs font-bold text-[#0F3124]">
          <span className="truncate">{user.cashback_category}</span>
          <ChevronRight className="w-4 h-4 text-[#19694a] shrink-0" />
        </div>
      </div>

      {/* ==================== 3. ACCOUNT CARD 2: ВАЛЮТНЫЙ СЧЁТ USD ==================== */}
      <div
        onClick={() => navigate('/app/transfers?tab=exchange')}
        className="bg-white border border-[#0F3124]/12 overflow-hidden active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#0F3124]/50">Валютный счёт</div>
            <div className="text-2xl font-mono font-extrabold tracking-tight text-[#0F3124] mt-1">
              {formatMoney(user.balance_usd, 'USD', privacyMode)}
            </div>
          </div>
          <div className="px-2.5 py-1 bg-[#FAF9F6] border border-[#0F3124]/10 text-[11px] font-mono font-bold text-[#19694a]">
            1 $ = {settings.usd_rate} ₽
          </div>
        </div>
        <div className="px-4 py-2.5 bg-[#FAF9F6] border-t border-[#0F3124]/8 flex items-center justify-between text-xs text-[#0F3124]/70 font-semibold">
          <span>Обмен валют без комиссии</span>
          <ChevronRight className="w-4 h-4 text-[#0F3124]/35 shrink-0" />
        </div>
      </div>

      {/* ==================== 4. PROMO CARD: СУПЕРКЭШБЭК И ВКЛАДЫ ==================== */}
      <div
        onClick={() => navigate('/app/finance')}
        className="bg-[#0B231A] text-white border border-[#0F3124] overflow-hidden active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#A8D08D] font-bold">
              Friends Club
            </div>
            <div className="text-base font-extrabold mt-0.5">Кешбэк-барабан и копилки</div>
          </div>
          <div className="w-10 h-10 bg-[#A8D08D]/15 border border-[#A8D08D]/35 flex items-center justify-center text-[#A8D08D] shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div className="px-4 py-2.5 bg-white/8 flex items-center justify-between text-xs font-semibold text-white/85">
          <span>Вклады под {settings.deposit_apy}% и суперпризы</span>
          <ArrowUpRight className="w-4 h-4 text-[#A8D08D]" />
        </div>
      </div>

      {/* ==================== 5. 4-ICON QUICK MOBILE ACTION DOCK ==================== */}
      <div className="grid grid-cols-4 gap-2 pt-1">
        <Link
          to="/app/transfers?tab=qr"
          className="bg-white border border-[#0F3124]/12 py-3 px-2 flex flex-col items-center justify-center gap-1.5 text-center"
        >
          <QrCode className="w-5 h-5 text-[#0F3124]" />
          <span className="text-[10px] font-bold text-[#0F3124]">QR-код</span>
        </Link>

        <Link
          to="/app/transfers?tab=sbp"
          className="bg-white border border-[#0F3124]/12 py-3 px-2 flex flex-col items-center justify-center gap-1.5 text-center"
        >
          <SbpLogo className="w-5 h-5" />
          <span className="text-[10px] font-bold text-[#0F3124]">СБП</span>
        </Link>

        <Link
          to="/app/transfers"
          className="bg-white border border-[#0F3124]/12 py-3 px-2 flex flex-col items-center justify-center gap-1.5 text-center"
        >
          <Users className="w-5 h-5 text-[#19694a]" />
          <span className="text-[10px] font-bold text-[#0F3124]">Другу</span>
        </Link>

        <Link
          to="/app/transfers?tab=friendspay"
          className="bg-white border border-[#0F3124]/12 py-3 px-2 flex flex-col items-center justify-center gap-1.5 text-center"
        >
          <FriendsPayLogo className="w-5 h-5" />
          <span className="text-[10px] font-bold text-[#0F3124]">Pay</span>
        </Link>
      </div>

      {/* ==================== 6. INVITE FRIEND QUICK BAR (SYNCED TO RAILWAY URL) ==================== */}
      <div className="bg-white border border-[#0F3124]/12 p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[#0F3124]">Пригласить друга</div>
          <div className="text-[11px] text-[#0F3124]/50 truncate">
            Ссылка регистрации с бонусом 5 000 ₽
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="px-3 py-2 bg-[#0F3124] text-white text-[11px] font-bold inline-flex items-center gap-1.5"
          >
            {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#A8D08D]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedInvite ? 'Готово' : 'Ссылка'}</span>
          </button>
          {user.role === 'admin' && (
            <Link
              to="/app/admin"
              className="p-2 bg-[#FAF9F6] border border-[#0F3124]/12 text-[#19694a]"
              aria-label="Админка"
            >
              <Shield className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* ==================== 7. INCOMING REQUESTS (IF ANY) ==================== */}
      {incomingPending.length > 0 && (
        <div className="bg-white border border-[#19694a]/40 p-4 space-y-2.5">
          <div className="text-xs font-extrabold text-[#19694a] uppercase tracking-wider">
            Входящие запросы ({incomingPending.length})
          </div>
          {incomingPending.map((req) => (
            <div
              key={req.id}
              className="p-3 bg-[#FAF9F6] border border-[#0F3124]/10 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">@{req.from_username}</div>
                <div className="text-xs font-mono font-bold text-[#19694a]">
                  {formatMoney(req.amount, req.currency)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onRequestAction(req.id, 'pay')}
                  className="px-3 py-1.5 bg-[#0F3124] text-white text-[11px] font-bold"
                >
                  Оплатить
                </button>
                <button
                  onClick={() => onRequestAction(req.id, 'decline')}
                  className="px-2.5 py-1.5 border border-[#0F3124]/15 text-[11px] font-bold text-[#0F3124]/60"
                >
                  Нет
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================== 8. ПОСЛЕДНИЕ ОПЕРАЦИИ ==================== */}
      <div className="bg-white border border-[#0F3124]/12 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-extrabold text-[#0F3124]">Последние операции</span>
          <Link to="/app/history" className="text-xs font-bold text-[#19694a]">
            Все
          </Link>
        </div>

        {transactions.length === 0 ? (
          <div className="text-xs text-[#0F3124]/45 py-4 text-center">Операций пока нет</div>
        ) : (
          <div className="divide-y divide-[#0F3124]/8">
            {transactions.slice(0, 5).map((tx) => {
              const isIn = tx.to_user_id === user.id && tx.from_user_id !== user.id;
              const isEx = tx.type === 'exchange';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => navigate(`/app/receipt/${tx.id}`)}
                  className="w-full py-3 flex items-center justify-between gap-2.5 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TransactionIcon type={tx.type} isIncoming={isIn} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate text-[#0F3124]">{tx.title}</div>
                      <div className="text-[10px] text-[#0F3124]/45 truncate">
                        {new Date(tx.created_at + 'Z').toLocaleDateString('ru-RU', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-xs font-mono font-extrabold shrink-0 ${
                      isEx ? 'text-[#0F3124]' : isIn ? 'text-[#19694a]' : 'text-[#0F3124]'
                    }`}
                  >
                    {isEx ? '' : isIn ? '+' : '−'}
                    {formatMoney(tx.amount, tx.currency, privacyMode)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
