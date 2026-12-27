import { db, byId, active, save, archive } from '../api.js';
import { current, roles, passwordFields } from '../auth.js';
import {
  $,
  $$,
  page,
  esc,
  heading,
  link,
  icon,
  events,
  input,
  select,
  opt,
  date,
  student,
  status,
  empty,
  toast,
  confirmAction,
  norm,
} from '../ui.js';
import { kpis, bars } from './charts.js';
import { catalog, tabs, editor } from './catalog.js';
import { classField, mailField, nameField, password, dataOptions, wireData } from './common-pages.js';

const assignedRoles = ['student', 'teacher', 'admin'];
const roleOptions = (selected) => assignedRoles.map((k) => opt(k, roles[k], selected)).join('');
function dashboard(main) {
  const people = active('users');
  const exams = db.quizResults.filter((r) => r.mode === 'exam');
  const entries = JSON.parse(localStorage.getItem('sk09.log') || '[]');
  const activity = [
    ...entries,
    ...db.submissions.map((s) => ({
      user: s.userId,
      date: s.updatedAt,
      action: 'Bài tự luận',
      label: byId('assignments', s.assignmentId)?.title,
    })),
    ...db.quizResults.map((r) => ({
      user: r.userId,
      date: r.createdAt,
      action: r.mode === 'exam' ? 'Thi thử' : 'Luyện tập',
      label: r.score.toFixed(2) + ' điểm',
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const points = [...new Set(activity.map((a) => a.date.slice(0, 10)))]
    .slice(0, 7)
    .reverse()
    .map((d) => [date(d), activity.filter((a) => a.date.startsWith(d)).length]);
  main.innerHTML =
    heading(
      'Tổng quan hệ thống',
      'Số liệu trong nguồn dữ liệu hiện hành.',
      link('admin-user-management', icon('grid') + ' Quản lý tài khoản'),
      'Quản trị viên'
    ) +
    kpis([
      ['Người dùng', people.length, people.filter((u) => u.role === 'student').length + ' học sinh'],
      ['Sự kiện', events().length, active('periods').length + ' giai đoạn'],
      ['Trục thời gian', active('timelines').length, active('causalityLinks').length + ' liên kết'],
      ['Lượt thi thử', exams.length, active('quizQuestions').length + ' câu hỏi'],
    ]) +
    `<div class="grid"><div class="stack"><section class="panel stack"><h2>Hoạt động gần đây</h2><small>7 ngày gần nhất có hoạt động · lượt ghi nhận</small>${points.length ? bars(points, 'Hoạt động hệ thống', Math.max(...points.map((p) => p[1])), ' lượt') : empty()}</section>
      <section class="panel stack"><h2>Tài khoản theo vai trò</h2>${bars(
        assignedRoles.map((r) => [roles[r], people.filter((u) => u.role === r).length]),
        'Số tài khoản theo vai trò',
        people.length,
        ''
      )}</section></div>
      <section class="panel"><h2>Nhật ký hệ thống</h2>${
        activity
          .slice(0, 10)
          .map(
            (a) =>
              `<article class="row-item"><div><strong>${esc(a.action)} · ${esc(a.label)}</strong><small>${esc(student(a.user))}</small></div><small>${date(a.date)}</small></article>`
          )
          .join('') || empty()
      }</section></div>`;
}
function accounts(main) {
  main.innerHTML =
    heading(
      'Quản lý tài khoản',
      'Phân vai, gán lớp và kiểm soát trạng thái truy cập.',
      '<button id="new-user" class="action">' + icon('plus') + ' Tạo tài khoản</button>',
      'Quản trị viên'
    ) +
    `<div class="stack"><div class="filters">
    ${input('user-search', 'Tìm theo tên hoặc email', '', 'placeholder="Nhập tên, lớp hoặc email…"', 'search')}
    ${select('filter-role', 'Vai trò', opt('', 'Tất cả vai trò') + roleOptions())}
    ${select('filter-active', 'Trạng thái', opt('', 'Tất cả trạng thái') + opt('active', 'Đang hoạt động') + opt('archived', 'Đã vô hiệu hóa'))}</div><section class="panel" id="users"></section></div>`;
  const list = $('#users');
  function draw() {
    const q = norm($('#f-user-search').value),
      role = $('#f-filter-role').value,
      state = $('#f-filter-active').value;
    const rows = db.users.filter(
      (u) =>
        (!role || role === u.role) &&
        (!state || state === u.status) &&
        norm([u.name, u.email, u.className].join(' ')).includes(q)
    );
    list.innerHTML =
      `<h2>${rows.length} tài khoản</h2>` +
      (rows
        .map(
          (
            u
          ) => `<article class="row-item user-record"><div><strong>${esc(u.name)} ${u.id === current().id ? '· Bạn' : ''}</strong><small>${esc(u.email)}</small></div><span>${roles[u.role]} ${esc(u.className)}</span>${u.status === 'active' ? status('active') : '<span class="tag warning">Đã vô hiệu hóa</span>'}
      <div class="actions"><button class="soft compact" data-user="${u.id}">Sửa</button><button class="chip" data-toggle="${u.id}" ${u.id === current().id ? 'disabled' : ''}>${u.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt lại'}</button></div></article>`
        )
        .join('') || empty('Không có tài khoản phù hợp.'));
    $$('[data-user]').forEach((b) => (b.onclick = () => edit(byId('users', b.dataset.user))));
    $$('[data-toggle]').forEach(
      (b) =>
        (b.onclick = async () => {
          const user = byId('users', b.dataset.toggle);
          if (user.id === current().id) return;
          if (
            user.status === 'active' &&
            !(await confirmAction(
              'Vô hiệu hóa tài khoản?',
              user.name + ' sẽ không thể đăng nhập cho tới khi được kích hoạt lại.',
              'Vô hiệu hóa'
            ))
          )
            return;
          await archive('users', user.id);
          draw();
          toast('Đã đổi trạng thái tài khoản.');
        })
    );
  }
  function edit(user = {}) {
    const own = user.id === current().id;
    const fields = `${nameField(user.name)}${mailField(user.email)}<div class="fields">${select('role', 'Vai trò', roleOptions(user.role), own ? 'disabled' : 'required')}${classField(user.className)}</div>
      ${user.id ? input('password', 'Mật khẩu mới (để trống nếu giữ nguyên)', '', 'minlength="8" maxlength="100" autocomplete="new-password"', 'password') : password('password', 'Mật khẩu ban đầu', true)}
      <small>Chỉ dùng email và mật khẩu mẫu. Dữ liệu mô phỏng được lưu trong trình duyệt hoặc API bạn chọn.</small>`;
    const box = editor(
      user.id ? 'Sửa tài khoản' : 'Tạo tài khoản',
      fields,
      async (data) => {
        data.role = own ? 'admin' : data.role;
        if (!assignedRoles.includes(data.role)) throw Error('Vai trò không hợp lệ.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw Error('Email chưa đúng định dạng.');
        const details = {
          name: data.name,
          email: data.email.toLowerCase(),
          role: data.role,
          className: data.role === 'admin' ? '' : data.className,
        };
        if (!user.id) Object.assign(details, { avgScore: 0, learned: [], readIds: [] });
        if (data.password) Object.assign(details, await passwordFields(data.password));
        await save('users', details, user.id);
        draw();
        if (own) {
          $('.profile-menu strong').textContent = data.name;
          $('.profile-menu b').textContent = data.name.split(' ').at(-1)[0];
        }
      },
      user.id ? 'Lưu thay đổi' : 'Tạo tài khoản'
    );
    const change = () => {
      $('#f-className', box).disabled = $('#f-role', box).value === 'admin';
    };
    $('#f-role', box).onchange = change;
    change();
  }
  $('#new-user').onclick = () => edit();
  $$('.filters input,.filters select').forEach((field) => (field.oninput = draw));
  draw();
}
function configuration(main) {
  main.innerHTML =
    heading(
      'Cấu hình hệ thống',
      'Mỗi giai đoạn gắn với một chủ đề ôn tập và màu hiển thị trên sơ đồ.',
      '',
      'Quản trị viên'
    ) + '<div class="tabs" id="config-tabs"></div><div id="config-panel"></div>';
  const host = $('#config-panel');
  tabs(
    $('#config-tabs'),
    [
      ['periods', 'Giai đoạn và chủ đề'],
      ['source', 'Dữ liệu và mô phỏng'],
    ],
    (key) => {
      if (key === 'periods') catalog(host, 'periods');
      else {
        host.innerHTML = `<div class="grid">${dataOptions()}<aside class="panel stack"><h2>Thử trạng thái giao diện</h2><p>Chọn tải chậm, dữ liệu trống hoặc lỗi mạng. Lưu cấu hình rồi mở trang tổng quan.</p><p>Chọn “Thử lại” để quay về trạng thái bình thường. Chế độ trống chỉ thay đổi hiển thị.</p>${link('admin-dashboard', 'Mở tổng quan ' + icon('arrow'), 'text-link')}</aside></div>`;
        wireData();
      }
    }
  );
}
export function render(main) {
  const views = {
    'admin-dashboard': dashboard,
    'admin-user-management': accounts,
    'admin-config': configuration,
  };
  views[page](main);
}
