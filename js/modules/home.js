import { active, byId } from '../api.js';
import { role, dashboard } from '../auth.js';
import { $, $$, url, asset, link, pic, icon, esc, events } from '../ui.js';

export function render(main) {
  const member = role() !== 'visitor';
  const timeline = role() === 'student' ? 'student-timeline' : 'visitor-preview';
  const quiz = role() === 'student' ? 'student-quiz' : 'login';
  const exhibits = [
    ['p7', 'e10', '1900 – 1945', 'Hành trình cứu nước'],
    ['p2', 'e16', '1945 – 1954', 'Kháng chiến chống Pháp'],
    ['p3', 'e21', '1954 – 1975', 'Đất nước thống nhất'],
    ['p4', 'e23', 'Từ 1986', 'Đổi mới và hội nhập'],
  ];
  const q =
    active('quizQuestions').find((q) => q.id === 'q25-11') ||
    active('quizQuestions').find((q) => q.type === 'mcq');
  main.className = 'home';
  main.innerHTML = `<section class="hero">
    <div class="wrap hero-inner"><div class="hero-text">
      <p class="overline">Bảo tàng lịch sử tương tác</p>
      <h1>Khám phá<br><em>dòng chảy</em> lịch sử</h1>
      <p class="lead-in">Đi qua những cột mốc của Việt Nam và thế giới qua tranh minh họa, sơ đồ nhân quả và câu hỏi ôn thi THPT.</p>
      <div class="actions">${link(timeline, 'Khám phá trục thời gian ' + icon('arrow'))}${link(member ? dashboard() : 'login', icon(member ? 'grid' : 'play', 18) + (member ? 'Góc của tôi' : 'Dùng thử ngay'), 'soft')}</div>
    </div></div>
    <figure class="hero-art"><img src="${asset('images/heritage.svg')}" width="1000" height="600" alt="Tranh cổng thành Việt bên sông, thuyền buồm và mặt trời trống đồng" fetchpriority="high"></figure>
  </section>
  <div class="home-track"><div class="wrap"><span>${icon('time', 25)} Dấu mốc</span>${[
    9, 11, 16, 21, 23, 26, 27,
  ]
    .map((i) => byId('events', 'e' + String(i).padStart(2, '0')))
    .filter((e) => e?.status === 'active')
    .map((e) => `<a title="${esc(e.title)}" href="${url(timeline, '?event=' + e.id)}"><i></i>${e.year}</a>`)
    .join('')}</div></div>
  <section class="wrap period-section" id="periods"><div class="spread section-intro"><h2>Giai đoạn nổi bật</h2>${link(timeline, 'Xem tất cả ' + icon('arrow', 18), 'text-link')}</div>
    <div class="exhibits">${exhibits
      .map(([p, id, range, name], i) => {
        const item = events().find((e) => e.id === id) || events().find((e) => e.periodId === p);
        if (!item) return '';
        return `<a class="exhibit" href="${url(timeline, '?period=' + p)}"><div>${pic(item, '', true)}</div><article><img loading="lazy" src="${asset('icons/period-' + (i + 1) + '.svg')}" alt="" width="42" height="42"><div><span>${range}</span><h3>${name}</h3></div></article></a>`;
      })
      .join('')}</div>
  </section>
  <section class="exam-sample" id="exam"><div class="wrap split"><div class="stack">
    <p class="overline">Ôn thi tốt nghiệp THPT</p><h2>Thử sức với đề thi Lịch sử</h2>
    <p>Luyện theo năm thi hoặc làm trọn đề 50 phút. Xem lời giải, trở lại mốc lịch sử và ôn những câu còn nhầm.</p>
    <div>${link(quiz, 'Vào phòng thi ' + icon('arrow'), 'light-btn', quiz === 'login' ? '?next=student-quiz' : '')}</div></div>
    ${q ? `<article class="panel stack"><small>${esc(q.source)} · Câu ${q.number} · Lược soạn</small><h3>${esc(q.question)}</h3><div class="grid sample-options">${q.options.map((o, i) => `<button class="soft" data-answer="${i}">${'ABCD'[i]}. ${esc(o)}</button>`).join('')}</div><p id="sample-result" aria-live="polite"></p></article>` : ''}
  </div></section>`;
  $$('[data-answer]').forEach(
    (button) =>
      (button.onclick = () => {
        $$('[data-answer]').forEach((b) => b.classList.toggle('active', button === b));
        $('#sample-result').textContent =
          (Number(button.dataset.answer) === q.answer ? 'Chính xác! ' : 'Đáp án ' + 'ABCD'[q.answer] + '. ') +
          q.explanation;
      })
  );
}
