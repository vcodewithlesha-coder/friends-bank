import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { FriendsLogo } from '../components/FriendsLogo';
import { FriendsPayLogo } from '../components/BankIcons';
import { BankCard, Currency, User } from '../types';
import { api, formatMoney, getToken } from '../lib/api';

interface InvoiceDetail {
  id: number;
  code: string;
  merchant_user_id: number;
  merchant_username: string;
  merchant_name: string;
  title: string;
  amount: number;
  currency: Currency;
  status: 'pending' | 'paid';
  paid_card_last4?: string | null;
}

export const FriendsPayCheckoutPage: React.FC = () => {
  const { code } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cards, setCards] = useState<BankCard[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paidDone, setPaidDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const invRes = await api(`/api/friendspay/invoices/${encodeURIComponent(code || '')}`);
        setInvoice(invRes.invoice);
        if (invRes.invoice.status === 'paid') setPaidDone(true);
        if (getToken()) {
          const me = await api('/api/me');
          setUser(me.user);
          setCards(me.cards);
          if (me.cards[0]) setSelectedCardId(me.cards[0].id);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [code]);

  const handlePay = async () => {
    if (!invoice) return;
    setError('');
    setPaying(true);
    try {
      await api(`/api/friendspay/invoices/${encodeURIComponent(invoice.code)}/pay`, {
        method: 'POST',
        body: JSON.stringify({ card_id: selectedCardId }),
      });
      setPaidDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F3124] flex flex-col">
      <header className="max-w-3xl w-full mx-auto px-4 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <FriendsPayLogo className="w-8 h-8" />
          <span className="text-base font-extrabold tracking-tight text-[#0F3124]">Friends Pay</span>
        </div>
        <Link
          to={user ? '/app' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3124]/65 hover:text-[#0F3124]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> В банк
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[28px] p-7 shadow-card-soft border border-[#0F3124]/10 space-y-6"
        >
          {loading ? (
            <div className="py-12 text-center text-sm font-bold text-[#0F3124]/55">
              Загружаем платёжный терминал Friends Pay...
            </div>
          ) : !invoice ? (
            <div className="py-8 text-center space-y-3">
              <div className="text-lg font-extrabold">Счёт не найден</div>
              <p className="text-xs text-[#0F3124]/60">{error || 'Проверьте ссылку на оплату.'}</p>
            </div>
          ) : paidDone ? (
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="py-6 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#eef7f2] text-[#19694a] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#19694a]">
                  Оплата через Friends Pay прошла
                </div>
                <div className="text-3xl font-extrabold mt-1">
                  {formatMoney(invoice.amount, invoice.currency)}
                </div>
                <div className="text-sm font-semibold text-[#0F3124]/75 mt-1">{invoice.title}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF9F6] text-xs space-y-1.5 text-left">
                <div className="flex justify-between">
                  <span className="text-[#0F3124]/55">Получатель</span>
                  <span className="font-bold">{invoice.merchant_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#0F3124]/55">Номер счёта</span>
                  <span className="font-mono font-bold">{invoice.code}</span>
                </div>
              </div>
              <button
                onClick={() => navigate('/app')}
                className="w-full py-3.5 rounded-full bg-[#0F3124] text-white text-sm font-bold"
              >
                Вернуться в Friends Bank
              </button>
            </motion.div>
          ) : (
            <>
              {/* Invoice Header */}
              <div className="border-b border-[#0F3124]/10 pb-5 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#0F3124]/55">
                  <span>Счёт {invoice.code}</span>
                  <span>Получатель: {invoice.merchant_name}</span>
                </div>
                <div className="text-lg font-extrabold pt-1">{invoice.title}</div>
                <div className="text-4xl font-extrabold tracking-tight pt-1">
                  {formatMoney(invoice.amount, invoice.currency)}
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {error}
                </div>
              )}

              {!user ? (
                <div className="space-y-3 text-center">
                  <p className="text-xs text-[#0F3124]/65">
                    Войдите в свой аккаунт Friends Bank, чтобы оплатить этот счёт в один клик.
                  </p>
                  <Link
                    to="/login"
                    className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm block"
                  >
                    Войти для оплаты
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0F3124]/55 mb-2">
                      Карта списания
                    </div>
                    <div className="space-y-2">
                      {cards.map((c) => {
                        const active = selectedCardId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCardId(c.id)}
                            className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                              active
                                ? 'border-[#19694a] bg-[#eef7f2]/60'
                                : 'border-[#0F3124]/10 bg-[#FAF9F6] hover:bg-[#EFECE5]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <CreditCard className="w-5 h-5 text-[#0F3124]" />
                              <div>
                                <div className="text-xs font-extrabold uppercase">{c.edition}</div>
                                <div className="text-xs font-mono text-[#0F3124]/65">
                                  •••• {c.card_number.slice(-4)}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-[#19694a]">{c.currency}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    onClick={handlePay}
                    disabled={paying}
                    className="w-full py-4 rounded-full bg-[#0F3124] text-white font-bold text-sm hover:bg-[#174634] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4 text-[#A8D08D]" />
                    {paying
                      ? 'Обрабатываем платёж...'
                      : `Оплатить ${formatMoney(invoice.amount, invoice.currency)}`}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#0F3124]/50">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#19694a]" />
                    Защищено собственной платёжной системой Friends Pay
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
};
