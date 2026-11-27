// ============================================================
// Mầm Mù — JS dùng chung cho mọi trang (gọi API dữ liệu thật từ backend)
// ============================================================
'use strict';

window.MM = (() => {
  // ---------- Fetch JSON ----------
  async function api(path, options) {
    const res = await fetch('/api' + path, options);
    let data = null;
    try { data = await res.json(); } catch { /* bỏ qua */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Lỗi ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function apiPost(path, payload) {
    return api(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
    });
  }

  // ---------- Escape HTML (an toàn XSS) ----------
  function esc(s) {
    return String(s ?? '')
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }

  // ---------- Định dạng ----------
  function fmtVnd(n) {
    return new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + 'đ';
  }

  function timeAgo(sqlDate) {
    const d = new Date(String(sqlDate).replace(' ', 'T'));
    if (isNaN(d)) return '';
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'vừa xong';
    if (diff < 3600) return Math.floor(diff / 60) + ' phút trước';
    if (diff < 86400) return Math.floor(diff / 3600) + ' giờ trước';
    if (diff < 604800) return Math.floor(diff / 86400) + ' ngày trước';
    return d.toLocaleDateString('vi-VN');
  }

  // ---------- Định danh ẩn danh (thống kê trải nghiệm) ----------
  function anonId() {
    let id = localStorage.getItem('mm_anon_id');
    if (!id) {
      id = 'anon-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('mm_anon_id', id);
    }
    return id;
  }

  // ---------- Nạp cài đặt liên hệ + social vào trang ----------
  let settingsCache = null;
  async function loadSettings() {
    if (settingsCache) return settingsCache;
    settingsCache = await api('/settings').catch(() => ({}));
    // Đổ vào thẻ [data-mm-setting]
    document.querySelectorAll('[data-mm-setting]').forEach((el) => {
      const key = el.getAttribute('data-mm-setting');
      const val = settingsCache[key] || '';
      if (val) el.textContent = val;
    });
    // Social link [data-mm-social="tiktok|instagram|facebook"]
    document.querySelectorAll('[data-mm-social]').forEach((a) => {
      const key = a.getAttribute('data-mm-social');
      const val = settingsCache[key] || '';
      const fallback = a.getAttribute('data-mm-fallback') || '#';
      a.href = val || fallback;
      a.style.display = (val || fallback !== '#') ? '' : 'none';
    });
    // Email link
    document.querySelectorAll('[data-mm-emaillink]').forEach((a) => {
      const email = settingsCache.email || '';
      if (email) a.href = 'mailto:' + email;
    });
    return settingsCache;
  }

  // ---------- Tài khoản người dùng (đăng nhập / đăng ký) ----------
  let user = null; // { name, email } khi đã đăng nhập
  async function loadAuth() {
    try {
      const me = await api('/auth/me');
      user = me.loggedIn ? { name: me.name, email: me.email } : null;
    } catch { user = null; }
    document.querySelectorAll('[data-mm-account]').forEach((a) => {
      if (user) {
        const short = user.name.length > 16 ? user.name.slice(0, 15) + '…' : user.name;
        a.textContent = '🌱 ' + short;
      } else {
        a.textContent = 'Đăng nhập';
      }
    });
    return user;
  }

  // ---------- Bộ SVG avatar 6 Đại sứ (bộ IP nhóm tự vẽ — dùng chung các trang) ----------
  const AVATARS = {
    sunny: '<svg viewBox="0 0 48 48" fill="none"><rect x="21.5" y="24" width="5" height="16" rx="2.5" fill="#1F6B4A"/><circle cx="24" cy="18" r="9" fill="#F2B705"/><circle cx="24" cy="18" r="4.5" fill="#8A5A10"/></svg>',
    goldie: '<svg viewBox="0 0 48 48" fill="none"><rect x="21.5" y="24" width="5" height="16" rx="2.5" fill="#1F6B4A"/><g fill="#E8762C"><circle cx="24" cy="16" r="4"/><circle cx="17" cy="19" r="4"/><circle cx="31" cy="19" r="4"/><circle cx="19" cy="25" r="4"/><circle cx="29" cy="25" r="4"/><circle cx="24" cy="21" r="4.5" fill="#8A4A10"/></g></svg>',
    basi: '<svg viewBox="0 0 48 48" fill="none"><rect x="22" y="22" width="4" height="18" rx="2" fill="#155A3E"/><g fill="#3E9B6C"><ellipse cx="16.5" cy="18" rx="6.5" ry="4.5" transform="rotate(-30 16.5 18)"/><ellipse cx="31.5" cy="18" rx="6.5" ry="4.5" transform="rotate(30 31.5 18)"/><ellipse cx="24" cy="13" rx="6.5" ry="4.5"/></g></svg>',
    tomi: '<svg viewBox="0 0 48 48" fill="none"><rect x="22" y="24" width="4" height="16" rx="2" fill="#155A3E"/><circle cx="24" cy="17" r="8.5" fill="#E8506E"/><path d="M24 6c-3 2-3 5 0 7 3-2 3-5 0-7z" fill="#3E9B6C"/></svg>',
    mimi: '<svg viewBox="0 0 48 48" fill="none"><rect x="22.5" y="24" width="3" height="16" rx="1.5" fill="#5E8B4A"/><g stroke="#6FA86B" stroke-width="2" stroke-linecap="round"><path d="M24 24c-6-2-9-7-8-11 4 0 8 4 8 11z" fill="#8CC63F"/><path d="M24 24c6-2 9-7 8-11-4 0-8 4-8 11z" fill="#8CC63F"/><path d="M24 24c-3-3-3-8 0-10 3 2 3 7 0 10z" fill="#A6D96A"/></g></svg>',
    loki: '<svg viewBox="0 0 48 48" fill="none"><rect x="22" y="23" width="4" height="17" rx="2" fill="#0F4A34"/><g fill="#2E8B57"><path d="M24 22c-6-1-10-5-9-9 5-1 9 3 9 9z"/><path d="M24 22c6-1 10-5 9-9-5-1-9 3-9 9z"/><path d="M24 22c-5 2-10 1-11-3 4-3 9-2 11 3z"/><path d="M24 22c5 2 10 1 11-3-4-3-9-2-11 3z"/></g><circle cx="24" cy="22" r="2.5" fill="#E8B84B"/></svg>',
  };

  // ---------- Gradient nền thẻ bài theo nhân vật ----------
  const CARD_BG = {
    sunny: 'linear-gradient(150deg,#FFEFB0,#FFD9A0)',
    goldie: 'linear-gradient(150deg,#FFE1CB,#FFC69B)',
    basi: 'linear-gradient(150deg,#E4F6EB,#C9EDD8)',
    tomi: 'linear-gradient(150deg,#FFD3DD,#FFAEBF)',
    mimi: 'linear-gradient(150deg,#E5DAF8,#D5C4F5)',
    loki: 'linear-gradient(155deg,#1F6B4A,#0F4A34)',
  };

  return { api, apiPost, esc, fmtVnd, timeAgo, anonId, loadSettings, loadAuth, AVATARS, CARD_BG };
})();
