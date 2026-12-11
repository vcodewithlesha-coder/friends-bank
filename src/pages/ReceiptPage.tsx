import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ReceiptText,
  Users,
  ShieldAlert,
  CheckCircle2,
  Copy,
  Download,
  QrCode,
  Printer,
} from 'lucide-react';
import { BankCard, Transaction, User } from '../types';
import { TransactionIcon } from '../components/TransactionIcon';
import { FriendsLogo } from '../components/FriendsLogo';
import { BankToast } from '../components/BankToast';
import { formatMoney } from '../lib/api';

interface ReceiptPageProps {
  user: User;
  cards: BankCard[];
  transactions: Transaction[];
  privacyMode: boolean;
}

const TX_CATEGORY_META: Record<string, { label: string; mcc: string; cashbackEligible: boolean }> = {
  transfer: { label: 'Переводы друзьям', mcc: '4829', cashbackEligible: false },
  sbp_transfer: { label: 'Перевод по СБП', mcc: '4829', cashbackEligible: false },
  friends_pay: { label: 'Friends Pay', mcc: '5999', cashbackEligible: true },
  qr_pay: { label: 'Оплата по QR', mcc: '5411', cashbackEligible: true },
  exchange: { label: 'Обмен валют', mcc: '6051', cashbackEligible: false },
  cashback: { label: 'Кешбэк Friends Club', mcc: '6012', cashbackEligible: false },
  split_pay: { label: 'Разделение счёта', mcc: '5812', cashbackEligible: false },
  goal_contrib: { label: 'Копилки и цели', mcc: '6012', cashbackEligible: false },
  deposit_open: { label: 'Открытие вклада', mcc: '6012', cashbackEligible: false },
  deposit_close: { label: 'Выплата по вкладу', mcc: '6012', cashbackEligible: false },
  loan_issue: { label: 'Оформление займа', mcc: '6012', cashbackEligible: false },
  loan_repay: { label: 'Погашение займа', mcc: '6012', cashbackEligible: false },
  admin_mint: { label: 'Зачисление банка', mcc: '6011', cashbackEligible: false },
  admin_debit: { label: 'Списание банка', mcc: '6011', cashbackEligible: false },
};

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

export const ReceiptPage: React.FC<ReceiptPageProps> = ({
  user,
  cards,
  transactions,
  privacyMode,
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [includeInAnalytics, setIncludeInAnalytics] = useState(true);
  const [disputed, setDisputed] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  };

  const tx = useMemo(
    () => transactions.find((t) => String(t.id) === String(id)) || null,
    [transactions, id]
  );

  if (!tx) {
    return (
      <div className="min-h-[calc(100vh-116px)] flex flex-col items-center justify-center gap-4 bg-white border border-[#0F3124]/12 p-8 text-center">
        <div className="text-lg font-extrabold text-[#0F3124]">Чек не найден</div>
        <div className="text-xs text-[#0F3124]/55">
          Операция №{id} отсутствует в вашей истории
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-[#0F3124] text-white text-xs font-bold hover:bg-[#174634]"
        >
          Вернуться назад
        </button>
      </div>
    );
  }

  const isIncoming = tx.to_user_id === user.id && tx.from_user_id !== user.id;
  const isExchange = tx.type === 'exchange';
  const meta = TX_CATEGORY_META[tx.type] || {
    label: 'Банковская операция',
    mcc: '6012',
    cashbackEligible: false,
  };

  const linkedCard =
    cards.find((c) => c.currency === tx.currency && c.is_primary) ||
    cards.find((c) => c.currency === tx.currency) ||
    cards[0] ||
    null;

  const formattedDate = new Date(tx.created_at + 'Z').toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const shortDate = new Date(tx.created_at + 'Z').toLocaleString('ru-RU');
  const receiptCode = `FB-${String(tx.id).padStart(6, '0')}-${tx.currency}`;
  const signPrefix = isExchange ? '' : isIncoming ? '+' : '−';
  const cashbackValue =
    meta.cashbackEligible && !isIncoming ? Math.max(1, Math.round(tx.amount * 0.05)) : 0;

  const buildPlainReceipt = () =>
    [
      'FRIENDS BANK — ОФИЦИАЛЬНАЯ КВИТАНЦИЯ',
      `Чек: ${receiptCode}`,
      `Операция: ${tx.title}`,
      `Сумма: ${signPrefix}${formatMoney(tx.amount, tx.currency)}`,
      `Статус: Исполнено`,
      `Дата: ${shortDate}`,
      `Категория: ${meta.label} (MCC ${meta.mcc})`,
      tx.from_username ? `Отправитель: @${tx.from_username}` : null,
      tx.to_username ? `Получатель: @${tx.to_username}` : null,
      linkedCard ? `Карта: ${linkedCard.edition.toUpperCase()} **${linkedCard.card_number.slice(-4)}` : null,
      tx.comment ? `Комментарий: ${tx.comment}` : null,
    ]
      .filter(Boolean)
      .join('\n');

  const handleCopyReceipt = () => {
    navigator.clipboard?.writeText(buildPlainReceipt());
    showToast('ok', `Квитанция ${receiptCode} скопирована`);
  };

  const handleDownloadReceipt = () => {
    const blob = new Blob([buildPlainReceipt()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `friends-bank-receipt-${tx.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ok', 'Файл квитанции сохранён');
  };

  const handleDispute = () => {
    setDisputed(true);
    showToast('ok', `Обращение по операции №${tx.id} принято в поддержку`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="min-h-[calc(100vh-116px)] flex flex-col gap-5"
    >
      <BankToast toast={toast} onClose={() => setToast(null)} />

      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between border-b border-[#0F3124]/12 pb-3 shrink-0">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#0F3124]/75 hover:text-[#0F3124] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <div className="text-xs font-mono font-bold text-[#0F3124]/50">
          КВИТАНЦИЯ {receiptCode}
        </div>
      </div>

      {/* Full-Screen 2-Column Split: Alfa-Bank Detail + Official Digital Receipt */}
      <div className="flex-1 grid lg:grid-cols-12 gap-6 items-stretch">
        {/* ==================== LEFT 7 COLS: OPERATION DETAILS (ALFA-BANK FLOW) ==================== */}
        <div className="lg:col-span-7 bg-white border border-[#0F3124]/12 flex flex-col divide-y divide-[#0F3124]/10">
          {/* 1. Hero Header */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-4">
                <div className="scale-125 origin-top-left inline-block">
                  <TransactionIcon type={tx.type} isIncoming={isIncoming} />
                </div>
                <div>
                  <div
                    className={`text-4xl sm:text-5xl font-mono font-extrabold tracking-tight leading-none ${
                      isExchange ? 'text-[#0F3124]' : isIncoming ? 'text-[#19694a]' : 'text-[#0F3124]'
                    }`}
                  >
                    {signPrefix}
                    {formatMoney(tx.amount, tx.currency, privacyMode)}
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-[#0F3124] mt-3">
                    {tx.title}
                  </h1>
                  <div className="text-xs text-[#0F3124]/55 mt-1">{formattedDate}</div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#19694a]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{disputed ? 'На рассмотрении в поддержке' : 'Операция исполнена'}</span>
                </div>
              </div>
            </div>

            {/* 3 Quick Action Tiles: Квитанция | Разделить чек | Оспорить */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="p-4 bg-[#FAF9F6] border border-[#0F3124]/10 hover:border-[#19694a] hover:bg-white flex flex-col items-center justify-center gap-2 transition-colors"
              >
                <ReceiptText className="w-5 h-5 text-[#0F3124]" />
                <span className="text-xs font-bold text-[#0F3124]">Квитанция</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/app/transfers?tab=split')}
                className="p-4 bg-[#FAF9F6] border border-[#0F3124]/10 hover:border-[#19694a] hover:bg-white flex flex-col items-center justify-center gap-2 transition-colors"
              >
                <Users className="w-5 h-5 text-[#0F3124]" />
                <span className="text-xs font-bold text-[#0F3124]">Разделить чек</span>
              </button>

              <button
                type="button"
                onClick={handleDispute}
                disabled={disputed}
                className="p-4 bg-[#FAF9F6] border border-[#0F3124]/10 hover:border-red-600 hover:bg-white flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <ShieldAlert className="w-5 h-5 text-[#0F3124]" />
                <span className="text-xs font-bold text-[#0F3124]">
                  {disputed ? 'Оспорено' : 'Оспорить'}
                </span>
              </button>
            </div>
          </div>

          {/* 2. Финансовая аналитика */}
          <div className="p-6 sm:px-8 space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F3124]/45">
              Финансовая аналитика
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-3.5">
                <TransactionIcon type={tx.type} isIncoming={isIncoming} />
                <div>
                  <div className="text-sm font-bold text-[#0F3124]">{meta.label}</div>
                  <div className="text-xs text-[#0F3124]/45">Категория операции</div>
                </div>
              </div>
              <div className="text-sm font-mono font-extrabold text-[#0F3124]">
                {formatMoney(tx.amount, tx.currency, privacyMode)}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#0F3124]/8">
              <div>
                <div className="text-sm font-bold text-[#0F3124]">Учитывать в аналитике</div>
                <div className="text-xs text-[#0F3124]/50">
                  Отображение операции в разделе расходов и доходов
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={includeInAnalytics}
                onClick={() => {
                  setIncludeInAnalytics((v) => !v);
                  showToast(
                    'ok',
                    !includeInAnalytics
                      ? 'Операция снова учитывается в аналитике'
                      : 'Операция скрыта из аналитики'
                  );
                }}
                className={`w-11 h-6 shrink-0 transition-colors relative ${
                  includeInAnalytics ? 'bg-[#19694a]' : 'bg-[#0F3124]/20'
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 bg-white transition-all ${
                    includeInAnalytics ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 3. Детали операции */}
          <div className="p-6 sm:px-8 space-y-4 flex-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F3124]/45">
              Детали операции
            </div>

            <div className="space-y-4">
              {linkedCard && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#0F3124]/50">
                      {isIncoming ? 'Карта зачисления' : 'Карта списания'}
                    </div>
                    <div className="text-sm font-bold text-[#0F3124] mt-0.5">
                      Friends {linkedCard.edition.toUpperCase()} ({linkedCard.currency})
                    </div>
                  </div>
                  <div
                    className={`w-16 h-10 shrink-0 flex flex-col justify-between p-1.5 text-[9px] font-mono font-bold ${getCardMiniBg(
                      linkedCard.edition
                    )}`}
                  >
                    <span className="opacity-70 leading-none">FB</span>
                    <span className="self-end leading-none">{linkedCard.card_number.slice(-4)}</span>
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#0F3124]/8">
                <div>
                  <div className="text-xs text-[#0F3124]/50">Кэшбэк</div>
                  <div className="text-sm font-bold text-[#0F3124] mt-0.5">
                    {cashbackValue > 0
                      ? `+${formatMoney(cashbackValue, tx.currency)} начислено`
                      : 'По этой операции нет кэшбэка'}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#0F3124]/50">Код торговой точки</div>
                  <div className="text-sm font-mono font-bold text-[#0F3124] mt-0.5">
                    MCC {meta.mcc}
                  </div>
                </div>

                {tx.from_username && (
                  <div>
                    <div className="text-xs text-[#0F3124]/50">Отправитель</div>
                    <div className="text-sm font-mono font-bold text-[#0F3124] mt-0.5">
                      @{tx.from_username}
                    </div>
                  </div>
                )}

                {tx.to_username && (
                  <div>
                    <div className="text-xs text-[#0F3124]/50">Получатель</div>
                    <div className="text-sm font-mono font-bold text-[#0F3124] mt-0.5">
                      @{tx.to_username}
                    </div>
                  </div>
                )}
              </div>

              {tx.comment && (
                <div className="pt-2 border-t border-[#0F3124]/8">
                  <div className="text-xs text-[#0F3124]/50">Комментарий</div>
                  <div className="text-sm font-semibold text-[#0F3124] mt-0.5">{tx.comment}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ==================== RIGHT 5 COLS: OFFICIAL FRIENDS BANK RECEIPT DOCUMENT ==================== */}
        <div className="lg:col-span-5 bg-white border border-[#0F3124]/15 flex flex-col justify-between overflow-hidden">
          <div>
            {/* Dark Emerald Institutional Receipt Header */}
            <div className="bg-[#0B231A] text-white p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FriendsLogo className="w-7 h-7" />
                <div>
                  <div className="text-sm font-extrabold tracking-tight leading-none">
                    Friends Bank
                  </div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#A8D08D] mt-1">
                    Официальный чек
                  </div>
                </div>
              </div>
              <div className="px-2.5 py-1 border border-[#A8D08D]/60 text-[#A8D08D] text-[10px] font-mono font-bold uppercase tracking-widest">
                Исполнено
              </div>
            </div>

            {/* Receipt Summary Amount */}
            <div className="p-6 border-b border-dashed border-[#0F3124]/20 bg-[#FAF9F6] text-center space-y-1.5">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#0F3124]/45">
                Итого по операции
              </div>
              <div className="text-3xl font-mono font-extrabold text-[#0F3124]">
                {signPrefix}
                {formatMoney(tx.amount, tx.currency, privacyMode)}
              </div>
              <div className="text-xs font-semibold text-[#0F3124]/65">{tx.title}</div>
            </div>

            {/* Tabular Official Receipt Lines */}
            <div className="p-6 space-y-3 text-xs border-b border-dashed border-[#0F3124]/20">
              <div className="flex justify-between gap-4">
                <span className="text-[#0F3124]/50">Номер документа</span>
                <span className="font-mono font-bold text-[#0F3124]">{receiptCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#0F3124]/50">Дата и время</span>
                <span className="font-mono font-semibold text-[#0F3124]">{shortDate}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#0F3124]/50">Тип операции</span>
                <span className="font-semibold text-[#0F3124]">{meta.label}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#0F3124]/50">Валюта счёта</span>
                <span className="font-mono font-bold text-[#0F3124]">{tx.currency}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#0F3124]/50">Комиссия банка</span>
                <span className="font-mono font-bold text-[#19694a]">0 {tx.currency}</span>
              </div>
              {linkedCard && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#0F3124]/50">Карта</span>
                  <span className="font-mono font-semibold text-[#0F3124]">
                    {linkedCard.edition.toUpperCase()} {linkedCard.card_number.slice(-4)}
                  </span>
                </div>
              )}
              {tx.from_username && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#0F3124]/50">Отправитель</span>
                  <span className="font-mono font-semibold text-[#0F3124]">@{tx.from_username}</span>
                </div>
              )}
              {tx.to_username && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#0F3124]/50">Получатель</span>
                  <span className="font-mono font-semibold text-[#0F3124]">@{tx.to_username}</span>
                </div>
              )}
            </div>

            {/* Digital Verification Stamp */}
            <div className="p-6 flex items-center justify-between gap-4 bg-white">
              <div className="space-y-1">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#19694a]">
                  Подписано ЭЦП Friends Bank
                </div>
                <div className="text-[11px] font-mono text-[#0F3124]/45 break-all">
                  SHA256-{String(tx.id * 94127).slice(0, 8)}F9A2C{tx.currency}
                </div>
              </div>
              <div className="w-12 h-12 border border-[#0F3124]/15 bg-[#FAF9F6] flex items-center justify-center shrink-0">
                <QrCode className="w-7 h-7 text-[#0F3124]" />
              </div>
            </div>
          </div>

          {/* Bottom Receipt Action Bar */}
          <div className="p-5 bg-[#FAF9F6] border-t border-[#0F3124]/10 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleCopyReceipt}
              className="py-3 px-3 bg-white border border-[#0F3124]/15 hover:border-[#19694a] text-xs font-bold text-[#0F3124] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" /> Копировать
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="py-3 px-3 bg-white border border-[#0F3124]/15 hover:border-[#19694a] text-xs font-bold text-[#0F3124] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Печать
            </button>
            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="py-3 px-3 bg-[#0F3124] text-white hover:bg-[#174634] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Скачать
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
