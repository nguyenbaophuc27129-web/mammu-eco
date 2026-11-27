// ============================================================
// Mầm Mù — Kết nối & khởi tạo SQLite (dùng node:sqlite sẵn có)
// ============================================================
'use strict';

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'mammu.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);

// Áp dụng schema (IF NOT EXISTS → an toàn khi chạy lại)
db.exec(fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8'));

// ---------- Migration cho DB cũ (đã tồn tại trước khi có cột user_id) ----------
for (const table of ['garden_posts', 'warranty_requests', 'inquiries']) {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL`);
  } catch (e) {
    if (!/duplicate column/i.test(e.message)) throw e;
  }
}

// ---------- Helper chung ----------
const q = {
  all:  (sql, ...params) => db.prepare(sql).all(...params),
  get:  (sql, ...params) => db.prepare(sql).get(...params),
  run:  (sql, ...params) => db.prepare(sql).run(...params),
};

function getSetting(key, fallback = '') {
  const row = q.get('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  q.run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now','localtime'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now','localtime')`,
    key, String(value ?? '')
  );
}

module.exports = { db, q, getSetting, setSetting, DB_PATH };
