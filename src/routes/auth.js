// ============================================================
// API tài khoản người dùng — đăng ký / đăng nhập (session riêng với Admin)
// ============================================================
'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { q } = require('../db');

// ---------- Helper chung (giống các route khác) ----------
function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, maxLen);
}

// Chống spam đơn giản: mỗi IP tối đa N lần / phút (giống public.js)
const rateBucket = new Map();
function rateLimit(req, res, max = 5) {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const windowMs = 60_000;
  const arr = (rateBucket.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    res.status(429).json({ error: 'Bạn thao tác quá nhanh, vui lòng đợi một phút rồi thử lại.' });
    return false;
  }
  arr.push(now);
  rateBucket.set(key, arr);
  if (rateBucket.size > 5000) rateBucket.clear();
  return true;
}

// ---------- Middleware yêu cầu đã đăng nhập (tài khoản người dùng) ----------
function requireUser(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Bạn cần đăng nhập tài khoản trước.' });
  }
  next();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Đăng ký ----------
router.post('/register', (req, res) => {
  if (!rateLimit(req, res, 5)) return;
  const displayName = cleanStr(req.body.displayName, 50);
  const email = cleanStr(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (displayName.length < 2) return res.status(400).json({ error: 'Tên hiển thị cần từ 2 đến 50 ký tự.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Email chưa hợp lệ, bạn kiểm tra lại nhé!' });
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Mật khẩu cần từ 8 đến 72 ký tự.' });
  }
  if (q.get('SELECT id FROM users WHERE email = ?', email)) {
    return res.status(409).json({ error: 'Email này đã được đăng ký.' });
  }

  const r = q.run(
    'INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?)',
    email, displayName, bcrypt.hashSync(password, 10)
  );
  const user = q.get('SELECT id, email, display_name FROM users WHERE id = ?', Number(r.lastInsertRowid));
  req.session.userId = user.id;
  req.session.userName = user.display_name;
  res.status(201).json({ ok: true, name: user.display_name, email: user.email });
});

// ---------- Đăng nhập ----------
router.post('/login', (req, res) => {
  if (!rateLimit(req, res, 5)) return;
  const email = cleanStr(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const user = q.get('SELECT * FROM users WHERE email = ?', email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Sai email hoặc mật khẩu.' });
  }
  req.session.userId = user.id;
  req.session.userName = user.display_name;
  res.json({ ok: true, name: user.display_name, email: user.email });
});

// ---------- Đăng xuất ----------
// Chỉ xoá userId của người dùng, KHÔNG destroy session để không đá ngã
// phiên Admin đang dùng chung cookie trong cùng trình duyệt.
router.post('/logout', (req, res) => {
  delete req.session.userId;
  delete req.session.userName;
  res.json({ ok: true });
});

// ---------- Thông tin tài khoản hiện tại (luôn trả 200) ----------
router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) return res.json({ loggedIn: false });
  const user = q.get('SELECT email, display_name FROM users WHERE id = ?', req.session.userId);
  if (!user) {
    delete req.session.userId;
    delete req.session.userName;
    return res.json({ loggedIn: false });
  }
  res.json({ loggedIn: true, name: user.display_name, email: user.email });
});

// ---------- Đổi mật khẩu ----------
router.post('/change-password', requireUser, (req, res) => {
  const current = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const next = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (next.length < 8 || next.length > 72) {
    return res.status(400).json({ error: 'Mật khẩu mới cần từ 8 đến 72 ký tự.' });
  }
  const user = q.get('SELECT * FROM users WHERE id = ?', req.session.userId);
  if (!user || !bcrypt.compareSync(current, user.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  q.run('UPDATE users SET password_hash = ? WHERE id = ?', bcrypt.hashSync(next, 10), user.id);
  res.json({ ok: true, message: 'Đã đổi mật khẩu.' });
});

module.exports = { router, requireUser };
