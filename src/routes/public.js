// ============================================================
// API công khai cho website Mầm Mù
// ============================================================
'use strict';

const express = require('express');
const router = express.Router();
const { q, getSetting } = require('../db');
const { requireUser } = require('./auth');

// ---------- Helper ----------
function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, maxLen);
}

function cleanInt(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Chống spam đơn giản: mỗi IP tối đa N lần POST / phút trên endpoint nhạy cảm
const rateBucket = new Map();
function rateLimit(req, res, max = 5) {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const windowMs = 60_000;
  const arr = (rateBucket.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    res.status(429).json({ error: 'Bạn gửi quá nhanh, vui lòng đợi một phút rồi thử lại.' });
    return false;
  }
  arr.push(now);
  rateBucket.set(key, arr);
  if (rateBucket.size > 5000) rateBucket.clear();
  return true;
}

// ---------- Cài đặt công khai (liên hệ + mạng xã hội) ----------
router.get('/settings', (req, res) => {
  res.json({
    email: getSetting('contact_email'),
    phone: getSetting('contact_phone'),
    address: getSetting('contact_address'),
    tiktok: getSetting('tiktok_url'),
    instagram: getSetting('instagram_url'),
    facebook: getSetting('facebook_url'),
  });
});

// ---------- 6 Đại sứ Mầm Xanh ----------
router.get('/characters', (req, res) => {
  const rows = q.all(
    `SELECT code, name, species, rarity, rarity_label AS rarityLabel, drop_rate AS dropRate,
            tagline, message, appearance, care_tip AS careTip, stats_json, color
       FROM characters
      WHERE is_active = 1
      ORDER BY sort_order, id`
  );
  res.json(rows);
});

// ---------- Gói sản phẩm / giá ----------
router.get('/products', (req, res) => {
  const rows = q.all(
    `SELECT code, name, price, unit_label AS unitLabel, description, features, badge,
            is_featured AS isFeatured
       FROM products
      WHERE is_active = 1
      ORDER BY sort_order, id`
  );
  res.json(rows.map((r) => ({ ...r, features: JSON.parse(r.features || '[]') })));
});

// ---------- Đội ngũ ----------
router.get('/team', (req, res) => {
  const rows = q.all(
    `SELECT role_code AS roleCode, role_title AS roleTitle, nickname, description,
            member_name AS memberName, emoji
       FROM team_members
      ORDER BY sort_order, id`
  );
  res.json(rows);
});

// ---------- Khu vườn chung ----------
router.get('/garden', (req, res) => {
  const posts = q.all(
    `SELECT g.id, g.name, g.character_code AS characterCode, g.wish, g.created_at AS createdAt,
            c.name AS characterName, c.rarity_label AS rarityLabel
       FROM garden_posts g
       LEFT JOIN characters c ON c.code = g.character_code
      WHERE g.status = 'approved'
      ORDER BY g.created_at DESC
      LIMIT 60`
  );
  const total = q.get(`SELECT COUNT(*) AS n FROM garden_posts WHERE status = 'approved'`).n;
  res.json({ posts, total });
});

router.post('/garden', (req, res) => {
  if (!rateLimit(req, res, 3)) return;
  const wish = cleanStr(req.body.wish, 160);
  const characterCode = cleanStr(req.body.characterCode, 24);
  let name = cleanStr(req.body.name, 24);
  const userId = req.session && req.session.userId ? req.session.userId : null;

  // Đã đăng nhập mà để trống tên → dùng tên hiển thị của tài khoản làm mặc định
  if (!name && userId) {
    const u = q.get('SELECT display_name FROM users WHERE id = ?', userId);
    if (u) name = cleanStr(u.display_name, 24);
  }
  if (!name) return res.status(400).json({ error: 'Vui lòng cho Mầm Mù biết tên bạn nhé!' });
  if (!wish || wish.length < 4) return res.status(400).json({ error: 'Lời ước nguyện còn ngắn quá (tối thiểu 4 ký tự).' });

  let charCode = '';
  if (characterCode) {
    const c = q.get('SELECT code FROM characters WHERE code = ? AND is_active = 1', characterCode);
    if (!c) return res.status(400).json({ error: 'Đại sứ không tồn tại.' });
    charCode = c.code;
  }
  q.run(
    `INSERT INTO garden_posts (name, character_code, wish, user_id) VALUES (?, ?, ?, ?)`,
    name, charCode, wish, userId
  );
  res.status(201).json({
    ok: true,
    message: 'Ước nguyện đã được gieo xuống! Sau khi Ban vận hành duyệt, bài sẽ nảy mầm trên Khu vườn chung.',
  });
});

// ---------- Form Liên hệ (B2C/B2B/Ký gửi/Đối tác) ----------
const INQUIRY_TYPES = ['b2c', 'wholesale', 'consignment', 'partner', 'other'];
router.post('/inquiries', (req, res) => {
  if (!rateLimit(req, res, 3)) return;
  const type = INQUIRY_TYPES.includes(req.body.type) ? req.body.type : 'other';
  const name = cleanStr(req.body.name, 120);
  const contact = cleanStr(req.body.contact, 120);
  const message = cleanStr(req.body.message, 2000);
  const quantity = cleanInt(req.body.quantity);

  if (!name) return res.status(400).json({ error: 'Vui lòng điền Tên / Tổ chức.' });
  if (!contact) return res.status(400).json({ error: 'Vui lòng điền Zalo hoặc Email để Mầm Mù phản hồi.' });
  if (req.body.type === 'wholesale' && !quantity) {
    return res.status(400).json({ error: 'Đơn sỉ cần điền số lượng (tối thiểu 50 quả).' });
  }

  const userId = req.session && req.session.userId ? req.session.userId : null;
  const r = q.run(
    `INSERT INTO inquiries (type, name, contact, quantity, message, user_id) VALUES (?, ?, ?, ?, ?, ?)`,
    type, name, contact, quantity, message, userId
  );
  res.status(201).json({ ok: true, id: Number(r.lastInsertRowid), message: 'Tin nhắn đã được gieo xuống! Mầm Mù sẽ phản hồi trong 24 giờ.' });
});

// ---------- Bảo hành Mầm Xanh (kèm ảnh) ----------
router.post('/warranty', (req, res) => {
  if (!rateLimit(req, res, 3)) return;
  const upload = req.app.get('warrantyUpload');
  upload(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Ảnh không hợp lệ.' });

    const name = cleanStr(req.body.name, 120);
    const contact = cleanStr(req.body.contact, 120);
    const plantedDate = cleanStr(req.body.plantedDate, 20);
    const description = cleanStr(req.body.description, 1500);
    if (!name) return res.status(400).json({ error: 'Vui lòng điền tên của bạn.' });
    if (!contact) return res.status(400).json({ error: 'Vui lòng điền Zalo/Email liên hệ.' });
    if (!req.file) return res.status(400).json({ error: 'Vui lòng đính kèm ảnh chậu mầm để xác nhận.' });

    const userId = req.session && req.session.userId ? req.session.userId : null;
    const r = q.run(
      `INSERT INTO warranty_requests (name, contact, planted_date, description, photo_path, user_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      name, contact, plantedDate, description, '/uploads/' + req.file.filename, userId
    );
    res.status(201).json({ ok: true, id: Number(r.lastInsertRowid), message: 'Đã nhận yêu cầu! Đội Bảo hành Mầm Xanh sẽ phản hồi trong 24 giờ.' });
  });
});

// ---------- Theo dõi trải nghiệm (thống kê) ----------
router.post('/track/quiz', (req, res) => {
  const characterCode = cleanStr(req.body.characterCode, 24);
  const anonId = cleanStr(req.body.anonId, 64);
  if (!q.get('SELECT code FROM characters WHERE code = ?', characterCode)) {
    return res.status(400).json({ error: 'Nhân vật không tồn tại.' });
  }
  q.run('INSERT INTO quiz_results (character_code, anon_id) VALUES (?, ?)', characterCode, anonId);
  res.json({ ok: true });
});

router.post('/track/hatch', (req, res) => {
  const day1 = cleanStr(req.body.day1Date, 20);
  const anonId = cleanStr(req.body.anonId, 64);
  if (!/^\d{4}-\d{2}-\d{2}/.test(day1)) return res.status(400).json({ error: 'Ngày không hợp lệ.' });
  q.run('INSERT INTO hatch_sessions (anon_id, day1_date) VALUES (?, ?)', anonId, day1.slice(0, 10));
  res.json({ ok: true });
});

// ---------- Dữ liệu của tài khoản người dùng (yêu cầu đăng nhập) ----------
// Bài ước nguyện của tôi — mọi trạng thái + tên đại sứ
router.get('/me/garden', requireUser, (req, res) => {
  const rows = q.all(
    `SELECT g.id, g.name, g.character_code AS characterCode, g.wish, g.status,
            g.created_at AS createdAt, g.approved_at AS approvedAt,
            c.name AS characterName, c.rarity_label AS rarityLabel
       FROM garden_posts g
       LEFT JOIN characters c ON c.code = g.character_code
      WHERE g.user_id = ?
      ORDER BY g.created_at DESC
      LIMIT 100`,
    req.session.userId
  );
  res.json(rows);
});

// Yêu cầu bảo hành của tôi — kèm ghi chú xử lý của Admin (không trả photo_path công khai)
router.get('/me/warranties', requireUser, (req, res) => {
  const rows = q.all(
    `SELECT id, name, contact, planted_date AS plantedDate, description, status,
            admin_note AS adminNote, created_at AS createdAt
       FROM warranty_requests
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 100`,
    req.session.userId
  );
  res.json(rows);
});

// Đơn liên hệ của tôi
router.get('/me/inquiries', requireUser, (req, res) => {
  const rows = q.all(
    `SELECT id, type, name, contact, quantity, status, created_at AS createdAt
       FROM inquiries
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 100`,
    req.session.userId
  );
  res.json(rows);
});

// ---------- Số liệu công khai (đồng hồ cộng đồng) ----------
router.get('/stats/public', (req, res) => {
  res.json({
    hatchCount: q.get('SELECT COUNT(*) AS n FROM hatch_sessions').n,
    quizPlays: q.get('SELECT COUNT(*) AS n FROM quiz_results').n,
    gardenPosts: q.get(`SELECT COUNT(*) AS n FROM garden_posts WHERE status='approved'`).n,
  });
});

module.exports = router;
