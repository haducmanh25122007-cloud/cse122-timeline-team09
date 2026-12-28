import { db, byId, active, save, archive } from '../api.js';
import {
  $,
  $$,
  esc,
  norm,
  icon,
  pic,
  empty,
  input,
  select,
  opt,
  options,
  textarea,
  submit,
  modal,
  toast,
  confirmAction,
  periodName,
  status,
} from '../ui.js';

export function tabs(host, list, onChange, initial) {
  host.innerHTML = list
    .map(([key, name]) => `<button type="button" data-tab="${key}">${name}</button>`)
    .join('');
  function change(key) {
    $$('button', host).forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === key);
      b.setAttribute('aria-pressed', b.dataset.tab === key);
    });
    onChange(key);
  }
  $$('button', host).forEach((b) => (b.onclick = () => change(b.dataset.tab)));
  change(initial || list[0][0]);
  return change;
}
export function editor(title, fields, handler, label = 'Lưu thay đổi') {
  const box = modal(
    title,
    `<form id="editor" class="stack">${fields}<div class="actions end"><button type="button" class="soft" data-close>Hủy</button><button class="action" id="save-record">${label}</button></div></form>`,
    'wide'
  );
  submit($('#editor', box), async (data) => {
    await handler(data);
    box.close();
    toast('Đã lưu thay đổi.');
  });
  return box;
}
export const titleField = (value) => input('title', 'Tên', value, 'required minlength="3" maxlength="100"');
export const actionsFor = (row) =>
  `<div class="actions"><button type="button" class="soft compact" data-edit="${row.id}">Sửa</button><button type="button" class="chip" data-archive="${row.id}">${row.status === 'active' ? 'Lưu trữ' : 'Khôi phục'}</button></div>`;
export function bindActions(host, name, edit, refresh) {
  $$('[data-edit]', host).forEach((b) => (b.onclick = () => edit(byId(name, b.dataset.edit))));
  $$('[data-archive]', host).forEach(
    (b) =>
      (b.onclick = async () => {
        const row = byId(name, b.dataset.archive);
        if (
          row.status === 'active' &&
          !(await confirmAction(
            'Lưu trữ mục này?',
            'Mục sẽ được ẩn khỏi các danh sách đang hoạt động và có thể khôi phục sau.',
            'Lưu trữ'
          ))
        )
          return;
        await archive(name, row.id);
        refresh();
        toast('Đã đổi trạng thái.');
      })
  );
}
export function catalog(host, name = 'events') {
  const isEvent = name === 'events';
  host.innerHTML = `<div class="stack"><div class="filters">${input('find', 'Tìm kiếm', '', 'placeholder="Từ khóa…"', 'search')}
    ${isEvent ? select('filter-period', 'Giai đoạn', opt('', 'Tất cả') + options(db.periods)) : ''}
    ${select('filter-state', 'Trạng thái', opt('', 'Tất cả') + opt('active', 'Đang dùng') + opt('archived', 'Đã lưu trữ'))}
    <button class="action" id="add-record">${icon('plus', 18)} Thêm ${isEvent ? 'sự kiện' : 'giai đoạn'}</button></div>
    <section class="panel" id="catalog-list"></section></div>`;
  const list = $('#catalog-list', host);
  function draw() {
    const key = norm($('#f-find', host).value),
      state = $('#f-filter-state', host).value,
      p = $('#f-filter-period', host)?.value;
    const rows = db[name].filter(
      (row) =>
        (!state || row.status === state) &&
        (!p || row.periodId === p) &&
        norm([row.title, row.year, row.topic, row.type, row.figures].join(' ')).includes(key)
    );
    list.innerHTML =
      `<div class="spread"><h2>${isEvent ? 'Sự kiện lịch sử' : 'Giai đoạn và chủ đề'}</h2><small>${rows.length} mục</small></div>` +
      (rows
        .map(
          (row) =>
            `<article class="row-item"><div class="with-thumb">${isEvent ? pic(row, 'thumb') : `<span class="topic-icon">${icon('book')}</span>`}<div><strong>${isEvent ? row.year + ' · ' : ''}${esc(row.title)}</strong><small>${isEvent ? esc(periodName(row.periodId) + ' · ' + row.type) : esc(row.start + '–' + row.end + ' · ' + row.topic)}</small></div></div>${status(row.status)}${actionsFor(row)}</article>`
        )
        .join('') || empty('Không tìm thấy bản ghi.'));
    bindActions(list, name, edit, draw);
  }
  function edit(row = {}) {
    const fields = isEvent
      ? `<div class="fields">${titleField(row.title)}${input('date', 'Ngày hoặc năm (YYYY-MM-DD hoặc YYYY)', row.date, 'required pattern="[0-9]{4}(-[0-9]{2}-[0-9]{2})?" placeholder="1945-09-02"')}
      ${select(
        'periodId',
        'Giai đoạn',
        options(
          db.periods.filter((p) => p.status === 'active' || p.id === row.periodId),
          row.periodId
        ),
        'required'
      )}
      ${input('type', 'Loại sự kiện', row.type, 'required list="event-types" maxlength="40"')}<datalist id="event-types">${[...new Set(db.events.map((e) => e.type))].map((t) => opt(t, t)).join('')}</datalist>
      ${input('figures', 'Nhân vật và lực lượng', row.figures, 'required maxlength="300"')}
      ${select(
        'image',
        'Tranh minh họa',
        opt('heritage.svg', 'Cổng thành', row.image) +
          Array.from({ length: 35 }, (_, i) => {
            const id = 'e' + String(i + 1).padStart(2, '0');
            return opt(id + '.svg', byId('events', id)?.title || id, row.image);
          }).join('')
      )}</div>
      ${textarea('summary', 'Bối cảnh và tóm tắt', row.summary, 'required minlength="10" maxlength="1600"')}
      ${textarea('detail', 'Diễn biến chính', row.detail, 'required minlength="10" maxlength="5000"')}
      ${textarea('meaning', 'Ý nghĩa lịch sử', row.meaning, 'required minlength="10" maxlength="2000"')}`
      : `${titleField(row.title)}<div class="fields">${input('start', 'Năm bắt đầu', row.start, 'min="1" max="9999" required', 'number')}${input('end', 'Năm kết thúc', row.end, 'min="1" max="9999" required', 'number')}</div>
       ${input('topic', 'Chủ đề ôn thi', row.topic, 'required maxlength="100"')}${input('color', 'Màu mốc', row.color || '#9b2226', 'required', 'color')}`;
    editor((row.id ? 'Sửa ' : 'Tạo ') + (isEvent ? 'sự kiện' : 'giai đoạn'), fields, async (data) => {
      if (isEvent) {
        data.year = Number(data.date.slice(0, 4));
        if (
          data.year < 1 ||
          (data.date.length > 4 &&
            (isNaN(Date.parse(data.date)) || new Date(data.date).toISOString().slice(0, 10) !== data.date))
        )
          throw Error('Ngày không hợp lệ.');
        const p = byId('periods', data.periodId);
        if (data.year < p.start || data.year > p.end)
          throw Error(`Năm phải trong giai đoạn ${p.start}–${p.end}.`);
        if (
          active('causalityLinks').some(
            (l) =>
              (l.fromEventId === row.id && data.date > byId('events', l.toEventId)?.date) ||
              (l.toEventId === row.id && data.date < byId('events', l.fromEventId)?.date)
          )
        )
          throw Error('Ngày mới đảo thứ tự quan hệ nhân quả. Hãy kiểm tra các liên kết trước.');
        data.credit = 'Sử Ký Ngày Nay · Tranh minh họa SVG';
      } else {
        data.start = Number(data.start);
        data.end = Number(data.end);
        if (data.start > data.end) throw Error('Năm kết thúc phải từ năm bắt đầu trở đi.');
        if (db.events.some((e) => e.periodId === row.id && (e.year < data.start || e.year > data.end)))
          throw Error('Khoảng năm mới bỏ sót sự kiện đang thuộc giai đoạn.');
      }
      if (db[name].some((r) => r.id !== row.id && norm(r.title) === norm(data.title)))
        throw Error('Tên này đã có trong danh mục.');
      await save(name, data, row.id);
      draw();
    });
  }
  $('#add-record', host).onclick = () => edit();
  $$('.filters input,.filters select', host).forEach((f) => (f.oninput = draw));
  draw();
}
