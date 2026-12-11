import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  QrCode,
  Users,
  PiggyBank,
  TrendingUp,
  Landmark,
  Percent,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { SbpLogo } from '../pages/TransfersPage';
import { FriendsPayLogo } from './BankIcons';

interface TransactionIconProps {
  type: string;
  isIncoming: boolean;
  size?: 'md' | 'lg';
}

export const TransactionIcon: React.FC<TransactionIconProps> = ({
  type,
  isIncoming,
  size = 'md',
}) => {
  const box = size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-10 h-10 rounded-xl';
  const iconCls = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  switch (type) {
    case 'sbp_transfer':
      return (
        <div className={`${box} bg-[#F5F3EE] border border-[#0F3124]/8 flex items-center justify-center shrink-0`}>
          <SbpLogo className={size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'} />
        </div>
      );
    case 'friends_pay':
      return (
        <div className={`${box} flex items-center justify-center shrink-0`}>
          <FriendsPayLogo className={size === 'lg' ? 'w-12 h-12' : 'w-10 h-10'} />
        </div>
      );
    case 'qr_pay':
      return (
        <div className={`${box} bg-[#0F3124]/8 text-[#0F3124] flex items-center justify-center shrink-0`}>
          <QrCode className={iconCls} />
        </div>
      );
    case 'exchange':
      return (
        <div className={`${box} bg-slate-100 text-slate-800 flex items-center justify-center shrink-0`}>
          <ArrowLeftRight className={iconCls} />
        </div>
      );
    case 'cashback':
      return (
        <div className={`${box} bg-[#eef7f2] text-[#19694a] flex items-center justify-center shrink-0`}>
          <Percent className={iconCls} />
        </div>
      );
    case 'split_pay':
      return (
        <div className={`${box} bg-amber-50 text-amber-800 flex items-center justify-center shrink-0`}>
          <Users className={iconCls} />
        </div>
      );
    case 'goal_contrib':
      return (
        <div className={`${box} bg-[#eef7f2] text-[#19694a] flex items-center justify-center shrink-0`}>
          <PiggyBank className={iconCls} />
        </div>
      );
    case 'deposit_open':
    case 'deposit_claim':
      return (
        <div className={`${box} bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0`}>
          <TrendingUp className={iconCls} />
        </div>
      );
    case 'loan_issue':
    case 'loan_repay':
      return (
        <div className={`${box} bg-stone-100 text-stone-800 flex items-center justify-center shrink-0`}>
          <Wallet className={iconCls} />
        </div>
      );
    case 'admin_credit':
    case 'admin_debit':
    case 'welcome_bonus':
      return (
        <div className={`${box} bg-[#0F3124] text-white flex items-center justify-center shrink-0`}>
          <Landmark className={iconCls} />
        </div>
      );
    default:
      return (
        <div
          className={`${box} flex items-center justify-center shrink-0 ${
            isIncoming ? 'bg-[#eef7f2] text-[#19694a]' : 'bg-[#F5F3EE] text-[#0F3124]'
          }`}
        >
          {isIncoming ? <ArrowDownLeft className={iconCls} /> : <ArrowUpRight className={iconCls} />}
        </div>
      );
  }
};
