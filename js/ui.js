import { role, roles, dashboard, current, logout } from './auth.js';
import { db, byId, active, usingFallback, isRemote } from './api.js';

export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[ch]
  );
export const page = document.body.dataset.page;
const root = new URL('../', import.meta.url);
export const url = (name, query = '') =>
  new URL((name === 'index' ? 'index' : 'pages/' + name) + '.html' + query, root).href;
export const asset = (name) => new URL('assets/' + name, root).href;
export const go = (name, query = '') => location.assign(url(name, query));
export const param = (name) => new URLSearchParams(location.search).get(name) || '';
export const date = (val) => (val ? new Date(val).toLocaleDateString('vi-VN') : '—');
export const norm = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .trim();
export const formData = (form) => Object.fromEntries(new FormData(form));
export const eventName = (id) => byId('events', id)?.title || 'Mốc đã lưu trữ';
export const periodName = (id) => byId('periods', id)?.title || 'Chưa xếp giai đoạn';
export const events = () => active('events').filter((e) => byId('periods', e.periodId)?.status === 'active');
export const byTime = (a, b) => a.year - b.year || a.date.localeCompare(b.date);
export const student = (id) => byId('users', id)?.name || 'Thành viên';
export const opt = (key, text, selected) =>
  `<option value="${esc(key)}"${String(key) === String(selected) ? ' selected' : ''}>${esc(text)}</option>`;
export const options = (rows, selected) =>
  rows.map((row) => opt(row.id, row.title || row.name, selected)).join('');
export const input = (name, label, value = '', attrs = '', type = 'text') =>
  `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}></div>`;
export const textarea = (name, label, value = '', attrs = '') =>
  `<div class="field"><label for="f-${name}">${label}</label><textarea id="f-${name}" name="${name}" rows="4" ${attrs}>${esc(value)}</textarea></div>`;
export const select = (name, label, items, attrs = '') =>
  `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}" ${attrs}>${items}</select></div>`;
// Chỉ các tranh gốc mới có bản thu nhỏ. Hồ sơ và trình xem lớn luôn dùng SVG.
export function artwork(item, small = false) {
  const file = /^[\w-]+\.svg$/.test(item.image) ? item.image : 'heritage.svg';
  if (small && /^e(0[1-9]|[12]\d|3[0-5])\.svg$/.test(file))
    return asset('images/thumbs/' + file.replace('.svg', '.webp'));
  return asset('images/' + file);
}
export const pic = (item, cls = '', eager = false) =>
  `<img class="${cls}" src="${artwork(item, cls === 'thumb' || cls === 'preview-art')}" alt="Minh họa ${esc(item.title)}" width="1000" height="600" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
const paths = {
  compare: 'M8 6l-6 6 6 6m8-12 6 6-6 6M2 12h20',
  pause: 'M8 5v14M16 5v14',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  external: 'M5 19 19 5M6 5h13v13',
  users:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17 4a4 4 0 0 1 0 7M18 14a5 5 0 0 1 4 5v2',
  medal: 'M19 9a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 15l-1 7 6-3 6 3-1-7',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  up: 'm5 12 7-7 7 7M12 5v15',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  down: 'm6 9 6 6 6-6',
  moon: 'M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  book: 'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',
  time: 'M2 12h4m4 0h4m4 0h4M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 6V3m8 15v3',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-5-5-3 7-7 3 3-7Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M5 19 19 5',
  bell: 'M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 3 4 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  photo: 'M3 4h18v16H3ZM3 16l5-5 5 5 3-3 5 5M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  fit: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  sparkle: 'M10 3q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9ZM19 1v6m-3-3h6m-2 12v5m-2-2h4',
  flag: 'M5 22V3q4-2 8 0t7 0v11q-3 2-7 0t-8 0',
  check: 'M3 12l6 6L21 5',
  play: 'M8 4l12 8-12 8Z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  graph: 'M2 3h7v6H2Zm13 12h7v6h-7ZM5 9v9h10m-4-4 4 4-4 4',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  cap: 'M2 9l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v8',
  edit: 'M3 21l2-6L17 3l4 4L9 19Zm11-15 4 4',
};
export const icon = (name, size = 20) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
export const iconButton = (id, name, title) =>
  `<button type="button" class="icon-btn" id="${id}" title="${title}" aria-label="${title}">${icon(name)}</button>`;
export const link = (target, text, cls = 'action', query = '') =>
  `<a href="${url(target, query)}" class="${cls}">${text}</a>`;
// Ảnh nền theo phòng, phần chữ và thao tác luôn ở lớp trên.
const rooms = {
  'visitor-preview': 'doan-mon',
  'student-dashboard': 'tam-coc',
  'student-timeline': 'doan-mon',
  'student-causality': 'long-bien',
  'student-quiz': 'van-mieu',
  'student-submission': 'dai-thanh',
  'teacher-dashboard': 'van-mieu',
  'teacher-event-manage': 'thang-tam',
  'teacher-timeline-build': 'kinh-thanh',
  'teacher-causality-build': 'long-bien',
  'teacher-assignment': 'dai-thanh',
  'admin-dashboard': 'cot-co',
  'admin-user-management': 'dau-the-ky',
  'admin-config': 'kinh-thanh',
  profile: 'mu-cang-chai',
  notifications: 'ha-noi',
  settings: 'trang-an',
};
export const decoration = (id, cls) =>
  `<img class="${cls}" src="${asset('images/museum/' + id + '-sm.webp')}" alt="" width="700" height="460" draggable="false">`;
export const heading = (title, subtitle = '', actions = '', eyebrow = '') =>
  `<header class="page-heading spread room-banner${page.endsWith('-dashboard') ? ' dashboard-cover' : ''}">
    ${rooms[page] ? decoration(rooms[page], 'room-photo') : ''}
    <div class="room-copy">${eyebrow ? `<p class="overline">${eyebrow}</p>` : ''}<h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
    ${actions ? `<div class="actions room-actions">${actions}</div>` : ''}</header>`;
export const empty = (message = 'Chưa có dữ liệu.', action = '') =>
  `<div class="empty"><img class="empty-art" src="${asset('icons/reading.svg')}" width="150" height="79" loading="lazy" alt=""><p>${esc(message)}</p>${action}</div>`;
export const status = (s) =>
  `<span class="tag ${s === 'graded' || s === 'active' ? 'good' : s === 'revision_requested' || s === 'archived' ? 'warning' : ''}">${esc({ active: 'Đang dùng', archived: 'Đã lưu trữ', submitted: 'Chờ chấm', graded: 'Đã chấm', revision_requested: 'Cần sửa', draft: 'Bản nháp', due: 'Chưa nộp' }[s] || s)}</span>`;
export function toast(message, isError = false) {
  const box = document.createElement('div');
  box.className = 'flash' + (isError ? ' danger' : '');
  box.textContent = message;
  $('#toasts').append(box);
  setTimeout(() => box.remove(), 3800);
}
export function modal(title, content, cls = '') {
  const box = document.createElement('dialog');
  box.className = cls;
  box.setAttribute('aria-label', title);
  box.innerHTML = `<div class="spread dialog-heading"><h2>${esc(title)}</h2><button type="button" data-close aria-label="Đóng" class="icon-btn">${icon('close')}</button></div><div class="dialog-body">${content}</div>`;
  document.body.append(box);
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) box.close();
  });
  const notify = () => document.dispatchEvent(new Event('museum-dialog'));
  box.addEventListener(
    'close',
    () => {
      box.remove();
      notify();
    },
    { once: true }
  );
  box.showModal();
  notify();
  return box;
}
export function confirmAction(title, text, accept = 'Xác nhận') {
  return new Promise((resolve) => {
    const box = modal(
      title,
      `<p>${esc(text)}</p><div class="actions end"><button class="soft" data-close>Hủy</button><button class="action" data-ok>${esc(accept)}</button></div>`
    );
    $('[data-ok]', box).onclick = () => box.close('yes');
    box.onclose = () => resolve(box.returnValue === 'yes');
  });
}
export function submit(form, handler) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter;
    if (form.dataset.busy) return;
    form.dataset.busy = '1';
    if (btn) btn.disabled = true;
    try {
      const data = formData(form);
      for (const key in data) {
        if (form.elements.namedItem(key)?.type !== 'password') data[key] = data[key].trim();
        if (form.elements.namedItem(key)?.required && !data[key]) throw Error('Điền đủ các trường bắt buộc.');
      }
      await handler(data, e);
    } catch (err) {
      showError(form, err.message);
    } finally {
      delete form.dataset.busy;
      if (btn) btn.disabled = false;
    }
  });
}
export function showError(form, message) {
  let box = $('.form-error', form);
  if (!box) {
    box = document.createElement('p');
    box.className = 'form-error';
    box.setAttribute('role', 'alert');
    form.append(box);
  }
  box.textContent = message;
  box.scrollIntoView({ block: 'nearest' });
}
export function dragScroll(el) {
  let state;
  el.addEventListener('pointerdown', (e) => {
    if (e.button || e.pointerType === 'touch') return;
    state = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
  });
  el.addEventListener('pointermove', (e) => {
    if (!state || !e.buttons) return;
    const dx = state.x - e.clientX,
      dy = state.y - e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 5) {
      el.setPointerCapture(e.pointerId);
      state.moved = true;
      el.scrollTo(state.left + dx, state.top + dy);
    }
  });
  el.addEventListener(
    'click',
    (e) => {
      if (state?.moved) {
        e.stopPropagation();
        state = null;
      }
    },
    true
  );
  el.addEventListener('pointerup', () => {
    setTimeout(() => {
      state = null;
    }, 0);
  });
}
export function scrollBehavior() {
  const reduce =
    document.documentElement.dataset.reduce === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduce ? 'instant' : 'smooth';
}
export function applyPrefs() {
  const html = document.documentElement;
  html.dataset.theme =
    localStorage.getItem('sk09.theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  html.dataset.reduce = localStorage.getItem('sk09.reduce') || '0';
  const size = Number(localStorage.getItem('sk09.size')) || 100;
  html.dataset.textSize = size > 100 ? 'large' : 'normal';
  html.style.fontSize = size + '%';
  if ($('#theme')) $('#theme').innerHTML = icon(html.dataset.theme === 'dark' ? 'sun' : 'moon');
}
export function notifications() {
  const u = current();
  if (role() === 'visitor') return [];
  const items = [];
  const add = (row, text, target, query = '') => {
    const id = row.id + '-' + row.updatedAt;
    items.push({
      id,
      text,
      target,
      query,
      event: row.image ? row : byId('events', row.relatedEventId),
      at: row.updatedAt,
      read: u.readIds?.includes(id),
    });
  };
  if (role() === 'student') {
    active('assignments')
      .filter((a) => a.className === u.className)
      .forEach((a) =>
        add(a, 'Bài tập mới · ' + a.title, 'student-submission', '?id=' + encodeURIComponent(a.id))
      );
    db.submissions
      .filter((s) => s.userId === u.id && ['graded', 'revision_requested'].includes(s.status))
      .forEach((s) =>
        add(
          s,
          'Có phản hồi · ' + byId('assignments', s.assignmentId)?.title,
          'student-submission',
          '?id=' + encodeURIComponent(s.assignmentId)
        )
      );
  }
  if (role() === 'teacher')
    db.submissions
      .filter((s) => s.status === 'submitted' && byId('assignments', s.assignmentId)?.teacherId === u.id)
      .forEach((s) =>
        add(s, student(s.userId) + ' vừa nộp bài', 'teacher-assignment', '?grade=' + encodeURIComponent(s.id))
      );
  events()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4)
    .forEach((e) =>
      add(
        e,
        'Cập nhật sự kiện · ' + e.title,
        role() === 'student'
          ? 'student-timeline'
          : role() === 'teacher'
            ? 'teacher-event-manage'
            : 'visitor-preview',
        '?event=' + encodeURIComponent(e.id)
      )
    );
  return items.sort((a, b) => b.at.localeCompare(a.at));
}
const nav = {
  visitor: [
    ['index', 'Trang chủ'],
    ['visitor-preview', 'Trục thời gian'],
    ['visitor-preview?view=photos', 'Thư viện'],
    ['index#periods', 'Giai đoạn'],
    ['index#exam', 'Ôn thi THPT'],
  ],
  student: [
    ['student-dashboard', 'Tổng quan'],
    ['student-timeline', 'Trục thời gian'],
    ['student-causality', 'Nhân quả'],
    ['student-quiz', 'Ôn thi THPT'],
    ['student-submission', 'Bài tập'],
  ],
  teacher: [
    ['teacher-dashboard', 'Tổng quan'],
    ['teacher-event-manage', 'Sự kiện'],
    ['teacher-timeline-build', 'Dựng trục'],
    ['teacher-causality-build', 'Nhân quả'],
    ['teacher-assignment', 'Bài tập'],
  ],
  admin: [
    ['admin-dashboard', 'Tổng quan'],
    ['admin-user-management', 'Tài khoản'],
    ['admin-config', 'Cấu hình'],
  ],
};
export function shell() {
  const who = role();
  const brand = link(
    'index',
    `<img src="${asset('icons/logo.svg')}" alt="" width="41" height="41">Sử Ký Số`,
    'brand'
  );
  const links = nav[who]
    .map(([key, label]) => {
      const [name] = key.split(/[?#]/);
      const album = page === 'visitor-preview' && ['gallery', 'photos'].includes(param('view'));
      const currentPage = album ? key.endsWith('?view=photos') : page === key;
      return `<a href="${url(name, key.slice(name.length))}" ${currentPage ? 'aria-current="page"' : ''}>${label}</a>`;
    })
    .join('');
  $('#site').innerHTML =
    `<div class="wrap topbar">${brand}<nav id="navigation" aria-label="Điều hướng chính">${links}${who === 'visitor' ? link('register', 'Đăng ký', 'mobile-register') : ''}</nav>
    <div class="account">${iconButton('theme', 'moon', 'Chuyển sáng hoặc tối')}
    ${
      who === 'visitor'
        ? link('login', 'Đăng nhập', 'login-link') +
          link('register', 'Đăng ký ' + icon('external', 15), 'action compact')
        : `<a class="icon-btn bell" aria-label="Thông báo" href="${url('notifications')}">${icon('bell')}${notifications().some((n) => !n.read) ? '<i></i>' : ''}</a>
      <details class="profile-menu"><summary aria-label="Tài khoản"><b>${esc(current().name.split(' ').at(-1).charAt(0))}</b>${icon('down', 15)}</summary><div><strong>${esc(current().name)}</strong><small>${roles[who]}</small>${link(dashboard(), 'Tổng quan', '')}${link('profile', 'Hồ sơ', '')}${link('settings', 'Cài đặt', '')}<button id="logout">Đăng xuất</button></div></details>`
    }
    ${iconButton('nav-open', 'menu', 'Mở điều hướng')}</div></div>`;
  $('#foot').innerHTML =
    `<div class="wrap spread">${brand}<span>TimeLine · Sử Ký Ngày Nay · CSE122-67ANM01</span><div class="actions">${link('settings', 'Cài đặt', '')}${link(who === 'visitor' ? 'login' : 'profile', who === 'visitor' ? 'Đăng nhập' : 'Hồ sơ', '')}<button id="credits" type="button">Nguồn ảnh</button><small>${isRemote() ? 'API' : 'Dữ liệu mẫu'}</small></div></div>`;
  $('#credits').onclick = async () => {
    const { showCredits } = await import('./modules/photos.js');
    showCredits();
  };
  $('#theme').addEventListener('click', () => {
    localStorage.setItem('sk09.theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    applyPrefs();
    if ($('#f-theme')) $('#f-theme').value = localStorage.getItem('sk09.theme');
  });
  const menu = $('#nav-open');
  menu.setAttribute('aria-controls', 'navigation');
  menu.setAttribute('aria-expanded', 'false');
  const setMenu = (open) => {
    $('#navigation').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.title = open ? 'Đóng điều hướng' : 'Mở điều hướng';
    menu.setAttribute('aria-label', menu.title);
    menu.innerHTML = icon(open ? 'close' : 'menu');
  };
  menu.onclick = (event) => {
    const open = !$('#navigation').classList.contains('open');
    setMenu(open);
    if (open && event.detail === 0) $('#navigation a').focus();
  };
  $('#navigation').addEventListener('focusout', (event) => {
    if (
      event.relatedTarget &&
      !$('#navigation').contains(event.relatedTarget) &&
      event.relatedTarget !== menu
    )
      closeMenu();
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => setMenu(false));
  const closeMenu = () => {
    if ($('#navigation').classList.contains('open')) setMenu(false);
  };
  $('#navigation').onclick = closeMenu;
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.profile-menu')) $('.profile-menu')?.removeAttribute('open');
    // Đường dẫn gốc còn giữ nút menu sau khi biểu tượng SVG đã được thay.
    if (!e.composedPath().includes(menu) && !e.composedPath().includes($('#navigation'))) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('#navigation').classList.contains('open')) menu.focus();
      if ($('.profile-menu[open]')) $('.profile-menu summary').focus();
      $('.profile-menu')?.removeAttribute('open');
      closeMenu();
    }
  });
  if ($('#logout'))
    $('#logout').onclick = () => {
      logout();
      go('index');
    };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs);
  if (usingFallback()) toast('Không kết nối được API. Đang dùng dữ liệu lưu trên máy.', true);
  applyPrefs();
}
