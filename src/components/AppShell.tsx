import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home,
  CreditCard,
  ArrowLeftRight,
  PiggyBank,
  Clock,
  Shield,
  LogOut,
  Eye,
  EyeOff,
  Megaphone,
  ExternalLink,
} from 'lucide-react';
import { FriendsLogo } from './FriendsLogo';
import { BankSettings, User } from '../types';
import { clearToken } from '../lib/api';

interface AppShellProps {
  user: User;
  settings: BankSettings;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  pendingCount: number;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  settings,
  privacyMode,
  onTogglePrivacy,
  pendingCount,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    clearToken();
    sessionStorage.removeItem('fb_welcomed');
    navigate('/');
  };

  const navItems = [
    { to: '/app', label: 'Главная', icon: Home, end: true },
    { to: '/app/cards', label: 'Карты', icon: CreditCard },
    { to: '/app/transfers', label: 'Платежи', icon: ArrowLeftRight, badge: pendingCount },
    { to: '/app/finance', label: 'Накопления', icon: PiggyBank },
    { to: '/app/history', label: 'История', icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#0F3124] pb-24 md:pb-10">
      {/* Desktop & Mobile Top Bar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-[#0F3124]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/app" className="shrink-0">
              <FriendsLogo variant="dark" size="sm" />
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group relative py-1 inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${
                      isActive ? 'text-[#0F3124]' : 'text-[#0F3124]/60 hover:text-[#0F3124]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{item.label}</span>
                      {item.badge ? (
                        <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#19694a] text-white text-[10px] font-extrabold">
                          {item.badge}
                        </span>
                      ) : null}
                      <span
                        className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full origin-left transition-transform duration-300 ease-out ${
                          isActive
                            ? 'bg-[#19694a] scale-x-100'
                            : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              ))}
              {user.role === 'admin' && (
                <NavLink
                  to="/app/admin"
                  className={({ isActive }) =>
                    `group relative py-1 inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${
                      isActive ? 'text-[#19694a]' : 'text-[#19694a]/75 hover:text-[#19694a]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Shield className="w-3.5 h-3.5" />
                      <span>Админка</span>
                      <span
                        className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full origin-left transition-transform duration-300 ease-out ${
                          isActive
                            ? 'bg-[#19694a] scale-x-100'
                            : 'bg-[#76A962] scale-x-0 group-hover:scale-x-100'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              )}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePrivacy}
              title={privacyMode ? 'Показать балансы' : 'Скрыть балансы'}
              className="p-2.5 rounded-full bg-[#F5F3EE] hover:bg-[#EAE6DD] text-[#0F3124]/75 transition-colors"
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            <Link
              to="/"
              title="На визитку банка"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#F5F3EE] hover:bg-[#EAE6DD] text-xs font-bold text-[#0F3124]/70"
            >
              Сайт <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <div className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-[#F5F3EE]">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-extrabold uppercase shrink-0"
                style={{ backgroundColor: user.avatar_color || '#0F3124' }}
              >
                {user.full_name.slice(0, 1)}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold">{user.full_name.split(' ')[0]}</div>
                <div className="text-[10px] text-[#0F3124]/55 font-mono">@{user.username}</div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Выйти"
              className="p-2.5 rounded-full bg-[#F5F3EE] hover:bg-red-50 hover:text-red-600 text-[#0F3124]/65 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Frozen Account Warning */}
      {user.is_frozen ? (
        <div className="bg-red-600 text-white text-xs font-bold py-2.5 px-4 text-center">
          Ваш счёт временно заморожен администратором. Исходящие переводы и операции недоступны.
        </div>
      ) : null}

      {/* Main Content with smooth page entrance */}
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-6"
      >
        {children}
      </motion.main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-xl border-t border-[#0F3124]/10 px-2 py-2 flex items-center justify-around">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                isActive ? 'text-[#0F3124]' : 'text-[#0F3124]/45'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
            {item.badge ? (
              <span className="absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-[#76A962] text-white text-[9px] flex items-center justify-center">
                {item.badge}
              </span>
            ) : null}
          </NavLink>
        ))}
        {user.role === 'admin' && (
          <NavLink
            to="/app/admin"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold ${
                isActive ? 'text-[#19694a]' : 'text-[#0F3124]/45'
              }`
            }
          >
            <Shield className="w-5 h-5" />
            <span>Админ</span>
          </NavLink>
        )}
      </nav>
    </div>
  );
};
