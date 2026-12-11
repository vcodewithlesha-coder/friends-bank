import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { CardsStudioPage } from './pages/CardsStudioPage';
import { TransfersPage } from './pages/TransfersPage';
import { FinancePage } from './pages/FinancePage';
import { HistoryPage } from './pages/HistoryPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { AdminPage } from './pages/AdminPage';
import { FriendsPayCheckoutPage } from './pages/FriendsPayCheckoutPage';
import { ClickSpark } from './components/ClickSpark';
import { BankWelcomeLoader } from './components/BankWelcomeLoader';
import { UpdateNotifier } from './components/UpdateNotifier';
import { MobileWelcomeGate } from './components/MobileWelcomeGate';
import { BankCard, BankSettings, MoneyRequest, Transaction, User } from './types';
import { api, clearToken, getToken } from './lib/api';

const DEFAULT_SETTINGS: BankSettings = {
  usd_rate: 92.5,
  fc_rate: 15,
  deposit_apy: 16.5,
  loan_rate: 12,
  announcement: '',
};

const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 18, scale: 0.992 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -14, scale: 0.992 }}
    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    className="min-h-screen"
  >
    {children}
  </motion.div>
);

const BankAppContainer: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [cards, setCards] = useState<BankCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [requests, setRequests] = useState<MoneyRequest[]>([]);
  const [settings, setSettings] = useState<BankSettings>(DEFAULT_SETTINGS);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => !sessionStorage.getItem('fb_welcomed'));

  const loadData = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api('/api/me');
      setUser(data.user);
      setCards(data.cards);
      setTransactions(data.transactions);
      setRequests(data.requests);
      setSettings(data.settings);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#0F3124] border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm font-bold text-[#0F3124]/70">Загружаем ваш Friends Bank...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const pendingIncoming = requests.filter((r) => r.to_user_id === user.id && r.status === 'pending').length;

  return (
    <>
      <UpdateNotifier isAdmin={user.role === 'admin'} />
      {showWelcome && (
        <BankWelcomeLoader
          firstName={user.full_name.split(' ')[0]}
          onFinish={() => {
            sessionStorage.setItem('fb_welcomed', '1');
            setShowWelcome(false);
          }}
        />
      )}
      <AppShell
        user={user}
        settings={settings}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode((v) => !v)}
        pendingCount={pendingIncoming}
      >
      <Routes>
        <Route
          index
          element={
            <DashboardPage
              user={user}
              cards={cards}
              transactions={transactions}
              requests={requests}
              settings={settings}
              privacyMode={privacyMode}
              onRefresh={loadData}
            />
          }
        />
        <Route
          path="cards"
          element={<CardsStudioPage user={user} cards={cards} transactions={transactions} onRefresh={loadData} />}
        />
        <Route
          path="transfers"
          element={<TransfersPage user={user} requests={requests} settings={settings} onRefresh={loadData} />}
        />
        <Route path="finance" element={<FinancePage user={user} cards={cards} onRefresh={loadData} />} />
        <Route
          path="history"
          element={<HistoryPage user={user} transactions={transactions} privacyMode={privacyMode} />}
        />
        <Route
          path="receipt/:id"
          element={
            <ReceiptPage
              user={user}
              cards={cards}
              transactions={transactions}
              privacyMode={privacyMode}
            />
          }
        />
        {user.role === 'admin' && <Route path="admin" element={<AdminPage onRefresh={loadData} />} />}
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </AppShell>
    </>
  );
};

const RootEntry: React.FC = () => {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isCapacitor =
      Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      window.location.protocol === 'capacitor:' ||
      /wv|Android.*Version\/[0-9]/i.test(navigator.userAgent);
    return isCapacitor || window.innerWidth < 768;
  });

  useEffect(() => {
    const onResize = () => {
      const isCapacitor =
        Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
        window.location.protocol === 'capacitor:';
      setIsMobile(isCapacitor || window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isMobile ? <MobileWelcomeGate /> : <LandingPage />;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const [, setAuthTick] = useState(0);

  // Group /app/* under one stable key so inner app tabs don't remount the whole shell
  const isAppRoute = location.pathname.startsWith('/app');
  const routeKey = isAppRoute ? '/app' : location.pathname;

  return (
    <>
      {!isAppRoute && <UpdateNotifier isAdmin={false} />}
      {/* Sleek sweeping emerald transition progress line on top */}
      <motion.div
        key={`bar-${routeKey}`}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 0.7, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed top-0 left-0 right-0 h-[2.5px] bg-[#19694a] origin-left z-[9998]"
      />

      <AnimatePresence mode="wait">
        <Routes location={location} key={routeKey}>
          <Route
            path="/"
            element={
              <PageTransition>
                <RootEntry />
              </PageTransition>
            }
          />
          <Route
            path="/login"
            element={
              <PageTransition>
                <AuthPage initialMode="login" onAuthSuccess={() => setAuthTick((t) => t + 1)} />
              </PageTransition>
            }
          />
          <Route
            path="/register"
            element={
              <PageTransition>
                <AuthPage initialMode="register" onAuthSuccess={() => setAuthTick((t) => t + 1)} />
              </PageTransition>
            }
          />
          <Route
            path="/pay/:code"
            element={
              <PageTransition>
                <FriendsPayCheckoutPage />
              </PageTransition>
            }
          />
          <Route
            path="/app/*"
            element={
              <PageTransition>
                <BankAppContainer />
              </PageTransition>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ClickSpark />
      <AnimatedRoutes />
    </BrowserRouter>
  );
};

export default App;
