// ============================================================
// API Admin — quản lý dữ liệu Mầm Mù (đăng nhập bằng session)
// ============================================================
'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { q, getSetting, setSetting } = require('../db');

function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, maxLen);
}

// ---------- Xác thực ----------
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ error: 'Chưa đăng nhập Admin.' });
  }
  next();
}

router.post('/login', (req, res) => {
  const username = cleanStr(req.body.username, 60);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!username || !password) return res.status(400).json({ error: 'Nhập đủ tên đăng nhập và mật khẩu.' });

  const user = q.get('SELECT * FROM admin_users WHERE username = ?', username);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' });
  }
  req.session.adminId = user.id;
  req.session.adminName = user.username;
  res.json({ ok: true, username: user.username });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ username: req.session.adminName });
});

router.post('/change-password', requireAdmin, (req, res) => {
  const current = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const next = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (next.length < 8) return res.status(400).json({ error: 'Mật khẩu mới cần tối thiểu 8 ký tự.' });
  const user = q.get('SELECT * FROM admin_users WHERE id = ?', req.session.adminId);
  if (!user || !bcrypt.compareSync(current, user.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  q.run('UPDATE admin_users SET password_hash = ? WHERE id = ?', bcrypt.hashSync(next, 10), user.id);
  res.json({ ok: true, message: 'Đã đổi mật khẩu.' });
});

// ---------- Tổng quan ----------
router.get('/overview', requireAdmin, (req, res) => {
  res.json({
    inquiriesNew: q.get(`SELECT COUNT(*) AS n FROM inquiries WHERE status='new'`).n,
    inquiriesTotal: q.get('SELECT COUNT(*) AS n FROM inquiries').n,
    warrantiesNew: q.get(`SELECT COUNT(*) AS n FROM warranty_requests WHERE status='new'`).n,
    warrantiesTotal: q.get('SELECT COUNT(*) AS n FROM warranty_requests').n,
    gardenPending: q.get(`SELECT COUNT(*) AS n FROM garden_posts WHERE status='pending'`).n,
    gardenApproved: q.get(`SELECT COUNT(*) AS n FROM garden_posts WHERE status='approved'`).n,
    hatchCount: q.get('SELECT COUNT(*) AS n FROM hatch_sessions').n,
    quizPlays: q.get('SELECT COUNT(*) AS n FROM quiz_results').n,
    usersTotal: q.get('SELECT COUNT(*) AS n FROM users').n,
    topCharacters: q.all(
      `SELECT c.name, c.rarity_label AS rarityLabel, COUNT(r.id) AS picks
         FROM quiz_results r JOIN characters c ON c.code = r.character_code
        GROUP BY r.character_code ORDER BY picks DESC LIMIT 6`
    ),
    recentInquiries: q.all(
      `SELECT id, type, name, contact, created_at AS createdAt FROM inquiries ORDER BY created_at DESC LIMIT 5`
    ),
  });
});

// ---------- Yêu cầu liên hệ ----------
router.get('/inquiries', requireAdmin, (req, res) => {
  const status = cleanStr(req.query.status, 20);
  const rows = status
    ? q.all(`SELECT * FROM inquiries WHERE status = ? ORDER BY created_at DESC LIMIT 200`, status)
    : q.all(`SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 200`);
  res.json(rows);
});

router.patch('/inquiries/:id', requireAdmin, (req, res) => {
  const status = cleanStr(req.body.status, 20);
  if (!['new', 'processing', 'done', 'spam'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
  }
  const r = q.run('UPDATE inquiries SET status = ? WHERE id = ?', status, Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
  res.json({ ok: true });
});

router.delete('/inquiries/:id', requireAdmin, (req, res) => {
  q.run('DELETE FROM inquiries WHERE id = ?', Number(req.params.id));
  res.json({ ok: true });
});

// ---------- Bảo hành ----------
router.get('/warranties', requireAdmin, (req, res) => {
  const status = cleanStr(req.query.status, 20);
  const rows = status
    ? q.all(`SELECT * FROM warranty_requests WHERE status = ? ORDER BY created_at DESC LIMIT 200`, status)
    : q.all(`SELECT * FROM warranty_requests ORDER BY created_at DESC LIMIT 200`);
  res.json(rows);
});

router.patch('/warranties/:id', requireAdmin, (req, res) => {
  const status = cleanStr(req.body.status, 20);
  const note = cleanStr(req.body.adminNote, 500);
  if (!['new', 'processing', 'replaced', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
  }
  const r = q.run(
    'UPDATE warranty_requests SET status = ?, admin_note = ? WHERE id = ?',
    status, note, Number(req.params.id)
  );
  if (!r.changes) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
  res.json({ ok: true });
});

// ---------- Khu vườn chung (duyệt bài) ----------
router.get('/garden', requireAdmin, (req, res) => {
  const status = cleanStr(req.query.status, 20);
  const rows = status
    ? q.all(
        `SELECT g.*, c.name AS characterName FROM garden_posts g
         LEFT JOIN characters c ON c.code = g.character_code
         WHERE g.status = ? ORDER BY g.created_at DESC LIMIT 200`, status)
    : q.all(
        `SELECT g.*, c.name AS characterName FROM garden_posts g
         LEFT JOIN characters c ON c.code = g.character_code
         ORDER BY g.created_at DESC LIMIT 200`);
  res.json(rows);
});

router.patch('/garden/:id', requireAdmin, (req, res) => {
  const status = cleanStr(req.body.status, 20);
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
  }
  const approvedAt = status === 'approved' ? `datetime('now','localtime')` : null;
  const r = approvedAt
    ? q.run(`UPDATE garden_posts SET status = ?, approved_at = ${approvedAt} WHERE id = ?`, status, Number(req.params.id))
    : q.run('UPDATE garden_posts SET status = ? WHERE id = ?', status, Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Không tìm thấy bài.' });
  res.json({ ok: true });
});

router.delete('/garden/:id', requireAdmin, (req, res) => {
  q.run('DELETE FROM garden_posts WHERE id = ?', Number(req.params.id));
  res.json({ ok: true });
});

// ---------- Đội ngũ (nhập tên thành viên) ----------
router.get('/team', requireAdmin, (req, res) => {
  res.json(q.all(`SELECT * FROM team_members ORDER BY sort_order, id`));
});

router.put('/team/:id', requireAdmin, (req, res) => {
  const memberName = cleanStr(req.body.memberName, 80);
  const nickname = cleanStr(req.body.nickname, 80);
  const description = cleanStr(req.body.description, 600);
  const r = q.run(
    `UPDATE team_members
        SET member_name = ?, nickname = ?, description = ?,
            updated_at = datetime('now','localtime')
      WHERE id = ?`,
    memberName, nickname, description, Number(req.params.id)
  );
  if (!r.changes) return res.status(404).json({ error: 'Không tìm thấy thành viên.' });
  res.json({ ok: true });
});

// ---------- Cài đặt site ----------
router.get('/settings', requireAdmin, (req, res) => {
  res.json(q.all(`SELECT key, value, updated_at AS updatedAt FROM settings ORDER BY key`));
});

router.put('/settings', requireAdmin, (req, res) => {
  const entries = req.body && typeof req.body === 'object' ? req.body : {};
  const ALLOWED = ['contact_email', 'contact_phone', 'contact_address', 'tiktok_url', 'instagram_url', 'facebook_url'];
  let updated = 0;
  for (const [k, v] of Object.entries(entries)) {
    if (!ALLOWED.includes(k)) continue;
    setSetting(k, cleanStr(v, 300));
    updated++;
  }
  if (!updated) return res.status(400).json({ error: 'Không có trường hợp lệ để lưu.' });
  res.json({ ok: true, message: `Đã lưu ${updated} cài đặt.` });
});

// ---------- Nhân vật ----------
router.get('/characters', requireAdmin, (req, res) => {
  res.json(q.all(`SELECT * FROM characters ORDER BY sort_order, id`));
});

router.put('/characters/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!q.get('SELECT id FROM characters WHERE id = ?', id)) {
    return res.status(404).json({ error: 'Không tìm thấy nhân vật.' });
  }
  q.run(
    `UPDATE characters
        SET name = ?, species = ?, tagline = ?, message = ?, appearance = ?, care_tip = ?,
            updated_at = datetime('now','localtime')
      WHERE id = ?`,
    cleanStr(req.body.name, 40),
    cleanStr(req.body.species, 80),
    cleanStr(req.body.tagline, 120),
    cleanStr(req.body.message, 1000),
    cleanStr(req.body.appearance, 400),
    cleanStr(req.body.careTip, 400),
    id
  );
  res.json({ ok: true });
});

// ---------- Sản phẩm / giá ----------
router.get('/products', requireAdmin, (req, res) => {
  res.json(q.all(`SELECT * FROM products ORDER BY sort_order, id`));
});

router.put('/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!q.get('SELECT id FROM products WHERE id = ?', id)) {
    return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  }
  const price = parseInt(req.body.price, 10);
  if (!Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: 'Giá không hợp lệ.' });
  }
  q.run(
    `UPDATE products
        SET name = ?, price = ?, unit_label = ?, description = ?, badge = ?,
            updated_at = datetime('now','localtime')
      WHERE id = ?`,
    cleanStr(req.body.name, 100),
    price,
    cleanStr(req.body.unitLabel, 60),
    cleanStr(req.body.description, 500),
    cleanStr(req.body.badge, 60),
    id
  );
  res.json({ ok: true });
});

// ---------- Người dùng đã đăng ký ----------
router.get('/users', requireAdmin, (req, res) => {
  res.json(q.all(
    `SELECT u.id, u.email, u.display_name, u.created_at,
            (SELECT COUNT(*) FROM garden_posts g      WHERE g.user_id = u.id) AS gardenCount,
            (SELECT COUNT(*) FROM warranty_requests w WHERE w.user_id = u.id) AS warrantyCount,
            (SELECT COUNT(*) FROM inquiries i         WHERE i.user_id = u.id) AS inquiryCount
       FROM users u
      ORDER BY u.created_at DESC
      LIMIT 500`
  ));
});

module.exports = router;
