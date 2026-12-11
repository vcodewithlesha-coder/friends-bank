import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FriendsLogo } from './FriendsLogo';

interface BankWelcomeLoaderProps {
  firstName: string;
  onFinish: () => void;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Доброе утро';
  if (h >= 12 && h < 18) return 'Добрый день';
  if (h >= 18 && h < 23) return 'Добрый вечер';
  return 'Доброй ночи';
}

export const BankWelcomeLoader: React.FC<BankWelcomeLoaderProps> = ({ firstName, onFinish }) => {
  const [visible, setVisible] = useState(true);
  const [stageText, setStageText] = useState('Защищённое соединение');

  useEffect(() => {
    const t1 = setTimeout(() => setStageText('Загружаем счета и карты'), 650);
    const t2 = setTimeout(() => setVisible(false), 1650);
    const t3 = setTimeout(() => onFinish(), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] bg-[#0B231A] text-white flex flex-col items-center justify-center overflow-hidden"
        >
          {/* Subtle animated emerald wave rings */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: [0.8, 1.45, 1.8], opacity: [0.28, 0.12, 0] }}
            transition={{ duration: 1.8, ease: 'easeOut' }}
            className="pointer-events-none absolute w-72 h-72 rounded-full border border-[#A8D08D]/40"
          />
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.7, 1.25, 1.55], opacity: [0.35, 0.15, 0] }}
            transition={{ duration: 1.8, delay: 0.25, ease: 'easeOut' }}
            className="pointer-events-none absolute w-56 h-56 rounded-full border border-[#76A962]/50"
          />

          {/* Center Animated Logo + Sber-style Greeting */}
          <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-6">
            <motion.div
              initial={{ scale: 0.82, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <FriendsLogo variant="light" size="lg" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-1.5"
            >
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {getGreeting()}, {firstName}
              </div>
              <div className="text-xs sm:text-sm text-[#A8D08D]/85 font-medium">
                Добро пожаловать в Friends Bank
              </div>
            </motion.div>

            {/* Sleek minimal emerald progress bar */}
            <div className="w-52 space-y-2 pt-2">
              <div className="h-[2px] w-full bg-white/15 overflow-hidden rounded-full">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-[#A8D08D] origin-left"
                />
              </div>
              <motion.div
                key={stageText}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[11px] font-mono text-white/50 tracking-wide"
              >
                {stageText}
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
