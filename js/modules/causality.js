import { active, byId } from '../api.js';
import {
  $,
  $$,
  heading,
  events,
  select,
  opt,
  options,
  iconButton,
  icon,
  pic,
  artwork,
  esc,
  param,
  empty,
  dragScroll,
  scrollBehavior,
  eventName,
  byTime,
  modal,
  link,
  toast,
} from '../ui.js';
import { assistant } from './ai-assistant.js';

export function neighbors(id, links, reverse = false) {
  const seen = new Set([id]);
  const visit = (key) => {
    for (const edge of links) {
      const from = reverse ? edge.toEventId : edge.fromEventId;
      const to = reverse ? edge.fromEventId : edge.toEventId;
      if (key === from && !seen.has(to)) {
        seen.add(to);
        visit(to);
      }
    }
  };
  visit(id);
  seen.delete(id);
  return seen;
}
export function validLink(from, to, links) {
  if (!from || !to || from === to) return 'Cần chọn hai sự kiện khác nhau.';
  if (links.some((l) => l.fromEventId === from && l.toEventId === to)) return 'Quan hệ này đã tồn tại.';
  if (neighbors(to, links).has(from)) return 'Liên kết này sẽ tạo vòng lặp.';
  if (byId('events', from).date > byId('events', to).date) return 'Nguyên nhân phải có trước hệ quả.';
  return '';
}
export function trace(id, teacher = false) {
  const rows = events().sort(byTime),
    ids = new Set(rows.map((e) => e.id));
  const links = active('causalityLinks').filter((l) => ids.has(l.fromEventId) && ids.has(l.toEventId));
  const before = neighbors(id, links, true),
    after = neighbors(id, links);
  const prior = rows.filter((e) => before.has(e.id)),
    later = rows.filter((e) => after.has(e.id));
  const connected = links.filter((l) => l.toEventId === id || l.fromEventId === id);
  const reasons = connected.map((l) => l.label + ' · ' + l.explanation);
  const candidate = teacher && later.find((e) => !validLink(id, e.id, links));
  return {
    text: connected.length
      ? [
          'Nguyên nhân liên quan · ' + (prior.map((e) => e.title).join(', ') || 'Chưa có'),
          'Mốc chính · ' + eventName(id),
          'Hệ quả liên quan · ' + (later.map((e) => e.title).join(', ') || 'Chưa có'),
          ...reasons,
        ].join('\n')
      : '',
    candidate: candidate
      ? { fromEventId: id, toEventId: candidate.id, label: 'Tác động gián tiếp', explanation: reasons[0] }
      : null,
  };
}
function wrap(text, limit) {
  const lines = [''];
  for (const word of text.split(' ')) {
    if ((lines.at(-1) + ' ' + word).length > limit && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
  }
  return lines
    .slice(0, 3)
    .map(
      (row, i) => esc(row.slice(0, limit)) + (row.length > limit || (i === 2 && lines.length > 3) ? '…' : '')
    );
}
// Ba cột đọc theo đường zíc zắc, nhãn đặt giữa các nút thay vì che nội dung.
export function graph(host, config = {}) {
  const teacher = !!config.teacher;
  let timeline = config.timeline || '',
    selected = config.id,
    zoom = 1,
    timer,
    playing = false;
  let rows = [],
    edges = [],
    positions = {},
    width = 0,
    height = 0;
  host.innerHTML = `<div class="graph-tools spread">
    ${select('topic', 'Chuyên đề', opt('', 'Tất cả sự kiện') + options(active('timelines'), timeline))}
    <div class="actions controls">${iconButton('decrease', 'minus', 'Thu nhỏ')}${iconButton('increase', 'plus', 'Phóng to')}${iconButton('overview', 'fit', 'Vừa khung hình')}
    <button class="action compact" id="trace">${icon('play', 17)} Chạy truy vết từng bước</button></div></div>
    <div class="graph-key actions"><span>Nguyên nhân</span><span>Mốc đang chọn</span><span>Hệ quả</span><small id="trace-status" aria-live="polite"></small></div>
    <div class="canvas-scroll" id="canvas" tabindex="0" role="region" aria-label="Sơ đồ có hướng. Kéo vùng nhìn, chọn mốc hoặc nhãn quan hệ."></div><div id="relationship"></div>`;
  const canvas = $('#canvas', host),
    screen = $('#relationship', host);
  dragScroll(canvas);
  const stop = () => {
    clearInterval(timer);
    playing = false;
    $('#trace', host).innerHTML = icon('play', 17) + ' Chạy truy vết từng bước';
  };
  const fitScale = () => Math.min((canvas.clientWidth - 2) / width, (canvas.clientHeight - 2) / height);
  const setZoom = (value) => {
    if (!width || !height) return;
    zoom = Math.max(Math.min(0.32, fitScale()), Math.min(2.2, value));
    const svg = $('svg', canvas);
    if (svg) {
      svg.style.width = width * zoom + 'px';
      svg.style.height = height * zoom + 'px';
    }
  };
  function center(id) {
    const pt = positions[id];
    if (!pt) return;
    canvas.scrollTo({
      left: (pt.x + 105) * zoom - canvas.clientWidth / 2,
      top: (pt.y + 51) * zoom - canvas.clientHeight / 2,
      behavior: scrollBehavior(),
    });
  }
  function selectNode(id, step) {
    selected = id;
    const before = neighbors(id, edges, true),
      after = neighbors(id, edges);
    const group = new Set([...before, id, ...after]);
    $$('[data-node]', canvas).forEach((el) => {
      const key = el.dataset.node;
      el.setAttribute(
        'class',
        'node ' + (key === id ? 'chosen' : before.has(key) ? 'prior' : after.has(key) ? 'later' : 'faint')
      );
      el.setAttribute('aria-pressed', key === id);
    });
    $$('[data-edge]', canvas).forEach((el) => {
      const edge = edges[Number(el.dataset.edge)];
      const on = group.has(edge.fromEventId) && group.has(edge.toEventId);
      el.classList.toggle('faint', !on);
      el.classList.toggle('upstream', on && before.has(edge.fromEventId));
      el.classList.toggle('downstream', on && after.has(edge.toEventId));
    });
    $('#trace-status', host).textContent = step || `${before.size} mốc trước · ${after.size} mốc sau`;
    const focus = byId('events', id);
    const adjacent = edges.filter((l) => l.fromEventId === id || l.toEventId === id);
    screen.innerHTML = `<section class="graph-details stack"><div class="spread"><div class="with-thumb">${pic(focus, 'thumb')}<h3>${focus.year} · ${esc(focus.title)}</h3></div>${teacher ? '' : link('student-timeline', 'Xem chi tiết ' + icon('arrow', 16), 'text-link small', '?event=' + id)}</div>
      <p>${esc(focus.meaning)}</p><div class="grid">${adjacent.map((l) => `<article class="note"><strong>${esc(l.label)} · ${esc(eventName(l.fromEventId))} → ${esc(eventName(l.toEventId))}</strong><p>${esc(l.explanation)}</p></article>`).join('') || '<p>Mốc này chưa có quan hệ trong chuyên đề. Chọn tất cả sự kiện để xem thêm.</p>'}</div></section>`;
    config.onSelect?.(selected);
  }
  function draw(focusId) {
    stop();
    const ids = byId('timelines', timeline)?.eventIds;
    rows = events()
      .filter((e) => !ids || ids.includes(e.id))
      .sort(byTime);
    const valid = new Set(rows.map((e) => e.id));
    canvas.style.minHeight = rows.length > 3 ? 'min(455px, 58vh)' : '200px';
    edges = (config.edges?.() || active('causalityLinks')).filter(
      (l) => valid.has(l.fromEventId) && valid.has(l.toEventId)
    );
    positions = {};
    for (const button of $$('.graph-tools button', host)) button.disabled = !rows.length;
    if (!rows.length) {
      width = height = 0;
      $('#trace-status', host).textContent = '';
      canvas.innerHTML = empty('Không có mốc đang hoạt động.');
      screen.innerHTML = '';
      return;
    }
    const columns = Math.min(3, rows.length);
    const branching = rows.some((e) => edges.filter((l) => l.fromEventId === e.id).length > 1);
    const yStep = branching ? 221 : 177,
      xStep = 388;
    width = 74 + 210 + (columns - 1) * xStep;
    height = 154 + (Math.ceil(rows.length / columns) - 1) * yStep;
    rows.forEach((e, i) => {
      const row = Math.floor(i / columns),
        col = row % 2 ? columns - 1 - (i % columns) : i % columns;
      positions[e.id] = { x: 37 + col * xStep, y: 26 + row * yStep };
    });
    const arrows = edges
      .map((l, i) => {
        const a = positions[l.fromEventId],
          b = positions[l.toEventId];
        let path, x, y;
        if (a.y === b.y && Math.abs(a.x - b.x) === xStep) {
          const sign = b.x > a.x ? 1 : -1;
          const start = a.x + 105 + 105 * sign,
            end = b.x + 105 - 112 * sign;
          y = a.y + 51;
          x = (start + end) / 2;
          path = `M${start} ${y} C${x} ${y - 12} ${x} ${y + 12} ${end} ${y}`;
        } else if (a.x === b.x && b.y - a.y === yStep) {
          x = a.x + 105;
          y = (a.y + b.y + 102) / 2;
          path = `M${x} ${a.y + 102} C${x - 8} ${y} ${x + 8} ${y} ${x} ${b.y - 7}`;
        } else {
          const start = a.x + 105,
            end = b.x + 105;
          x = (start + end) / 2;
          y = a.y + (branching ? 125 : 139);
          if (a.y === b.y)
            path = `M${start} ${a.y + 102} Q${start} ${y} ${start + (end - start) / 4} ${y} H${end - (end - start) / 4} Q${end} ${y} ${end} ${b.y + 109}`;
          else if (b.y - a.y === yStep) {
            y = b.y - (branching ? 29 : 36);
            path = `M${start - 40} ${a.y + 102} Q${start - 40} ${y} ${start - 85} ${y} H${end} V${b.y - 7}`;
          } else {
            const side = a.x > width / 2 ? width - 16 : 16;
            x = (start + side) / 2;
            path = `M${start} ${a.y + 102} Q${start} ${y} ${start + (side - start) * 0.4} ${y} H${side} V${b.y - 30} H${end} Q${end} ${b.y - 21} ${end} ${b.y - 7}`;
          }
        }
        const label = l.label.length > 23 ? l.label.slice(0, 21) + '…' : l.label;
        return `<g class="edge" data-edge="${i}" tabindex="0" role="button" aria-label="${esc(l.label)}"><title>${esc(l.label)}</title><path d="${path}" marker-end="url(#tip)"/><path class="trace-path" d="${path}" pathLength="1"/><rect x="${x - 79}" y="${y - 13}" width="158" height="26" rx="10"/><text x="${x}" y="${y + 4}">${esc(label)}</text></g>`;
      })
      .join('');
    const nodes = rows
      .map((e) => {
        const { x, y } = positions[e.id];
        const color = byId('periods', e.periodId)?.color;
        return `<g role="button" class="node" tabindex="0" transform="translate(${x} ${y})" data-node="${e.id}" aria-label="${esc(e.title)}">
        <rect width="210" height="102" rx="14"/><rect x="12" y="11" width="60" height="25" rx="7" fill="${/^#[a-f\d]{6}$/i.test(color) ? color : '#1d3557'}"/>
        <image x="128" y="8" width="70" height="30" preserveAspectRatio="xMidYMid slice" href="${artwork(e, true)}"/>
        <text x="42" y="29" text-anchor="middle" class="node-year">${e.year}</text>
        <text x="13" y="55">${wrap(e.title, 23)
          .map((line, j) => `<tspan x="13" dy="${j ? 18 : 0}">${line}</tspan>`)
          .join('')}</text></g>`;
      })
      .join('');
    canvas.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="group" aria-label="Các sự kiện liên kết nhân quả"><defs><marker id="tip" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="context-stroke"/></marker></defs>${arrows}${nodes}</svg>`;
    $$('g[role=button]', canvas).forEach((g) => {
      g.onclick = () => {
        stop();
        if (g.dataset.node) selectNode(g.dataset.node);
        else {
          const l = edges[Number(g.dataset.edge)];
          modal(
            l.label,
            `<h3>${esc(eventName(l.fromEventId))} → ${esc(eventName(l.toEventId))}</h3><p>${esc(l.explanation)}</p>`
          );
        }
      };
      g.onkeydown = (e) => {
        if (['Enter', ' '].includes(e.key)) {
          e.preventDefault();
          g.onclick();
        }
      };
    });
    setZoom(Math.max(0.83, Math.min(1, canvas.clientWidth / width)));
    selectNode(valid.has(focusId) ? focusId : rows[0].id);
    requestAnimationFrame(() => center(selected));
  }
  $('#f-topic', host).onchange = (e) => {
    timeline = e.target.value;
    draw(selected);
  };
  $('#increase', host).onclick = () => {
    setZoom(zoom + 0.15);
    center(selected);
  };
  $('#decrease', host).onclick = () => {
    setZoom(zoom - 0.15);
    center(selected);
  };
  $('#overview', host).onclick = () => {
    setZoom(fitScale());
    canvas.scrollTo(0, 0);
  };
  $('#trace', host).onclick = () => {
    if (playing) {
      stop();
      return;
    }
    const group = new Set([selected, ...neighbors(selected, edges, true), ...neighbors(selected, edges)]);
    const steps = rows.filter((e) => group.has(e.id));
    if (steps.length < 2) return toast('Mốc này chưa có chuỗi liên kết.', true);
    let i = 0;
    playing = true;
    $('#trace', host).textContent = 'Dừng truy vết';
    const tick = () => {
      const id = steps[i].id;
      selectNode(id, `Bước ${i + 1}/${steps.length} · ${steps[i].year}`);
      center(id);
      if (++i === steps.length) stop();
    };
    tick();
    timer = setInterval(tick, 1450);
  };
  draw(selected);
  return {
    getId: () => selected,
    redraw: (id) => draw(id || selected),
    showAll: (id) => {
      timeline = '';
      $('#f-topic', host).value = '';
      draw(id);
    },
    stop,
  };
}
export function render(main) {
  const target = param('event') || 'e16';
  const timeline =
    active('timelines').find((t) => t.id === 't3' && t.eventIds.includes(target)) ||
    active('timelines').find((t) => t.eventIds.includes(target));
  main.innerHTML =
    heading(
      'Sơ đồ nhân quả',
      'Chọn một mốc để xem nguyên nhân và hệ quả. Nhấn vào nhãn trên mũi tên để đọc lý giải.',
      '<div id="assistant"></div>',
      'Khám phá mối liên hệ'
    ) + '<section id="graph" class="panel stack"></section>';
  const view = graph($('#graph'), { timeline: timeline?.id, id: target });
  assistant($('#assistant'), 'chain', { getId: view.getId, trace });
}
