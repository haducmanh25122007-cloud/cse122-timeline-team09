import { guidedTour } from './tour.js';
import { active } from '../api.js';
import { role } from '../auth.js';
import { $, $$, url, link, pic, icon, iconButton, esc, events, scrollBehavior } from '../ui.js';
import { photo, photoCard, photoPath, viewPhoto, photoIds, bindAlbum, swipe, eventPhotos } from './photos.js';
import { photos } from './photo-data.js';

const scenes = ['ngo-mon', 'ha-long', 'ho-guom', 'thung-nham'];
const periods = [
  ['p7', 'dau-the-ky', '1900 – 1945', 'Hành trình cứu nước'],
  ['p2', 'dien-bien', '1945 – 1954', 'Kháng chiến chống Pháp'],
  ['p3', 'thong-nhat', '1954 – 1975', 'Đất nước thống nhất'],
  ['p4', 'ha-noi', 'Từ 1986', 'Đổi mới và hội nhập'],
];
const gallery = [
  'thang-tam',
  'doan-mon',
  'long-bien',
  'tam-coc',
  'ba-dinh',
  'dai-thanh',
  'cot-co',
  'mu-cang-chai',
];
const two = (n) => String(n).padStart(2, '0');

function cover(timeline) {
  return `<section class="panorama" data-scene="0" aria-label="Khám phá di sản Việt Nam" aria-roledescription="Trình chiếu">
    <div class="scenery" aria-hidden="true">
      <div class="scene selected" data-scene="0">
        <img class="mountain" src="${photoPath('thung-nham')}" width="2080" height="1381" fetchpriority="high" alt="" draggable="false">
        <div class="halo"></div><img class="gate" src="${photoPath('ngo-mon-cut')}" width="1800" height="1094" fetchpriority="high" alt="" draggable="false">
      </div>
      ${scenes
        .slice(1)
        .map((key, i) => `<div class="scene" data-scene="${i + 1}"></div>`)
        .join('')}
      <div class="ambient">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(27 + i * 31) % 98}%;top:${(35 + i * 47) % 96}%;animation-delay:-${i * 1.43}s;animation-duration:${10 + (i % 8)}s"></i>`).join('')}</div>
    </div>
    <div class="wrap panorama-inner"><div class="intro-copy">
      <p class="eyebrow"><span></span>Bảo tàng lịch sử tương tác</p>
      <h1>Dòng chảy<br>lịch sử <em>Việt Nam</em></h1>
      <p class="intro-text">Khám phá lịch sử Việt Nam và thế giới qua ảnh tư liệu, tranh minh họa và sơ đồ nhân quả.</p>
      <div class="actions intro-actions">${link(timeline, 'Khám phá trục thời gian ' + icon('arrow', 20), 'gold-btn')}<button class="tour-link" type="button"><span>${icon('play', 17)}</span> Xem hành trình</button></div>
    </div>
    <div class="scene-footer"><div class="scene-controls" role="group" aria-label="Chuyển cảnh">
      ${iconButton('scene-prev', 'prev', 'Cảnh trước')}${iconButton('scene-next', 'next', 'Cảnh sau')}
      <span id="scene-number">01</span><span class="scene-progress"><span></span></span><span>${two(scenes.length)}</span>
      ${iconButton('scene-play', 'pause', 'Tạm dừng chuyển cảnh')}
    </div><button id="scene-info" class="scene-location" title="Xem ảnh gốc và nguồn">${icon('pin', 18)}<span>Ngọ Môn, Huế</span>${icon('external', 15)}</button></div></div>
  </section>`;
}
function controlScenes(stops, timeline) {
  const host = $('.panorama'),
    planes = $$('.scene', host),
    toggle = $('#scene-play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = scrollBehavior() === 'instant',
    current = 0,
    timer,
    visible = true;
  const advance = () => {
    clearTimeout(timer);
    const play = !stopped && !document.hidden && visible && !document.querySelector('dialog[open]');
    host.classList.toggle('paused', !play);
    const label = stopped ? 'Tự động chuyển cảnh' : 'Tạm dừng chuyển cảnh';
    $('#scene-info').setAttribute('aria-live', play ? 'off' : 'polite');
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
    toggle.innerHTML = icon(stopped ? 'play' : 'pause', 15);
    const progress = $('.scene-progress span', host);
    progress.getAnimations().forEach((a) => a.cancel());
    progress.style.width = ((current + 1) / scenes.length) * 100 + '%';
    if (!play) return;
    const interval = 11500;
    if (scrollBehavior() !== 'instant')
      progress.animate([{ width: '0%' }, { width: '100%' }], { duration: interval, fill: 'forwards' });
    timer = setTimeout(() => step(1, false), interval);
  };
  function step(direction, manual = true) {
    if (manual) stopped = true;
    current = (current + direction + scenes.length) % scenes.length;
    const item = scenes[current];
    if (!planes[current].firstElementChild) planes[current].innerHTML = photo(item, 'landscape', true, true);
    const reveal = () => {
      if (scenes[current] !== item) return;
      planes.forEach((el, index) => el.classList.toggle('selected', current === index));
      $('#scene-number').textContent = two(current + 1);
      $('#scene-info span').textContent = photos[item].title;
      host.dataset.scene = current;
    };
    const incoming = $('img', planes[current]);
    if (current === 0 || (incoming.complete && incoming.naturalWidth)) reveal();
    else {
      // Để cảnh trước hiển thị tới khi ảnh kế tiếp sẵn sàng.
      incoming
        .decode()
        .then(reveal)
        .catch(() => {
          if (scenes[current] !== item) return;
          if (current !== 0) planes[current].replaceChildren();
          current = Number(host.dataset.scene);
          advance();
        });
    }
    advance();
  }
  $('#scene-prev').onclick = () => step(-1);
  $('#scene-next').onclick = () => step(1);
  toggle.onclick = () => {
    stopped = !stopped;
    advance();
  };
  $('#scene-info').onclick = () => viewPhoto(scenes, Number(host.dataset.scene));
  $('.tour-link').onclick = () => guidedTour(stops, timeline);
  // Khi mở bất kỳ hộp thoại nào, giữ yên ảnh trang chủ tới khi đóng.
  document.addEventListener('museum-dialog', advance);
  host.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  swipe(host, step);
  host.addEventListener('focusin', (e) => {
    if (e.target !== toggle && e.target.matches(':focus-visible')) {
      stopped = true;
      advance();
    }
  });
  host.addEventListener('pointermove', (e) => {
    if (
      e.pointerType !== 'mouse' ||
      stopped ||
      !visible ||
      motion.matches ||
      document.documentElement.dataset.reduce === '1'
    )
      return;
    const rect = host.getBoundingClientRect();
    host.style.setProperty('--dx', ((e.clientX / rect.width - 0.5) * 17).toFixed(1) + 'px');
    host.style.setProperty('--dy', (((e.clientY - rect.top) / rect.height - 0.5) * 11).toFixed(1) + 'px');
  });
  host.addEventListener('pointerleave', () => {
    host.style.removeProperty('--dx');
    host.style.removeProperty('--dy');
  });
  document.addEventListener('visibilitychange', advance);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      stopped = true;
      advance();
    }
  });
  new IntersectionObserver(([entry]) => {
    if (visible !== entry.isIntersecting) {
      visible = entry.isIntersecting;
      advance();
    }
  }).observe(host);
  advance();
}

// Hai lớp ảnh dùng cùng một khung. Thanh kéo giữ nguyên thao tác phím của input range.
function storyArt(item, key) {
  if (!key) return `<div class="story-art">${pic(item)}<span>Tranh minh họa</span></div>`;
  const info = photos[key];
  return `<div class="story-art comparison">
    ${photo(key, 'story-photo')}${pic(item, 'story-print')}
    <span class="print-caption">Tranh minh họa</span><span class="photo-caption">Ảnh · ${esc(info.year)}</span>
    <div class="divider" aria-hidden="true"><i>${icon('compare', 22)}</i></div>
    <label class="compare-label" for="compare">Kéo để so sánh</label>
    <input type="range" id="compare" min="0" max="100" value="52" aria-label="Kéo để so sánh tranh với ảnh ${esc(info.title)}, ${esc(info.year)}" aria-valuetext="52% tranh, 48% ảnh">
  </div>`;
}
function bindComparison(key) {
  const slider = $('#compare');
  if (!slider) return;
  slider.addEventListener('input', () => {
    const value = slider.valueAsNumber;
    slider.parentElement.style.setProperty('--split', value + '%');
    slider.setAttribute('aria-valuetext', value + '% tranh, ' + (100 - value) + '% ảnh');
    $('.print-caption').hidden = value < 35;
    $('.photo-caption').hidden = value > 65;
  });
  $('#story-photo').onclick = () => viewPhoto(photoIds, photoIds.indexOf(key));
}

function milestones(rows, timeline) {
  const section = $('#milestones');
  if (!rows.length) {
    section.remove();
    $('.tour-link').remove();
    return;
  }
  section.innerHTML = `<div class="wrap"><div class="spread section-intro"><h2>Dấu mốc lịch sử</h2><div class="actions">${iconButton('year-prev', 'prev', 'Mốc trước')}${iconButton('year-next', 'next', 'Mốc sau')}</div></div>
    <div class="years" role="group" aria-label="Chọn năm">${rows.map((e, i) => `<button data-year="${i}" aria-label="${e.year} · ${esc(e.title)}"><i></i>${e.year}</button>`).join('')}</div>
    <article id="story" aria-live="polite"></article></div>`;
  let index = Math.max(
    0,
    rows.findIndex((e) => e.id === 'e11')
  );
  const marks = $$('[data-year]');
  function change(next) {
    index = (next + rows.length) % rows.length;
    const item = rows[index];
    marks.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    const rail = $('.years');
    rail.scrollTo({
      left: marks[index].offsetLeft + marks[index].offsetWidth / 2 - rail.clientWidth / 2,
      behavior: scrollBehavior(),
    });
    const key = eventPhotos[item.id];
    $('#story').innerHTML = `${storyArt(item, key)}<div class="story-copy">
      <small>${esc(item.date.split('-').reverse().join('.'))} · ${esc(item.type)}</small>
      <h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p>
      <div class="actions">${link(timeline, 'Đọc câu chuyện ' + icon('arrow', 18), 'text-link', '?event=' + encodeURIComponent(item.id))}
      ${key ? `<button id="story-photo" class="chip">${icon('photo', 16)} Xem ảnh gốc</button>` : ''}</div></div>`;
    bindComparison(key);
  }
  marks.forEach((el, i) => {
    el.onclick = () => change(i);
    el.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      change(
        e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : i + (e.key === 'ArrowRight' ? 1 : -1)
      );
      marks[index].focus({ preventScroll: true });
    };
  });
  $('#year-prev').onclick = () => change(index - 1);
  $('#year-next').onclick = () => change(index + 1);
  swipe(
    $('#story'),
    (offset) => change(index + offset),
    (e) => e.target.closest('.comparison')
  );
  change(index);
}
function sample(q) {
  const student = role() === 'student';
  return `<section class="exam-sample" id="exam">${photo('van-mieu', 'exam-backdrop')}<div class="wrap split"><div class="stack">
    <p class="overline">Ôn thi tốt nghiệp THPT</p><h2>Thử sức với đề thi Lịch sử</h2>
    <p>Luyện theo năm thi hoặc làm trọn đề trong 50 phút. Xem lời giải, trở lại từng mốc và ôn những câu còn nhầm.</p>
    <div>${link(student ? 'student-quiz' : 'login', 'Vào phòng thi ' + icon('arrow'), 'gold-btn', student ? '' : '?next=student-quiz')}</div></div>
    ${q ? `<article class="panel stack"><small>${esc(q.source)} · Câu ${q.number} · Lược soạn</small><h3>${esc(q.question)}</h3><div class="grid sample-options">${q.options.map((o, i) => `<button class="soft" data-answer="${i}"><b>${'ABCD'[i]}</b> ${esc(o)}</button>`).join('')}</div><p id="sample-result" aria-live="polite"></p></article>` : ''}
  </div></section>`;
}
export function render(main) {
  const timeline = role() === 'student' ? 'student-timeline' : 'visitor-preview';
  const rows = events();
  const bank = active('quizQuestions');
  const q = bank.find((q) => q.id === 'q25-11') || bank.find((q) => q.type === 'mcq');
  main.className = 'home';
  main.innerHTML =
    cover(timeline) +
    `<section class="wrap period-section" id="periods">
    <div class="spread section-intro"><h2>Giai đoạn nổi bật</h2>${link(timeline, 'Xem tất cả ' + icon('arrow', 18), 'text-link')}</div>
    <div class="chapters">${
      periods
        .map(([p, id, range, name], i) => {
          if (!rows.some((e) => e.periodId === p)) return '';
          return `<a class="chapter" href="${url(timeline, '?period=' + p)}">${photo(id)}<span class="chapter-no">${two(i + 1)}</span><span class="chapter-arrow">${icon('external', 18)}</span><div><span>${range}</span><h3>${name}</h3></div></a>`;
        })
        .join('') || '<p>Chưa có giai đoạn nổi bật.</p>'
    }</div>
  </section>
  <section class="story-section" id="milestones"></section>
  <section class="wrap album-section" id="collection"><div class="spread section-intro"><h2>Việt Nam qua ống kính</h2>
    <div class="actions">${link(timeline, 'Xem ' + photoIds.length + ' ảnh ' + icon('arrow', 18), 'text-link', '?view=photos')}${iconButton('album-prev', 'prev', 'Cuộn về ảnh trước')}${iconButton('album-next', 'next', 'Cuộn tới ảnh sau')}</div></div>
    <div class="album-strip">${gallery.map(photoCard).join('')}</div></section>` +
    sample(q);
  const stops = ['e09', 'e11', 'e16', 'e21', 'e23', 'e26', 'e27']
    .map((id) => rows.find((e) => e.id === id))
    .filter(Boolean);
  controlScenes(stops, timeline);
  milestones(stops, timeline);
  const strip = $('.album-strip');
  bindAlbum(strip, gallery);
  function move(sign) {
    strip.scrollBy({
      left: sign * (strip.children[1].offsetLeft - strip.children[0].offsetLeft),
      behavior: scrollBehavior(),
    });
  }
  const state = () => {
    $('#album-prev').disabled = strip.scrollLeft <= 1;
    $('#album-next').disabled = strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 1;
  };
  $('#album-prev').onclick = () => move(-1);
  $('#album-next').onclick = () => move(1);
  strip.onscroll = state;
  new ResizeObserver(state).observe(strip);
  state();
  $$('[data-answer]').forEach(
    (button) =>
      (button.onclick = () => {
        $$('[data-answer]').forEach((b, i) => {
          b.setAttribute('aria-pressed', String(button === b));
          b.classList.toggle('correct', i === q.answer);
          b.classList.toggle('wrong', button === b && i !== q.answer);
        });
        $('#sample-result').textContent =
          (Number(button.dataset.answer) === q.answer ? 'Chính xác! ' : 'Đáp án ' + 'ABCD'[q.answer] + '. ') +
          q.explanation;
      })
  );
}
