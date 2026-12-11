import { Currency } from '../types';

const TOKEN_KEY = 'friends_bank_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Ошибка сервера (${res.status})`);
  }
  return data as T;
}

export function formatMoney(amount: number, currency: Currency = 'RUB', masked = false): string {
  if (masked) {
    const sym = currency === 'RUB' ? '₽' : currency === 'USD' ? '$' : 'F$';
    return `•••• ${sym}`;
  }
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  if (currency === 'RUB') return `${formatted} ₽`;
  if (currency === 'USD') return `$${formatted}`;
  return `${formatted} F$`;
}

export function currencySymbol(currency: Currency): string {
  if (currency === 'RUB') return '₽';
  if (currency === 'USD') return '$';
  return 'F$';
}
