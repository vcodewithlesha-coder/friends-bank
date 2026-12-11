import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Send,
  QrCode,
  Users,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
  Sparkles,
  Phone,
  Building2,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BankSettings, Currency, MoneyRequest, User } from '../types';
import { api, formatMoney, getPublicOrigin } from '../lib/api';
import { BankBrandIcon, FriendsPayLogo, SUPPORTED_BANKS, SupportedBankId } from '../components/BankIcons';

interface TransfersPageProps {
  user: User;
  requests: MoneyRequest[];
  settings: BankSettings;
  onRefresh: () => void;
}

type TabKey = 'transfer' | 'sbp' | 'friendspay' | 'qr' | 'split' | 'exchange';

const STICKERS = ['Без метки', 'Ужин', 'Кофе', 'Подарок', 'Такси', 'Поездка'];

const SBP_BANKS = [
  { name: 'Friends Bank', color: '#0F3124', short: 'FB' },
  { name: 'СберБанк', color: '#21A038', short: 'СБ' },
  { name: 'Т-Банк', color: '#FFDD2D', textDark: true, short: 'Т' },
  { name: 'Альфа-Банк', color: '#EF3124', short: 'А' },
  { name: 'ВТБ', color: '#002882', short: 'ВТБ' },
  { name: 'Озон Банк', color: '#005BFF', short: 'OZ' },
  { name: 'Яндекс Пэй', color: '#1F1F1F', short: 'Я' },
  { name: 'Райффайзен', color: '#FEE600', textDark: true, short: 'Р' },
];

export const SbpLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M16 2L6 10.5L16 14.5V2Z" fill="#5B57A2" />
    <path d="M16 2L26 10.5L16 14.5V2Z" fill="#D90751" />
    <path d="M6 10.5L16 14.5L10.5 21.5L6 10.5Z" fill="#FAB718" />
    <path d="M26 10.5L16 14.5L21.5 21.5L26 10.5Z" fill="#ED6F26" />
    <path d="M16 30L10.5 21.5L16 17.5V30Z" fill="#63B22F" />
    <path d="M16 30L21.5 21.5L16 17.5V30Z" fill="#1487C9" />
  </svg>
);

export const TransfersPage: React.FC<TransfersPageProps> = ({ user, requests, settings, onRefresh }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'transfer';
  const [tab, setTab] = useState<TabKey>(
    ['transfer', 'sbp', 'friendspay', 'qr', 'split', 'exchange'].includes(initialTab) ? initialTab : 'transfer'
  );

  // Friends Pay state
  const [fpTitle, setFpTitle] = useState('');
  const [fpAmount, setFpAmount] = useState('');
  const [fpCurrency, setFpCurrency] = useState<Currency>('RUB');
  const [fpInvoices, setFpInvoices] = useState<any[]>([]);
  const [copiedFp, setCopiedFp] = useState<string | null>(null);
  const [fpPayCode, setFpPayCode] = useState('');

  const [friends, setFriends] = useState<
    Array<{ id: number; username: string; full_name: string; phone: string; avatar_color: string }>
  >([]);

  // Transfer state
  const [toTarget, setToTarget] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('RUB');
  const [comment, setComment] = useState('');
  const [emoji, setEmoji] = useState('Без метки');

  // SBP state
  const [sbpPhone, setSbpPhone] = useState('');
  const [sbpBank, setSbpBank] = useState<SupportedBankId>('СберБанк');
  const [sbpName, setSbpName] = useState('');
  const [sbpAmount, setSbpAmount] = useState('');
  const [sbpComment, setSbpComment] = useState('');

  // QR state
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrPayCode, setQrPayCode] = useState('');
  const [qrPayAmount, setQrPayAmount] = useState('');
  const [copiedQr, setCopiedQr] = useState(false);

  // Split Bill / Request state
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [splitTotal, setSplitTotal] = useState('');
  const [splitComment, setSplitComment] = useState('');
  const [splitCurrency, setSplitCurrency] = useState<Currency>('RUB');
  const [includeSelf, setIncludeSelf] = useState(true);

  // Exchange state
  const [exFrom, setExFrom] = useState<Currency>('RUB');
  const [exTo, setExTo] = useState<Currency>('USD');
  const [exAmount, setExAmount] = useState('');

  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadFpInvoices = () => {
    api<{ invoices: any[] }>('/api/friendspay/invoices')
      .then((d) => setFpInvoices(d.invoices))
      .catch(() => {});
  };

  useEffect(() => {
    api<{ users: any[] }>('/api/users/directory')
      .then((d) => setFriends(d.users))
      .catch(() => {});
    loadFpInvoices();
  }, []);

  useEffect(() => {
    const payload = `FRIENDSBANK:@${user.username}`;
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#0F3124', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [user.username]);

  const switchTab = (next: TabKey) => {
    setTab(next);
    setSearchParams({ tab: next });
    setMsg(null);
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api('/api/transfers', {
        method: 'POST',
        body: JSON.stringify({ to: toTarget, amount: Number(amount), currency, comment, emoji }),
      });
      setMsg({
        type: 'ok',
        text: `Перевод ${formatMoney(Number(amount), currency)} для ${res.recipient.full_name} отправлен!${
          res.cashback_fc ? ` Начислен кешбэк +${res.cashback_fc} F$` : ''
        }`,
      });
      setAmount('');
      setComment('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleSbpTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api('/api/transfers/sbp', {
        method: 'POST',
        body: JSON.stringify({
          phone: sbpPhone,
          bank: sbpBank,
          recipient_name: sbpName,
          amount: Number(sbpAmount),
          comment: sbpComment,
        }),
      });
      setMsg({
        type: 'ok',
        text: `Перевод по СБП ${formatMoney(Number(sbpAmount), 'RUB')} → ${res.recipient_name} (${res.bank}) исполнен! Комиссия 0 ₽.`,
      });
      setSbpAmount('');
      setSbpComment('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleQrPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const cleanTarget = qrPayCode.replace(/^FRIENDSBANK:/i, '').trim();
      const res = await api('/api/transfers', {
        method: 'POST',
        body: JSON.stringify({
          to: cleanTarget,
          amount: Number(qrPayAmount),
          currency: 'RUB',
          comment: 'Оплата по QR Friends Bank',
          emoji: '📱',
          type: 'qr_pay',
        }),
      });
      setMsg({ type: 'ok', text: `Оплата по QR для ${res.recipient.full_name} прошла мгновенно!` });
      setQrPayAmount('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const toggleFriendSelect = (uname: string) => {
    setSelectedFriends((prev) =>
      prev.includes(uname) ? prev.filter((u) => u !== uname) : [...prev, uname]
    );
  };

  const divisor = selectedFriends.length + (includeSelf ? 1 : 0);
  const perPerson =
    divisor > 0 && Number(splitTotal) > 0 ? Math.round((Number(splitTotal) / divisor) * 100) / 100 : 0;

  const handleSplitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFriends.length === 0) {
      setMsg({ type: 'err', text: 'Выберите хотя бы одного друга' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await api('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          targets: selectedFriends,
          amount: perPerson,
          currency: splitCurrency,
          comment: splitComment || 'Разделённый счёт',
          kind: selectedFriends.length > 1 ? 'split' : 'request',
        }),
      });
      setMsg({
        type: 'ok',
        text: `Отправлено запросов: ${selectedFriends.length} по ${formatMoney(perPerson, splitCurrency)}`,
      });
      setSplitTotal('');
      setSplitComment('');
      setSelectedFriends([]);
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const toRub: Record<Currency, number> = { RUB: 1, USD: settings.usd_rate, FC: settings.fc_rate };
  const exPreview =
    exFrom !== exTo && Number(exAmount) > 0
      ? Math.round(((Number(exAmount) * toRub[exFrom]) / toRub[exTo]) * 100) / 100
      : 0;

  const handleCreateFpInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api('/api/friendspay/invoices', {
        method: 'POST',
        body: JSON.stringify({ title: fpTitle, amount: Number(fpAmount), currency: fpCurrency }),
      });
      setFpTitle('');
      setFpAmount('');
      setMsg({ type: 'ok', text: `Счёт Friends Pay ${res.invoice.code} создан. Скопируйте ссылку и отправьте плательщику.` });
      loadFpInvoices();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api('/api/exchange', {
        method: 'POST',
        body: JSON.stringify({ from_currency: exFrom, to_currency: exTo, amount: Number(exAmount) }),
      });
      setMsg({
        type: 'ok',
        text: `Обмен выполнен! Зачислено ${formatMoney(res.converted, exTo)}`,
      });
      setExAmount('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Clean Underline Sub-navigation Tabs with distinct brand icons */}
      <div className="flex items-center gap-6 overflow-x-auto no-scrollbar pb-2 border-b border-[#0F3124]/10">
        {(
          [
            ['transfer', 'Перевод другу', <Send key="t" className="w-3.5 h-3.5" />],
            ['sbp', 'По СБП', <SbpLogo key="s" className="w-4 h-4" />],
            ['friendspay', 'Friends Pay', <FriendsPayLogo key="f" className="w-4 h-4" />],
            ['qr', 'Оплата по QR', <QrCode key="q" className="w-3.5 h-3.5" />],
            ['split', 'Разделить счёт', <Users key="u" className="w-3.5 h-3.5" />],
            ['exchange', 'Обмен валют', <RefreshCw key="e" className="w-3.5 h-3.5" />],
          ] as const
        ).map(([id, label, icon]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`group relative shrink-0 py-1 inline-flex items-center gap-2 text-sm font-bold transition-colors ${
                active ? 'text-[#0F3124]' : 'text-[#0F3124]/55 hover:text-[#0F3124]'
              }`}
            >
              {icon}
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

      {msg && (
        <div
          className={`p-4 rounded-2xl text-sm font-bold flex items-center gap-2 ${
            msg.type === 'ok'
              ? 'bg-[#eef7f2] border border-[#76A962]/40 text-[#19694a]'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {msg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {msg.text}
        </div>
      )}

      {/* ==================== TAB 1: TRANSFER ==================== */}
      {tab === 'transfer' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleTransfer}
            className="lg:col-span-7 bg-white rounded-[30px] p-6 sm:p-7 shadow-glass border border-[#0F3124]/8 space-y-5"
          >
            <h2 className="text-xl font-extrabold">Мгновенный перевод в Friends Bank</h2>

            {friends.length > 0 && (
              <div>
                <div className="text-xs font-bold text-[#0F3124]/50 mb-2">Быстрый выбор друга</div>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {friends.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setToTarget(`@${f.username}`)}
                      className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-full border text-xs font-bold transition-all ${
                        toTarget === `@${f.username}`
                          ? 'bg-[#0F3124] text-white border-[#0F3124]'
                          : 'bg-[#F5F3EE] text-[#0F3124] border-transparent hover:bg-[#EAE6DD]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full text-white flex items-center justify-center text-[10px] font-extrabold"
                        style={{ backgroundColor: f.avatar_color }}
                      >
                        {f.full_name.slice(0, 1)}
                      </span>
                      {f.full_name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                Получатель (@ник, телефон или номер карты)
              </span>
              <input
                type="text"
                required
                value={toTarget}
                onChange={(e) => setToTarget(e.target.value)}
                placeholder="@alina, +7 999 111 22 33 или 4237..."
                className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm font-semibold"
              />
            </label>

            <div className="grid sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Сумма</span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1500"
                  className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-lg font-extrabold"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Валюта</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className="mt-1.5 w-full px-4 py-4 rounded-2xl bg-[#F5F3EE] text-sm font-extrabold outline-none"
                >
                  <option value="RUB">₽ RUB</option>
                  <option value="USD">$ USD</option>
                  <option value="FC">F$ FriendCoins</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                Категория и комментарий
              </span>
              <div className="flex flex-wrap gap-1.5">
                {STICKERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEmoji(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                      emoji === st ? 'bg-[#0F3124] text-white' : 'bg-[#F5F3EE] text-[#0F3124]/75 hover:bg-[#EAE6DD]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="За ужин, на кофе, с днём рождения..."
                className="w-full px-4 py-3 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#164734] transition-all disabled:opacity-50"
            >
              {busy ? 'Отправляем...' : 'Отправить перевод без комиссии'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-[30px] p-6 shadow-glass border border-[#0F3124]/8 space-y-4">
            <div className="text-sm font-extrabold">Доступно на счетах</div>
            <div className="space-y-2.5">
              <div className="p-4 rounded-2xl bg-[#F5F3EE] flex justify-between items-center">
                <span className="text-xs font-bold text-[#0F3124]/60">Рубли (₽)</span>
                <span className="text-lg font-extrabold">{formatMoney(user.balance_rub, 'RUB')}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F5F3EE] flex justify-between items-center">
                <span className="text-xs font-bold text-[#0F3124]/60">Доллары ($)</span>
                <span className="text-lg font-extrabold">{formatMoney(user.balance_usd, 'USD')}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#0F3124] text-white flex justify-between items-center">
                <span className="text-xs font-bold text-[#A8D08D]">FriendCoins (F$)</span>
                <span className="text-lg font-extrabold">{formatMoney(user.balance_fc, 'FC')}</span>
              </div>
            </div>
            <div className="text-xs font-semibold text-[#19694a] pt-1">
              Кешбэк в FriendCoins за переводы от 100 ₽
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: SBP TRANSFER ==================== */}
      {tab === 'sbp' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSbpTransfer}
            className="lg:col-span-7 bg-white rounded-[30px] p-6 sm:p-7 shadow-glass border border-[#0F3124]/8 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#F5F3EE] flex items-center justify-center">
                  <SbpLogo className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold">Перевод по СБП</h2>
                  <p className="text-xs text-[#0F3124]/60">Система Быстрых Платежей по номеру телефона</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#eef7f2] text-[#19694a] text-xs font-extrabold">
                Комиссия 0 ₽
              </span>
            </div>

            {friends.length > 0 && (
              <div>
                <div className="text-xs font-bold text-[#0F3124]/50 mb-2">Контакты друзей</div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {friends.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSbpPhone(f.phone);
                        setSbpName(f.full_name);
                        setSbpBank('Friends Bank');
                      }}
                      className="shrink-0 px-3 py-2 rounded-full bg-[#F5F3EE] hover:bg-[#EAE6DD] text-xs font-bold flex items-center gap-2"
                    >
                      <span>{f.full_name.split(' ')[0]}</span>
                      <span className="text-[10px] font-mono text-[#0F3124]/55">{f.phone}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                  Номер телефона получателя
                </span>
                <div className="mt-1.5 relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
                  <input
                    type="text"
                    required
                    value={sbpPhone}
                    onChange={(e) => setSbpPhone(e.target.value)}
                    placeholder="+7 999 123 45 67"
                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm font-bold"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                  Имя получателя (опционально)
                </span>
                <input
                  type="text"
                  value={sbpName}
                  onChange={(e) => setSbpName(e.target.value)}
                  placeholder="Иван К."
                  className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm font-semibold"
                />
              </label>
            </div>

            {/* Bank icon dock selector */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55 mb-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Банк получателя
                </span>
                <span className="text-[#19694a] font-extrabold">{sbpBank}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {SUPPORTED_BANKS.map((bank) => {
                  const selected = sbpBank === bank;
                  return (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSbpBank(bank)}
                      title={bank}
                      className={`p-1 rounded-[18px] border-2 transition-all ${
                        selected
                          ? 'border-[#19694a] scale-105 shadow-md'
                          : 'border-transparent opacity-75 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      <BankBrandIcon bank={bank} size={46} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Сумма (₽)</span>
                <input
                  type="number"
                  required
                  min="1"
                  value={sbpAmount}
                  onChange={(e) => setSbpAmount(e.target.value)}
                  placeholder="2500"
                  className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-lg font-extrabold"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Сообщение</span>
                <input
                  type="text"
                  value={sbpComment}
                  onChange={(e) => setSbpComment(e.target.value)}
                  placeholder="Перевод по СБП"
                  className="mt-1.5 w-full px-4 py-4 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#164734] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <SbpLogo className="w-4 h-4" />
              {busy ? 'Отправляем по СБП...' : `Перевести по СБП в ${sbpBank}`}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-[30px] p-6 shadow-glass border border-[#0F3124]/8 space-y-4">
            <div className="flex items-center gap-2.5">
              <SbpLogo className="w-6 h-6" />
              <div className="text-sm font-extrabold">О переводах по СБП</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#F5F3EE] flex justify-between items-center">
              <span className="text-xs font-bold text-[#0F3124]/60">Баланс рублёвого счёта</span>
              <span className="text-lg font-extrabold">{formatMoney(user.balance_rub, 'RUB')}</span>
            </div>
            <div className="space-y-1.5 text-xs text-[#0F3124]/65">
              <div>Мгновенно 24/7 по номеру телефона</div>
              <div>Комиссия 0 ₽ до 100 000 ₽</div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: FRIENDS PAY (OWN PAYMENT SYSTEM) ==================== */}
      {tab === 'friendspay' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-[28px] p-6 sm:p-7 shadow-glass border border-[#0F3124]/8 space-y-6">
            <div className="flex items-center gap-3">
              <FriendsPayLogo className="w-9 h-9 shrink-0" />
              <h2 className="text-xl font-extrabold">Friends Pay</h2>
            </div>

            <form onSubmit={handleCreateFpInvoice} className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                  Назначение платежа (товар или услуга)
                </span>
                <input
                  type="text"
                  required
                  value={fpTitle}
                  onChange={(e) => setFpTitle(e.target.value)}
                  placeholder="Например: Билет на вечеринку или заказ еды"
                  className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-sm font-semibold"
                />
              </label>

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Сумма</span>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    required
                    value={fpAmount}
                    onChange={(e) => setFpAmount(e.target.value)}
                    placeholder="2500"
                    className="mt-1.5 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] focus:bg-white border border-transparent focus:border-[#0F3124] outline-none text-lg font-extrabold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">Валюта</span>
                  <select
                    value={fpCurrency}
                    onChange={(e) => setFpCurrency(e.target.value as Currency)}
                    className="mt-1.5 w-full px-4 py-4 rounded-2xl bg-[#F5F3EE] text-sm font-extrabold outline-none"
                  >
                    <option value="RUB">₽ RUB</option>
                    <option value="USD">$ USD</option>
                    <option value="FC">FC</option>
                  </select>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#164734]"
              >
                Создать платёжную ссылку Friends Pay
              </button>
            </form>

            {/* Quick Pay by Invoice Code */}
            <div className="pt-5 border-t border-[#0F3124]/10 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55">
                Оплатить чужой счёт по коду
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={fpPayCode}
                  onChange={(e) => setFpPayCode(e.target.value.toUpperCase())}
                  placeholder="FP-XXXX123"
                  className="flex-1 px-4 py-3 rounded-2xl bg-[#F5F3EE] font-mono text-sm font-bold uppercase outline-none"
                />
                <Link
                  to={fpPayCode ? `/pay/${fpPayCode.trim()}` : '#'}
                  className="px-6 py-3 rounded-2xl bg-[#19694a] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  Открыть терминал <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-[28px] p-6 shadow-glass border border-[#0F3124]/8 space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#19694a]" />
              <h3 className="text-base font-extrabold">Мои выставленные счета</h3>
            </div>
            {fpInvoices.length === 0 ? (
              <div className="text-xs text-[#0F3124]/50 py-4">Вы ещё не выставляли счета Friends Pay.</div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {fpInvoices.map((inv) => (
                  <div key={inv.id} className="p-4 rounded-2xl bg-[#F5F3EE] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold">{inv.title}</div>
                        <div className="text-[11px] font-mono text-[#0F3124]/55">{inv.code}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-extrabold">{formatMoney(inv.amount, inv.currency)}</div>
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            inv.status === 'paid' ? 'text-[#19694a]' : 'text-amber-700'
                          }`}
                        >
                          {inv.status === 'paid' ? `Оплачен (@${inv.paid_by_username})` : 'Ожидает оплаты'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${getPublicOrigin()}/pay/${inv.code}`);
                          setCopiedFp(inv.code);
                          setTimeout(() => setCopiedFp(null), 1800);
                        }}
                        className="flex-1 py-2 rounded-xl bg-[#0F3124] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        {copiedFp === inv.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedFp === inv.code ? 'Ссылка скопирована' : 'Скопировать ссылку'}
                      </button>
                      <Link
                        to={`/pay/${inv.code}`}
                        className="px-3 py-2 rounded-xl bg-white text-xs font-bold text-[#0F3124]"
                      >
                        Открыть
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: QR CODE ==================== */}
      {tab === 'qr' && (
        <div className="grid md:grid-cols-2 gap-6 items-start">
          {/* Sleek Revolut / T-Bank style QR Pass */}
          <div className="bg-[#0B231A] text-white rounded-xl p-6 sm:p-7 border border-[#0F3124] flex flex-col items-center space-y-5">
            <div className="w-full flex items-center justify-between text-xs">
              <span className="font-bold text-white/60 uppercase tracking-widest text-[10px]">QR-визитка</span>
              <span className="font-mono font-bold text-[#A8D08D]">@{user.username}</span>
            </div>

            {qrDataUrl && (
              <div className="relative p-3.5 rounded-xl bg-white shadow-xl">
                <img src={qrDataUrl} alt="Personal QR Code" className="w-52 h-52 block" />
                <div className="absolute inset-0 m-auto w-10 h-10 rounded-lg bg-white p-1 shadow flex items-center justify-center">
                  <FriendsPayLogo className="w-8 h-8" />
                </div>
              </div>
            )}

            <div className="text-center space-y-0.5">
              <div className="text-base font-extrabold">{user.full_name}</div>
              <div className="font-mono text-xs text-white/60">{user.phone}</div>
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(`FRIENDSBANK:@${user.username}`);
                setCopiedQr(true);
                setTimeout(() => setCopiedQr(false), 1800);
              }}
              className="w-full py-3 rounded-lg bg-white text-[#0F3124] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#EFECE5]"
            >
              {copiedQr ? <Check className="w-4 h-4 text-[#19694a]" /> : <Copy className="w-4 h-4" />}
              {copiedQr ? 'Код скопирован' : 'Скопировать QR-строку'}
            </button>
          </div>

          <form
            onSubmit={handleQrPay}
            className="bg-white rounded-xl p-6 sm:p-7 border border-[#0F3124]/12 space-y-4"
          >
            <h2 className="text-lg font-extrabold">Оплатить по QR</h2>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                QR-код получателя
              </span>
              <input
                type="text"
                required
                value={qrPayCode}
                onChange={(e) => setQrPayCode(e.target.value)}
                placeholder="FRIENDSBANK:@alina"
                className="mt-1.5 w-full px-4 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 focus:border-[#19694a] font-mono text-sm outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">Сумма (₽)</span>
              <input
                type="number"
                required
                min="1"
                value={qrPayAmount}
                onChange={(e) => setQrPayAmount(e.target.value)}
                placeholder="500"
                className="mt-1.5 w-full px-4 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 focus:border-[#19694a] font-mono text-lg font-extrabold outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-lg bg-[#0F3124] text-white font-bold text-sm hover:bg-[#174634]"
            >
              Оплатить по QR
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 4: SPLIT BILL & REQUESTS ==================== */}
      {tab === 'split' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSplitSubmit}
            className="lg:col-span-7 bg-white rounded-[30px] p-6 sm:p-7 shadow-glass border border-[#0F3124]/8 space-y-5"
          >
            <h2 className="text-xl font-extrabold">Разделить счёт</h2>

            <div>
              <div className="text-xs font-bold text-[#0F3124]/55 mb-2">Кто участвует?</div>
              <div className="flex flex-wrap gap-2">
                {friends.map((f) => {
                  const active = selectedFriends.includes(f.username);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFriendSelect(f.username)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                        active ? 'bg-[#0F3124] text-white' : 'bg-[#F5F3EE] text-[#0F3124]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {f.full_name} (@{f.username})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block">
                <span className="text-xs font-bold text-[#0F3124]/55">Общая сумма чека</span>
                <input
                  type="number"
                  required
                  min="1"
                  value={splitTotal}
                  onChange={(e) => setSplitTotal(e.target.value)}
                  placeholder="4500"
                  className="mt-1 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] text-lg font-extrabold outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-[#0F3124]/55">Валюта</span>
                <select
                  value={splitCurrency}
                  onChange={(e) => setSplitCurrency(e.target.value as Currency)}
                  className="mt-1 w-full px-4 py-4 rounded-2xl bg-[#F5F3EE] text-sm font-bold outline-none"
                >
                  <option value="RUB">₽ RUB</option>
                  <option value="USD">$ USD</option>
                  <option value="FC">F$ FriendCoins</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includeSelf}
                onChange={(e) => setIncludeSelf(e.target.checked)}
                className="w-4 h-4 accent-[#0F3124]"
              />
              Включить меня в расчёт (делить на {divisor || 1} чел.)
            </label>

            <input
              type="text"
              value={splitComment}
              onChange={(e) => setSplitComment(e.target.value)}
              placeholder="За что делим? Например: Ужин в пятницу"
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F3EE] text-sm outline-none"
            />

            {perPerson > 0 && (
              <div className="p-4 rounded-2xl bg-[#eef7f2] flex items-center justify-between">
                <span className="text-xs font-bold text-[#19694a]">С каждого друга:</span>
                <span className="text-lg font-extrabold text-[#0F3124]">
                  {formatMoney(perPerson, splitCurrency)}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#164734]"
            >
              Отправить запросы друзьям
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-[30px] p-6 shadow-glass border border-[#0F3124]/8 space-y-3">
            <h3 className="text-base font-extrabold">История запросов</h3>
            {requests.length === 0 ? (
              <div className="text-xs text-[#0F3124]/50 py-4">Запросов пока нет</div>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {requests.map((r) => (
                  <div key={r.id} className="p-3.5 rounded-2xl bg-[#F5F3EE] flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold">
                        {r.from_user_id === user.id ? `К @${r.to_username}` : `От @${r.from_username}`}
                      </div>
                      <div className="text-[#0F3124]/60">{r.comment || 'Запрос денег'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold">{formatMoney(r.amount, r.currency)}</div>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          r.status === 'paid'
                            ? 'text-[#19694a]'
                            : r.status === 'declined'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {r.status === 'paid' ? 'Оплачено' : r.status === 'declined' ? 'Отклонено' : 'Ожидает'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: CURRENCY EXCHANGE ==================== */}
      {tab === 'exchange' && (
        <div className="max-w-2xl bg-white rounded-[30px] p-6 sm:p-8 shadow-glass border border-[#0F3124]/8 space-y-5">
          <div>
            <h2 className="text-xl font-extrabold">Мультивалютный обменник</h2>
            <p className="text-xs text-[#0F3124]/60 mt-1">
              Курсы Friends Bank: 1 $ = {settings.usd_rate} ₽, 1 FC = {settings.fc_rate} ₽
            </p>
          </div>

          <form onSubmit={handleExchange} className="space-y-4">
            <div className="grid sm:grid-cols-5 gap-3 items-end">
              <label className="sm:col-span-2 block">
                <span className="text-xs font-bold text-[#0F3124]/55">Отдаёте</span>
                <select
                  value={exFrom}
                  onChange={(e) => setExFrom(e.target.value as Currency)}
                  className="mt-1 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] font-extrabold text-sm outline-none"
                >
                  <option value="RUB">₽ Рубли ({user.balance_rub})</option>
                  <option value="USD">$ Доллары ({user.balance_usd})</option>
                  <option value="FC">F$ FriendCoins ({user.balance_fc})</option>
                </select>
              </label>

              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={() => {
                    const prev = exFrom;
                    setExFrom(exTo);
                    setExTo(prev);
                  }}
                  className="p-2.5 rounded-full bg-[#F5F3EE] hover:bg-[#EAE6DD]"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <label className="sm:col-span-2 block">
                <span className="text-xs font-bold text-[#0F3124]/55">Получаете</span>
                <select
                  value={exTo}
                  onChange={(e) => setExTo(e.target.value as Currency)}
                  className="mt-1 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] font-extrabold text-sm outline-none"
                >
                  <option value="RUB">₽ Рубли ({user.balance_rub})</option>
                  <option value="USD">$ Доллары ({user.balance_usd})</option>
                  <option value="FC">F$ FriendCoins ({user.balance_fc})</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-bold text-[#0F3124]/55">Сумма списания ({exFrom})</span>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={exAmount}
                onChange={(e) => setExAmount(e.target.value)}
                placeholder="1000"
                className="mt-1 w-full px-4 py-3.5 rounded-2xl bg-[#F5F3EE] text-lg font-extrabold outline-none"
              />
            </label>

            {exPreview > 0 && (
              <div className="p-4 rounded-2xl bg-[#eef7f2] flex items-center justify-between">
                <span className="text-xs font-bold text-[#19694a]">К зачислению мгновенно:</span>
                <span className="text-xl font-extrabold text-[#0F3124]">
                  {formatMoney(exPreview, exTo)}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || exFrom === exTo}
              className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#164734] disabled:opacity-50"
            >
              Обменять мгновенно
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
