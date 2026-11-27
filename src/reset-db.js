// Xoá file DB và tạo lại từ đầu (dữ liệu JSON/Khu vườn/Yêu cầu sẽ mất!)
'use strict';
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'mammu.db');

for (const suffix of ['', '-wal', '-shm']) {
  const f = DB_PATH + suffix;
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

require('./db');
require('./seed').runAllSeed();
console.log('Đã tạo lại database tại ' + DB_PATH);
