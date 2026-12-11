import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, WifiOff, Wrench, Check, X, ArrowUpRight } from 'lucide-react';
import { FriendsLogo } from './FriendsLogo';

interface ReleaseInfo {
  id: number;
  version: string;
  title: string;
  changes: string[];
  created_at: string;
}

interface MaintenanceInfo {
  enabled: boolean;
  message: string;
}

interface UpdateNotifierProps {
  isAdmin?: boolean;
}

const SEEN_RELEASE_KEY = 'fb_seen_release_id';

export const UpdateNotifier: React.FC<UpdateNotifierProps> = ({ isAdmin = false }) => {
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [maintenance, setMaintenance] = useState<MaintenanceInfo>({ enabled: false, message: '' });
  const [serverOffline, setServerOffline] = useState(false);
  const [checking, setChecking] = useState(false);

  const checkStatus = useCallback(async (manual = false) => {
    if (manual) setChecking(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch('/api/release/latest', {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        if (res.status >= 500) {
          setServerOffline(true);
        }
        return;
      }

      const data = await res.json();
      setServerOffline(false);

      if (data.maintenance) {
        setMaintenance({
          enabled: Boolean(data.maintenance.enabled),
          message:
            data.maintenance.message ||
            'Обновляем серверы Friends Bank. Все счета и карты в безопасности — скоро вернёмся.',
        });
      }

      if (data.release && data.release.id) {
        setRelease(data.release);
        const seenId = Number(localStorage.getItem(SEEN_RELEASE_KEY) || '0');
        if (data.release.id > seenId) {
          setShowUpdateModal(true);
        }
      }
    } catch {
      setServerOffline(true);
    } finally {
      if (manual) {
        setTimeout(() => setChecking(false), 350);
      }
    }
  }, []);

  useEffect(() => {
    checkStatus(false);

    const interval = setInterval(() => checkStatus(false), 25000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkStatus(false);
    };
    const onOffline = () => setServerOffline(true);
    const onOnline = () => checkStatus(true);

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [checkStatus]);

  const handleApplyUpdate = () => {
    if (release) {
      localStorage.setItem(SEEN_RELEASE_KEY, String(release.id));
    }
    setShowUpdateModal(false);
    window.location.reload();
  };

  const handleDismissUpdate = () => {
    if (release) {
      localStorage.setItem(SEEN_RELEASE_KEY, String(release.id));
    }
    setShowUpdateModal(false);
  };

  // 1. FULL-SCREEN OFFLINE OR MAINTENANCE SCREEN (PC & MOBILE)
  const isLoginRoute = typeof window !== 'undefined' && window.location.pathname === '/login';
  const blockForMaintenance = maintenance.enabled && !isAdmin && !isLoginRoute;
  if (serverOffline || blockForMaintenance) {
    const isOfflineMode = serverOffline;
    return (
      <div className="fixed inset-0 z-[10000] bg-[#0B231A] text-white flex flex-col justify-between p-6 sm:p-10 overflow-y-auto pt-safe pb-safe">
        {/* Top institutional brand bar */}
        <div className="max-w-3xl w-full mx-auto flex items-center justify-between border-b border-white/15 pb-4">
          <FriendsLogo variant="light" size="sm" />
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#A8D08D]">
            <span className="w-2 h-2 bg-[#A8D08D] animate-pulse" />
            <span>{isOfflineMode ? 'Нет связи с сервером' : 'Технические работы'}</span>
          </div>
        </div>

        {/* Center architectural card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-xl w-full mx-auto my-8 bg-[#0F3124] border border-white/15 p-7 sm:p-10 space-y-6"
        >
          <div className="w-14 h-14 bg-[#A8D08D]/15 border border-[#A8D08D]/35 flex items-center justify-center text-[#A8D08D]">
            {isOfflineMode ? <WifiOff className="w-7 h-7" /> : <Wrench className="w-7 h-7" />}
          </div>

          <div className="space-y-3">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#A8D08D]">
              {isOfflineMode ? 'Статус подключения' : 'Плановое обслуживание'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {isOfflineMode
                ? 'Сервер Friends Bank временно недоступен'
                : 'Проводим технические работы'}
            </h1>
            <p className="text-sm text-white/75 leading-relaxed">
              {isOfflineMode
                ? 'Не удалось связаться с сервером. Проверьте интернет на устройстве или подождите минуту — приложение подключится автоматически.'
                : maintenance.message}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/12 text-xs">
            <div className="p-3.5 bg-[#0B231A]/70 border border-white/10">
              <div className="text-white/45 uppercase tracking-wider text-[10px] font-mono">
                Сохранность средств
              </div>
              <div className="font-bold text-white mt-1">Все счета и карты в безопасности</div>
            </div>
            <div className="p-3.5 bg-[#0B231A]/70 border border-white/10">
              <div className="text-white/45 uppercase tracking-wider text-[10px] font-mono">
                Автоподключение
              </div>
              <div className="font-bold text-[#A8D08D] mt-1">Проверка каждые 25 сек</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => checkStatus(true)}
            disabled={checking}
            className="w-full py-3.5 px-6 bg-[#A8D08D] hover:bg-[#b8dc9f] text-[#0B231A] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Проверяем соединение...' : 'Проверить сейчас'}</span>
          </button>
        </motion.div>

        {/* Bottom footer */}
        <div className="max-w-3xl w-full mx-auto flex items-center justify-between text-[11px] font-mono text-white/45 border-t border-white/10 pt-4">
          <span>FRIENDS BANK SYSTEM GUARD</span>
          <span>{release ? release.version : 'ONLINE MONITOR'}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Admin slim notice when maintenance is ON so admin is never locked out */}
      {maintenance.enabled && isAdmin && (
        <div className="fixed bottom-16 md:bottom-4 right-4 z-[9990] bg-[#0B231A] text-white border border-[#A8D08D]/50 px-4 py-2.5 text-xs font-bold flex items-center gap-2.5 shadow-xl">
          <Wrench className="w-3.5 h-3.5 text-[#A8D08D]" />
          <span>Техработы включены (видны всем, кроме админа)</span>
        </div>
      )}

      {/* 2. LIVE AUTO-UPDATE CHANGELOG MODAL ("ЧТО НОВОГО") */}
      <AnimatePresence>
        {showUpdateModal && release && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9995] bg-[#081C15]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="w-full sm:max-w-lg bg-white border border-[#0F3124]/20 shadow-2xl overflow-hidden pb-safe"
            >
              {/* Dark Emerald Release Header */}
              <div className="bg-[#0B231A] text-white p-6 flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#A8D08D] text-[#0B231A] text-[10px] font-mono font-extrabold uppercase tracking-wider">
                      Обновление {release.version}
                    </span>
                    <span className="text-[11px] font-mono text-white/55">
                      {new Date(release.created_at + 'Z').toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold tracking-tight leading-snug">
                    {release.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleDismissUpdate}
                  className="p-1.5 text-white/55 hover:text-white transition-colors"
                  aria-label="Закрыть"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Release Notes List */}
              <div className="p-6 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3124]/45">
                  Что нового и что улучшено
                </div>
                <ul className="space-y-2.5">
                  {release.changes.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-[#0F3124] leading-snug"
                    >
                      <span className="w-5 h-5 mt-0.5 bg-[#E9F3EE] text-[#19694a] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleApplyUpdate}
                    className="flex-1 py-3.5 px-5 bg-[#0F3124] hover:bg-[#174634] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" /> Обновить сейчас
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissUpdate}
                    className="py-3.5 px-5 bg-[#FAF9F6] border border-[#0F3124]/15 hover:border-[#0F3124]/35 text-[#0F3124] text-sm font-bold transition-colors"
                  >
                    Позже
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
