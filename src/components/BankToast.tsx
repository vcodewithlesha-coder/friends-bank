import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle } from 'lucide-react';
import { FriendsPayLogo } from './BankIcons';

export interface BankToastData {
  type: 'ok' | 'err';
  title?: string;
  text: string;
}

interface BankToastProps {
  toast: BankToastData | null;
  onClose: () => void;
}

export const BankToast: React.FC<BankToastProps> = ({ toast, onClose }) => {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -28, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-md"
        >
          <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#0F3124]/12 shadow-[0_24px_60px_-15px_rgba(15,49,36,0.28)] p-4 flex items-center gap-3.5">
            {toast.type === 'ok' ? (
              <FriendsPayLogo className="w-10 h-10 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold tracking-tight text-[#0F3124]">
                  {toast.title || (toast.type === 'ok' ? 'Friends Bank' : 'Ошибка операции')}
                </span>
                <span className="text-[10px] font-medium text-[#0F3124]/40">сейчас</span>
              </div>
              <div className="text-sm font-semibold text-[#0F3124]/80 mt-0.5 leading-snug">
                {toast.text}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#0F3124]/40 hover:text-[#0F3124] hover:bg-[#FAF9F6] shrink-0"
              aria-label="Закрыть уведомление"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Bottom auto-dismiss progress hairline */}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 3.4, ease: 'linear' }}
              className={`absolute bottom-0 left-0 right-0 h-[2.5px] origin-left ${
                toast.type === 'ok' ? 'bg-[#19694a]' : 'bg-red-500'
              }`}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
