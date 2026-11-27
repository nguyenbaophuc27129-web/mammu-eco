// ============================================================
// MẦM MÙ — Eco Blind Egg | Server MVP (Express + SQLite)
// Chạy:  npm start   →  http://localhost:3000
// Admin: http://localhost:3000/admin.html
// ============================================================
'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const multer = require('multer');

const { runAllSeed } = require('./src/seed');
const publicApi = require('./src/routes/public');
const adminApi = require('./src/routes/admin');
const authApi = require('./src/routes/auth').router;

const PORT = process.env.PORT || 3000;
const app = express();

// ---------- Seed dữ liệu thật (bỏ qua nếu đã có) ----------
runAllSeed();

// ---------- Upload ảnh bảo hành ----------
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      const ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
      cb(null, `warranty-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.mimetype)) cb(null, true);
    else cb(new Error('Chỉ chấp nhận ảnh JPG/PNG/WEBP/HEIC'));
  },
});

// ---------- Middleware ----------
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'mammu-mvp-secret-dodoi',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }, // 8 giờ
}));

// Gắn multer cho endpoint bảo hành (dùng trong public router qua req.app)
app.set('warrantyUpload', upload.single('photo'));

// ---------- API ----------
app.use('/api', publicApi);
app.use('/api/auth', authApi);
app.use('/api/admin', adminApi);

// ---------- Trang web tĩnh ----------
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
  },
}));

// /admin → admin.html
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

// 404 JSON cho API, HTML cho web
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Không tìm thấy API' });
  res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Xử lý lỗi (bao gồm lỗi multer)
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.message && err.message.includes('ảnh') ? 400 : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.message || 'Lỗi máy chủ' });
});

app.listen(PORT, () => {
  console.log('');
  console.log('  🌱  MẦM MÙ — Eco Blind Egg | MVP đã chạy!');
  console.log('  ─────────────────────────────────────────');
  console.log('  Website : http://localhost:' + PORT);
  console.log('  Admin   : http://localhost:' + PORT + '/admin.html');
  console.log('  Database: data/mammu.db (SQLite)');
  console.log('');
});
