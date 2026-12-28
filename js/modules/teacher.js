import { db, active, byId, save, archive } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  $$,
  page,
  esc,
  heading,
  link,
  icon,
  pic,
  events,
  input,
  textarea,
  select,
  options,
  opt,
  date,
  student,
  status,
  empty,
  toast,
  submit,
  eventName,
  confirmAction,
  byTime,
} from '../ui.js';
import { kpis, bars, average } from './charts.js';
import { catalog, tabs, titleField, actionsFor, bindActions } from './catalog.js';
import { track, detail } from './timeline.js';
import { graph, trace, validLink } from './causality.js';
import { assistant } from './ai-assistant.js';

const ownTasks = () => db.assignments.filter((a) => a.teacherId === current().id);
const submissions = () =>
  db.submissions
    .filter((s) => ownTasks().some((a) => a.id === s.assignmentId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
const aiSlot = '<div id="assistant"></div>';
const workspace = '<div class="tabs" id="teacher-tabs"></div><div id="workspace"></div>';
function dashboard(main) {
  const rows = active('users').filter((u) => u.role === 'student' && u.className === current().className);
  const results = db.quizResults.filter((r) => r.mode === 'exam' && rows.some((u) => u.id === r.userId));
  const pending = submissions().filter((s) => s.status === 'submitted');
  const groups = [
    [0, 5, 'Dưới 5'],
    [5, 6.5, '5 – dưới 6,5'],
    [6.5, 8, '6,5 – dưới 8'],
    [8, 9, '8 – dưới 9'],
    [9, 11, '9 – 10'],
  ].map(([low, high, label]) => [label, results.filter((r) => r.score >= low && r.score < high).length]);
  main.innerHTML =
    heading(
      'Lớp ' + esc(current().className || 'của tôi'),
      'Theo dõi kết quả thi thử và phản hồi bài tập.',
      link('teacher-assignment', 'Giao bài ' + icon('arrow')),
      'Không gian giáo viên'
    ) +
    kpis([
      ['Học sinh', rows.length, 'Đang hoạt động'],
      ['Điểm trung bình', average(results), 'Thi thử THPT'],
      ['Bài đã giao', ownTasks().filter((a) => a.status === 'active').length, 'Của bạn'],
      ['Chờ chấm', pending.length, 'Bài tự luận'],
    ]) +
    `<div class="grid"><div class="stack"><section class="panel stack"><h2>Phân bố điểm thi thử</h2>${bars(groups, 'Số lượt thi theo mức điểm', results.length, ' lượt')}</section>
      <section class="panel"><h2>Danh sách học sinh</h2>${rows.map((u) => `<div class="row-item"><div><strong>${esc(u.name)}</strong><small>${esc(u.email)}</small></div><span>${average(results.filter((r) => r.userId === u.id))} / 10</span></div>`).join('') || empty()}</section></div>
      <aside class="stack"><section class="panel"><h2>Bài chờ chấm</h2>${pending.map((s) => `<article class="row-item"><div><strong>${esc(student(s.userId))}</strong><small>${esc(byId('assignments', s.assignmentId)?.title)}</small></div>${link('teacher-assignment', 'Chấm bài', 'soft compact', '?grade=' + s.id)}</article>`).join('') || empty('Không còn bài chờ chấm.')}</section>
      <section class="panel"><h2>Hoạt động gần đây</h2>${
        submissions()
          .slice(0, 5)
          .map(
            (s) =>
              `<div class="row-item"><div>${esc(student(s.userId))}<small>${date(s.updatedAt)}</small></div>${status(s.status)}</div>`
          )
          .join('') || empty()
      }</section></aside></div>`;
}
function manage(main) {
  main.innerHTML =
    heading('Quản lý sự kiện', 'Biên tập nội dung, niên đại và chủ đề lịch sử.', aiSlot, 'Kho học liệu') +
    workspace;
  tabs(
    $('#teacher-tabs'),
    [
      ['events', 'Sự kiện'],
      ['periods', 'Giai đoạn'],
    ],
    (name) => catalog($('#workspace'), name)
  );
  const id = new URLSearchParams(location.search).get('event');
  const selectedEvent = events().find((e) => e.id === id);
  if (selectedEvent) {
    $('#f-find').value = selectedEvent.title;
    $('#f-find').dispatchEvent(new Event('input'));
  }
  assistant($('#assistant'), 'summary', { getId: () => selectedEvent?.id });
}
function builder(main) {
  main.innerHTML =
    heading(
      'Dựng trục thời gian',
      'Đưa mốc vào trục theo thứ tự bạn muốn, sau đó xem thử như học sinh.',
      '<button class="action" id="new-track">' + icon('plus') + ' Trục mới</button>',
      'Xưởng học liệu'
    ) +
    `<div class="stack"><div class="grid"><section class="panel stack" id="track-form"></section><section class="panel"><h2>Trục chuyên đề</h2><div id="track-list"></div></section></div>
    <section class="panel stack"><div class="spread"><h2>Xem trước trực tiếp</h2><small id="track-size"></small></div><div class="track-area" id="track-preview"></div></section></div>`;
  let selected;
  const list = $('#track-list');
  function draw() {
    list.innerHTML = db.timelines
      .map(
        (t) =>
          `<div class="row-item"><div class="with-thumb">${t.eventIds.length && byId('events', t.eventIds[0]) ? pic(byId('events', t.eventIds[0]), 'thumb') : ''}<div><strong>${esc(t.title)}</strong><small>${t.eventIds.length} mốc · ${t.status === 'active' ? 'Đang dùng' : 'Đã lưu trữ'}</small></div></div>${actionsFor(t)}</div>`
      )
      .join('');
    bindActions(list, 'timelines', edit, () => {
      draw();
      edit(byId('timelines', selected));
    });
  }
  function edit(row) {
    selected = row?.id;
    let ids = [...(row?.eventIds || [])];
    $('#track-form').innerHTML =
      `<form id="timeline-form" class="stack"><h2>${row ? 'Sửa trục' : 'Tạo trục mới'}</h2>${titleField(row?.title)}${textarea('description', 'Mô tả', row?.description, 'required maxlength="500"')}
      ${select('add-event', 'Thêm mốc', '')}<div class="actions"><button type="button" id="add-event" class="soft compact">${icon('plus')} Thêm vào trục</button><button type="button" id="sort-events" class="chip">Xếp theo năm</button></div>
      <div id="ordered"></div><button class="action" id="save-track">Lưu trục thời gian</button></form>`;
    function preview() {
      const rows = ids.map((id) => byId('events', id)).filter(Boolean);
      $('#f-add-event').innerHTML = options(
        events()
          .filter((e) => !ids.includes(e.id))
          .sort(byTime)
      );
      $('#add-event').disabled = !$('#f-add-event').value;
      $('#ordered').innerHTML =
        rows
          .map(
            (e, i) =>
              `<div class="row-item"><div>${e.year} · ${esc(e.title)}${e.status === 'active' ? '' : ' (đã lưu trữ)'}</div><div class="actions">${[
                [-1, 'Lên', '↑'],
                [1, 'Xuống', '↓'],
                [0, 'Bỏ', '×'],
              ]
                .map(
                  ([delta, label, symbol]) =>
                    `<button type="button" class="icon-btn" data-at="${i}" data-delta="${delta}" aria-label="${label} ${esc(e.title)}" ${i + delta < 0 || i + delta >= rows.length ? 'disabled' : ''}>${symbol}</button>`
                )
                .join('')}</div></div>`
          )
          .join('') || empty('Chọn mốc để bắt đầu.');
      $$('[data-at]').forEach(
        (b) =>
          (b.onclick = () => {
            const i = Number(b.dataset.at),
              d = Number(b.dataset.delta);
            if (!d) ids.splice(i, 1);
            else [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
            preview();
          })
      );
      const shown = rows.filter((e) => events().some((item) => e.id === item.id));
      $('#track-size').textContent = shown.length + ' mốc đang hoạt động';
      const area = $('#track-preview');
      area.innerHTML = shown.length ? track(shown) : empty('Chưa có mốc hiển thị.');
      $$('[data-event]', area).forEach((b) => (b.onclick = () => detail(byId('events', b.dataset.event))));
    }
    $('#add-event').onclick = () => {
      const id = $('#f-add-event').value;
      if (id && !ids.includes(id)) ids.push(id);
      preview();
    };
    $('#sort-events').onclick = () => {
      ids.sort((a, b) => byTime(byId('events', a), byId('events', b)));
      preview();
    };
    submit($('#timeline-form'), async ({ title, description }) => {
      if (!ids.length) throw Error('Cần ít nhất một sự kiện.');
      const record = await save(
        'timelines',
        { title, description, eventIds: ids, teacherId: current().id },
        row?.id
      );
      draw();
      edit(record);
      toast('Đã lưu trục thời gian.');
    });
    preview();
  }
  $('#new-track').onclick = () => edit();
  draw();
  edit(active('timelines')[2]);
}
function relations(main) {
  main.innerHTML =
    heading(
      'Dựng sơ đồ nhân quả',
      'Thêm quan hệ có hướng và kiểm tra sơ đồ trước khi lưu.',
      aiSlot,
      'Xưởng học liệu'
    ) +
    `<div class="stack">
    <section class="panel" id="relation-form"></section><section class="panel stack" id="graph"></section>
    <section class="panel"><h2>Liên kết đang dùng</h2><div id="relations"></div></section></div>`;
  let preview = null,
    editing = null;
  const edges = () =>
    active('causalityLinks')
      .filter((l) => l.id !== editing)
      .concat(preview ? [preview] : []);
  const view = graph($('#graph'), { teacher: true, id: 'e16', timeline: 't3', edges });
  function draw() {
    $('#relations').innerHTML =
      active('causalityLinks')
        .map(
          (l) =>
            `<article class="row-item"><div><strong>${esc(eventName(l.fromEventId))} → ${esc(eventName(l.toEventId))}</strong><small>${esc(l.label)}</small></div><button class="soft compact" data-change="${l.id}">Sửa</button><button class="chip" data-remove="${l.id}">Xóa</button></article>`
        )
        .join('') || empty();
    $$('[data-change]').forEach(
      (b) =>
        (b.onclick = () => {
          edit(byId('causalityLinks', b.dataset.change));
          $('#relation-form').scrollIntoView();
        })
    );
    $$('[data-remove]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (
            !(await confirmAction(
              'Xóa liên kết?',
              'Hai sự kiện sẽ được giữ nguyên, chỉ gỡ mũi tên giữa chúng.',
              'Xóa liên kết'
            ))
          )
            return;
          await archive('causalityLinks', b.dataset.remove);
          edit();
          draw();
          view.redraw();
          toast('Đã gỡ liên kết.');
        })
    );
  }
  function edit(row = {}) {
    editing = row.id;
    preview = null;
    $('#relation-form').innerHTML =
      `<form id="edge" class="stack"><div class="filters">${select('from', 'Nguyên nhân', opt('', 'Chọn mốc') + options(events().sort(byTime), row.fromEventId), 'required')}
      ${select('to', 'Hệ quả', opt('', 'Chọn mốc') + options(events().sort(byTime), row.toEventId), 'required')}
      ${input('label', 'Nhãn quan hệ', row.label, 'required maxlength="44" minlength="3"')}</div>${textarea('explanation', 'Căn cứ lịch sử', row.explanation, 'required minlength="8" maxlength="1500"')}
      <div class="spread"><small id="edge-check" aria-live="polite"></small><div class="actions"><button type="button" id="reset-edge" class="soft">Làm mới</button><button id="save-edge" class="action">${editing ? 'Lưu thay đổi' : 'Thêm liên kết'}</button></div></div></form>`;
    const check = () => {
      const from = $('#f-from').value,
        to = $('#f-to').value;
      const reason = validLink(
        from,
        to,
        active('causalityLinks').filter((l) => l.id !== editing)
      );
      $('#edge-check').textContent = reason || 'Hợp lệ · Đang xem trước trên sơ đồ.';
      $('#edge-check').className = reason ? 'danger' : 'good';
      $('#save-edge').disabled = !!reason;
      preview = reason
        ? null
        : {
            fromEventId: from,
            toEventId: to,
            label: $('#f-label').value.trim() || 'Gợi ý quan hệ',
            explanation: $('#f-explanation').value.trim(),
          };
      if (preview) view.showAll(from);
      else view.redraw();
      return reason;
    };
    $('#edge').oninput = check;
    $('#reset-edge').onclick = () => {
      edit();
      view.redraw();
    };
    submit($('#edge'), async (data) => {
      const error = check();
      if (error) throw Error(error);
      const id = preview.fromEventId;
      await save('causalityLinks', preview, editing);
      edit();
      draw();
      view.showAll(id);
      toast('Đã lưu quan hệ.');
    });
    if (row.fromEventId) check();
  }
  assistant($('#assistant'), 'chain', {
    getId: view.getId,
    trace: (id) => trace(id, true),
    onSave: (text, candidate) => {
      if (candidate) edit({ ...candidate, explanation: text.slice(0, 1500) });
    },
  });
  edit();
  draw();
}
export async function render(main) {
  if (page === 'teacher-assignment') return (await import('./assignments.js')).render(main);
  const views = {
    'teacher-dashboard': dashboard,
    'teacher-event-manage': manage,
    'teacher-timeline-build': builder,
    'teacher-causality-build': relations,
  };
  views[page](main);
}
