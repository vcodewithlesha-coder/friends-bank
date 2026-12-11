import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Check,
  Snowflake,
  Plus,
  CheckCircle2,
  Search,
  Wrench,
  Sparkles,
} from 'lucide-react';
import { BankSettings, Currency, InviteCode, Transaction, User } from '../types';
import { TransactionIcon } from '../components/TransactionIcon';
import { api, formatMoney, getPublicOrigin } from '../lib/api';

interface AdminPageProps {
  onRefresh: () => void;
}

type AdminTab = 'users' | 'invites' | 'economy' | 'releases';

interface AppRelease {
  id: number;
  version: string;
  title: string;
  changes: string[];
  created_at: string;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onRefresh }) => {
  const [tab, setTab] = useState<AdminTab>('users');
  const [userSearch, setUserSearch] = useState('');

  const [totals, setTotals] = useState({
    total_users: 0,
    total_rub: 0,
    total_usd: 0,
    total_fc: 0,
    total_cards: 0,
    active_loans: 0,
  });
  const [users, setUsers] = useState<User[]>([]);
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<BankSettings>({
    usd_rate: 92.5,
    fc_rate: 15,
    deposit_apy: 16.5,
    loan_rate: 12,
    announcement: '',
    maintenance_mode: false,
    maintenance_message: 'Обновляем серверы Friends Bank. Все счета и карты в безопасности — скоро вернёмся.',
  });

  // Releases & Maintenance State
  const [releases, setReleases] = useState<AppRelease[]>([]);
  const [relVersion, setRelVersion] = useState('v1.2.0');
  const [relTitle, setRelTitle] = useState('');
  const [relChanges, setRelChanges] = useState('');

  // New Invite Form
  const [codeInput, setCodeInput] = useState('');
  const [maxUses, setMaxUses] = useState('5');
  const [bonusRub, setBonusRub] = useState('5000');
  const [bonusUsd, setBonusUsd] = useState('25');
  const [bonusFc, setBonusFc] = useState('100');
  const [inviteNote, setInviteNote] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Balance Adjust
  const [adjustTarget, setAdjustTarget] = useState<User | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('10000');
  const [adjustCurrency, setAdjustCurrency] = useState<Currency>('RUB');
  const [adjustReason, setAdjustReason] = useState('Операция Friends Bank');

  const [toast, setToast] = useState('');

  const loadAdmin = async () => {
    const [data, relData] = await Promise.all([
      api('/api/admin/overview'),
      api('/api/admin/releases').catch(() => ({ releases: [] })),
    ]);
    setTotals(data.totals);
    setUsers(data.users);
    setInvites(data.invites);
    setTransactions(data.transactions);
    setSettings(data.settings);
    setReleases(relData.releases || []);
  };

  const handlePublishRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/releases', {
        method: 'POST',
        body: JSON.stringify({
          version: relVersion,
          title: relTitle,
          changes: relChanges,
        }),
      });
      setRelTitle('');
      setRelChanges('');
      flash(`Обновление ${relVersion} отправлено всем пользователям`);
      loadAdmin();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleMaintenance = async (enabled: boolean) => {
    try {
      const updated = {
        ...settings,
        maintenance_mode: enabled,
      };
      setSettings(updated);
      await api('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          maintenance_mode: enabled,
          maintenance_message: updated.maintenance_message || '',
        }),
      });
      flash(enabled ? 'Режим техработ включён для всех пользователей' : 'Техработы отключены, банк снова открыт');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  useEffect(() => {
    loadAdmin().catch(() => {});
  }, []);

  const flash = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(''), 3500);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api('/api/admin/invites', {
        method: 'POST',
        body: JSON.stringify({
          code: codeInput,
          max_uses: Number(maxUses),
          bonus_rub: Number(bonusRub),
          bonus_usd: Number(bonusUsd),
          bonus_fc: Number(bonusFc),
          note: inviteNote,
        }),
      });
      setCodeInput('');
      setInviteNote('');
      flash(`Создан код ${res.invite.code}`);
      loadAdmin();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const copyInviteLink = (code: string) => {
    const url = `${getPublicOrigin()}/register?ref=${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const toggleInvite = async (inv: InviteCode) => {
    await api(`/api/admin/invites/${inv.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !inv.is_active }),
    });
    loadAdmin();
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    try {
      await api(`/api/admin/users/${adjustTarget.id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(adjustAmount),
          currency: adjustCurrency,
          reason: adjustReason,
        }),
      });
      flash(`Баланс @${adjustTarget.username} обновлён`);
      setAdjustTarget(null);
      loadAdmin();
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const toggleUserFreeze = async (u: User) => {
    try {
      await api(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_frozen: !u.is_frozen }),
      });
      flash(u.is_frozen ? `Счёт @${u.username} разморожен` : `Счёт @${u.username} заморожен`);
      loadAdmin();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    flash('Параметры экономики сохранены');
    onRefresh();
  };

  const visibleUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* ==================== HEADER + UNIFIED TELEMETRY STRIP ==================== */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#19694a]">
            Администрирование
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
            Центр управления банком
          </h1>
        </div>
        {toast && (
          <div className="px-3.5 py-2 rounded-lg bg-[#eef7f2] border border-[#19694a]/25 text-xs font-bold text-[#19694a] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
          </div>
        )}
      </div>

      {/* Unified Sharp 1px Telemetry Strip (replaces 4 bubbly boxes) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#0F3124]/12 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#0F3124]/12 overflow-hidden">
        <div className="p-4 sm:p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">Клиенты</div>
          <div className="text-2xl font-mono font-extrabold mt-1">{totals.total_users}</div>
          <div className="text-[11px] text-[#19694a] font-semibold mt-0.5">{totals.total_cards} карт активно</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">Ликвидность RUB</div>
          <div className="text-2xl font-mono font-extrabold mt-1">{formatMoney(totals.total_rub || 0, 'RUB')}</div>
          <div className="text-[11px] text-[#0F3124]/50 mt-0.5">Активных займов: {totals.active_loans}</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">Ликвидность USD</div>
          <div className="text-2xl font-mono font-extrabold mt-1">{formatMoney(totals.total_usd || 0, 'USD')}</div>
          <div className="text-[11px] font-mono text-[#0F3124]/50 mt-0.5">1 $ = {settings.usd_rate} ₽</div>
        </div>
        <div className="p-4 sm:p-5 bg-[#0F3124] text-white">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#A8D08D]">Эмиссия FriendCoins</div>
          <div className="text-2xl font-mono font-extrabold mt-1">{formatMoney(totals.total_fc || 0, 'FC')}</div>
          <div className="text-[11px] font-mono text-white/60 mt-0.5">1 FC = {settings.fc_rate} ₽</div>
        </div>
      </div>

      {/* ==================== UNDERLINE ADMIN TABS ==================== */}
      <div className="flex items-center gap-7 border-b border-[#0F3124]/12 overflow-x-auto no-scrollbar">
        {(
          [
            ['users', `Клиенты (${users.length})`],
            ['invites', `Реферальные ссылки (${invites.length})`],
            ['economy', 'Экономика и журнал'],
            ['releases', 'Обновления и статус'],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`group relative py-2.5 text-sm font-bold transition-colors ${
                active ? 'text-[#0F3124]' : 'text-[#0F3124]/50 hover:text-[#0F3124]'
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

      {/* ==================== TAB CONTENT ==================== */}
      <AnimatePresence mode="wait">
        {tab === 'users' && (
          <motion.div
            key="admin-users"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-[#0F3124]/12 rounded-xl p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Поиск клиента по имени, @нику или телефону..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 focus:border-[#19694a] text-xs font-medium outline-none"
                />
              </div>
            </div>

            {adjustTarget && (
              <form
                onSubmit={handleAdjustBalance}
                className="p-4 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F3124]">
                    Корректировка счёта: {adjustTarget.full_name} (@{adjustTarget.username})
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdjustTarget(null)}
                    className="text-xs font-bold text-[#0F3124]/55 hover:text-[#0F3124]"
                  >
                    Закрыть
                  </button>
                </div>
                <div className="grid sm:grid-cols-12 gap-2.5">
                  <input
                    type="number"
                    step="any"
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    placeholder="+10000 или -1000"
                    className="sm:col-span-3 px-3 py-2 rounded-lg bg-white border border-[#0F3124]/15 text-sm font-mono font-bold outline-none"
                  />
                  <select
                    value={adjustCurrency}
                    onChange={(e) => setAdjustCurrency(e.target.value as Currency)}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#0F3124]/15 text-xs font-bold outline-none"
                  >
                    <option value="RUB">RUB</option>
                    <option value="USD">USD</option>
                    <option value="FC">FC</option>
                  </select>
                  <input
                    type="text"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="Основание операции"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-white border border-[#0F3124]/15 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 rounded-lg bg-[#0F3124] text-white text-xs font-bold hover:bg-[#174634]"
                  >
                    Применить
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#0F3124]/12 text-[10px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                    <th className="py-2.5 pr-4">Клиент</th>
                    <th className="py-2.5 px-3">RUB</th>
                    <th className="py-2.5 px-3">USD</th>
                    <th className="py-2.5 px-3">FC</th>
                    <th className="py-2.5 px-3">Код</th>
                    <th className="py-2.5 pl-3 text-right">Управление</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F3124]/8">
                  {visibleUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 pr-4">
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span>{u.full_name}</span>
                          {u.role === 'admin' && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0F3124] text-white">
                              Admin
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-[#0F3124]/50">
                          @{u.username} / {u.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-extrabold">{formatMoney(u.balance_rub, 'RUB')}</td>
                      <td className="py-3 px-3 font-mono font-bold">{formatMoney(u.balance_usd, 'USD')}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#19694a]">{formatMoney(u.balance_fc, 'FC')}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#0F3124]/55">
                        {u.invited_by_code || '—'}
                      </td>
                      <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setAdjustTarget(u)}
                          className="px-3 py-1.5 rounded-lg bg-[#0F3124] text-white font-bold hover:bg-[#174634]"
                        >
                          ± Баланс
                        </button>
                        <button
                          onClick={() => toggleUserFreeze(u)}
                          className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${
                            u.is_frozen
                              ? 'bg-sky-50 border-sky-200 text-sky-900'
                              : 'bg-white border-[#0F3124]/15 text-[#0F3124]/75 hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <Snowflake className="w-3.5 h-3.5" />
                          {u.is_frozen ? 'Размор.' : 'Замор.'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {tab === 'invites' && (
          <motion.div
            key="admin-invites"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-[#0F3124]/12 rounded-xl p-5 sm:p-6 space-y-6"
          >
            <form onSubmit={handleCreateInvite} className="grid sm:grid-cols-12 gap-2.5 pb-5 border-b border-[#0F3124]/10">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Код (пусто = авто)"
                className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs font-mono font-bold uppercase outline-none"
              />
              <input
                type="number"
                min="1"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                title="Лимит использований"
                placeholder="Лимит"
                className="sm:col-span-1 px-2.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs font-mono font-bold outline-none"
              />
              <input
                type="number"
                min="0"
                value={bonusRub}
                onChange={(e) => setBonusRub(e.target.value)}
                title="Бонус RUB"
                placeholder="Бонус ₽"
                className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs font-mono font-bold outline-none"
              />
              <input
                type="number"
                min="0"
                value={bonusUsd}
                onChange={(e) => setBonusUsd(e.target.value)}
                title="Бонус USD"
                placeholder="Бонус $"
                className="sm:col-span-1 px-2.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs font-mono font-bold outline-none"
              />
              <input
                type="number"
                min="0"
                value={bonusFc}
                onChange={(e) => setBonusFc(e.target.value)}
                title="Бонус FC"
                placeholder="Бонус FC"
                className="sm:col-span-1 px-2.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs font-mono font-bold outline-none"
              />
              <input
                type="text"
                value={inviteNote}
                onChange={(e) => setInviteNote(e.target.value)}
                placeholder="Заметка (для кого)"
                className="sm:col-span-3 px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 text-xs outline-none"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2.5 px-3 rounded-lg bg-[#0F3124] text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-[#174634]"
              >
                <Plus className="w-3.5 h-3.5" /> Выпустить
              </button>
            </form>

            <div className="divide-y divide-[#0F3124]/8">
              {invites.map((inv) => (
                <div key={inv.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-extrabold text-sm">{inv.code}</span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          inv.is_active && inv.uses_count < inv.max_uses
                            ? 'bg-[#eef7f2] text-[#19694a]'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {inv.uses_count} / {inv.max_uses}
                      </span>
                    </div>
                    <div className="text-xs text-[#0F3124]/55 mt-0.5">
                      Бонус: +{inv.bonus_rub} ₽, +${inv.bonus_usd}, +{inv.bonus_fc} FC
                      {inv.note ? ` (${inv.note})` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyInviteLink(inv.code)}
                      className="px-3.5 py-2 rounded-lg bg-[#0F3124] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#174634]"
                    >
                      {copiedCode === inv.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode === inv.code ? 'Скопировано' : 'Копировать ссылку'}
                    </button>
                    <button
                      onClick={() => toggleInvite(inv)}
                      className="px-3 py-2 rounded-lg border border-[#0F3124]/15 text-xs font-bold text-[#0F3124]/70 hover:bg-[#FAF9F6]"
                    >
                      {inv.is_active ? 'Отключить' : 'Включить'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {tab === 'economy' && (
          <motion.div
            key="admin-economy"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid lg:grid-cols-12 border border-[#0F3124]/12 rounded-xl bg-white overflow-hidden"
          >
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-5 p-6 lg:border-r border-b lg:border-b-0 border-[#0F3124]/12 space-y-5"
            >
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#19694a]">
                  Настройки ядра
                </div>
                <h2 className="text-lg font-extrabold mt-0.5">Курсы и ставки банка</h2>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-[11px] font-bold text-[#0F3124]/55">1 USD (₽)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.usd_rate}
                    onChange={(e) => setSettings({ ...settings, usd_rate: Number(e.target.value) })}
                    className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 font-mono text-sm font-extrabold outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#0F3124]/55">1 FC (₽)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.fc_rate}
                    onChange={(e) => setSettings({ ...settings, fc_rate: Number(e.target.value) })}
                    className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 font-mono text-sm font-extrabold outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#0F3124]/55">Вклады (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.deposit_apy}
                    onChange={(e) => setSettings({ ...settings, deposit_apy: Number(e.target.value) })}
                    className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 font-mono text-sm font-extrabold outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#0F3124]/55">Займы (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.loan_rate}
                    onChange={(e) => setSettings({ ...settings, loan_rate: Number(e.target.value) })}
                    className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/14 font-mono text-sm font-extrabold outline-none"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
              >
                Сохранить параметры
              </button>
            </form>

            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold">Журнал операций ({transactions.length})</h2>
              </div>
              <div className="max-h-96 overflow-y-auto divide-y divide-[#0F3124]/8 text-xs">
                {transactions.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TransactionIcon type={t.type} isIncoming={Boolean(t.to_user_id && !t.from_user_id)} />
                      <div className="min-w-0">
                        <div className="font-bold truncate">{t.title}</div>
                        <div className="text-[#0F3124]/55 truncate">
                          {t.from_username ? `@${t.from_username}` : 'BANK'} →{' '}
                          {t.to_username ? `@${t.to_username}` : 'BANK'} {t.comment ? `(${t.comment})` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-extrabold shrink-0">{formatMoney(t.amount, t.currency)}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== TAB 4: RELEASES & MAINTENANCE MODE ==================== */}
        {tab === 'releases' && (
          <motion.div
            key="admin-releases"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="grid lg:grid-cols-12 gap-6"
          >
            {/* Left: Maintenance Switch + Publish Release Form */}
            <div className="lg:col-span-6 space-y-6">
              {/* Maintenance Mode Control */}
              <div className="bg-white border border-[#0F3124]/12 p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 flex items-center justify-center ${
                        settings.maintenance_mode
                          ? 'bg-[#0B231A] text-[#A8D08D]'
                          : 'bg-[#FAF9F6] text-[#0F3124]'
                      }`}
                    >
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold">Режим технических работ</h2>
                      <div className="text-xs text-[#0F3124]/55">
                        {settings.maintenance_mode
                          ? 'Активен — друзья видят экран техработ на ПК и телефоне'
                          : 'Выключен — банк работает в обычном режиме'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(settings.maintenance_mode)}
                    onClick={() => handleToggleMaintenance(!settings.maintenance_mode)}
                    className={`w-12 h-6 shrink-0 transition-colors relative ${
                      settings.maintenance_mode ? 'bg-[#19694a]' : 'bg-[#0F3124]/20'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 bg-white transition-all ${
                        settings.maintenance_mode ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/50">
                    Текст сообщения на экране техработ
                  </span>
                  <textarea
                    rows={2}
                    value={settings.maintenance_message || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, maintenance_message: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-medium outline-none focus:border-[#19694a]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleToggleMaintenance(Boolean(settings.maintenance_mode))}
                  className="px-4 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/15 hover:border-[#19694a] text-xs font-bold text-[#0F3124]"
                >
                  Сохранить текст сообщения
                </button>
              </div>

              {/* Publish New Update (Changelog Broadcast) */}
              <form
                onSubmit={handlePublishRelease}
                className="bg-white border border-[#0F3124]/12 p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#19694a]" />
                  <h2 className="text-base font-extrabold">Выкатить обновление всем</h2>
                </div>
                <div className="text-xs text-[#0F3124]/55">
                  У всех друзей на сайте и в Android APK автоматически появится окно «Что нового» с кнопкой обновления.
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-bold text-[#0F3124]/55">Версия</span>
                    <input
                      type="text"
                      required
                      value={relVersion}
                      onChange={(e) => setRelVersion(e.target.value)}
                      placeholder="v1.2.0"
                      className="mt-1 w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/14 font-mono text-sm font-extrabold outline-none focus:border-[#19694a]"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-bold text-[#0F3124]/55">Заголовок обновления</span>
                    <input
                      type="text"
                      required
                      value={relTitle}
                      onChange={(e) => setRelTitle(e.target.value)}
                      placeholder="Новые карты и ускорение переводов"
                      className="mt-1 w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-semibold outline-none focus:border-[#19694a]"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[11px] font-bold text-[#0F3124]/55">
                    Список изменений (каждый пункт с новой строки)
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={relChanges}
                    onChange={(e) => setRelChanges(e.target.value)}
                    placeholder={'Добавлены новые категории кэшбэка\nУскорены переводы по СБП\nОбновлён дизайн чеков'}
                    className="mt-1 w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#0F3124]/14 text-sm font-medium outline-none focus:border-[#19694a]"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#0F3124] hover:bg-[#174634] text-white text-sm font-bold transition-colors"
                >
                  Опубликовать обновление
                </button>
              </form>
            </div>

            {/* Right: Release History */}
            <div className="lg:col-span-6 bg-white border border-[#0F3124]/12 p-6 space-y-4">
              <h2 className="text-base font-extrabold">История релизов ({releases.length})</h2>
              <div className="divide-y divide-[#0F3124]/10">
                {releases.map((rel) => (
                  <div key={rel.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 bg-[#0B231A] text-[#A8D08D] text-[11px] font-mono font-bold">
                        {rel.version}
                      </span>
                      <span className="text-[11px] font-mono text-[#0F3124]/45">
                        {new Date(rel.created_at + 'Z').toLocaleString('ru-RU')}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-[#0F3124]">{rel.title}</div>
                    <ul className="space-y-1 text-xs text-[#0F3124]/70">
                      {rel.changes.map((c, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#19694a] mt-0.5 shrink-0" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
