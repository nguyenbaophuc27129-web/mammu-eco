-- ============================================================
-- MẦM MÙ — Eco Blind Egg | Cơ sở dữ liệu SQLite (MVP)
-- SQLite: mỗi bảng dùng IF NOT EXISTS để khởi tạo an toàn
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- Cài đặt site (SĐT, email, địa chỉ, mạng xã hội...) — quản lý qua Admin
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Đội ngũ 5 vai trò (tên thành viên nhập qua Admin)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS team_members (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  role_code    TEXT NOT NULL UNIQUE,          -- RD, DM, WEB, FIN, OPS
  role_title   TEXT NOT NULL,                 -- R&D — Nghiên cứu & Phát triển
  nickname     TEXT NOT NULL DEFAULT '',      -- "Đầu bếp bã cà phê"
  description  TEXT NOT NULL DEFAULT '',
  member_name  TEXT NOT NULL DEFAULT '',      -- tên thật, điền qua Admin
  emoji        TEXT NOT NULL DEFAULT '🌱',
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- 6 Đại sứ Mầm Xanh (nhân vật bộ sưu tập Season 1)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS characters (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT NOT NULL UNIQUE,         -- sunny, goldie, basi, tomi, mimi, loki
  name          TEXT NOT NULL,                -- Sunny
  species       TEXT NOT NULL,                -- Hướng Dương Lùn
  rarity        TEXT NOT NULL CHECK (rarity IN ('common','rare','secret')),
  rarity_label  TEXT NOT NULL,                -- Common / Rare / Secret SSR
  drop_rate     REAL NOT NULL,                -- 25 (%)
  tagline       TEXT NOT NULL DEFAULT '',     -- "Chiến thần năng lượng"
  message       TEXT NOT NULL DEFAULT '',     -- lời nhắn chữa lành
  appearance    TEXT NOT NULL DEFAULT '',     -- dấu hiệu nhận diện (phá án ngày 7)
  care_tip      TEXT NOT NULL DEFAULT '',     -- mẹo chăm sóc
  stats_json    TEXT NOT NULL DEFAULT '[]',   -- [{"label":"Tốc độ lớn","value":100}]
  color         TEXT NOT NULL DEFAULT '#3E9B6C',
  is_active     INTEGER NOT NULL DEFAULT 1,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Gói sản phẩm / giá bán
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT NOT NULL UNIQUE,        -- retail, combo, wholesale
  name           TEXT NOT NULL,
  price          INTEGER NOT NULL,            -- VND
  unit_label     TEXT NOT NULL DEFAULT '',    -- "/quả", "/combo 3 quả"...
  description    TEXT NOT NULL DEFAULT '',
  features       TEXT NOT NULL DEFAULT '[]',  -- JSON array
  badge          TEXT NOT NULL DEFAULT '',    -- nhãn nổi bật
  is_featured    INTEGER NOT NULL DEFAULT 0,
  is_active      INTEGER NOT NULL DEFAULT 1,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  updated_at     TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Yêu cầu từ form Liên hệ (B2C / B2B sỉ / Ký gửi / Đối tác Xanh / Khác)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inquiries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL, -- tài khoản người dùng (nếu đã đăng nhập)
  type       TEXT NOT NULL,                   -- b2c | wholesale | consignment | partner | other
  name       TEXT NOT NULL,                   -- tên / tổ chức
  contact    TEXT NOT NULL,                   -- Zalo / email
  quantity   INTEGER,                         -- số lượng (B2B)
  message    TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','processing','done','spam')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Yêu cầu Bảo hành Mầm Xanh (1 đổi 1) — kèm ảnh mầm
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS warranty_requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL, -- tài khoản người dùng (nếu đã đăng nhập)
  name        TEXT NOT NULL,
  contact     TEXT NOT NULL,
  planted_date TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  photo_path  TEXT NOT NULL DEFAULT '',       -- /uploads/xxx.jpg
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','processing','replaced','rejected')),
  admin_note  TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Khu vườn chung — bài ước nguyện cộng đồng (Admin duyệt trước khi hiện)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS garden_posts (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL, -- tài khoản người dùng (nếu đã đăng nhập)
  name           TEXT NOT NULL,               -- tên hiển thị (tối đa 24 ký tự)
  character_code TEXT NOT NULL DEFAULT '',    -- đại sứ chọn kèm
  wish           TEXT NOT NULL,               -- lời ước nguyện (tối đa 160 ký tự)
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at     TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  approved_at    TEXT
);

-- ------------------------------------------------------------
-- Theo dõi trải nghiệm (thống kê MVP): bấm "tôi vừa tưới nước", kết quả quiz
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hatch_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  anon_id    TEXT NOT NULL DEFAULT '',
  day1_date  TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  character_code TEXT NOT NULL,
  anon_id        TEXT NOT NULL DEFAULT '',
  created_at     TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Tài khoản Admin
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ------------------------------------------------------------
-- Tài khoản người dùng (khách mua đăng ký bằng email + mật khẩu)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ------------------------------------------------------------
-- Index tối ưu truy vấn
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_inquiries_status   ON inquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_warranty_status    ON warranty_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_garden_status      ON garden_posts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_char          ON quiz_results(character_code);
CREATE INDEX IF NOT EXISTS idx_garden_user        ON garden_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_warranty_user      ON warranty_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_user       ON inquiries(user_id);
