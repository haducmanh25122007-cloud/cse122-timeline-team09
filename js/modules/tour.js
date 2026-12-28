import { $, $$, esc, icon, iconButton, link, modal, pic, scrollBehavior } from '../ui.js';
import { swipe } from './photos.js';

// Mỗi chặng dùng cùng một bản ghi với trục thời gian và hồ sơ chi tiết.
export function guidedTour(rows, timeline) {
  const box = modal(
    'Hành trình lịch sử',
    `<section class="tour-stage" id="tour-stage"></section>
    <div class="tour-console">
      <div class="tour-rail" role="group" aria-label="Đi tới một năm">${rows.map((item, i) => `<button data-stop="${i}"><i></i>${esc(item.year)}</button>`).join('')}</div>
      <div class="actions">${iconButton('tour-prev', 'prev', 'Mốc trước')}${iconButton('tour-play', 'pause', 'Tạm dừng hành trình')}${iconButton('tour-next', 'next', 'Mốc sau')}</div>
    </div>`,
    'lightbox guided-tour'
  );
  const stage = $('#tour-stage', box),
    toggle = $('#tour-play', box),
    marks = $$('[data-stop]', box);
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0,
    stopped = scrollBehavior() === 'instant',
    timer;
  const delay = 10500;
  function schedule() {
    clearTimeout(timer);
    const play = !stopped && !document.hidden && box.open;
    const label = stopped ? 'Phát hành trình' : 'Tạm dừng hành trình';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.innerHTML = icon(stopped ? 'play' : 'pause', 18);
    stage.setAttribute('aria-live', play ? 'off' : 'polite');
    box.classList.toggle('playing-tour', play);
    if (!play) return;
    timer = setTimeout(() => {
      if (current === rows.length - 1) {
        stopped = true;
        schedule();
      } else change(current + 1, false);
    }, delay);
  }
  function change(position, manual = true) {
    if (manual) stopped = true;
    const reading = stage.contains(document.activeElement);
    current = (position + rows.length) % rows.length;
    const item = rows[current];
    stage.innerHTML = `${pic(item, 'tour-art', true)}<article class="tour-text">
      <span>${esc(item.date.split('-').reverse().join('.'))} · ${esc(item.type)}</span>
      <h3>${esc(item.title)}</h3><p>${esc(item.meaning)}</p>
      ${link(timeline, 'Xem chi tiết ' + icon('arrow', 18), 'gold-btn', '?event=' + encodeURIComponent(item.id))}</article>
      <small>Tranh minh họa · ${current + 1} / ${rows.length}</small>`;
    if (reading) $('a', stage).focus({ preventScroll: true });
    marks.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    const rail = $('.tour-rail', box);
    rail.scrollTo({
      left: marks[current].offsetLeft + (marks[current].clientWidth - rail.clientWidth) / 2,
      behavior: scrollBehavior(),
    });
    schedule();
  }
  const step = (delta) => change(current + delta);
  marks.forEach((b, i) => (b.onclick = () => change(i)));
  $('#tour-prev', box).onclick = () => step(-1);
  $('#tour-next', box).onclick = () => step(1);
  toggle.onclick = () => {
    stopped = !stopped;
    if (!stopped && current === rows.length - 1) change(0, false);
    else schedule();
  };
  box.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
      if (e.target.hasAttribute('data-stop')) marks[current].focus({ preventScroll: true });
    }
  };
  box.addEventListener('focusin', (e) => {
    if (e.target !== toggle && e.target.matches(':focus-visible')) {
      stopped = true;
      schedule();
    }
  });
  swipe(stage, step);
  const reduce = () => {
    if (preference.matches) {
      stopped = true;
      schedule();
    }
  };
  document.addEventListener('visibilitychange', schedule);
  preference.addEventListener('change', reduce);
  box.addEventListener(
    'close',
    () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
      preference.removeEventListener('change', reduce);
    },
    { once: true }
  );
  change(0, false);
  return box;
}
