import { assistant } from './ai-assistant.js';
import { active, byId, save } from '../api.js';
import { current, role } from '../auth.js';
import {
  $,
  $$,
  page,
  link,
  icon,
  iconButton,
  heading,
  esc,
  select,
  input,
  options,
  opt,
  norm,
  events,
  periodName,
  param,
  pic,
  byTime,
  empty,
  modal,
  dragScroll,
  scrollBehavior,
  toast,
} from '../ui.js';

const preview = page === 'visitor-preview';
export const displayDate = (e) => (e.date.length === 4 ? e.date : e.date.split('-').reverse().join('/'));
export function detail(item) {
  const canStudy = role() === 'student';
  const known = current()?.learned?.includes(item.id);
  const box = modal(
    item.title,
    `<article class="stack detail">${pic(item, 'detail-art', true)}<div class="actions"><span class="tag">${displayDate(item)}</span><span>${esc(periodName(item.periodId))}</span></div>
    ${[
      ['Bối cảnh', item.summary],
      ['Diễn biến chính', item.detail],
      ['Ý nghĩa lịch sử', item.meaning],
      ['Nhân vật và lực lượng', item.figures],
    ]
      .map(([label, value]) => `<section><h3>${label}</h3><p>${esc(value)}</p></section>`)
      .join('')}
    <div class="actions">${
      canStudy
        ? `<button id="learned" class="action" ${known ? 'disabled' : ''}>${icon('check')} ${known ? 'Đã học' : 'Đánh dấu đã học'}</button>
    ${link('student-causality', 'Xem nhân quả', 'soft', '?event=' + item.id)}${link('student-quiz', 'Ôn câu liên quan', 'soft', '?event=' + item.id)}`
        : preview
          ? link('register', 'Đăng ký để ôn tập')
          : ''
    }</div></article>`,
    'wide'
  );
  if ($('#learned', box))
    $('#learned', box).onclick = async (e) => {
      const button = e.currentTarget;
      await save('users', { learned: [...new Set([...(current().learned || []), item.id])] }, current().id);
      button.textContent = 'Đã học';
      button.disabled = true;
      toast('Đã ghi nhận tiến độ.');
    };
}
export function track(items, vertical = false) {
  return `<div class="track ${vertical ? 'vertical' : ''}">${items
    .map(
      (e) => `<button class="milestone" data-event="${esc(e.id)}">
    <span class="year">${e.year}</span><i></i><span class="history-card">${pic(e)}<span class="history-info"><small>${esc(e.type)}</small><strong>${esc(e.title)}</strong><span class="small">${displayDate(e)} ${icon('arrow', 16)}</span></span></span></button>`
    )
    .join('')}</div>`;
}
export function bindTrack(area) {
  dragScroll(area);
  $$('[data-event]', area).forEach((btn) => (btn.onclick = () => detail(byId('events', btn.dataset.event))));
}
export function render(main) {
  const rows = events().sort(byTime);
  const target = rows.find((e) => e.id === param('event'));
  const start = active('periods').find((p) => p.id === param('period'))?.id || '';
  const order = active('timelines');
  main.innerHTML =
    heading(
      'Trục thời gian',
      preview
        ? 'Chọn một dấu mốc để khám phá câu chuyện phía sau.'
        : 'Khám phá các sự kiện theo niên đại, chủ đề hoặc tranh minh họa.',
      preview ? link('register', 'Đăng ký học ' + icon('arrow')) : '<div id="assistant"></div>',
      preview ? 'Không gian xem thử' : 'Phòng trưng bày'
    ) +
    `<div id="view-tabs"></div><div id="time-view" class="stack">
    <div class="filters">${input('query', 'Tìm sự kiện', '', 'placeholder="Tên, năm, nhân vật…"', 'search')}
    ${select('period', 'Giai đoạn', opt('', 'Tất cả giai đoạn') + options(active('periods'), start))}
    ${select('type', 'Loại sự kiện', opt('', 'Tất cả loại') + [...new Set(rows.map((e) => e.type))].map((v) => opt(v, v)).join(''))}
    ${select('collection', 'Trục chuyên đề', opt('', 'Tất cả sự kiện') + options(order))}</div>
    <section class="panel timeline-panel stack"><div class="spread"><div class="actions"><strong id="count" aria-live="polite"></strong><small id="scale"></small></div><div class="actions controls">${iconButton('out', 'minus', 'Thu nhỏ')}${iconButton('in', 'plus', 'Phóng to')}${iconButton('fit', 'fit', 'Xem toàn cảnh')}<button class="soft compact" id="direction">${icon('time')} Xem dọc</button></div></div>
    <div id="viewport" class="track-area" tabindex="0" role="region" aria-label="Các mốc lịch sử, kéo hoặc cuộn để xem"></div>
    <div class="mini-map" aria-label="Bản đồ thu nhỏ" id="mini"></div><div class="spread"><small>Kéo để di chuyển · Chọn năm trên bản đồ thu nhỏ</small><div class="actions">${iconButton('prev', 'prev', 'Trước')}${iconButton('next', 'next', 'Sau')}</div></div></section>
    ${preview ? `<aside class="panel spread"><div><h2>Ghi lại hành trình học tập</h2><p>Lưu tiến độ, xem quan hệ giữa các mốc và luyện đề tốt nghiệp.</p></div>${link('login', 'Dùng thử ngay ' + icon('arrow'))}</aside>` : ''}</div><div id="gallery" hidden></div>`;
  let zoom = 100,
    vertical = false,
    filtered = [],
    overview = false;
  const area = $('#viewport');
  dragScroll(area);
  const move = (ratio) => {
    const size = vertical ? area.scrollHeight - area.clientHeight : area.scrollWidth - area.clientWidth;
    const offset = Math.max(0, size * ratio);
    area.scrollTo({ left: vertical ? 0 : offset, top: vertical ? offset : 0, behavior: scrollBehavior() });
  };
  const jump = (id) => {
    const el = $$('[data-event]', area).find((el) => el.dataset.event === id);
    if (!el) return;
    area.scrollTo({
      left: vertical ? 0 : el.offsetLeft - (area.clientWidth - el.offsetWidth) / 2,
      top: vertical ? el.offsetTop - (area.clientHeight - el.offsetHeight) / 2 : 0,
      behavior: scrollBehavior(),
    });
  };
  function draw() {
    const search = norm($('#f-query').value),
      type = $('#f-type').value,
      period = $('#f-period').value;
    const ids = byId('timelines', $('#f-collection').value)?.eventIds;
    filtered = rows.filter(
      (e) =>
        (!period || e.periodId === period) &&
        (!type || e.type === type) &&
        (!ids || ids.includes(e.id)) &&
        norm([e.title, e.year, e.figures, e.summary].join(' ')).includes(search)
    );
    if (ids) filtered.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    $('#count').textContent = filtered.length + ' sự kiện';
    $('#scale').textContent = overview ? 'Toàn cảnh' : zoom + '%';
    $('#out').disabled = zoom <= 60;
    $('#in').disabled = zoom >= 160;
    $('#direction').innerHTML = icon('time') + (vertical ? ' Xem ngang' : ' Xem dọc');
    area.classList.toggle('overview', overview);
    area.classList.toggle('vscroll', vertical && !overview);
    area.style.setProperty('--tile', Math.round((245 * zoom) / 100) + 'px');
    area.innerHTML = filtered.length
      ? track(filtered, vertical && !overview)
      : empty('Không tìm thấy mốc phù hợp.', '<button id="clear" class="soft">Xóa bộ lọc</button>');
    if ($('#clear'))
      $('#clear').onclick = () => {
        $$('.filters input, .filters select').forEach((f) => {
          f.value = '';
        });
        draw();
      };
    $$('[data-event]', area).forEach(
      (btn) => (btn.onclick = () => detail(byId('events', btn.dataset.event)))
    );
    const stride = Math.max(1, Math.ceil(filtered.length / (area.clientWidth < 530 ? 4 : 10)));
    const marks = filtered.filter((e, i) => i % stride === 0 || i === filtered.length - 1);
    $('#mini').innerHTML = marks
      .map((e) => `<button data-jump="${e.id}" title="${esc(e.title)}"><i></i>${e.year}</button>`)
      .join('');
    $$('[data-jump]').forEach(
      (btn) =>
        (btn.onclick = () => {
          if (overview) {
            overview = false;
            draw();
          }
          jump(btn.dataset.jump);
        })
    );
    $('#prev').disabled = $('#next').disabled = !filtered.length || overview;
    area.scrollTo(0, 0);
  }
  $$('.filters select, .filters input').forEach((field) => (field.oninput = draw));
  $('#direction').onclick = () => {
    vertical = !vertical;
    overview = false;
    draw();
  };
  $('#fit').onclick = () => {
    overview = !overview;
    draw();
  };
  $('#in').onclick = () => {
    zoom += 20;
    overview = false;
    draw();
  };
  $('#out').onclick = () => {
    zoom -= 20;
    overview = false;
    draw();
  };
  function step(sign) {
    const size = vertical ? area.scrollHeight - area.clientHeight : area.scrollWidth - area.clientWidth;
    move(((vertical ? area.scrollTop : area.scrollLeft) + (sign * 265 * zoom) / 100) / Math.max(1, size));
  }
  $('#prev').onclick = () => step(-1);
  $('#next').onclick = () => step(1);
  area.addEventListener(
    'wheel',
    (e) => {
      if (vertical || overview || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const left = area.scrollLeft;
      if ((e.deltaY < 0 && left > 0) || (e.deltaY > 0 && left + area.clientWidth < area.scrollWidth - 1)) {
        e.preventDefault();
        area.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );
  draw();
  if (!preview) {
    gallery(rows);
    assistant(document.getElementById('assistant'), 'summary', {
      getId: () => target?.id || filtered[0]?.id,
    });
  }
  if (target) {
    jump(target.id);
    detail(target);
  }
}

function gallery(rows) {
  const host = $('#gallery');
  let period = '',
    visible = [];
  $('#view-tabs').innerHTML =
    `<div class="tabs"><button id="time-tab" class="active">${icon('time')} Trục thời gian</button><button id="gallery-tab">${icon('photo')} Thư viện tranh</button></div>`;
  function switchTab(show) {
    host.hidden = !show;
    $('#time-view').hidden = show;
    $('#gallery-tab').classList.toggle('active', show);
    $('#time-tab').classList.toggle('active', !show);
    if (show) draw();
  }
  $('#gallery-tab').onclick = () => switchTab(true);
  $('#time-tab').onclick = () => switchTab(false);
  host.innerHTML = `<section class="stack"><div class="spread"><h2>Tranh minh họa lịch sử</h2>${input('gallery-search', 'Tìm tranh', '', 'placeholder="Tên tranh hoặc năm…"', 'search')}</div>
  <div id="gallery-filters" class="actions">${[{ id: '', title: 'Tất cả' }, ...active('periods')].map((p) => `<button class="chip" data-period="${p.id}">${esc(p.title)}</button>`).join('')}</div>
  <div class="exhibits" id="artworks"></div></section>`;
  function draw() {
    const key = norm($('#f-gallery-search').value);
    visible = rows.filter((e) => (!period || e.periodId === period) && norm(e.title + e.year).includes(key));
    $$('[data-period]').forEach((b) => {
      b.classList.toggle('active', b.dataset.period === period);
      b.setAttribute('aria-pressed', b.dataset.period === period);
    });
    $('#artworks').innerHTML =
      visible
        .map(
          (e, i) =>
            `<button class="exhibit" data-art="${i}"><div>${pic(e)}</div><article><div><span>${displayDate(e)}</span><h3>${esc(e.title)}</h3></div></article></button>`
        )
        .join('') || empty('Chưa có tranh khớp bộ lọc.');
    $$('[data-art]').forEach((b) => (b.onclick = () => lightbox(Number(b.dataset.art))));
  }
  function lightbox(i) {
    const box = modal(
      'Thư viện tranh',
      `<figure class="stack" id="lightbox"></figure><div class="actions">${iconButton('art-prev', 'prev', 'Ảnh trước')}<span id="art-num"></span>${iconButton('art-next', 'next', 'Ảnh sau')}<button class="soft" id="enlarge">${icon('fit')} Phóng to</button></div>`,
      'lightbox'
    );
    function show(delta) {
      i = (i + delta + visible.length) % visible.length;
      const e = visible[i];
      $('#lightbox').innerHTML =
        `<div class="art-frame">${pic(e, '', true)}</div><figcaption><h3>${displayDate(e)} · ${esc(e.title)}</h3><p>${esc(e.meaning)}</p><small>Nguồn · ${esc(e.credit || 'Sử Ký Ngày Nay · Tranh minh họa SVG')}</small></figcaption>`;
      $('#art-num').textContent = i + 1 + ' / ' + visible.length;
      $('#enlarge').textContent = 'Phóng to';
    }
    $('#art-prev').onclick = () => show(-1);
    $('#art-next').onclick = () => show(1);
    $('#enlarge').onclick = (e) => {
      e.currentTarget.textContent = $('.art-frame').classList.toggle('enlarged') ? 'Thu nhỏ' : 'Phóng to';
    };
    box.onkeydown = (e) => {
      if (e.key === 'ArrowRight') show(1);
      if (e.key === 'ArrowLeft') show(-1);
    };
    show(0);
  }
  $$('[data-period]').forEach(
    (b) =>
      (b.onclick = () => {
        period = b.dataset.period;
        draw();
      })
  );
  $('#f-gallery-search').oninput = draw;
  if (param('view') === 'gallery') switchTab(true);
}
