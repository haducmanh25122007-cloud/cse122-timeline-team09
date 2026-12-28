import { $, $$, asset, esc, icon, iconButton, modal, link, events, norm } from '../ui.js';
import { role } from '../auth.js';
import { photos } from './photo-data.js';

export const photoIds = Object.keys(photos);
export const photoPath = (id, small = false) => asset(`images/museum/${id}${small ? '-sm' : ''}.webp`);
export function photo(id, cls = '', large = false, eager = false) {
  const item = photos[id];
  return `<img class="${cls}" src="${photoPath(id, !large)}" alt="${esc(item.title)}" width="${item.width}" height="${item.height}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" draggable="false">`;
}
export const eventPhotos = Object.fromEntries(
  photoIds.filter((id) => photos[id].event).map((id) => [photos[id].event, id])
);
const external = (href, text) =>
  `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)} ${icon('external', 14)}</a>`;
function credit(id) {
  const item = photos[id];
  return `${external(item.source, item.author)} · ${item.terms ? external(item.terms, item.license) : esc(item.license)}`;
}
export function showCredits() {
  modal(
    'Nguồn hình ảnh',
    `<div class="stack credits"><p>Ảnh từ Wikimedia Commons đã được nén WebP và cắt khung theo thiết bị. Chọn tên tác giả để xem bản gốc và thông tin quyền sử dụng.</p>
    <p>Ảnh ghép mở đầu kết hợp Ngọ Môn của Fox Daniel Huynh với nền Thung Nham của Yenthuong225. Ảnh được tách lớp, lật nền và chỉnh màu theo ${external(photos['ngo-mon'].terms, 'CC BY-SA 4.0')}.</p>
    <p>Nhóm Sử Ký Ngày Nay thực hiện các tranh minh họa SVG. Ảnh chụp địa danh được ghi riêng thời gian để phân biệt với ảnh tư liệu.</p>
    <ul>${photoIds.map((id) => `<li>${photo(id)}<div><strong>${esc(photos[id].title)}</strong> · ${esc(photos[id].year)}<br>${credit(id)}</div></li>`).join('')}</ul></div>`,
    'wide'
  );
}

// Chỉ nhận cử chỉ ngang, nhường thao tác cuộn dọc và chụm hai ngón cho trình duyệt.
export function swipe(node, onStep, blocked = () => false) {
  let start;
  node.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 && !blocked(e) ? e.touches[0] : null;
    },
    { passive: true }
  );
  node.addEventListener('touchcancel', () => {
    start = null;
  });
  node.addEventListener(
    'touchend',
    (e) => {
      if (!start || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy)) onStep(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
}

export function viewPhoto(ids, first = 0) {
  let pos = first;
  const box = modal(
    'Thư viện ảnh',
    `<div class="photo-stage"><figure id="photo-view" tabindex="0" aria-label="Ảnh đang xem"></figure>
    <div class="photo-info"><div class="actions">${iconButton('photo-back', 'prev', 'Ảnh trước')}<span id="photo-count" aria-live="polite"></span>${iconButton('photo-next', 'next', 'Ảnh sau')}${iconButton('photo-zoom', 'fit', 'Phóng to ảnh')}</div><div id="photo-copy" aria-live="polite" aria-atomic="true"></div></div></div>`,
    'lightbox photography'
  );
  const frame = $('#photo-view', box);
  const zoom = $('#photo-zoom', box);
  const reset = (large) => {
    frame.classList.toggle('zoomed', large);
    zoom.setAttribute('aria-pressed', String(large));
    zoom.title = large ? 'Thu nhỏ ảnh' : 'Phóng to ảnh';
    zoom.setAttribute('aria-label', zoom.title);
    zoom.innerHTML = icon(large ? 'minus' : 'fit');
  };
  function change(delta) {
    if (delta && ids.length === 1) return;
    pos = (pos + delta + ids.length) % ids.length;
    const id = ids[pos],
      item = photos[id];
    const related = events().find((e) => e.id === item.event);
    if ($('#photo-copy', box).contains(document.activeElement)) frame.focus({ preventScroll: true });
    reset(false);
    frame.scrollTo(0, 0);
    frame.innerHTML = photo(id, 'photo-focus', true, true);
    // Dùng đúng ảnh thu nhỏ của thẻ trong lúc chờ bản lớn, kể cả khi vuốt nhanh.
    const image = $('img', frame);
    const preview = photoPath(id, true);
    if (!image.complete) {
      image.setAttribute('aria-busy', 'true');
      image.style.background = `center / contain no-repeat url("${preview}")`;
    }
    image.onload = () => {
      image.removeAttribute('aria-busy');
      image.style.removeProperty('background');
    };
    image.onerror = () => {
      image.onerror = null;
      image.removeAttribute('aria-busy');
      image.src = preview;
    };
    frame.setAttribute('aria-label', item.title + '. Nhấn Enter để phóng to hoặc thu nhỏ.');
    $('#photo-count', box).textContent = pos + 1 + ' / ' + ids.length;
    $('#photo-copy', box).innerHTML =
      `<small>${esc(item.category)} · ${esc(item.year)}</small><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p><p class="photo-credit">${credit(id)}</p>${related ? link(role() === 'student' ? 'student-timeline' : 'visitor-preview', 'Xem sự kiện năm ' + esc(related.year) + icon('arrow', 17), 'light-btn compact', '?event=' + encodeURIComponent(related.id)) : ''}`;
    $('.dialog-body', box).scrollTop = 0;
    box.scrollTop = 0;
  }
  $('#photo-back', box).onclick = () => change(-1);
  $('#photo-next', box).onclick = () => change(1);
  if (ids.length < 2) $('#photo-back', box).disabled = $('#photo-next', box).disabled = true;
  zoom.onclick = () => {
    reset(!frame.classList.contains('zoomed'));
    frame.scrollTo(
      (frame.scrollWidth - frame.clientWidth) / 2,
      (frame.scrollHeight - frame.clientHeight) / 2
    );
    if (frame.classList.contains('zoomed')) frame.focus({ preventScroll: true });
  };
  // Khi đã phóng to, kéo để xem chi tiết mà không đổi ảnh.
  let drag;
  frame.addEventListener('pointerdown', (event) => {
    drag = null;
    if (event.pointerType !== 'mouse' || event.button || !frame.classList.contains('zoomed')) return;
    drag = { x: event.clientX, y: event.clientY, left: frame.scrollLeft, top: frame.scrollTop, moved: false };
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener('pointermove', (event) => {
    if (!drag || !event.buttons) return;
    const dx = drag.x - event.clientX,
      dy = drag.y - event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (drag.moved) frame.scrollTo(drag.left + dx, drag.top + dy);
  });
  frame.addEventListener('pointercancel', () => {
    drag = null;
  });
  frame.addEventListener('click', () => {
    if (!drag?.moved) zoom.click();
    drag = null;
  });
  frame.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      zoom.click();
    }
  });
  box.addEventListener('keydown', (e) => {
    if (frame.classList.contains('zoomed') && e.target === frame) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  swipe(frame, change, () => frame.classList.contains('zoomed'));
  change(0);
  return box;
}

export function photoCard(id) {
  const item = photos[id];
  return `<button class="photocard" data-photo="${id}">${photo(id)}<span class="photo-badge">${icon('fit', 17)}</span><span class="photocard-text"><small>${esc(item.year)}</small><strong>${esc(item.title)}</strong></span></button>`;
}
export function bindAlbum(host, ids) {
  $$('[data-photo]', host).forEach((button) => {
    button.onclick = () => viewPhoto(ids, ids.indexOf(button.dataset.photo));
  });
}
export function photoLibrary(host) {
  const categories = ['Tất cả', ...new Set(photoIds.map((id) => photos[id].category))];
  host.innerHTML = `<section class="stack"><div class="spread"><h2>Thư viện ảnh</h2><div class="field"><label for="photo-query">Tìm ảnh</label><input type="search" id="photo-query" placeholder="Địa danh, năm, tác giả…"></div></div>
    <div class="spread"><div class="actions">${categories.map((c) => `<button class="chip" data-kind="${c}">${c}</button>`).join('')}</div><small id="photo-total" aria-live="polite"></small></div><div class="photo-grid" id="photo-grid"></div></section>`;
  const list = $('#photo-grid', host);
  let category = categories[0];
  function draw() {
    const query = norm($('#photo-query', host).value);
    const ids = photoIds.filter((id) => {
      const p = photos[id];
      return (
        (category === categories[0] || p.category === category) &&
        norm([p.title, p.description, p.year, p.author].join(' ')).includes(query)
      );
    });
    $$('[data-kind]', host).forEach((b) => {
      b.classList.toggle('active', b.dataset.kind === category);
      b.setAttribute('aria-pressed', String(b.dataset.kind === category));
    });
    $('#photo-total', host).textContent = ids.length + ' ảnh';
    list.innerHTML =
      ids.map(photoCard).join('') ||
      '<div class="empty full"><p>Không có ảnh khớp bộ lọc.</p><button class="soft" id="reset-photos">Xóa bộ lọc</button></div>';
    bindAlbum(list, ids);
    if (!ids.length)
      $('#reset-photos', host).onclick = () => {
        category = categories[0];
        $('#photo-query', host).value = '';
        draw();
        $('#photo-query', host).focus();
      };
  }
  $$('[data-kind]', host).forEach(
    (b) =>
      (b.onclick = () => {
        category = b.dataset.kind;
        draw();
      })
  );
  $('#photo-query', host).oninput = draw;
  draw();
}
