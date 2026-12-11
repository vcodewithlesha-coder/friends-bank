import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import fs from 'node:fs';
import {
  db,
  initDatabase,
  getSettingsMap,
  generateCardNumber,
  generateCvc,
  generatePin,
  transliterateName,
} from './db.js';

initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'friends-bank-super-secret-2026-key';

app.use(cors());
app.use(express.json());

// Helpers
function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return safe;
}

function currencyColumn(currency) {
  if (currency === 'RUB') return 'balance_rub';
  if (currency === 'USD') return 'balance_usd';
  if (currency === 'FC') return 'balance_fc';
  return null;
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(payload.id);
    if (!user) return res.status(401).json({ error: 'Пользователь не найден' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Недействительный токен' });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Доступ только для администратора' });
  }
  next();
}

// ==================== PUBLIC / AUTH ====================

app.get('/api/public/stats', (_req, res) => {
  const users = db.prepare(`SELECT COUNT(*) as c FROM users`).get().c;
  const cards = db.prepare(`SELECT COUNT(*) as c FROM cards`).get().c;
  const txs = db.prepare(`SELECT COUNT(*) as c FROM transactions`).get().c;
  const settings = getSettingsMap();
  res.json({ users, cards, transactions: txs, settings });
});

app.get('/api/auth/invite/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const invite = db.prepare(`SELECT * FROM invite_codes WHERE UPPER(code) = ?`).get(code);
  if (!invite || !invite.is_active || invite.uses_count >= invite.max_uses) {
    return res.status(404).json({ valid: false, error: 'Инвайт-код недействителен или исчерпан' });
  }
  res.json({
    valid: true,
    code: invite.code,
    bonus_rub: invite.bonus_rub,
    bonus_usd: invite.bonus_usd,
    bonus_fc: invite.bonus_fc,
    note: invite.note,
  });
});

app.post('/api/auth/register', (req, res) => {
  const { username, full_name, phone, password, invite_code, card_edition, back_style } = req.body || {};
  if (!username || !full_name || !phone || !password || !invite_code) {
    return res.status(400).json({ error: 'Заполните все обязательные поля и инвайт-код' });
  }
  const cleanUser = String(username).trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Никнейм: 3–20 латинских букв, цифр или _' });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Пароль должен быть не короче 4 символов' });
  }

  const cleanCode = String(invite_code).trim().toUpperCase();
  const invite = db.prepare(`SELECT * FROM invite_codes WHERE UPPER(code) = ?`).get(cleanCode);
  if (!invite || !invite.is_active || invite.uses_count >= invite.max_uses) {
    return res.status(400).json({ error: 'Недействительный или исчерпанный реферальный код. Попросите ссылку у админа!' });
  }

  const existing = db
    .prepare(`SELECT id FROM users WHERE username = ? OR phone = ?`)
    .get(cleanUser, String(phone).trim());
  if (existing) {
    return res.status(409).json({ error: 'Такой логин или номер телефона уже зарегистрирован' });
  }

  const colors = ['#0F3124', '#19694a', '#76A962', '#1d4d5e', '#2d3a34', '#4d6b53'];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];
  const hash = bcrypt.hashSync(String(password), 10);

  const userRes = db
    .prepare(
      `INSERT INTO users (username, full_name, phone, password_hash, role, avatar_color, balance_rub, balance_usd, balance_fc, invited_by_code)
       VALUES (?, ?, ?, ?, 'user', ?, ?, ?, ?, ?)`
    )
    .run(
      cleanUser,
      String(full_name).trim(),
      String(phone).trim(),
      hash,
      avatarColor,
      invite.bonus_rub,
      invite.bonus_usd,
      invite.bonus_fc,
      invite.code
    );

  const userId = Number(userRes.lastInsertRowid);

  db.prepare(`UPDATE invite_codes SET uses_count = uses_count + 1 WHERE id = ?`).run(invite.id);

  // Create welcome primary card
  const validEditions = ['friends', 'duo', 'crew', 'freelance', 'student', 'travel'];
  const edition = validEditions.includes(card_edition) ? card_edition : 'friends';
  const validBacks = ['eink', 'nfc', 'transparent', 'engraving'];
  const back = validBacks.includes(back_style) ? back_style : 'eink';

  db.prepare(
    `INSERT INTO cards (user_id, card_number, holder_name, expiry, cvc, pin, edition, back_style, engraving_text, eink_message, currency, is_primary)
     VALUES (?, ?, ?, '09/30', ?, ?, ?, ?, ?, ?, 'RUB', 1)`
  ).run(
    userId,
    generateCardNumber(),
    transliterateName(String(full_name)),
    generateCvc(),
    generatePin(),
    edition,
    back,
    'Там, где мои люди',
    'GOOD PEOPLE • BRIGHTER DAYS'
  );

  // Welcome bonus transactions
  if (invite.bonus_rub > 0) {
    db.prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (NULL, ?, ?, 'RUB', 'welcome_bonus', 'Приветственный бонус Friends Bank', ?, '🎉')`
    ).run(userId, invite.bonus_rub, `По приглашению ${invite.code}`);
  }
  if (invite.bonus_fc > 0) {
    db.prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (NULL, ?, ?, 'FC', 'welcome_bonus', 'Бонус FriendCoins', ?, '')`
    ).run(userId, invite.bonus_fc, `По приглашению ${invite.code}`);
  }

  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId);
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '14d' });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { login, password } = req.body || {};
  if (!login || !password) {
    return res.status(400).json({ error: 'Введите логин/телефон и пароль' });
  }
  const clean = String(login).trim().toLowerCase().replace(/^@/, '');
  const user = db
    .prepare(`SELECT * FROM users WHERE LOWER(username) = ? OR phone = ?`)
    .get(clean, String(login).trim());

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '14d' });
  res.json({ token, user: sanitizeUser(user) });
});

// ==================== DASHBOARD & USER ====================

app.get('/api/me', authMiddleware, (req, res) => {
  const cards = db
    .prepare(`SELECT * FROM cards WHERE user_id = ? ORDER BY is_primary DESC, id DESC`)
    .all(req.user.id)
    .map((c) => ({ ...c, custom_design: c.custom_design ? JSON.parse(c.custom_design) : null }));

  const transactions = db
    .prepare(
      `SELECT t.*,
              fu.username as from_username, fu.full_name as from_name,
              tu.username as to_username, tu.full_name as to_name
       FROM transactions t
       LEFT JOIN users fu ON t.from_user_id = fu.id
       LEFT JOIN users tu ON t.to_user_id = tu.id
       WHERE t.from_user_id = ? OR t.to_user_id = ?
       ORDER BY t.id DESC LIMIT 60`
    )
    .all(req.user.id, req.user.id);

  const pendingRequests = db
    .prepare(
      `SELECT r.*, fu.username as from_username, fu.full_name as from_name, tu.username as to_username, tu.full_name as to_name
       FROM money_requests r
       JOIN users fu ON r.from_user_id = fu.id
       JOIN users tu ON r.to_user_id = tu.id
       WHERE (r.to_user_id = ? OR r.from_user_id = ?)
       ORDER BY r.id DESC LIMIT 30`
    )
    .all(req.user.id, req.user.id);

  const settings = getSettingsMap();
  res.json({
    user: sanitizeUser(req.user),
    cards,
    transactions,
    requests: pendingRequests,
    settings,
  });
});

app.get('/api/users/directory', authMiddleware, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase().replace(/^@/, '');
  let rows;
  if (q) {
    rows = db
      .prepare(
        `SELECT id, username, full_name, phone, avatar_color FROM users
         WHERE id != ? AND (LOWER(username) LIKE ? OR LOWER(full_name) LIKE ? OR phone LIKE ?)
         ORDER BY full_name ASC LIMIT 20`
      )
      .all(req.user.id, `%${q}%`, `%${q}%`, `%${q}%`);
  } else {
    rows = db
      .prepare(`SELECT id, username, full_name, phone, avatar_color FROM users WHERE id != ? ORDER BY id ASC LIMIT 30`)
      .all(req.user.id);
  }
  res.json({ users: rows });
});

// ==================== CARDS STUDIO ====================

app.post('/api/cards', authMiddleware, (req, res) => {
  const { edition, custom_design, back_style, engraving_text, eink_message, currency, holder_name } = req.body || {};
  const count = db.prepare(`SELECT COUNT(*) as c FROM cards WHERE user_id = ?`).get(req.user.id).c;
  if (count >= 12) {
    return res.status(400).json({ error: 'Максимум 12 активных карт на один аккаунт' });
  }

  const cardNumber = generateCardNumber();
  const cvc = generateCvc();
  const pin = generatePin();
  const cur = ['RUB', 'USD', 'FC'].includes(currency) ? currency : 'RUB';
  const back = ['eink', 'nfc', 'transparent', 'engraving'].includes(back_style) ? back_style : 'eink';
  const ed = ['friends', 'duo', 'crew', 'freelance', 'student', 'travel', 'custom'].includes(edition)
    ? edition
    : 'friends';

  const result = db
    .prepare(
      `INSERT INTO cards (user_id, card_number, holder_name, expiry, cvc, pin, edition, custom_design, back_style, engraving_text, eink_message, currency, is_primary)
       VALUES (?, ?, ?, '12/31', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      cardNumber,
      transliterateName(holder_name || req.user.full_name),
      cvc,
      pin,
      ed,
      custom_design ? JSON.stringify(custom_design) : null,
      back,
      String(engraving_text || 'Там, где мои люди').slice(0, 42),
      String(eink_message || 'GOOD PEOPLE • BRIGHTER DAYS').slice(0, 36),
      cur,
      count === 0 ? 1 : 0
    );

  const card = db.prepare(`SELECT * FROM cards WHERE id = ?`).get(Number(result.lastInsertRowid));
  res.json({ card: { ...card, custom_design: card.custom_design ? JSON.parse(card.custom_design) : null } });
});

app.patch('/api/cards/:id', authMiddleware, (req, res) => {
  const card = db.prepare(`SELECT * FROM cards WHERE id = ? AND user_id = ?`).get(req.params.id, req.user.id);
  if (!card) return res.status(404).json({ error: 'Карта не найдена' });

  const { is_frozen, back_style, engraving_text, eink_message, spending_limit, is_primary } = req.body || {};

  if (is_primary) {
    db.prepare(`UPDATE cards SET is_primary = 0 WHERE user_id = ?`).run(req.user.id);
  }

  db.prepare(
    `UPDATE cards SET
      is_frozen = COALESCE(?, is_frozen),
      back_style = COALESCE(?, back_style),
      engraving_text = COALESCE(?, engraving_text),
      eink_message = COALESCE(?, eink_message),
      spending_limit = COALESCE(?, spending_limit),
      is_primary = COALESCE(?, is_primary)
     WHERE id = ?`
  ).run(
    is_frozen !== undefined ? (is_frozen ? 1 : 0) : null,
    back_style || null,
    engraving_text !== undefined ? String(engraving_text).slice(0, 42) : null,
    eink_message !== undefined ? String(eink_message).slice(0, 36) : null,
    spending_limit !== undefined ? Number(spending_limit) : null,
    is_primary !== undefined ? (is_primary ? 1 : 0) : null,
    card.id
  );

  const updated = db.prepare(`SELECT * FROM cards WHERE id = ?`).get(card.id);
  res.json({ card: { ...updated, custom_design: updated.custom_design ? JSON.parse(updated.custom_design) : null } });
});

app.delete('/api/cards/:id', authMiddleware, (req, res) => {
  const card = db.prepare(`SELECT * FROM cards WHERE id = ? AND user_id = ?`).get(req.params.id, req.user.id);
  if (!card) return res.status(404).json({ error: 'Карта не найдена' });
  const count = db.prepare(`SELECT COUNT(*) as c FROM cards WHERE user_id = ?`).get(req.user.id).c;
  if (count <= 1) return res.status(400).json({ error: 'Нельзя удалить единственную карту' });
  db.prepare(`DELETE FROM cards WHERE id = ?`).run(card.id);
  res.json({ ok: true });
});

// ==================== TRANSFERS, QR, REQUESTS, SPLIT BILL ====================

function findRecipient(target) {
  const raw = String(target || '').trim();
  const cleanUser = raw.toLowerCase().replace(/^@/, '');
  let user = db
    .prepare(`SELECT * FROM users WHERE LOWER(username) = ? OR phone = ?`)
    .get(cleanUser, raw);
  if (!user) {
    const digits = raw.replace(/\s+/g, '');
    const card = db.prepare(`SELECT user_id FROM cards WHERE REPLACE(card_number, ' ', '') = ?`).get(digits);
    if (card) {
      user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(card.user_id);
    }
  }
  return user;
}

app.post('/api/transfers', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Ваш счёт заморожен администратором' });

  const { to, amount, currency = 'RUB', comment = '', emoji = '💚', type = 'transfer' } = req.body || {};
  const col = currencyColumn(currency);
  const numAmount = Number(amount);

  if (!col) return res.status(400).json({ error: 'Неверная валюта' });
  if (!Number.isFinite(numAmount) || numAmount <= 0) return res.status(400).json({ error: 'Введите корректную сумму' });

  const recipient = findRecipient(to);
  if (!recipient) return res.status(404).json({ error: 'Получатель не найден (проверьте @ник, телефон или номер карты)' });
  if (recipient.id === req.user.id) return res.status(400).json({ error: 'Нельзя перевести самому себе' });

  const sender = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (sender[col] < numAmount) {
    return res.status(400).json({ error: 'Недостаточно средств на счёте' });
  }

  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(numAmount, sender.id);
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2) WHERE id = ?`).run(numAmount, recipient.id);

  // Small FriendCoins cashback on RUB transfers >= 100
  let cashbackFc = 0;
  if (currency === 'RUB' && numAmount >= 100) {
    cashbackFc = Math.min(50, Math.max(1, Math.round(numAmount * 0.005)));
    db.prepare(`UPDATE users SET balance_fc = ROUND(balance_fc + ?, 2) WHERE id = ?`).run(cashbackFc, sender.id);
  }

  const txRes = db
    .prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      sender.id,
      recipient.id,
      numAmount,
      currency,
      type === 'qr_pay' ? 'qr_pay' : 'transfer',
      `Перевод: ${recipient.full_name}`,
      String(comment).slice(0, 140),
      String(emoji || '💚').slice(0, 8)
    );

  res.json({
    ok: true,
    transaction_id: Number(txRes.lastInsertRowid),
    cashback_fc: cashbackFc,
    recipient: { username: recipient.username, full_name: recipient.full_name },
  });
});

app.post('/api/transfers/sbp', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Ваш счёт заморожен администратором' });

  const { phone, bank = 'СберБанк', recipient_name = '', amount, comment = '' } = req.body || {};
  const numAmount = Number(amount);
  const cleanPhone = String(phone || '').trim();

  if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'Введите корректный номер телефона для перевода по СБП' });
  }
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Введите корректную сумму перевода' });
  }

  const sender = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (sender.balance_rub < numAmount) {
    return res.status(400).json({ error: 'Недостаточно средств на рублёвом счёте' });
  }

  // Check if phone matches an existing Friends Bank user
  const digits = cleanPhone.replace(/\D/g, '').slice(-10);
  const allUsers = db.prepare(`SELECT * FROM users WHERE id != ?`).all(sender.id);
  const internalUser = allUsers.find((u) => u.phone.replace(/\D/g, '').slice(-10) === digits);

  db.prepare(`UPDATE users SET balance_rub = ROUND(balance_rub - ?, 2) WHERE id = ?`).run(numAmount, sender.id);

  let toUserId = null;
  let finalName = String(recipient_name || '').trim() || cleanPhone;
  if (internalUser && bank === 'Friends Bank') {
    db.prepare(`UPDATE users SET balance_rub = ROUND(balance_rub + ?, 2) WHERE id = ?`).run(numAmount, internalUser.id);
    toUserId = internalUser.id;
    finalName = internalUser.full_name;
  } else if (internalUser) {
    // Even if another bank was selected, credit internal friend if user chose Friends Bank or keep external simulation
    finalName = String(recipient_name || '').trim() || internalUser.full_name;
  }

  const sbpComment = `СБП ${bank} ${cleanPhone}${comment ? ` (${comment})` : ''}`;
  const txRes = db
    .prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (?, ?, ?, 'RUB', 'sbp_transfer', ?, ?, '')`
    )
    .run(sender.id, toUserId, numAmount, `СБП: ${finalName} (${bank})`, sbpComment.slice(0, 160));

  res.json({
    ok: true,
    transaction_id: Number(txRes.lastInsertRowid),
    bank,
    phone: cleanPhone,
    recipient_name: finalName,
    commission: 0,
  });
});

app.post('/api/requests', authMiddleware, (req, res) => {
  const { targets, amount, currency = 'RUB', comment = '', kind = 'request' } = req.body || {};
  const list = Array.isArray(targets) ? targets : [targets];
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) return res.status(400).json({ error: 'Неверная сумма' });

  const created = [];
  const insertReq = db.prepare(
    `INSERT INTO money_requests (from_user_id, to_user_id, amount, currency, comment, kind)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const t of list) {
    const targetUser = findRecipient(t);
    if (targetUser && targetUser.id !== req.user.id) {
      const r = insertReq.run(
        req.user.id,
        targetUser.id,
        Math.round(numAmount * 100) / 100,
        currency,
        String(comment).slice(0, 140),
        kind === 'split' ? 'split' : 'request'
      );
      created.push(Number(r.lastInsertRowid));
    }
  }

  if (created.length === 0) return res.status(404).json({ error: 'Не удалось найти друзей для запроса' });
  res.json({ ok: true, count: created.length });
});

app.post('/api/requests/:id/respond', authMiddleware, (req, res) => {
  const { action } = req.body || {};
  const requestRow = db
    .prepare(`SELECT * FROM money_requests WHERE id = ? AND to_user_id = ? AND status = 'pending'`)
    .get(req.params.id, req.user.id);

  if (!requestRow) return res.status(404).json({ error: 'Запрос не найден или уже обработан' });

  if (action === 'decline') {
    db.prepare(`UPDATE money_requests SET status = 'declined' WHERE id = ?`).run(requestRow.id);
    return res.json({ ok: true, status: 'declined' });
  }

  if (req.user.is_frozen) return res.status(403).json({ error: 'Ваш счёт заморожен' });
  const col = currencyColumn(requestRow.currency);
  const payer = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (payer[col] < requestRow.amount) {
    return res.status(400).json({ error: 'Недостаточно средств для оплаты запроса' });
  }

  const requester = db.prepare(`SELECT * FROM users WHERE id = ?`).get(requestRow.from_user_id);
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(requestRow.amount, payer.id);
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2) WHERE id = ?`).run(requestRow.amount, requester.id);
  db.prepare(`UPDATE money_requests SET status = 'paid' WHERE id = ?`).run(requestRow.id);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    payer.id,
    requester.id,
    requestRow.amount,
    requestRow.currency,
    requestRow.kind === 'split' ? 'split_pay' : 'transfer',
    requestRow.kind === 'split' ? `Разделённый счёт (${requester.full_name})` : `Оплата запроса (${requester.full_name})`,
    requestRow.comment || 'Оплачено в 1 клик',
    requestRow.kind === 'split' ? '🧾' : '🤝'
  );

  res.json({ ok: true, status: 'paid' });
});

// ==================== FRIENDS PAY (OWN PAYMENT SYSTEM) ====================

app.post('/api/friendspay/invoices', authMiddleware, (req, res) => {
  const { title, amount, currency = 'RUB' } = req.body || {};
  const numAmount = Number(amount);
  const col = currencyColumn(currency);
  if (!title || !col || !Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Укажите назначение платежа, валюту и сумму' });
  }
  const code = `FP-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
  const r = db
    .prepare(
      `INSERT INTO payment_invoices (code, merchant_user_id, title, amount, currency)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(code, req.user.id, String(title).trim().slice(0, 80), Math.round(numAmount * 100) / 100, currency);
  const invoice = db.prepare(`SELECT * FROM payment_invoices WHERE id = ?`).get(Number(r.lastInsertRowid));
  res.json({ ok: true, invoice });
});

app.get('/api/friendspay/invoices', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT pi.*, pu.username as paid_by_username, pu.full_name as paid_by_name
       FROM payment_invoices pi
       LEFT JOIN users pu ON pi.paid_by_user_id = pu.id
       WHERE pi.merchant_user_id = ?
       ORDER BY pi.id DESC LIMIT 30`
    )
    .all(req.user.id);
  res.json({ invoices: rows });
});

app.get('/api/friendspay/invoices/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const inv = db
    .prepare(
      `SELECT pi.*, mu.username as merchant_username, mu.full_name as merchant_name
       FROM payment_invoices pi
       JOIN users mu ON pi.merchant_user_id = mu.id
       WHERE UPPER(pi.code) = ?`
    )
    .get(code);
  if (!inv) return res.status(404).json({ error: 'Счёт Friends Pay не найден' });
  res.json({ invoice: inv });
});

app.post('/api/friendspay/invoices/:code/pay', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Ваш счёт заморожен администратором' });
  const code = String(req.params.code || '').trim().toUpperCase();
  const inv = db.prepare(`SELECT * FROM payment_invoices WHERE UPPER(code) = ?`).get(code);
  if (!inv) return res.status(404).json({ error: 'Счёт Friends Pay не найден' });
  if (inv.status !== 'pending') return res.status(400).json({ error: 'Этот счёт уже оплачен' });
  if (inv.merchant_user_id === req.user.id) {
    return res.status(400).json({ error: 'Нельзя оплатить собственный счёт' });
  }

  const col = currencyColumn(inv.currency);
  const payer = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (payer[col] < inv.amount) {
    return res.status(400).json({ error: 'Недостаточно средств для оплаты через Friends Pay' });
  }

  const { card_id } = req.body || {};
  let card = card_id
    ? db.prepare(`SELECT * FROM cards WHERE id = ? AND user_id = ?`).get(card_id, req.user.id)
    : db.prepare(`SELECT * FROM cards WHERE user_id = ? ORDER BY is_primary DESC, id ASC LIMIT 1`).get(req.user.id);
  if (card?.is_frozen) {
    return res.status(400).json({ error: 'Выбранная карта заморожена' });
  }

  const last4 = card ? card.card_number.slice(-4) : '0000';
  const merchant = db.prepare(`SELECT * FROM users WHERE id = ?`).get(inv.merchant_user_id);

  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(inv.amount, payer.id);
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2) WHERE id = ?`).run(inv.amount, merchant.id);
  db.prepare(
    `UPDATE payment_invoices SET status = 'paid', paid_by_user_id = ?, paid_card_last4 = ?, paid_at = datetime('now') WHERE id = ?`
  ).run(payer.id, last4, inv.id);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, ?, ?, ?, 'friends_pay', ?, ?, '')`
  ).run(
    payer.id,
    merchant.id,
    inv.amount,
    inv.currency,
    `Friends Pay: ${inv.title}`,
    `Счёт ${inv.code} (карта ${last4})`
  );

  res.json({ ok: true, code: inv.code, paid_card_last4: last4 });
});

// ==================== CURRENCY EXCHANGE ====================

app.post('/api/exchange', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Счёт заморожен' });
  const { from_currency, to_currency, amount } = req.body || {};
  const numAmount = Number(amount);
  const fromCol = currencyColumn(from_currency);
  const toCol = currencyColumn(to_currency);

  if (!fromCol || !toCol || from_currency === to_currency) {
    return res.status(400).json({ error: 'Выберите две разные валюты' });
  }
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Введите корректную сумму' });
  }

  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (user[fromCol] < numAmount) {
    return res.status(400).json({ error: 'Недостаточно средств для обмена' });
  }

  const { usd_rate, fc_rate } = getSettingsMap();
  const toRub = { RUB: 1, USD: usd_rate, FC: fc_rate };
  const amountInRub = numAmount * toRub[from_currency];
  const converted = Math.round((amountInRub / toRub[to_currency]) * 100) / 100;

  if (converted <= 0) return res.status(400).json({ error: 'Слишком маленькая сумма для обмена' });

  db.prepare(
    `UPDATE users SET ${fromCol} = ROUND(${fromCol} - ?, 2), ${toCol} = ROUND(${toCol} + ?, 2) WHERE id = ?`
  ).run(numAmount, converted, user.id);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, ?, ?, ?, 'exchange', ?, ?, '💱')`
  ).run(
    user.id,
    user.id,
    converted,
    to_currency,
    `Обмен ${from_currency} → ${to_currency}`,
    `Списано ${numAmount} ${from_currency}, зачислено ${converted} ${to_currency}`
  );

  res.json({ ok: true, converted, from_currency, to_currency });
});

// ==================== GOALS, DEPOSITS, LOANS, CASHBACK WHEEL ====================

app.get('/api/finance', authMiddleware, (req, res) => {
  const goals = db
    .prepare(
      `SELECT g.*, u.full_name as creator_name, u.username as creator_username
       FROM goals g JOIN users u ON g.creator_id = u.id
       WHERE g.is_shared = 1 OR g.creator_id = ?
       ORDER BY g.id DESC`
    )
    .all(req.user.id)
    .map((g) => {
      const contributors = db
        .prepare(
          `SELECT u.username, u.full_name, u.avatar_color, SUM(gc.amount) as total
           FROM goal_contributions gc JOIN users u ON gc.user_id = u.id
           WHERE gc.goal_id = ? GROUP BY gc.user_id ORDER BY total DESC`
        )
        .all(g.id);
      return { ...g, contributors };
    });

  const deposits = db
    .prepare(`SELECT * FROM deposits WHERE user_id = ? ORDER BY id DESC`)
    .all(req.user.id);

  const loans = db
    .prepare(`SELECT * FROM loans WHERE user_id = ? ORDER BY id DESC`)
    .all(req.user.id);

  res.json({ goals, deposits, loans, settings: getSettingsMap() });
});

app.post('/api/goals', authMiddleware, (req, res) => {
  const { title, emoji = '🎯', target_amount, currency = 'RUB', is_shared = true } = req.body || {};
  const target = Number(target_amount);
  if (!title || !Number.isFinite(target) || target <= 0) {
    return res.status(400).json({ error: 'Укажите название цели и сумму' });
  }
  const r = db
    .prepare(
      `INSERT INTO goals (creator_id, title, emoji, target_amount, currency, is_shared)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, String(title).slice(0, 60), String(emoji).slice(0, 8), target, currency, is_shared ? 1 : 0);
  res.json({ ok: true, id: Number(r.lastInsertRowid) });
});

app.post('/api/goals/:id/contribute', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Счёт заморожен' });
  const goal = db.prepare(`SELECT * FROM goals WHERE id = ?`).get(req.params.id);
  if (!goal) return res.status(404).json({ error: 'Копилка не найдена' });

  const amount = Number(req.body?.amount);
  const col = currencyColumn(goal.currency);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Неверная сумма' });

  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (user[col] < amount) return res.status(400).json({ error: 'Недостаточно средств' });

  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(amount, user.id);
  db.prepare(`UPDATE goals SET current_amount = ROUND(current_amount + ?, 2) WHERE id = ?`).run(amount, goal.id);
  db.prepare(`INSERT INTO goal_contributions (goal_id, user_id, amount) VALUES (?, ?, ?)`).run(goal.id, user.id, amount);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, NULL, ?, ?, 'goal_contrib', ?, ?, ?)`
  ).run(user.id, amount, goal.currency, `Взнос в копилку «${goal.title}»`, 'Общая цель друзей', goal.emoji);

  res.json({ ok: true });
});

app.post('/api/deposits', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Счёт заморожен' });
  const { title = 'Вклад «Близкий круг»', amount, currency = 'RUB' } = req.body || {};
  const numAmount = Number(amount);
  const col = currencyColumn(currency);
  if (!col || !Number.isFinite(numAmount) || numAmount < 100) {
    return res.status(400).json({ error: 'Минимальная сумма вклада — 100' });
  }
  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (user[col] < numAmount) return res.status(400).json({ error: 'Недостаточно средств' });

  const { deposit_apy } = getSettingsMap();
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(numAmount, user.id);
  const r = db
    .prepare(`INSERT INTO deposits (user_id, title, amount, currency, apy, accrued_interest) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(user.id, String(title).slice(0, 60), numAmount, currency, deposit_apy, Math.round(numAmount * (deposit_apy / 100 / 12) * 100) / 100);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, NULL, ?, ?, 'deposit_open', ?, ?, '🌱')`
  ).run(user.id, numAmount, currency, `Открытие вклада «${title}»`, `Ставка ${deposit_apy}% годовых`);

  res.json({ ok: true, id: Number(r.lastInsertRowid) });
});

app.post('/api/deposits/:id/close', authMiddleware, (req, res) => {
  const dep = db
    .prepare(`SELECT * FROM deposits WHERE id = ? AND user_id = ? AND status = 'active'`)
    .get(req.params.id, req.user.id);
  if (!dep) return res.status(404).json({ error: 'Вклад не найден' });

  const col = currencyColumn(dep.currency);
  const payout = Math.round((dep.amount + dep.accrued_interest) * 100) / 100;
  db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2) WHERE id = ?`).run(payout, req.user.id);
  db.prepare(`UPDATE deposits SET status = 'closed' WHERE id = ?`).run(dep.id);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (NULL, ?, ?, ?, 'deposit_claim', ?, ?, '💰')`
  ).run(req.user.id, payout, dep.currency, `Закрытие вклада «${dep.title}»`, `Включая проценты +${dep.accrued_interest} ${dep.currency}`);

  res.json({ ok: true, payout });
});

app.post('/api/loans', authMiddleware, (req, res) => {
  if (req.user.is_frozen) return res.status(403).json({ error: 'Счёт заморожен' });
  const { amount, currency = 'RUB' } = req.body || {};
  const numAmount = Number(amount);
  const col = currencyColumn(currency);
  if (!col || !Number.isFinite(numAmount) || numAmount < 500 || numAmount > 250000) {
    return res.status(400).json({ error: 'Сумма займа: от 500 до 250 000' });
  }
  const activeCount = db
    .prepare(`SELECT COUNT(*) as c FROM loans WHERE user_id = ? AND status = 'active'`)
    .get(req.user.id).c;
  if (activeCount >= 3) return res.status(400).json({ error: 'Максимум 3 активных займа одновременно' });

  const { loan_rate } = getSettingsMap();
  const totalDue = Math.round(numAmount * (1 + loan_rate / 100) * 100) / 100;

  db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2) WHERE id = ?`).run(numAmount, req.user.id);
  db.prepare(
    `INSERT INTO loans (user_id, principal, total_due, currency, interest_rate) VALUES (?, ?, ?, ?, ?)`
  ).run(req.user.id, numAmount, totalDue, currency, loan_rate);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (NULL, ?, ?, ?, 'loan_issue', 'Мгновенный займ Friends Bank', ?, '⚡')`
  ).run(req.user.id, numAmount, currency, `К возврату: ${totalDue} ${currency} (${loan_rate}%)`);

  res.json({ ok: true, total_due: totalDue });
});

app.post('/api/loans/:id/repay', authMiddleware, (req, res) => {
  const loan = db
    .prepare(`SELECT * FROM loans WHERE id = ? AND user_id = ? AND status = 'active'`)
    .get(req.params.id, req.user.id);
  if (!loan) return res.status(404).json({ error: 'Займ не найден' });

  const remaining = Math.round((loan.total_due - loan.paid_amount) * 100) / 100;
  const col = currencyColumn(loan.currency);
  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (user[col] < remaining) return res.status(400).json({ error: 'Недостаточно средств для погашения' });

  db.prepare(`UPDATE users SET ${col} = ROUND(${col} - ?, 2) WHERE id = ?`).run(remaining, user.id);
  db.prepare(`UPDATE loans SET paid_amount = total_due, status = 'paid' WHERE id = ?`).run(loan.id);

  db.prepare(
    `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
     VALUES (?, NULL, ?, ?, 'loan_repay', 'Погашение займа', 'Кредит полностью закрыт ✅', '✅')`
  ).run(user.id, remaining, loan.currency);

  res.json({ ok: true });
});

app.post('/api/wheel/spin', authMiddleware, (req, res) => {
  const prizes = [
    { label: '+150 ₽ на счёт', type: 'RUB', amount: 150, emoji: '' },
    { label: '+50 FC FriendCoins', type: 'FC', amount: 50, emoji: '' },
    { label: 'Кешбэк 10% Кафе и друзья', type: 'CATEGORY', category: 'Кафе и друзья 10%', emoji: '' },
    { label: '+500 ₽ Джекпот', type: 'RUB', amount: 500, emoji: '' },
    { label: '+120 FC FriendCoins', type: 'FC', amount: 120, emoji: '' },
    { label: 'Кешбэк 15% Путешествия', type: 'CATEGORY', category: 'Путешествия 15%', emoji: '' },
    { label: '+10 $ Бонус', type: 'USD', amount: 10, emoji: '' },
    { label: '+250 ₽ на счёт', type: 'RUB', amount: 250, emoji: '' },
  ];

  const idx = Math.floor(Math.random() * prizes.length);
  const prize = prizes[idx];

  if (prize.type === 'CATEGORY') {
    db.prepare(`UPDATE users SET cashback_category = ?, last_wheel_spin = datetime('now') WHERE id = ?`).run(
      prize.category,
      req.user.id
    );
  } else {
    const col = currencyColumn(prize.type);
    db.prepare(`UPDATE users SET ${col} = ROUND(${col} + ?, 2), last_wheel_spin = datetime('now') WHERE id = ?`).run(
      prize.amount,
      req.user.id
    );
    db.prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (NULL, ?, ?, ?, 'cashback', 'Выигрыш в Кешбэк-рулетке', ?, ?)`
    ).run(req.user.id, prize.amount, prize.type, prize.label, prize.emoji);
  }

  res.json({ ok: true, index: idx, prize });
});

// ==================== ADMIN PANEL ====================

app.get('/api/admin/overview', authMiddleware, adminMiddleware, (_req, res) => {
  const users = db
    .prepare(
      `SELECT id, username, full_name, phone, role, avatar_color, balance_rub, balance_usd, balance_fc, is_frozen, invited_by_code, created_at
       FROM users ORDER BY id DESC`
    )
    .all();

  const invites = db.prepare(`SELECT * FROM invite_codes ORDER BY id DESC`).all();

  const transactions = db
    .prepare(
      `SELECT t.*, fu.username as from_username, tu.username as to_username
       FROM transactions t
       LEFT JOIN users fu ON t.from_user_id = fu.id
       LEFT JOIN users tu ON t.to_user_id = tu.id
       ORDER BY t.id DESC LIMIT 100`
    )
    .all();

  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as total_users,
        ROUND(SUM(balance_rub), 2) as total_rub,
        ROUND(SUM(balance_usd), 2) as total_usd,
        ROUND(SUM(balance_fc), 2) as total_fc
       FROM users`
    )
    .get();

  const totalCards = db.prepare(`SELECT COUNT(*) as c FROM cards`).get().c;
  const activeLoans = db.prepare(`SELECT COUNT(*) as c FROM loans WHERE status = 'active'`).get().c;

  res.json({
    totals: { ...totals, total_cards: totalCards, active_loans: activeLoans },
    users,
    invites,
    transactions,
    settings: getSettingsMap(),
  });
});

app.post('/api/admin/invites', authMiddleware, adminMiddleware, (req, res) => {
  const { code, max_uses = 1, bonus_rub = 5000, bonus_usd = 25, bonus_fc = 100, note = '' } = req.body || {};
  const finalCode =
    String(code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '') ||
    `FRND-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  try {
    const r = db
      .prepare(
        `INSERT INTO invite_codes (code, created_by, max_uses, bonus_rub, bonus_usd, bonus_fc, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        finalCode,
        req.user.id,
        Math.max(1, Number(max_uses) || 1),
        Math.max(0, Number(bonus_rub) || 0),
        Math.max(0, Number(bonus_usd) || 0),
        Math.max(0, Number(bonus_fc) || 0),
        String(note).slice(0, 100)
      );
    const invite = db.prepare(`SELECT * FROM invite_codes WHERE id = ?`).get(Number(r.lastInsertRowid));
    res.json({ ok: true, invite });
  } catch {
    res.status(409).json({ error: 'Такой инвайт-код уже существует' });
  }
});

app.patch('/api/admin/invites/:id', authMiddleware, adminMiddleware, (req, res) => {
  const { is_active } = req.body || {};
  db.prepare(`UPDATE invite_codes SET is_active = ? WHERE id = ?`).run(is_active ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/users/:id/adjust', authMiddleware, adminMiddleware, (req, res) => {
  const { amount, currency = 'RUB', reason = 'Операция банка' } = req.body || {};
  const col = currencyColumn(currency);
  const numAmount = Number(amount);
  if (!col || !Number.isFinite(numAmount) || numAmount === 0) {
    return res.status(400).json({ error: 'Укажите ненулевую сумму и валюту' });
  }
  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });

  db.prepare(`UPDATE users SET ${col} = MAX(0, ROUND(${col} + ?, 2)) WHERE id = ?`).run(numAmount, target.id);

  if (numAmount > 0) {
    db.prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (NULL, ?, ?, ?, 'admin_credit', 'Зачисление от Friends Bank', ?, '🏛️')`
    ).run(target.id, numAmount, currency, String(reason).slice(0, 120));
  } else {
    db.prepare(
      `INSERT INTO transactions (from_user_id, to_user_id, amount, currency, type, title, comment, emoji)
       VALUES (?, NULL, ?, ?, 'admin_debit', 'Списание Friends Bank', ?, '🏛️')`
    ).run(target.id, Math.abs(numAmount), currency, String(reason).slice(0, 120));
  }

  res.json({ ok: true });
});

app.patch('/api/admin/users/:id', authMiddleware, adminMiddleware, (req, res) => {
  const { is_frozen, role } = req.body || {};
  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  if (target.id === req.user.id && is_frozen) {
    return res.status(400).json({ error: 'Нельзя заморозить самого себя' });
  }
  db.prepare(
    `UPDATE users SET is_frozen = COALESCE(?, is_frozen), role = COALESCE(?, role) WHERE id = ?`
  ).run(
    is_frozen !== undefined ? (is_frozen ? 1 : 0) : null,
    role === 'admin' || role === 'user' ? role : null,
    target.id
  );
  res.json({ ok: true });
});

app.put('/api/admin/settings', authMiddleware, adminMiddleware, (req, res) => {
  const allowed = [
    'usd_rate',
    'fc_rate',
    'deposit_apy',
    'loan_rate',
    'announcement',
    'maintenance_mode',
    'maintenance_message',
  ];
  const stmt = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      const val =
        key === 'maintenance_mode'
          ? req.body[key] === true || req.body[key] === '1' || req.body[key] === 1
            ? '1'
            : '0'
          : String(req.body[key]);
      stmt.run(key, val);
    }
  }
  res.json({ ok: true, settings: getSettingsMap() });
});

// ==================== APP RELEASES & LIVE AUTO-UPDATE ====================
app.get('/api/release/latest', (_req, res) => {
  const settings = getSettingsMap();
  const row = db
    .prepare(`SELECT id, version, title, changes_json, created_at FROM app_releases ORDER BY id DESC LIMIT 1`)
    .get();
  let changes = [];
  if (row) {
    try {
      changes = JSON.parse(row.changes_json || '[]');
    } catch {
      changes = [];
    }
  }
  res.json({
    release: row
      ? {
          id: row.id,
          version: row.version,
          title: row.title,
          changes,
          created_at: row.created_at,
        }
      : null,
    maintenance: {
      enabled: settings.maintenance_mode,
      message: settings.maintenance_message,
    },
  });
});

app.get('/api/admin/releases', authMiddleware, adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`SELECT id, version, title, changes_json, created_at FROM app_releases ORDER BY id DESC LIMIT 30`)
    .all();
  res.json({
    releases: rows.map((r) => ({
      id: r.id,
      version: r.version,
      title: r.title,
      changes: (() => {
        try {
          return JSON.parse(r.changes_json || '[]');
        } catch {
          return [];
        }
      })(),
      created_at: r.created_at,
    })),
  });
});

app.post('/api/admin/releases', authMiddleware, adminMiddleware, (req, res) => {
  const { version, title, changes } = req.body || {};
  const cleanVer = String(version || '').trim();
  const cleanTitle = String(title || '').trim();
  const list = Array.isArray(changes)
    ? changes.map((c) => String(c).trim()).filter(Boolean)
    : String(changes || '')
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean);

  if (!cleanVer || !cleanTitle || list.length === 0) {
    return res.status(400).json({ error: 'Укажите версию, заголовок и хотя бы одно изменение' });
  }

  const r = db
    .prepare(`INSERT INTO app_releases (version, title, changes_json) VALUES (?, ?, ?)`)
    .run(cleanVer, cleanTitle, JSON.stringify(list));

  res.status(201).json({
    ok: true,
    release: {
      id: Number(r.lastInsertRowid),
      version: cleanVer,
      title: cleanTitle,
      changes: list,
    },
  });
});

// Serve built frontend in production
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Friends Bank API running on http://localhost:${PORT}`);
});
