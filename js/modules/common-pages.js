import { photo } from './photos.js';
import { db, active, getBase, setBase, simulation, setSimulation, restore, save } from '../api.js';
import {
  login,
  logout,
  current,
  findEmail,
  passwordFields,
  matches,
  role,
  roles,
  dashboard,
  allowed,
} from '../auth.js';
import {
  $,
  $$,
  page,
  esc,
  link,
  icon,
  pic,
  go,
  heading,
  input,
  select,
  opt,
  submit,
  toast,
  param,
  empty,
  notifications,
  date,
  confirmAction,
  applyPrefs,
} from '../ui.js';
import { kpis } from './charts.js';

export const nameField = (value = '') =>
  input('name', 'Họ và tên', value, 'required minlength="2" maxlength="60" autocomplete="name"');
export const mailField = (value = '') =>
  input(
    'email',
    'Email',
    value,
    'required maxlength="100" placeholder="ten@vidu.vn" autocomplete="email"',
    'email'
  );
export const password = (key = 'password', label = 'Mật khẩu', isNew = false) =>
  input(
    key,
    label,
    '',
    `required minlength="8" maxlength="100" autocomplete="${isNew ? 'new' : 'current'}-password" placeholder="Ít nhất 8 ký tự"`,
    'password'
  );
export const classField = (value) =>
  select('className', 'Lớp học', ['12A1', '12A2'].map((c) => opt(c, c, value)).join(''));
const confirmField = () => password('repeat', 'Nhập lại mật khẩu', true);
const modeSelect = (value) => ['student', 'teacher'].map((key) => opt(key, roles[key], value)).join('');
function validateFields(form) {
  const check = (field) => {
    const key = field.name;
    const value = field.value.trim();
    let error = '';
    if (field.required && !value) error = 'Vui lòng điền trường này.';
    else if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      error = 'Email chưa đúng định dạng.';
    else if (key === 'email' && page === 'register' && findEmail(value)) error = 'Email này đã được sử dụng.';
    else if (key === 'name' && value.length < 2) error = 'Họ tên cần ít nhất 2 ký tự.';
    else if (field.type === 'password' && value.length < 8) error = 'Mật khẩu cần ít nhất 8 ký tự.';
    else if (key === 'repeat' && field.value !== form.elements.password.value)
      error = 'Hai mật khẩu chưa khớp.';
    field.setCustomValidity(error);
    field.setAttribute('aria-invalid', String(!!error));
    $('#' + field.id + '-hint', form).textContent = error;
  };
  $$('input', form).forEach((field) => {
    field.insertAdjacentHTML('afterend', `<small class="danger" id="${field.id}-hint"></small>`);
    field.setAttribute('aria-describedby', field.id + '-hint');
    field.onblur = () => check(field);
    field.oninput = () => {
      check(field);
      if (field.name === 'password' && form.elements.repeat?.value) check(form.elements.repeat);
    };
  });
}
function afterLogin() {
  const next = param('next');
  if (
    /^(student-(dashboard|timeline|quiz|causality|submission)|teacher-(dashboard|event-manage|timeline-build|causality-build|assignment)|admin-(dashboard|config|user-management)|notifications|profile)$/.test(
      next
    ) &&
    allowed(next)
  )
    go(next);
  else go(dashboard());
}
function authPage(main, title, details, html) {
  const [id, location, caption] = {
    login: ['ngo-mon', 'Ngọ Môn · Huế', 'Mỗi dấu mốc,<br>một câu chuyện.'],
    register: ['thung-nham', 'Thung Nham · Ninh Bình', 'Bắt đầu hành trình<br>khám phá lịch sử.'],
    'forgot-password': ['ha-long', 'Vịnh Hạ Long · Quảng Ninh', 'Trở lại<br>phòng học của bạn.'],
  }[page];
  main.innerHTML = `<div class="auth-page"><aside class="auth-art">${photo(id, 'auth-picture', true, true)}<div><span>${icon('pin', 16)} ${location}</span><h2>${caption}</h2></div></aside>
  <section class="stack"><div><h1>${title}</h1><p>${details}</p></div>${html}</section></div>`;
  if ($('form')) validateFields($('form'));
}
function signIn(main) {
  authPage(
    main,
    'Đăng nhập',
    'Chọn vai trò để trải nghiệm ngay với dữ liệu mẫu.',
    `<div class="grid quick">${[
      ['student', 'cap'],
      ['teacher', 'book'],
      ['admin', 'grid'],
      ['visitor', 'compass'],
    ]
      .map(([key, ico]) => `<button class="soft" data-role="${key}">${icon(ico)} ${roles[key]}</button>`)
      .join('')}</div>
    <div class="divider">hoặc dùng email</div><form class="stack">${mailField()}${password()}<div class="end actions">${link('forgot-password', 'Quên mật khẩu?', 'text-link small')}</div><button class="action">Đăng nhập ${icon('arrow')}</button></form><p>Chưa có tài khoản? ${link('register', 'Đăng ký', 'text-link')}</p>`
  );
  $$('[data-role]').forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.role === 'visitor') {
          logout();
          go('visitor-preview');
          return;
        }
        const user = active('users').find(
          (u) =>
            u.role === b.dataset.role &&
            ['admin', 'gv1', 'gv2', 'hs1', 'hs2', 'hs3', 'hs4', 'hs5'].includes(u.id)
        );
        if (!user) return toast('Chưa có tài khoản mẫu đang hoạt động cho vai trò này.', true);
        login(user.id);
        afterLogin();
      })
  );
  submit($('form'), async (data) => {
    const user = findEmail(data.email);
    if (!(await matches(user, data.password))) throw Error('Kiểm tra lại email hoặc mật khẩu.');
    login(user.id);
    afterLogin();
  });
}
function register(main) {
  authPage(
    main,
    'Tạo tài khoản',
    'Đây là bản học tập. Chỉ dùng thông tin và mật khẩu mẫu.',
    `<form class="stack">${nameField()}${mailField()}<div class="fields">${select('role', 'Vai trò', modeSelect())}${classField()}</div>${password('password', 'Mật khẩu', true)}${confirmField()}<button class="action">Đăng ký ${icon('arrow')}</button></form><p>Đã có tài khoản? ${link('login', 'Đăng nhập', 'text-link')}</p>`
  );
  submit($('form'), async ({ name, email, role, className, password, repeat }) => {
    if (repeat !== password || !['student', 'teacher'].includes(role))
      throw Error('Kiểm tra mật khẩu và vai trò.');
    const user = await save('users', {
      name,
      email: email.toLowerCase(),
      role,
      className,
      ...(await passwordFields(password)),
      avgScore: 0,
      learned: [],
      readIds: [],
    });
    login(user.id);
    afterLogin();
  });
}
function forgot(main) {
  authPage(
    main,
    'Quên mật khẩu',
    'Xác thực bằng mã một lần trên bản mô phỏng.',
    `<form class="stack">${mailField()}<button class="action">Lấy mã xác thực</button></form>${link('login', 'Trở về đăng nhập', 'text-link')}`
  );
  submit($('form'), ({ email }) => {
    const user = findEmail(email);
    if (!user || user.status !== 'active') throw Error('Email chưa có tài khoản hoạt động.');
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const end = Date.now() + 180000;
    authPage(
      main,
      'Xác thực email',
      esc(email),
      `<p class="note">Mã OTP mô phỏng <strong id="otp">${code}</strong> · hiệu lực 3 phút. Không gửi email thật.</p><form class="stack">${input('code', 'Mã OTP', '', 'required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code"')}<button class="action">Xác thực</button></form>${link('forgot-password', 'Yêu cầu mã mới', 'text-link')}`
    );
    submit($('form'), (data) => {
      if (Date.now() >= end || data.code !== code) throw Error('Mã không đúng hoặc đã hết hạn.');
      authPage(
        main,
        'Mật khẩu mới',
        'Đặt lại mật khẩu tài khoản mẫu.',
        `<form class="stack">${password('password', 'Mật khẩu mới', true)}${confirmField()}<button class="action">Lưu mật khẩu</button></form>`
      );
      submit($('form'), async (data) => {
        if (data.password !== data.repeat) throw Error('Mật khẩu chưa khớp.');
        await save('users', await passwordFields(data.password), user.id);
        logout();
        go('login');
      });
    });
  });
}
function profile(main) {
  const u = current();
  const stats =
    role() === 'student'
      ? [
          ['Sự kiện đã học', u.learned?.length || 0],
          ['Lượt thi', db.quizResults.filter((r) => r.userId === u.id).length],
          ['Bài đã nộp', db.submissions.filter((s) => s.userId === u.id).length],
        ]
      : [
          ['Vai trò', roles[u.role]],
          ['Lớp', u.className || 'Toàn trường'],
          ['Thông báo', notifications().length],
        ];
  main.innerHTML =
    heading('Hồ sơ cá nhân', roles[u.role] + ' · ' + esc(u.className || 'Hệ thống')) +
    kpis(stats) +
    `<div class="grid"><form class="panel stack" id="info"><h2>Thông tin cá nhân</h2>${nameField(u.name)}${mailField(u.email)}<button class="action">Lưu thay đổi</button></form><form id="security" class="panel stack"><h2>Đổi mật khẩu</h2>${password('old', 'Mật khẩu hiện tại')}${password('password', 'Mật khẩu mới', true)}${confirmField()}<button class="soft">Đổi mật khẩu</button></form></div>`;
  $$('form').forEach(validateFields);
  submit($('#info'), async ({ name, email }) => {
    await save('users', { name, email: email.toLowerCase() }, u.id);
    $('.profile-menu strong').textContent = name;
    $('.profile-menu b').textContent = name.split(' ').at(-1)[0];
    toast('Đã lưu hồ sơ.');
  });
  submit($('#security'), async (data) => {
    if (!(await matches(current(), data.old))) throw Error('Mật khẩu hiện tại chưa đúng.');
    await save('users', await passwordFields(data.password), u.id);
    $('#security').reset();
    toast('Đã đổi mật khẩu.');
  });
}
export function dataOptions() {
  const modes = { normal: 'Bình thường', slow: 'Tải chậm', empty: 'Trống', error: 'Lỗi mạng' };
  return `<form class="panel stack" id="source"><h2>Nguồn dữ liệu</h2>${select('mode', 'Kết nối', opt('local', 'Bản mẫu cục bộ') + opt('api', 'JSON Server / MockAPI', getBase() ? 'api' : 'local'))}
    ${input('base', 'Địa chỉ API', getBase() || 'http://127.0.0.1:3001', 'placeholder="http://127.0.0.1:3001"', 'url')}
    <small>API cần có đủ 9 danh mục. Nếu kết nối thất bại, ứng dụng tự chuyển sang bản cục bộ.</small>
    ${select(
      'sim',
      'Mô phỏng ở trang tiếp theo',
      Object.entries(modes)
        .map(([k, v]) => opt(k, v, simulation()))
        .join('')
    )}
    <button class="action">Lưu cấu hình</button><button type="button" class="soft" id="restore">Khôi phục dữ liệu mẫu</button></form>`;
}
export function wireData() {
  const change = () => {
    $('#f-base').disabled = $('#f-mode').value === 'local';
    $('#f-base').required = !$('#f-base').disabled;
  };
  $('#f-mode').onchange = change;
  change();
  submit($('#source'), (data) => {
    setBase(data.mode === 'api' ? data.base : '');
    setSimulation(data.sim);
    location.reload();
  });
  $('#restore').onclick = async () => {
    if (
      await confirmAction(
        'Khôi phục dữ liệu mẫu?',
        'Thay đổi, bài làm và tài khoản cục bộ sẽ được đặt lại. Dữ liệu máy chủ được giữ nguyên.',
        'Khôi phục'
      )
    ) {
      await restore();
      logout();
      go('login');
    }
  };
}
function settings(main) {
  const theme = localStorage.getItem('sk09.theme') || 'system';
  const size = localStorage.getItem('sk09.size') || '100';
  main.innerHTML =
    heading('Cài đặt', 'Tùy chỉnh trải nghiệm trên trình duyệt này.') +
    `<div class="grid"><form id="prefs" class="panel stack"><h2>Giao diện</h2>
    ${select('theme', 'Chế độ màu', opt('system', 'Theo hệ thống', theme) + opt('light', 'Sáng', theme) + opt('dark', 'Tối', theme))}
    ${select('size', 'Cỡ chữ', [90, 100, 110, 120].map((i) => opt(i, i + '%', size)).join(''))}
    <label class="check-label" for="reduce"><input id="reduce" name="reduce" type="checkbox" ${localStorage.getItem('sk09.reduce') === '1' ? 'checked' : ''}>Giảm chuyển động</label>
    <button class="soft">Áp dụng giao diện</button>${link(dashboard(), 'Về trang chính', 'text-link')}</form>${dataOptions()}</div>`;
  wireData();
  submit($('#prefs'), (data) => {
    if (data.theme === 'system') localStorage.removeItem('sk09.theme');
    else localStorage.setItem('sk09.theme', data.theme);
    localStorage.setItem('sk09.size', data.size);
    localStorage.setItem('sk09.reduce', data.reduce ? '1' : '0');
    applyPrefs();
    toast('Đã áp dụng giao diện.');
  });
}
function inbox(main) {
  main.innerHTML =
    heading(
      'Thông báo',
      'Bài tập, nhận xét và các mốc mới cập nhật.',
      '<button id="read-all" class="soft">Đánh dấu tất cả đã đọc</button>'
    ) +
    `<section class="panel"><label for="unread" class="check-label"><input type="checkbox" id="unread">Chỉ hiện chưa đọc</label><div id="messages"></div></section>`;
  async function mark(ids) {
    await save('users', { readIds: [...new Set([...(current().readIds || []), ...ids])] }, current().id);
    if (!notifications().some((n) => !n.read)) $('.bell i')?.remove();
    draw();
  }
  function draw() {
    const list = notifications().filter((n) => !$('#unread').checked || !n.read);
    $('#messages').innerHTML =
      list
        .map(
          (n) =>
            `<article class="row-item message${n.read ? ' is-read' : ''}"><div class="with-thumb">${n.event ? pic(n.event, 'thumb') : `<span class="message-icon">${icon('book')}</span>`}<div>${link(n.target, esc(n.text), n.read ? 'muted' : 'text-link', n.query)}<small>${date(n.at)}</small></div></div>${n.read ? '<small>Đã đọc</small>' : `<button class="chip" data-read="${esc(n.id)}">Đánh dấu đã đọc</button>`}</article>`
        )
        .join('') || empty('Không còn thông báo.');
    $$('[data-read]').forEach((b) => (b.onclick = () => mark([b.dataset.read])));
  }
  $('#read-all').onclick = () => mark(notifications().map((n) => n.id));
  $('#unread').onchange = draw;
  draw();
}
export function render(main) {
  const views = {
    login: signIn,
    register,
    'forgot-password': forgot,
    profile,
    settings,
    notifications: inbox,
  };
  if (views[page]) return views[page](main);
  const forbidden = page === '403';
  main.innerHTML = `<section class="lost stack">${photo(forbidden ? 'doan-mon' : 'ha-long', 'lost-back', true, true)}<p class="seal">${forbidden ? '403' : '404'}</p><h1>${forbidden ? 'Bạn chưa có quyền truy cập' : 'Trang này đã lạc khỏi dòng thời gian'}</h1><p>${forbidden ? 'Hãy quay lại không gian của bạn hoặc đổi tài khoản.' : 'Kiểm tra lại đường dẫn hoặc tiếp tục khám phá bảo tàng.'}</p><div class="actions">${link(dashboard(), 'Về trang chính')}${link(forbidden ? 'login' : 'visitor-preview', forbidden ? 'Đổi tài khoản' : 'Xem trục thời gian', 'soft')}</div></section>`;
}
