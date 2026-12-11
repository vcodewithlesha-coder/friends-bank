import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { FriendsLogo } from './FriendsLogo';
import { getToken } from '../lib/api';

export const MobileWelcomeGate: React.FC = () => {
  const navigate = useNavigate();
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [refCode, setRefCode] = useState('');

  // Logged-in mobile users go straight into the bank app (zero landing page)
  if (getToken()) {
    return <Navigate to="/app" replace />;
  }

  const handleContinueWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = refCode.trim();
    if (!clean) return;
    // Allow pasting full invite URL or raw code
    const match = clean.match(/[?&]ref=([^&]+)/i);
    const code = match ? decodeURIComponent(match[1]) : clean;
    navigate(`/register?ref=${encodeURIComponent(code)}`);
  };

  return (
    <div className="min-h-screen bg-[#0B231A] text-white flex flex-col justify-between p-6 pt-safe pb-safe overflow-hidden relative">
      {/* Subtle emerald architectural glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-[#19694a]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-[#76A962]/15 blur-3xl" />

      {/* Top brand header */}
      <div className="relative z-10 flex items-center justify-between pt-3">
        <FriendsLogo variant="light" size="md" />
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#A8D08D]">
          Mobile App
        </span>
      </div>

      {/* Center hero */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 space-y-6 my-auto py-8"
      >
        <div className="space-y-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#A8D08D]">
            Закрытый клуб друзей
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-[1.08]">
            Ваш личный
            <br />
            Friends Bank
          </h1>
          <p className="text-sm text-white/65 leading-relaxed max-w-xs">
            Счета в рублях, долларах и FriendCoins, переводы по СБП, общие копилки и фирменные карты.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2">
          <div className="p-3 bg-white/5 border border-white/10">
            <div className="text-base font-mono font-extrabold text-[#A8D08D]">0 ₽</div>
            <div className="text-[10px] text-white/55 mt-0.5">СБП переводы</div>
          </div>
          <div className="p-3 bg-white/5 border border-white/10">
            <div className="text-base font-mono font-extrabold text-white">16.5%</div>
            <div className="text-[10px] text-white/55 mt-0.5">По вкладам</div>
          </div>
          <div className="p-3 bg-white/5 border border-white/10">
            <div className="text-base font-mono font-extrabold text-[#A8D08D]">F$</div>
            <div className="text-[10px] text-white/55 mt-0.5">Кешбэк клуб</div>
          </div>
        </div>
      </motion.div>

      {/* Bottom native actions */}
      <div className="relative z-10 space-y-3 pb-4">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="w-full py-4 px-5 bg-[#A8D08D] hover:bg-[#b8dc9f] text-[#0B231A] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
        >
          <span>Войти в банк</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {!showCodeBox ? (
          <button
            type="button"
            onClick={() => setShowCodeBox(true)}
            className="w-full py-3.5 px-5 bg-white/8 border border-white/15 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-[#A8D08D]" />
            <span>Регистрация по приглашению</span>
          </button>
        ) : (
          <form onSubmit={handleContinueWithCode} className="space-y-2 bg-white/5 border border-white/15 p-3">
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value)}
              placeholder="Вставьте код или ссылку-приглашение"
              className="w-full px-3.5 py-3 bg-[#081C15] border border-white/20 text-white text-sm font-mono outline-none focus:border-[#A8D08D]"
              autoFocus
            />
            <button
              type="submit"
              className="w-full py-3 bg-white text-[#0B231A] text-xs font-extrabold uppercase tracking-wider"
            >
              Продолжить регистрацию
            </button>
          </form>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-white/40 pt-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Защищённое соединение Friends Bank</span>
        </div>
      </div>
    </div>
  );
};
