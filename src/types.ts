export type Currency = 'RUB' | 'USD' | 'FC';
export type CardEdition = 'friends' | 'duo' | 'crew' | 'freelance' | 'student' | 'travel' | 'custom';
export type BackStyle = 'eink' | 'nfc' | 'transparent' | 'engraving';

export interface CustomCardDesign {
  bgFrom: string;
  bgVia?: string;
  bgTo: string;
  accent: string;
  textColor: 'light' | 'dark';
  pattern: 'hugging' | 'topo' | 'doodle' | 'holo' | 'grid' | 'waves' | 'aurora';
  title: string;
  tagline: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  phone: string;
  role: 'admin' | 'user';
  avatar_color: string;
  balance_rub: number;
  balance_usd: number;
  balance_fc: number;
  is_frozen: number;
  cashback_category: string;
  last_wheel_spin?: string | null;
  invited_by_code?: string | null;
  created_at: string;
}

export interface BankCard {
  id: number;
  user_id: number;
  card_number: string;
  holder_name: string;
  expiry: string;
  cvc: string;
  pin: string;
  edition: CardEdition;
  custom_design?: CustomCardDesign | null;
  back_style: BackStyle;
  engraving_text: string;
  eink_message: string;
  currency: Currency;
  is_frozen: number;
  is_primary: number;
  spending_limit: number;
  created_at: string;
}

export interface Transaction {
  id: number;
  from_user_id: number | null;
  to_user_id: number | null;
  from_username?: string | null;
  from_name?: string | null;
  to_username?: string | null;
  to_name?: string | null;
  amount: number;
  currency: Currency;
  type: string;
  title: string;
  comment: string;
  emoji: string;
  created_at: string;
}

export interface MoneyRequest {
  id: number;
  from_user_id: number;
  to_user_id: number;
  from_username: string;
  from_name: string;
  to_username: string;
  to_name: string;
  amount: number;
  currency: Currency;
  comment: string;
  kind: 'request' | 'split';
  status: 'pending' | 'paid' | 'declined';
  created_at: string;
}

export interface Goal {
  id: number;
  creator_id: number;
  creator_name: string;
  creator_username: string;
  title: string;
  emoji: string;
  target_amount: number;
  current_amount: number;
  currency: Currency;
  is_shared: number;
  contributors: Array<{ username: string; full_name: string; avatar_color: string; total: number }>;
  created_at: string;
}

export interface Deposit {
  id: number;
  user_id: number;
  title: string;
  amount: number;
  currency: Currency;
  apy: number;
  accrued_interest: number;
  status: 'active' | 'closed';
  created_at: string;
}

export interface Loan {
  id: number;
  user_id: number;
  principal: number;
  total_due: number;
  paid_amount: number;
  currency: Currency;
  interest_rate: number;
  status: 'active' | 'paid';
  created_at: string;
}

export interface BankSettings {
  usd_rate: number;
  fc_rate: number;
  deposit_apy: number;
  loan_rate: number;
  announcement: string;
  maintenance_mode?: boolean;
  maintenance_message?: string;
}

export interface InviteCode {
  id: number;
  code: string;
  max_uses: number;
  uses_count: number;
  bonus_rub: number;
  bonus_usd: number;
  bonus_fc: number;
  note: string;
  is_active: number;
  created_at: string;
}
