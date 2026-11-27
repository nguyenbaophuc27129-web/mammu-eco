// Test end-to-end MVP Mầm Mù (chạy: node test-mvp.js trong khi server đang chạy)
'use strict';
const BASE = 'http://localhost:3000';
let cookie = '';
let pass = 0, fail = 0;

function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ FAIL: ' + name + (extra ? ' → ' + extra : '')); }
}

async function req(method, path, body, isForm) {
  const headers = {};
  if (cookie) headers['Cookie'] = cookie;
  let payload;
  if (isForm) { payload = body; }
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' });
  const setc = res.headers.get('set-cookie');
  if (setc) cookie = setc.split(';')[0];
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('json')) data = await res.json();
  else data = await res.text();
  return { status: res.status, data };
}

(async () => {
  console.log('--- 1. API công khai ---');
  let r = await req('GET', '/api/characters');
  ok('GET /api/characters → 6 đại sứ', r.status === 200 && r.data.length === 6, 'n=' + (r.data.length));
  ok('Loki là Secret 5%', r.data.some(c => c.code === 'loki' && c.rarity === 'secret' && c.dropRate === 5));
  ok('Sunny có stats_json', (r.data.find(c => c.code === 'sunny').stats_json || '').includes('Tốc độ lớn'));

  r = await req('GET', '/api/products');
  ok('GET /api/products → 3 gói giá', r.status === 200 && r.data.length === 3);
  ok('Giá bán lẻ 39.000đ', r.data.find(p => p.code === 'retail').price === 39000);

  r = await req('GET', '/api/team');
  ok('GET /api/team → 5 thành viên, tên trống', r.status === 200 && r.data.length === 5 && r.data.every(m => m.memberName === ''));

  r = await req('GET', '/api/settings');
  ok('Email thật mammu.eco@gmail.com', r.data.email === 'mammu.eco@gmail.com');
  ok('SĐT để trống (chờ Admin nhập)', r.data.phone === '');

  r = await req('GET', '/api/garden');
  ok('Khu vườn chung trống (không có dữ liệu giả)', r.status === 200 && r.data.total === 0 && r.data.posts.length === 0);

  console.log('--- 2. Form lưu database ---');
  r = await req('POST', '/api/inquiries', { type: 'wholesale', name: 'CLB STEM trường THPT', contact: 'clbstem@gmail.com', quantity: 100, message: 'Xin báo giá 100 quả cho hội thảo xanh' });
  ok('POST /api/inquiries lưu B2B', r.status === 201 && r.data.id > 0);
  r = await req('POST', '/api/inquiries', { type: 'b2c', name: '', contact: 'a@b.c' });
  ok('Chặn thiếu tên → 400', r.status === 400);
  r = await req('POST', '/api/inquiries', { type: 'wholesale', name: 'X', contact: 'y', quantity: null });
  ok('Chặn sỉ thiếu số lượng → 400', r.status === 400);

  r = await req('POST', '/api/garden', { name: 'Linh 12A1', characterCode: 'loki', wish: 'Ước được đậu nguyện vọng 1!' });
  ok('POST /api/garden → pending (chờ duyệt)', r.status === 201);
  r = await req('POST', '/api/garden', { name: '', wish: 'test' });
  ok('Chặn bài thiếu tên → 400', r.status === 400);
  r = await req('GET', '/api/garden');
  ok('Bài chờ duyệt KHÔNG hiện công khai', r.data.total === 0);

  // Bảo hành với ảnh thật (tạo ảnh PNG nhỏ)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const fd = new FormData();
  fd.append('name', 'Minh Anh'); fd.append('contact', 'minhanh@gmail.com');
  fd.append('plantedDate', '2026-11-10'); fd.append('description', '10 ngày chưa nảy mầm');
  fd.append('photo', new Blob([png], { type: 'image/png' }), 'mam.png');
  r = await req('POST', '/api/warranty', fd, true);
  ok('POST /api/warranty (multipart + ảnh)', r.status === 201 && r.data.id > 0);
  r = await req('POST', '/api/warranty', (() => { const f = new FormData(); f.append('name', 'x'); f.append('contact', 'y'); return f; })(), true);
  ok('Chặn bảo hành thiếu ảnh → 400', r.status === 400);

  r = await req('POST', '/api/track/quiz', { characterCode: 'mimi', anonId: 'anon-test' });
  ok('POST /api/track/quiz', r.status === 200);
  r = await req('POST', '/api/track/hatch', { anonId: 'anon-test', day1Date: '2026-11-19T08:00:00.000Z' });
  ok('POST /api/track/hatch', r.status === 200);
  r = await req('GET', '/api/stats/public');
  ok('Stats công khai: hatch=1, quiz=1', r.data.hatchCount === 1 && r.data.quizPlays === 1, JSON.stringify(r.data));

  console.log('--- 2b. Tài khoản người dùng ---');
  r = await req('POST', '/api/auth/register', { displayName: 'L', email: 'linh@mamu.vn', password: 'matkhau123' });
  ok('Chặn tên quá ngắn → 400', r.status === 400);
  r = await req('POST', '/api/auth/register', { displayName: 'Linh 12A2', email: 'linh@mamu.vn', password: 'ngan' });
  ok('Chặn mật khẩu ngắn → 400', r.status === 400);
  r = await req('POST', '/api/auth/register', { displayName: 'Linh 12A2', email: 'linh@mamu.vn', password: 'matkhau123' });
  ok('Đăng ký OK → tự đăng nhập', r.status === 201 && r.data.ok === true && r.data.name === 'Linh 12A2');
  r = await req('POST', '/api/auth/register', { displayName: 'Ai đó', email: 'LINH@mamu.vn', password: 'matkhau456' });
  ok('Email trùng (không phân biệt hoa thường) → 409', r.status === 409);
  r = await req('GET', '/api/auth/me');
  ok('/me đúng tên + email vừa đăng ký', r.data.loggedIn === true && r.data.name === 'Linh 12A2' && r.data.email === 'linh@mamu.vn');

  r = await req('POST', '/api/garden', { wish: 'Ước đậu đại học cùng mầm may mắn!', characterCode: 'loki' });
  ok('Gửi ước nguyện khi đăng nhập (không cần tên)', r.status === 201);
  r = await req('GET', '/api/me/garden');
  ok('/me/garden thấy bài của mình (pending, tên mặc định)', r.status === 200 && r.data.length === 1 && r.data[0].status === 'pending' && r.data[0].name === 'Linh 12A2');

  const png2 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const fd2 = new FormData();
  fd2.append('name', 'Linh 12A2'); fd2.append('contact', 'linh@mamu.vn');
  fd2.append('plantedDate', '2026-11-15'); fd2.append('description', '12 ngày chưa nảy mầm');
  fd2.append('photo', new Blob([png2], { type: 'image/png' }), 'mam2.png');
  r = await req('POST', '/api/warranty', fd2, true);
  ok('Gửi bảo hành khi đăng nhập', r.status === 201);
  r = await req('GET', '/api/me/warranties');
  ok('/me/warranties thấy yêu cầu gắn user (mới + có admin_note)', r.status === 200 && r.data.length === 1 && r.data[0].status === 'new' && 'adminNote' in r.data[0]);
  r = await req('GET', '/api/me/inquiries');
  ok('/me/inquiries trống (chưa gửi liên hệ)', r.status === 200 && r.data.length === 0);

  r = await req('POST', '/api/auth/login', { email: 'linh@mamu.vn', password: 'sai-roi' });
  ok('Sai mật khẩu người dùng → 401', r.status === 401);
  r = await req('POST', '/api/auth/logout');
  ok('Đăng xuất người dùng', r.status === 200);
  r = await req('GET', '/api/auth/me');
  ok('Sau đăng xuất /me loggedIn:false', r.data.loggedIn === false);
  r = await req('GET', '/api/me/garden');
  ok('Chặn /me/* khi chưa đăng nhập → 401', r.status === 401);
  r = await req('GET', '/api/admin/users');
  ok('Chặn danh sách người dùng khi chưa phải Admin → 401', r.status === 401);

  console.log('--- 3. Admin: xác thực ---');
  r = await req('GET', '/api/admin/overview');
  ok('Chặn admin chưa đăng nhập → 401', r.status === 401);
  r = await req('POST', '/api/admin/login', { username: 'admin', password: 'sai-roi' });
  ok('Sai mật khẩu → 401', r.status === 401);
  r = await req('POST', '/api/admin/login', { username: 'admin', password: 'mammu2026' });
  ok('Đăng nhập admin OK', r.status === 200 && r.data.ok === true);

  console.log('--- 4. Admin: quản lý ---');
  r = await req('GET', '/api/admin/overview');
  ok('Overview: 1 yêu cầu mới, 2 bảo hành mới, 2 chờ duyệt, 1 người dùng',
    r.data.inquiriesNew === 1 && r.data.warrantiesNew === 2 && r.data.gardenPending === 2 && r.data.usersTotal === 1);
  ok('Overview topCharacters có Mimi', r.data.topCharacters.some(c => c.name === 'Mimi' && c.picks === 1));

  r = await req('GET', '/api/admin/users');
  ok('Danh sách người dùng thấy tài khoản vừa đăng ký', r.status === 200 && r.data.length === 1 && r.data[0].email === 'linh@mamu.vn' && r.data[0].gardenCount === 1 && r.data[0].warrantyCount === 1);

  r = await req('PATCH', '/api/admin/garden/1', { status: 'approved' });
  ok('Duyệt bài khu vườn', r.status === 200 && r.data.ok);
  r = await req('GET', '/api/garden');
  ok('Bài đã duyệt hiện công khai', r.data.total === 1 && r.data.posts[0].name === 'Linh 12A1');

  r = await req('PATCH', '/api/admin/inquiries/1', { status: 'processing' });
  ok('Đổi trạng thái yêu cầu', r.status === 200);
  r = await req('PATCH', '/api/admin/warranties/1', { status: 'replaced' });
  ok('Đổi trạng thái bảo hành', r.status === 200);

  r = await req('GET', '/api/admin/warranties');
  ok('Danh sách bảo hành có ảnh /uploads/', r.data[0].photo_path.startsWith('/uploads/'));
  const photoPath = r.data[0].photo_path;
  const imgRes = await fetch(BASE + photoPath);
  ok('Ảnh upload serve được', imgRes.status === 200);

  r = await req('PUT', '/api/admin/team/1', { memberName: 'Nguyễn Minh Anh', nickname: 'Đầu bếp bã cà phê', description: 'Ép khuôn vỏ trứng.' });
  ok('Nhập tên thành viên', r.status === 200);
  r = await req('GET', '/api/team');
  ok('Trang công khai thấy tên mới', r.data[0].memberName === 'Nguyễn Minh Anh');

  r = await req('PUT', '/api/admin/settings', { contact_phone: '0987654321', facebook_url: 'https://facebook.com/MamMu.Eco' });
  ok('Lưu SĐT + Facebook vào settings', r.status === 200);
  r = await req('GET', '/api/settings');
  ok('Công khai thấy SĐT mới', r.data.phone === '0987654321');

  r = await req('PUT', '/api/admin/characters/1', { name: 'Sunny', species: 'Hướng Dương Lùn', tagline: 'Chiến thần năng lượng tích cực', message: 'Lời nhắn thử sửa.', appearance: 'x', careTip: 'y' });
  ok('Sửa nhân vật', r.status === 200);
  r = await req('GET', '/api/characters');
  ok('Nội dung nhân vật đã đổi', r.data.find(c => c.code === 'sunny').message === 'Lời nhắn thử sửa.');
  r = await req('PUT', '/api/admin/characters/1', { name: 'Sunny', species: 'Hướng Dương Lùn', tagline: 'Chiến thần năng lượng tích cực', message: '"Chào cậu! Tớ là Sunny đây. Cậu có để ý thân tớ luôn nghiêng về phía cửa sổ có ánh nắng không? Cuộc sống học đường đôi khi sẽ có những ngày âm u vì điểm số hay bài vở chất chồng, nhưng cậu không cần phải tỏa sáng rực rỡ ngay từ ngày đầu tiên đâu. Cứ giống như tớ, mỗi ngày kiên trì vươn về phía ánh sáng thêm 1 centimet thế là giỏi lắm rồi!"', appearance: 'Dấu hiệu: thân mầm mập mạp nhất hội, lá thật có lông tơ mịn, luôn nghiêng về phía nắng.', careTip: 'Mẹo nuôi: mê nắng — sau 2 tuần chôn cả vỏ trứng ra chậu lớn ngoài ban công để nở hoa vàng rực.' });
  ok('Khôi phục nội dung gốc Sunny', r.status === 200);

  r = await req('PUT', '/api/admin/products/1', { name: 'Trứng Mù Bán Lẻ', price: '41000', unitLabel: '/quả', description: 'test', badge: '' });
  ok('Sửa giá sản phẩm', r.status === 200);
  r = await req('GET', '/api/products');
  ok('Giá mới = 41.000đ', r.data.find(p => p.code === 'retail').price === 41000);
  await req('PUT', '/api/admin/products/1', { name: 'Trứng Mù Bán Lẻ', price: '39000', unitLabel: '/quả', description: 'Một quả trứng mù Zero-Waste đầy đủ để bắt đầu hành trình 7–14 ngày trên bàn học.', badge: '' });

  r = await req('POST', '/api/admin/change-password', { currentPassword: 'mammu2026', newPassword: 'quatest123' });
  ok('Đổi mật khẩu admin', r.status === 200);
  cookie = '';
  r = await req('POST', '/api/admin/login', { username: 'admin', password: 'quatest123' });
  ok('Đăng nhập bằng mật khẩu mới', r.status === 200);
  r = await req('POST', '/api/admin/change-password', { currentPassword: 'quatest123', newPassword: 'mammu2026' });
  ok('Đổi lại mật khẩu mặc định (cho demo)', r.status === 200);

  r = await req('POST', '/api/admin/logout');
  ok('Đăng xuất', r.status === 200);

  console.log('--- 5. Trang web tĩnh ---');
  for (const p of ['/', '/index.html', '/san-pham.html', '/tram-tham-tu.html', '/lien-he.html', '/doi-ngu.html', '/tai-khoan.html', '/admin.html', '/js/site.js']) {
    const res = await fetch(BASE + p);
    ok('GET ' + p + ' → 200', res.status === 200);
  }

  console.log('\n========== KẾT QUẢ: ' + pass + ' PASS / ' + fail + ' FAIL ==========');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('LỖI TEST:', e); process.exit(1); });
