import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'friends-bank.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`PRAGMA journal_mode = WAL;`);
db.exec(`PRAGMA foreign_keys = ON;`);

export function generateCardNumber() {
  const part2 = String(Math.floor(1000 + Math.random() * 9000));
  const part3 = String(Math.floor(1000 + Math.random() * 9000));
  const part4 = String(Math.floor(1000 + Math.random() * 9000));
  return `4237 ${part2} ${part3} ${part4}`;
}

export function generateCvc() {
  return String(Math.floor(100 + Math.random() * 900));
}

export function generatePin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function transliterateName(name) {
  const map = {
    а: 'A', б: 'B', в: 'V', г: 'G', д: 'D', е: 'E', ё: 'E', ж: 'ZH', з: 'Z',
    и: 'I', й: 'Y', к: 'K', л: 'L', м: 'M', н: 'N', о: 'O', п: 'P', р: 'R',
    с: 'S', т: 'T', у: 'U', ф: 'F', х: 'KH', ц: 'TS', ч: 'CH', ш: 'SH', щ: 'SCH',
    ъ: '', ы: 'Y', ь: '', э: 'E', ю: 'YU', я: 'YA',
  };
  return name
    .toLowerCase()
    .split('')
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch.toUpperCase()))
    .join('')
    .replace(/[^A-Z0-9 &]/g, '')
    .trim()
    .slice(0, 24) || 'FRIENDS MEMBER';
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      avatar_color TEXT NOT NULL DEFAULT '#15543c',
      balance_rub REAL NOT NULL DEFAULT 0,
      balance_usd REAL NOT NULL DEFAULT 0,
      balance_fc REAL NOT NULL DEFAULT 0,
      is_frozen INTEGER NOT NULL DEFAULT 0,
      cashback_category TEXT NOT NULL DEFAULT 'Друзья и кафе 5%',
      last_wheel_spin TEXT,
      invited_by_code TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invite_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      created_by INTEGER,
      max_uses INTEGER NOT NULL DEFAULT 1,
      uses_count INTEGER NOT NULL DEFAULT 0,
      bonus_rub REAL NOT NULL DEFAULT 5000,
      bonus_usd REAL NOT NULL DEFAULT 25,
      bonus_fc REAL NOT NULL DEFAULT 100,
      note TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      card_number TEXT UNIQUE NOT NULL,
      holder_name TEXT NOT NULL,
      expiry TEXT NOT NULL DEFAULT '08/30',
      cvc TEXT NOT NULL,
      pin TEXT NOT NULL DEFAULT '1234',
      edition TEXT NOT NULL DEFAULT 'friends',
      custom_design TEXT,
      back_style TEXT NOT NULL DEFAULT 'eink',
      engraving_text TEXT NOT NULL DEFAULT 'Там, где мои люди',
      eink_message TEXT NOT NULL DEFAULT 'GOOD PEOPLE BRIGHTER DAYS',
      currency TEXT NOT NULL DEFAULT 'RUB',
      is_frozen INTEGER NOT NULL DEFAULT 0,
      is_primary INTEGER NOT NULL DEFAULT 0,
      spending_limit REAL NOT NULL DEFAULT 150000,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER,
      to_user_id INTEGER,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'RUB',
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS money_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL,
      to_user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'RUB',
      comment TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'request',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '',
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'RUB',
      is_shared INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS goal_contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS deposits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'RUB',
      apy REAL NOT NULL DEFAULT 16.5,
      accrued_interest REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      principal REAL NOT NULL,
      total_due REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'RUB',
      interest_rate REAL NOT NULL DEFAULT 12,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      merchant_user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'RUB',
      status TEXT NOT NULL DEFAULT 'pending',
      paid_by_user_id INTEGER,
      paid_card_last4 TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT
    );
  `);

  // Seed default settings
  const defaultSettings = {
    usd_rate: '92.5',
    fc_rate: '15.0',
    deposit_apy: '16.5',
    loan_rate: '12.0',
    announcement: 'Добро пожаловать в Friends Bank! Создавай дизайнерские карты, делись счетами и копи на мечты вместе.',
  };
  const upsertSetting = db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`);
  for (const [k, v] of Object.entries(defaultSettings)) {
    upsertSetting.run(k, v);
  }

  // Seed users if empty
  const userCount = db.prepare(`SELECT COUNT(*) as cnt FROM users`).get().cnt;
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const friendHash = bcrypt.hashSync('friend123', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (username, full_name, phone, password_hash, role, avatar_color, balance_rub, balance_usd, balance_fc, cashback_category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const adminRes = insertUser.run('admin', 'Алексей Петров', '+7 999 000 00 01', adminHash, 'admin', '#0F3124', 72340, 480, 1250, 'Рестораны и друзья 7%');
    const alinaRes = insertUser.run('alina', 'Алина Соколова', '+7 999 111 22 33', friendHash, 'user', '#76A962', 28990, 150, 420, 'Путешествия 5%');
    const maxRes = insertUser.run('max', 'Макс Волков', '+7 999 222 33 44', friendHash, 'user', '#19694a', 41200, 210, 680, 'Игры и техника 10%');

    const adminId = Number(adminRes.lastInsertRowid);
    const alinaId = Number(alinaRes.lastInsertRowid);
    const maxId = Number(maxRes.lastInsertRowid);

    const insertCard = db.prepare(`
      INSERT INTO cards (user_id, card_number, holder_name, expiry, cvc, pin, edition, back_style, engraving_text, eink_message, currency, is_primary)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertCard.run(adminId, '4237 8100 2345 6789', 'ALEXEY PETROV', '08/30', '123', '4237', 'friends', 'eink', '55.7558° N 37.6176° E', 'GOOD PEOPLE BRIGHTER DAYS', 'RUB', 1);
    insertCard.run(adminId, '4237 8100 9988 1122', 'ALEXEY PETROV', '11/31', '789', '8811', 'crew', 'engraving', 'Там, где мои люди', 'MORE FRIENDS BIGGER PLANS', 'USD', 0);
    insertCard.run(alinaId, '4237 8100 5544 3322', 'ALINA SOKOLOVA', '05/30', '456', '2233', 'duo', 'nfc', 'Better Together', 'TAP CONNECT BE FRIENDS', 'RUB', 1);
    insertCard.run(maxId, '4237 8100 7766 8899', 'MAX VOLKOV', '09/30', '321', '7766', 'travel', 'transparent', 'Explore Together', 'WORLD FRIEND', 'RUB', 1);

    // Seed invite codes
    const insertCode = db.prepare(`
      INSERT INTO invite_codes (code, created_by, max_uses, uses_count, bonus_rub, bonus_usd, bonus_fc, note)
      VALUES (?, ?, ?, 0, ?, ?, ?, ?)
    `);
    insertCode.run('FRIENDS-2026', adminId, 50, 5000, 25, 100, 'Общая ссылка для друзей');
    insertCode.run('VIP-CREW', adminId, 10, 15000, 100, 300, 'VIP-приглашение для близких');

    // Seed transactions
    const insertTx = db.prepare(`
      INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
    `);
    insertTx.run(null, adminId, 50000, 'RUB', 'admin_credit', 'Стартовый капитал Friends Bank', 'Добро пожаловать в банк', '', '-3 days');
    insertTx.run(alinaId, adminId, 3450, 'RUB', 'transfer', 'Перевод от Алины', 'За ужин и кино', '', '-2 days');
    insertTx.run(adminId, maxId, 1200, 'RUB', 'transfer', 'Перевод Максу', 'На кофе и такси', '', '-1 days');
    insertTx.run(null, adminId, 490, 'FC', 'cashback', 'Кешбэк Friends Club', 'Бонус за активность', '', '-5 hours');

    // Seed shared goal
    const goalRes = db.prepare(`
      INSERT INTO goals (creator_id, title, emoji, target_amount, current_amount, currency, is_shared)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(adminId, 'Поездка в горы с друзьями', '', 120000, 48500, 'RUB');
    const goalId = Number(goalRes.lastInsertRowid);
    db.prepare(`INSERT INTO goal_contributions (goal_id, user_id, amount) VALUES (?, ?, ?)`).run(goalId, adminId, 28500);
    db.prepare(`INSERT INTO goal_contributions (goal_id, user_id, amount) VALUES (?, ?, ?)`).run(goalId, alinaId, 12000);
    db.prepare(`INSERT INTO goal_contributions (goal_id, user_id, amount) VALUES (?, ?, ?)`).run(goalId, maxId, 8000);

    // Seed deposit
    db.prepare(`
      INSERT INTO deposits (user_id, title, amount, currency, apy, accrued_interest)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(adminId, 'Вклад «Близкий круг»', 25000, 'RUB', 16.5, 680);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_releases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL,
      title TEXT NOT NULL,
      changes_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const releaseCount = db.prepare(`SELECT COUNT(*) AS cnt FROM app_releases`).get().cnt;
  if (releaseCount === 0) {
    db.prepare(
      `INSERT INTO app_releases (version, title, changes_json) VALUES (?, ?, ?)`
    ).run(
      'v1.1.0',
      'Мобильное приложение Friends Bank и автообновления',
      JSON.stringify([
        'Полноэкранная страница чека и деталей операции с квитанцией и ЭЦП',
        'Адаптация интерфейса под телефон и нативный Android APK',
        'Выбор карты списания прямо внутри общих копилок',
        'Система автоматических обновлений со списком изменений',
      ])
    );
  }
}

export function getSettingsMap() {
  const rows = db.prepare(`SELECT key, value FROM settings`).all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    usd_rate: parseFloat(map.usd_rate || '92.5'),
    fc_rate: parseFloat(map.fc_rate || '15.0'),
    deposit_apy: parseFloat(map.deposit_apy || '16.5'),
    loan_rate: parseFloat(map.loan_rate || '12.0'),
    announcement: map.announcement || '',
    maintenance_mode: map.maintenance_mode === '1',
    maintenance_message:
      map.maintenance_message ||
      'Обновляем серверы и платёжный шлюз Friends Bank. Все счета и карты в безопасности — скоро вернёмся.',
  };
}
