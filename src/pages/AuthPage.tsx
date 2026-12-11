import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Phone,
  User as UserIcon,
  ShieldCheck,
  Cpu,
  Wifi,
  Layers,
  Compass,
  Link2,
} from 'lucide-react';
import { FriendsLogo } from '../components/FriendsLogo';
import { BankCard3D, CARD_EDITIONS_META, BACK_STYLES_META } from '../components/BankCard3D';
import { BackStyle, CardEdition } from '../types';
import { api, setToken } from '../lib/api';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onAuthSuccess: () => void;
}

const EDITIONS: Array<Exclude<CardEdition, 'custom'>> = [
  'friends',
  'duo',
  'crew',
  'freelance',
  'student',
  'travel',
];

const BACK_ICONS: Record<BackStyle, React.FC<{ className?: string }>> = {
  eink: Cpu,
  nfc: Wifi,
  transparent: Layers,
  engraving: Compass,
};

const REGISTER_STEPS = ['Личные данные', 'Лицевая сторона', 'Обратная сторона'];

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode, onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Step-by-step Login state
  const [loginStep, setLoginStep] = useState<0 | 1>(0);
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Invite-link-only Registration state
  const refCode = (searchParams.get('ref') || '').trim().toUpperCase();
  const [checkingInvite, setCheckingInvite] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<null | {
    valid: boolean;
    code: string;
    bonus_rub: number;
    bonus_usd: number;
    bonus_fc: number;
    note: string;
  }>(null);

  const [regStep, setRegStep] = useState(0);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [edition, setEdition] = useState<Exclude<CardEdition, 'custom'>>('friends');
  const [backStyle, setBackStyle] = useState<BackStyle>('eink');
  const [engravingText, setEngravingText] = useState('Там, где мои люди');
  const [einkMessage, setEinkMessage] = useState('GOOD PEOPLE BRIGHTER DAYS');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!refCode) {
      setInviteInfo(null);
      return;
    }
    setMode('register');
    setCheckingInvite(true);
    api(`/api/auth/invite/${encodeURIComponent(refCode)}`)
      .then((res) => setInviteInfo(res))
      .catch(() => setInviteInfo(null))
      .finally(() => setCheckingInvite(false));
  }, [refCode]);

  const handleLoginNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginId.trim()) {
      setError('Введите логин или номер телефона');
      return;
    }
    setLoginStep(1);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login: loginId, password: loginPass }),
      });
      setToken(res.token);
      onAuthSuccess();
      navigate('/app');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegNext = () => {
    setError('');
    if (regStep === 0) {
      if (!fullName.trim() || !username.trim() || !phone.trim() || password.length < 4) {
        setError('Заполните все поля (пароль минимум 4 символа)');
        return;
      }
    }
    setRegStep((s) => Math.min(2, s + 1));
  };

  const handleRegister = async () => {
    if (!inviteInfo?.valid) return;
    setError('');
    setLoading(true);
    try {
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username,
          full_name: fullName,
          phone,
          password,
          invite_code: inviteInfo.code,
          card_edition: edition,
          back_style: backStyle,
        }),
      });
      setToken(res.token);
      onAuthSuccess();
      navigate('/app');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white text-[#0F3124]">
      {/* ==================== LEFT HALF: CRISP ARCHITECTURAL AUTH PANEL ==================== */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 sm:px-12 lg:px-14 py-8 bg-white">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link to="/">
            <FriendsLogo variant="dark" size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3124]/60 hover:text-[#0F3124] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> На главную
          </Link>
        </div>

        {/* Center Form */}
        <div className="w-full max-w-md mx-auto py-10">
          {/* Clean Underline Mode Tabs (no pill switcher) */}
          <div className="flex items-center gap-7 border-b border-[#0F3124]/12 mb-8">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`group relative pb-2.5 text-sm font-bold transition-colors ${
                mode === 'login' ? 'text-[#0F3124]' : 'text-[#0F3124]/45 hover:text-[#0F3124]'
              }`}
            >
              <span>Вход в банк</span>
              <span
                className={`pointer-events-none absolute left-0 right-0 -bottom-[1px] h-[2px] origin-left transition-transform duration-300 ease-out ${
                  mode === 'login' ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`group relative pb-2.5 text-sm font-bold transition-colors ${
                mode === 'register' ? 'text-[#0F3124]' : 'text-[#0F3124]/45 hover:text-[#0F3124]'
              }`}
            >
              <span>Открыть счёт</span>
              <span
                className={`pointer-events-none absolute left-0 right-0 -bottom-[1px] h-[2px] origin-left transition-transform duration-300 ease-out ${
                  mode === 'register' ? 'bg-[#19694a] scale-x-100' : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold"
            >
              {error}
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {/* ==================== STEP-BY-STEP LOGIN ==================== */}
            {mode === 'login' ? (
              <motion.div
                key="login-wrap"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2">
                  <div className="h-[2px] flex-1 bg-[#19694a]" />
                  <div
                    className={`h-[2px] flex-1 transition-colors duration-300 ${
                      loginStep === 1 ? 'bg-[#19694a]' : 'bg-[#0F3124]/12'
                    }`}
                  />
                </div>

                <AnimatePresence mode="wait">
                  {loginStep === 0 ? (
                    <motion.form
                      key="lstep-0"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      onSubmit={handleLoginNext}
                      className="space-y-5"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest text-[#19694a]">
                          Шаг 1 из 2
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                          Вход в Friends Онлайн
                        </h1>
                        <p className="text-sm text-[#0F3124]/60 mt-1.5">
                          Введите логин или номер телефона от вашего счёта.
                        </p>
                      </div>

                      <label className="block">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                          Логин или телефон
                        </span>
                        <div className="mt-1.5 relative">
                          <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
                          <input
                            type="text"
                            autoFocus
                            required
                            value={loginId}
                            onChange={(e) => setLoginId(e.target.value)}
                            placeholder="admin или +7 999 000 00 01"
                            className="w-full pl-10 pr-4 py-3.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-medium transition-colors"
                          />
                        </div>
                      </label>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-lg bg-[#0F3124] text-white font-bold text-sm hover:bg-[#174634] transition-colors inline-flex items-center justify-center gap-2"
                      >
                        Продолжить <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-5 border-t border-[#0F3124]/10 flex items-center justify-between text-xs">
                        <span className="text-[#0F3124]/50 font-medium">Быстрый вход:</span>
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => {
                              setLoginId('admin');
                              setLoginPass('admin123');
                              setLoginStep(1);
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#0F3124] hover:text-[#19694a] underline underline-offset-4"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> Админ
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLoginId('alina');
                              setLoginPass('friend123');
                              setLoginStep(1);
                            }}
                            className="font-bold text-[#0F3124]/75 hover:text-[#19694a] underline underline-offset-4"
                          >
                            Алина
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="lstep-1"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      onSubmit={handleLoginSubmit}
                      className="space-y-5"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest text-[#19694a]">
                          Шаг 2 из 2
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                          Введите пароль
                        </h1>
                        <p className="text-sm text-[#0F3124]/60 mt-1.5">
                          Аккаунт: <span className="font-bold text-[#0F3124]">{loginId}</span>
                        </p>
                      </div>

                      <label className="block">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                          Пароль
                        </span>
                        <div className="mt-1.5 relative">
                          <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
                          <input
                            type="password"
                            autoFocus
                            required
                            value={loginPass}
                            onChange={(e) => setLoginPass(e.target.value)}
                            placeholder="Введите пароль"
                            className="w-full pl-10 pr-4 py-3.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-medium transition-colors"
                          />
                        </div>
                      </label>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginStep(0);
                            setError('');
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-lg border border-[#0F3124]/18 hover:bg-[#FAF9F6] text-sm font-bold text-[#0F3124]"
                        >
                          <ArrowLeft className="w-4 h-4" /> Назад
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 py-3.5 rounded-lg bg-[#0F3124] text-white font-bold text-sm hover:bg-[#174634] transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Выполняется вход...' : 'Войти в банк'}
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : !refCode || (!checkingInvite && !inviteInfo?.valid) ? (
              /* ==================== INVITE-LINK-ONLY GATE (BESPOKE PRIVATE PASS VISUAL) ==================== */
              <motion.div
                key="invite-gate"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="space-y-6 py-2"
              >
                {/* Bespoke Private Access Pass Visual (replaces generic boxed icon) */}
                <div className="relative overflow-hidden rounded-xl bg-[#0B231A] p-5 text-white border border-[#0F3124] shadow-card-soft">
                  {/* Subtle animated diagonal metallic sweep */}
                  <motion.div
                    animate={{ x: ['-120%', '220%'] }}
                    transition={{ duration: 3.6, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12"
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <FriendsLogo variant="light" size="sm" />
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#A8D08D]">
                      Private Access
                    </span>
                  </div>

                  {/* Clean URL invite format strip */}
                  <div className="relative z-10 mt-5 pt-4 border-t border-white/12 flex items-center justify-between gap-3">
                    <div className="font-mono text-xs text-white/65 truncate">
                      friendsbank.ru/register?ref=<span className="text-[#A8D08D] font-bold">••••••••</span>
                    </div>
                    <Lock className="w-3.5 h-3.5 text-[#A8D08D] shrink-0" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl font-extrabold tracking-tight">Регистрация только по ссылке</h1>
                  <p className="text-sm text-[#0F3124]/65 leading-relaxed">
                    {refCode
                      ? 'Эта ссылка-приглашение недействительна или её лимит уже исчерпан. Запросите новую ссылку у администратора.'
                      : 'Открыть счёт в Friends Bank можно только перейдя по персональной ссылке-приглашению от администратора.'}
                  </p>
                </div>
              </motion.div>
            ) : checkingInvite ? (
              <motion.div key="checking" className="py-10 text-sm font-bold text-[#0F3124]/55">
                Проверяем ссылку-приглашение...
              </motion.div>
            ) : (
              /* ==================== 3-STEP INVITE REGISTRATION WIZARD ==================== */
              <motion.div
                key="reg-wizard"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="p-3.5 rounded-lg bg-[#eef7f2] border border-[#19694a]/25 flex items-center gap-3 text-xs">
                  <Gift className="w-4 h-4 text-[#19694a] shrink-0" />
                  <div>
                    <div className="font-bold text-[#19694a] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Приглашение активно
                    </div>
                    <div className="text-[#0F3124]/75">
                      Бонус при открытии: +{inviteInfo?.bonus_rub} ₽, +${inviteInfo?.bonus_usd}, +{inviteInfo?.bonus_fc} FC
                    </div>
                  </div>
                </div>

                {/* Sharp architectural progress bar */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    {REGISTER_STEPS.map((label, idx) => (
                      <div
                        key={label}
                        className={`text-[11px] font-bold ${
                          idx <= regStep ? 'text-[#0F3124]' : 'text-[#0F3124]/35'
                        }`}
                      >
                        {idx + 1}. {label}
                      </div>
                    ))}
                  </div>
                  <div className="h-[2px] bg-[#0F3124]/12 overflow-hidden">
                    <motion.div
                      className="h-full bg-[#19694a]"
                      initial={false}
                      animate={{ width: `${((regStep + 1) / REGISTER_STEPS.length) * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {regStep === 0 && (
                    <motion.div
                      key="reg-0"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <h1 className="text-2xl font-extrabold tracking-tight">Личные данные</h1>
                      <div className="grid sm:grid-cols-2 gap-3.5">
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Имя и фамилия
                          </span>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Алексей Петров"
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-medium"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Никнейм
                          </span>
                          <input
                            type="text"
                            value={username}
                            onChange={(e) =>
                              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                            }
                            placeholder="alexey_p"
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-mono"
                          />
                        </label>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3.5">
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Телефон
                          </span>
                          <div className="mt-1.5 relative">
                            <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#0F3124]/40" />
                            <input
                              type="text"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+7 999 123 45 67"
                              className="w-full pl-9 pr-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-medium"
                            />
                          </div>
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Пароль
                          </span>
                          <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Минимум 4 символа"
                            className="mt-1.5 w-full px-3.5 py-3 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] focus:bg-white outline-none text-sm font-medium"
                          />
                        </label>
                      </div>
                    </motion.div>
                  )}

                  {regStep === 1 && (
                    <motion.div
                      key="reg-1"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <h1 className="text-2xl font-extrabold tracking-tight">Лицевая сторона карты</h1>
                      <div className="grid grid-cols-2 gap-2.5">
                        {EDITIONS.map((ed) => {
                          const active = edition === ed;
                          return (
                            <button
                              key={ed}
                              type="button"
                              onClick={() => setEdition(ed)}
                              className={`p-3.5 rounded-lg text-left border transition-colors flex items-center justify-between ${
                                active
                                  ? 'bg-[#0F3124] text-white border-[#0F3124]'
                                  : 'bg-[#FAF9F6] text-[#0F3124] border-[#0F3124]/12 hover:border-[#0F3124]/40'
                              }`}
                            >
                              <div>
                                <div className="text-xs font-extrabold tracking-wider">
                                  {CARD_EDITIONS_META[ed].name}
                                </div>
                                <div className={`text-[11px] mt-0.5 ${active ? 'text-white/75' : 'text-[#0F3124]/60'}`}>
                                  {CARD_EDITIONS_META[ed].subtitle}
                                </div>
                              </div>
                              {active && <Check className="w-4 h-4 text-[#A8D08D] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {regStep === 2 && (
                    <motion.div
                      key="reg-2"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <h1 className="text-2xl font-extrabold tracking-tight">Технология оборота</h1>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['eink', 'nfc', 'transparent', 'engraving'] as const).map((bs) => {
                          const Icon = BACK_ICONS[bs];
                          const active = backStyle === bs;
                          return (
                            <button
                              key={bs}
                              type="button"
                              onClick={() => setBackStyle(bs)}
                              className={`p-3.5 rounded-lg text-left border transition-colors flex items-start gap-2.5 ${
                                active
                                  ? 'bg-[#0F3124] text-white border-[#0F3124]'
                                  : 'bg-[#FAF9F6] text-[#0F3124] border-[#0F3124]/12 hover:border-[#0F3124]/40'
                              }`}
                            >
                              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-[#A8D08D]' : 'text-[#0F3124]'}`} />
                              <div>
                                <div className="text-xs font-bold">{BACK_STYLES_META[bs].name}</div>
                                <div className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-white/70' : 'text-[#0F3124]/60'}`}>
                                  {BACK_STYLES_META[bs].desc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {backStyle === 'engraving' && (
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Фраза для гравировки
                          </span>
                          <input
                            type="text"
                            value={engravingText}
                            onChange={(e) => setEngravingText(e.target.value)}
                            maxLength={40}
                            className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] outline-none text-sm font-medium"
                          />
                        </label>
                      )}

                      {backStyle === 'eink' && (
                        <label className="block">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/55">
                            Надпись на E-Ink экране
                          </span>
                          <input
                            type="text"
                            value={einkMessage}
                            onChange={(e) => setEinkMessage(e.target.value)}
                            maxLength={32}
                            className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0F3124]/18 focus:border-[#19694a] outline-none text-sm font-mono font-medium"
                          />
                        </label>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex items-center justify-between gap-3 pt-2">
                  {regStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setRegStep((s) => s - 1);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-[#0F3124]/18 hover:bg-[#FAF9F6] text-sm font-bold"
                    >
                      <ArrowLeft className="w-4 h-4" /> Назад
                    </button>
                  ) : (
                    <div />
                  )}

                  {regStep < 2 ? (
                    <button
                      type="button"
                      onClick={handleRegNext}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634]"
                    >
                      Далее <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRegister}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F3124] text-white text-sm font-bold hover:bg-[#174634] disabled:opacity-50"
                    >
                      {loading ? 'Открываем счёт...' : 'Открыть счёт и выпустить карту'}
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom subtle legal line */}
        <div className="text-[11px] text-[#0F3124]/40 font-medium">
          Friends Bank 2026
        </div>
      </div>

      {/* ==================== RIGHT HALF: FLOWING WAVE DIVIDER + ANIMATED GENERATED STAGE ==================== */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-[#081C15] items-center justify-center p-12 pl-24 overflow-hidden">
        {/* Smooth flowing vertical SVG wave transitioning seamlessly from the left white panel */}
        <svg
          viewBox="0 0 120 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute left-0 top-0 bottom-0 h-full w-24 xl:w-28 z-20"
          aria-hidden="true"
        >
          <path
            d="M0 0 L68 0 C112 180, 18 330, 74 510 C116 650, 32 780, 58 900 L0 900 Z"
            fill="#FFFFFF"
          />
          <path
            d="M68 0 C112 180, 18 330, 74 510 C116 650, 32 780, 58 900"
            fill="none"
            stroke="rgba(168, 208, 141, 0.35)"
            strokeWidth="2"
          />
        </svg>

        {/* Animated breathing generated silk-glass studio background */}
        <motion.img
          src="/images/auth-stage-bg.jpg"
          alt="Friends Bank Animated Studio"
          animate={{
            scale: [1.03, 1.11, 1.03],
            x: ['0%', '-2%', '0%'],
            y: ['0%', '-1.5%', '0%'],
          }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 w-full h-full object-cover opacity-85 will-change-transform"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#071912]/55 via-transparent to-[#040E0A]/75" />

        <div className="relative z-10 max-w-md w-full space-y-5">
          <BankCard3D
            card={{
              edition,
              back_style: backStyle,
              holder_name: fullName ? fullName.toUpperCase() : 'ALEXEY PETROV',
              card_number: '4237 8100 2345 6789',
              cvc: '123',
              engraving_text: engravingText,
              eink_message: einkMessage,
            }}
            flipped={mode === 'register' && regStep === 2}
            showSecrets={true}
          />
        </div>
      </div>
    </div>
  );
};
