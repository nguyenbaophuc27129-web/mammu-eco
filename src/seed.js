// ============================================================
// Mầm Mù — Seed dữ liệu THẬT của dự án (từ hồ sơ dự án & bộ IP nhóm tự thiết kế)
// Chỉ seed khi bảng còn trống → chạy lại an toàn, KHÔNG đè dữ liệu người dùng.
// Không có bất kỳ dữ liệu mock/giả nào ở đây.
// ============================================================
'use strict';

const bcrypt = require('bcryptjs');
const { db, q } = require('./db');

function seedSettings() {
  const count = q.get('SELECT COUNT(*) AS n FROM settings').n;
  if (count > 0) return;
  const defaults = {
    contact_email: 'mammu.eco@gmail.com',              // email thật của dự án
    contact_phone: '',                                  // chờ nhóm nhập qua Admin
    contact_address: 'Nhà sách trường & Cafe Đối tác Xanh (điểm ký gửi)',
    tiktok_url: 'https://www.tiktok.com/@MamMu.Eco',    // handle thật @MamMu.Eco
    instagram_url: 'https://www.instagram.com/MamMu.Eco',
    facebook_url: '',
  };
  const stmt = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)`
  );
  for (const [k, v] of Object.entries(defaults)) stmt.run(k, v);
}

function seedTeam() {
  const count = q.get('SELECT COUNT(*) AS n FROM team_members').n;
  if (count > 0) return;
  const rows = [
    ['RD', 'R&D — Nghiên cứu & Phát triển', 'Đầu bếp bã cà phê',
      'Ép khuôn vỏ trứng theo tỷ lệ vàng 60% giấy tái chế : 40% bã cà phê, phủ sáp ong giữ nước 14 ngày, thử nghiệm tỷ lệ nảy mầm >90%.', '🧪'],
    ['DM', 'D&M — Thiết kế & Truyền thông', 'Họa sĩ 6 Đại sứ',
      'Vẽ bộ IP 6 Đại sứ Mầm Xanh, thiết kế thẻ bài sưu tầm, mật thư Kraft, vận hành TikTok & Instagram @MamMu.Eco.', '🎨'],
    ['WEB', 'WEB — Công nghệ & Web-App', 'Kiến trúc sư số',
      'Xây website chính thức và Web-App "Trạm Thám Tử Mầm Xanh" đính kèm mã QR trên nắp trứng.', '💻'],
    ['FIN', 'FIN — Tài chính & Bán hàng', 'Người giữ ví 3 triệu',
      'Quản lý vốn góp 3.000.000đ, giá vốn 12.000đ/quả, kênh ký gửi nhà sách trường & cafe Đối tác Xanh.', '💰'],
    ['OPS', 'OPS — Vận hành & Đối tác Xanh', 'Nhà thu gom 0 đồng',
      'Thu gom bã cà phê từ quán cafe Đối tác Xanh và giấy vụn — nguyên liệu đầu vào chi phí 0 đồng, xử lý đơn B2B.', '♻️'],
  ];
  const stmt = db.prepare(
    `INSERT INTO team_members (role_code, role_title, nickname, description, emoji, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  rows.forEach((r, i) => stmt.run(r[0], r[1], r[2], r[3], r[4], i + 1));
}

function seedCharacters() {
  const count = q.get('SELECT COUNT(*) AS n FROM characters').n;
  if (count > 0) return;
  const rows = [
    ['sunny', 'Sunny', 'Hướng Dương Lùn', 'common', 'Common', 25,
      'Chiến thần năng lượng tích cực',
      '"Chào cậu! Tớ là Sunny đây. Cậu có để ý thân tớ luôn nghiêng về phía cửa sổ có ánh nắng không? Cuộc sống học đường đôi khi sẽ có những ngày âm u vì điểm số hay bài vở chất chồng, nhưng cậu không cần phải tỏa sáng rực rỡ ngay từ ngày đầu tiên đâu. Cứ giống như tớ, mỗi ngày kiên trì vươn về phía ánh sáng thêm 1 centimet thế là giỏi lắm rồi!"',
      'Dấu hiệu: thân mầm mập mạp nhất hội, lá thật có lông tơ mịn, luôn nghiêng về phía nắng.',
      'Mẹo nuôi: mê nắng — sau 2 tuần chôn cả vỏ trứng ra chậu lớn ngoài ban công để nở hoa vàng rực.',
      '[{"label":"Tốc độ lớn","value":100},{"label":"Độ hướng ngoại","value":100},{"label":"Sức bền","value":80}]',
      '#A8842A', 1],
    ['goldie', 'Goldie', 'Cúc Vạn Thọ Pháp', 'common', 'Common', 25,
      'Vệ tinh kiên cường mùa thi',
      '"Xin chào chủ nhân! Tớ là Goldie – kẻ sống sót mạnh mẽ nhất trong khu vườn này. Dù đất có hơi khô hay thời tiết thất thường, tớ vẫn cứ đâm chồi xanh tốt. Áp lực từ những kỳ thi sắp tới cũng giống như nắng gió thôi, nó không làm cậu gục ngã được đâu mà chỉ đang giúp cậu cắm một bộ rễ thật sâu và vững chãi hơn mỗi ngày!"',
      'Dấu hiệu: lá thật xẻ răng cưa sâu như chiếc lông vũ nhỏ, gốc thân ánh tím đỏ.',
      'Mẹo nuôi: không thích úng nước — chỉ cần tưới khi thấy mặt đất đã se khô thôi nha!',
      '[{"label":"Tốc độ lớn","value":100},{"label":"Độ lì đòn","value":100},{"label":"Chống áp lực","value":100}]',
      '#C4702E', 2],
    ['basi', 'Basi', 'Húng Quế Ngọt (Sweet Basil)', 'common', 'Common', 20,
      'Trạm sạc hương thơm giữa giờ ôn bài',
      '"Suỵt... Cậu đang căng thẳng vì đống đề cương trước mặt đúng không? Hãy thử dùng ngón tay chạm nhẹ vào chiếc lá bóng mượt của tớ, rồi đưa lên mũi hít một hơi thật sâu xem nào! Mùi tinh dầu thơm mát này là món quà tớ dành riêng cho cậu đấy. Bất cứ khi nào thấy quá tải, hãy dừng lại 30 giây và chạm vào tớ để sạc lại tâm trí nhé!"',
      'Dấu hiệu: lá bầu dục khum xuống như chiếc thìa nhỏ, bóng mượt, thơm ngay khi chạm tay.',
      'Mẹo nuôi: càng tỉa ngọn khi lớn, tớ càng đẻ nhiều nhánh xum xuê và thơm ngát!',
      '[{"label":"Tốc độ lớn","value":80},{"label":"Hương thơm","value":100},{"label":"Độ thư giãn","value":100}]',
      '#1F6B4A', 3],
    ['tomi', 'Tomi', 'Cà Chua Bi Tí Hon', 'rare', 'Rare', 15,
      'Người gieo trái ngọt thầm lặng',
      '"Chúc mừng cậu đã mở trúng thẻ HIẾM 15%! Tớ là Tomi. Khác với những loài hoa chỉ để ngắm, tớ lớn lên để kết thành những chùm quả ngọt lành. Cũng giống như những đêm cậu thức khuya giải đề lúc này vậy – có thể kết quả chưa thấy ngay ngày mai, nhưng mọi nỗ lực thầm lặng đều đang tích tụ lại để kết thành trái ngọt rực rỡ nhất!"',
      'Dấu hiệu: thân tím hồng phủ lông tơ trắng li ti, lá khía răng cưa nhẹ, mùi hăng ngai ngái đặc trưng.',
      'Mẹo nuôi: sau ngày 14 chuyển sang chậu đất lớn ngoài nắng — 2 tháng nữa là có cà chua bi!',
      '[{"label":"Độ hiếm","value":80},{"label":"Sự kiên nhẫn","value":100},{"label":"Quả ngọt","value":100}]',
      '#D95D78', 4],
    ['mimi', 'Mimi', 'Cây Xấu Hổ (Trinh Nữ)', 'rare', 'Rare', 10,
      'Nhà thấu cảm dịu dàng',
      '"Á! Đừng chạm mạnh, tớ ngại đấy! Bạn vừa mở trúng Mimi – nhân vật HIẾM chỉ 10% người chơi sở hữu! Cậu thấy không, khi cậu chạm vào, lá của tớ sẽ tự động khép cụp lại. Tớ muốn nhắn với những tâm hồn nhạy cảm rằng: Đôi khi khép mình lại một chút để nghỉ ngơi khi thế giới ngoài kia quá ồn ào là điều hoàn toàn bình thường. Khi nào thấy an toàn, mình lại bung lá tiếp nhé!"',
      'Dấu hiệu: lá kép nhỏ xíu như lông vũ, tự động cụp lại ngay khi đầu ngón tay chạm vào!',
      'Mẹo nuôi: đừng chọc cụp lá quá 5 lần/ngày — quay video thật xinh khoe lên TikTok thôi!',
      '[{"label":"Độ hiếm","value":90},{"label":"Phản xạ kỳ diệu","value":100},{"label":"Độ hướng nội","value":100}]',
      '#8A6BC7', 5],
    ['loki', 'Loki', 'Cỏ Bốn Lá May Mắn', 'secret', 'Secret SSR', 5,
      'Sứ giả phép màu — vía đậu nguyện vọng 1',
      '"TING TING! BẠN LÀ 1 TRONG 5% NGƯỜI CHƠI MAY MẮN NHẤT MỞ TRÚNG SECRET LOKI! Bốn phiến lá hình trái tim của tớ đại diện cho: Niềm Tin – Hy Vọng – Tình Yêu và Sự May Mắn. Tớ xuất hiện trên bàn học của cậu hôm nay như một lời khẳng định: Mọi sự chăm chỉ của cậu đã được vũ trụ ghi nhận, kỳ thi sắp tới chắc chắn sẽ vượt vũ môn thành công rực rỡ!"',
      'Dấu hiệu: 4 phiến lá hình trái tim đối xứng như chong chóng. Tối đến lá cụp xuống đi ngủ, sáng lại bung xòe đón nắng!',
      'Đặc quyền Secret: chụp ảnh thẻ bài cùng chậu Cỏ 4 Lá, đăng Story tag @MamMu.Eco để nhận quà bí mật!',
      '[{"label":"Độ hiếm","value":100},{"label":"May mắn","value":100},{"label":"Vía điểm 10","value":100}]',
      '#E8B84B', 6],
  ];
  const stmt = db.prepare(
    `INSERT INTO characters
       (code, name, species, rarity, rarity_label, drop_rate, tagline, message, appearance, care_tip, stats_json, color, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of rows) stmt.run(...r);
}

function seedProducts() {
  const count = q.get('SELECT COUNT(*) AS n FROM products').n;
  if (count > 0) return;
  const rows = [
    ['retail', 'Trứng Mù Bán Lẻ', 39000, '/quả',
      'Một quả trứng mù Zero-Waste đầy đủ để bắt đầu hành trình 7–14 ngày trên bàn học.',
      JSON.stringify([
        'Trứng mù vỏ bã cà phê + giấy tái chế, phủ sáp ong',
        'Viên nén xơ dừa + viên nang hạt giống bí mật',
        'Mật thư Kraft + thẻ QR vào Trạm Thám Tử',
        'Bảo hành Mầm Xanh 1 đổi 1 nếu hạt không nảy mầm',
      ]),
      '', 0, 1],
    ['combo', 'Combo Tam Đa Vượt Vũ Môn', 99000, '/combo 3 quả',
      'Ba quả trứng để sống thử cùng hội bạn thân — tương đương chỉ 33.000đ/quả.',
      JSON.stringify([
        '3 quả trứng mù ngẫu nhiên (70% Common · 25% Rare · 5% Secret)',
        'Tiết kiệm 18.000đ so với mua lẻ',
        '3 mật thư + 3 thẻ QR, rủ nhau "phá án" xem ai trúng Secret',
      ]),
      'Mua nhiều tiết kiệm hơn', 1, 2],
    ['wholesale', 'Đơn Sỉ B2B — Quà Tặng ESG', 28000, '/quả (từ 50 quả)',
      'Quà tặng sự kiện xanh in logo doanh nghiệp/trường học, kèm thông điệp thương hiệu riêng.',
      JSON.stringify([
        'In logo trên nhãn Kraft và mật thư theo yêu cầu',
        'Kèm báo cáo ESG mini — quà sự kiện thân thiện môi trường',
        'Giao theo đợt, hỗ trợ setup góc trải nghiệm tại sự kiện',
      ]),
      'Dành cho doanh nghiệp & trường học', 0, 3],
  ];
  const stmt = db.prepare(
    `INSERT INTO products
       (code, name, price, unit_label, description, features, badge, is_featured, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of rows) stmt.run(...r);
}

function seedAdmin() {
  const count = q.get('SELECT COUNT(*) AS n FROM admin_users').n;
  if (count > 0) return;
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'mammu2026';
  q.run('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)',
    username, bcrypt.hashSync(password, 10));
  console.log('  → Tài khoản Admin mặc định:  ' + username + ' / ' + password);
  console.log('  ⚠ Hãy đăng nhập Admin và ĐỔI MẬT KHẨU ngay sau khi chạy website!');
}

function runAllSeed() {
  seedSettings();
  seedTeam();
  seedCharacters();
  seedProducts();
  seedAdmin();
}

module.exports = { runAllSeed };

// Cho phép chạy trực tiếp: node src/seed.js
if (require.main === module) {
  console.log('Seed dữ liệu thật của dự án vào ' + require('./db').DB_PATH);
  runAllSeed();
  console.log('Xong.');
}
