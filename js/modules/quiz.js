import { active, db, byId, save } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  $$,
  esc,
  heading,
  icon,
  decoration,
  pic,
  opt,
  select,
  events,
  periodName,
  param,
  link,
  submit,
  empty,
  date,
  confirmAction,
  toast,
} from '../ui.js';
import { bars, average } from './charts.js';
import { complete, maximum, points, score, clock } from './scoring.js';

const LIMIT = 50 * 60;
const letters = 'ABCD';
const attemptKey = () => 'sk09.attempt.' + current().id;
const exams = () =>
  db.quizResults
    .filter((r) => r.userId === current().id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const isRight = (q, ans) => points(q, ans) === maximum(q);
const title = (q) => q.source + ' · ' + (q.type === 'tf' ? 'Phần II · ' : '') + 'Câu ' + q.number;
const period = (q) => byId('events', q.relatedEventId)?.periodId;
const answerText = (q, value) =>
  q.type === 'tf'
    ? [0, 1, 2, 3].map((i) => (value?.[i] == null ? '—' : value[i] ? 'Đúng' : 'Sai')).join(' · ')
    : letters[value] || 'Chưa chọn';
function sourceLink(href, label) {
  return /^https:\/\//.test(href)
    ? `<a class="text-link small" target="_blank" rel="noopener noreferrer" href="${esc(href)}">${label} ↗</a>`
    : '';
}
function feedback(q, ans) {
  const right = isRight(q, ans);
  const event = byId('events', q.relatedEventId);
  return `<section class="note stack feedback"><strong class="${right ? 'good' : 'danger'}">${right ? 'Chính xác' : complete(q, ans) ? 'Cần xem lại' : 'Chưa hoàn thành'} · ${points(q, ans)} / ${maximum(q)} điểm</strong>
    <div>Đáp án của bạn · ${answerText(q, ans)}<br>Đáp án đúng · <strong>${answerText(q, q.answer)}</strong></div><p>${esc(q.explanation)}</p>
    <div class="actions">${event ? pic(event, 'thumb') : ''}${link('student-timeline', 'Xem mốc này trên Trục thời gian ' + icon('arrow', 16), 'text-link small', '?event=' + encodeURIComponent(q.relatedEventId))}
    ${sourceLink(q.sourceUrl, 'Đề gốc')} ${sourceLink(q.keyUrl, 'Đối chiếu đáp án')}</div></section>`;
}
function stem(q) {
  return `<p class="source-line">${esc(title(q))}${q.adapted ? ' · Lược soạn' : ''}</p>
    ${q.passage ? `<blockquote>${esc(q.passage)}</blockquote>` : ''}<h2>${esc(q.question)}</h2>`;
}
function choices(q, answer, locked) {
  if (q.type === 'tf')
    return `<div class="stack">${q.options.map((text, i) => `<fieldset class="tf-line"><legend>${'abcd'[i]}) ${esc(text)}</legend><div class="actions">${[true, false].map((v) => `<label class="choice" for="a-${i}-${v}"><input type="radio" id="a-${i}-${v}" name="a${i}" data-index="${i}" value="${v}" ${answer?.[i] === v ? 'checked' : ''} ${locked ? 'disabled' : ''}>${v ? 'Đúng' : 'Sai'}</label>`).join('')}</div></fieldset>`).join('')}</div>`;
  return `<div class="stack options">${q.options.map((text, i) => `<label class="choice" for="a-${i}"><input type="radio" name="answer" id="a-${i}" value="${i}" ${answer === i ? 'checked' : ''} ${locked ? 'disabled' : ''}><b>${letters[i]}.</b> ${esc(text)}</label>`).join('')}</div>`;
}
function reviewQuestion(q, answer) {
  return `<details class="answer-review"><summary><b class="${isRight(q, answer) ? 'good' : 'danger'}">${isRight(q, answer) ? 'Đúng' : 'Xem lại'}</b> · ${esc(title(q))}</summary><div class="stack">${stem(q)}${choices(
    q,
    answer,
    true
  )
    .replaceAll('for="a-', 'for="' + q.id + '-')
    .replaceAll('id="a-', 'id="' + q.id + '-')
    .replaceAll('name="a', 'name="' + q.id + '-a')}${feedback(q, answer)}</div></details>`;
}
export function render(main) {
  const bank = active('quizQuestions').filter(
    (q) => ['tf', 'mcq'].includes(q.type) && events().some((e) => e.id === q.relatedEventId)
  );
  const official = bank
    .filter((q) => q.examCode === '0801' && q.examYear === 2025)
    .sort((a, b) => (a.type === b.type ? a.number - b.number : a.type === 'mcq' ? -1 : 1));
  const history = exams();
  const wrong = new Map();
  for (const result of [...history].reverse())
    for (const id of result.questionIds) {
      const q = bank.find((item) => item.id === id);
      if (!q) continue;
      if (isRight(q, result.answers[id])) wrong.delete(id);
      else wrong.set(id, q);
    }
  let attempt = JSON.parse(localStorage.getItem(attemptKey()) || 'null');
  let timer,
    deadline,
    saving = false;
  function landing(mode = 'exam') {
    clearInterval(timer);
    clearTimeout(deadline);
    if (attempt) {
      // Lưu và thoát vẫn giữ thời hạn cũ khi đang ở phòng luyện thi.
      const remaining = Math.max(0, attempt.start + LIMIT * 1000 - Date.now());
      deadline = setTimeout(() => start(official, 'exam'), remaining);
    }
    main.innerHTML =
      heading(
        'Ôn thi tốt nghiệp THPT',
        'Đề Lịch sử 2021–2025 và đề tham khảo của Bộ GD&ĐT. Câu hỏi, tư liệu được lược soạn, giữ số câu và thứ tự đáp án.',
        '',
        'Phòng luyện thi'
      ) +
      `<div class="tabs">${[
        ['exam', 'clock', 'Thi thử'],
        ['practice', 'book', 'Luyện tập nhanh'],
        ['history', 'flag', 'Câu sai và lịch sử'],
      ]
        .map(
          ([key, symbol, text]) =>
            `<button data-mode="${key}" class="${key === mode ? 'active' : ''}">${icon(symbol, 18)}${text}</button>`
        )
        .join('')}</div><div id="quiz-area"></div>`;
    $$('[data-mode]').forEach((b) => (b.onclick = () => landing(b.dataset.mode)));
    const area = $('#quiz-area');
    if (mode === 'exam') {
      const valid = official.length === 28 && official.filter((q) => q.type === 'tf').length === 4;
      area.innerHTML = `<div class="split"><section class="exam-ticket stack">${decoration('dai-thanh', 'ticket-image')}<div class="actions"><span class="ticket-badge">MÃ ĐỀ 0801</span><span>GDPT 2018</span></div><h2>Đề tốt nghiệp THPT 2025</h2><p>${icon('clock', 18)} 50 phút   ·   28 câu   ·   Thang điểm 10</p><div class="ticket-parts"><div><b>Phần I</b>24 câu chọn một đáp án</div><div><b>Phần II</b>4 câu đúng / sai theo tư liệu</div></div>
      <div class="actions"><button class="light-btn" id="start-exam" ${!valid && !attempt ? 'disabled' : ''}>${icon('play')} ${attempt ? 'Tiếp tục bài thi' : 'Bắt đầu thi thử'}</button></div>
      ${attempt ? '<p>Đồng hồ vẫn chạy sau khi lưu và thoát. Khi mở lại, bài đã hết giờ sẽ được tự nộp.</p>' : ''}
      ${!valid ? '<p>Đề thiếu câu đang hoạt động. Khôi phục dữ liệu mẫu để làm đủ bộ.</p>' : ''}</section>
      <aside class="panel stack"><h2>Cách tính điểm</h2><p>Phần I cộng 0,25 điểm cho mỗi lựa chọn đúng.</p><p>Phần II chấm theo số ý đúng trong mỗi câu.</p>
      <table><thead><tr><th>Số ý đúng</th><th>Điểm</th></tr></thead><tbody>${['0,10', '0,25', '0,50', '1,00'].map((n, i) => `<tr><td>${i + 1} / 4</td><td>${n}</td></tr>`).join('')}</tbody></table><small>Hết giờ, hệ thống tự nộp. Tải lại trang vẫn giữ thời gian đã trôi qua.</small></aside></div>`;
      $('#start-exam').onclick = () => start(official, 'exam');
    } else if (mode === 'practice') {
      const periods = active('periods');
      area.innerHTML = `<form id="practice" class="panel stack"><h2>Chọn nội dung luyện tập</h2><div class="filters">
        ${select('year', 'Năm thi', opt('', 'Tất cả các năm') + [2021, 2022, 2023, 2024, 2025].map((y) => opt(y, y)).join('') + opt('TK', 'Tham khảo 2025') + opt('GV', 'Giáo viên soạn'))}
        ${select('study', 'Chuyên đề', opt('', 'Tất cả chuyên đề') + periods.map((p) => opt(p.id, p.topic || p.title)).join(''))}
        ${select('quantity', 'Số câu', [5, 10, 20].map((n) => opt(n, n + ' câu')).join('') + opt('all', 'Toàn bộ'))}</div><p id="available" aria-live="polite"></p><div><button class="action">Bắt đầu luyện tập ${icon('arrow')}</button></div></form>`;
      const list = () => {
        const y = $('#f-year').value,
          p = $('#f-study').value;
        return bank.filter(
          (q) =>
            (!p || period(q) === p) &&
            (!y ||
              (y === 'TK'
                ? q.examCode === 'Tham khảo'
                : y === 'GV'
                  ? q.examCode === 'GV'
                  : String(q.examYear) === y && !['GV', 'Tham khảo'].includes(q.examCode)))
        );
      };
      const count = () => {
        $('#available').textContent = list().length + ' câu phù hợp · Hiện giải thích ngay khi trả lời.';
        $('#practice button').disabled = !list().length;
      };
      $('#practice').onchange = count;
      count();
      submit($('#practice'), (data) => {
        const items = list();
        for (let i = items.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [items[i], items[j]] = [items[j], items[i]];
        }
        start(items.slice(0, Number(data.quantity) || items.length), 'practice');
      });
    } else {
      area.innerHTML = `<div class="split"><section class="panel"><h2>Lịch sử làm bài</h2>${history.map((r) => `<article class="row-item"><div><strong>${r.mode === 'exam' ? 'Thi thử' : 'Luyện tập'} · ${r.score.toFixed(2)} / 10</strong><small>${date(r.createdAt)} · ${r.questionIds.length} câu</small></div><button class="soft compact" data-review="${r.id}">Xem kết quả</button></article>`).join('') || empty('Chưa có lịch sử làm bài.')}</section>
      <aside class="panel stack"><h2>Kho câu sai · ${wrong.size}</h2><p>Câu sẽ được bỏ khỏi kho sau khi bạn trả lời đúng toàn bộ.</p><button class="action" id="wrong" ${wrong.size ? '' : 'disabled'}>Luyện lại câu sai</button>${[...wrong.values()].map((q) => `<small>${esc(title(q))}</small>`).join('')}</aside></div>`;
      $$('[data-review]').forEach((b) => (b.onclick = () => report(byId('quizResults', b.dataset.review))));
      $('#wrong').onclick = () => start([...wrong.values()], 'practice');
    }
  }
  function start(questions, mode) {
    if (!questions.length && !attempt) return toast('Chưa có câu phù hợp.', true);
    clearTimeout(deadline);
    const state =
      mode === 'exam' && attempt
        ? attempt
        : { mode, start: Date.now(), ids: questions.map((q) => q.id), answers: {}, flags: [], pos: 0 };
    const rows = state.ids.map((id) => byId('quizQuestions', id)).filter(Boolean);
    if (!rows.length) {
      localStorage.removeItem(attemptKey());
      attempt = null;
      landing();
      return;
    }
    const remember = () => {
      if (mode === 'exam') {
        attempt = state;
        localStorage.setItem(attemptKey(), JSON.stringify(state));
      }
    };
    const elapsed = () => Math.max(0, Math.floor((Date.now() - state.start) / 1000));
    const done = () => rows.filter((q) => complete(q, state.answers[q.id])).length;
    main.innerHTML = `<header class="spread quiz-header"><h1>${mode === 'exam' ? 'Thi thử · 0801' : 'Luyện tập nhanh'}</h1><div class="actions"><strong id="timer" role="timer"></strong><button class="soft compact" id="leave">${mode === 'exam' ? 'Lưu và thoát' : 'Thoát'}</button></div></header>
      <div class="split playing"><article id="question" class="panel stack"></article><aside class="panel stack question-index"><div class="spread"><h2>Phiếu trả lời</h2><span id="total"></span></div><progress id="answer-progress" aria-label="Số câu đã làm" max="${rows.length}" value="0"></progress><div id="numbers"></div><div class="actions small"><span>□ Chưa làm</span><span class="good">■ Đã làm</span><span class="warning">⚑ Xem lại</span></div><button id="submit-exam" class="action">Nộp bài</button></aside></div>`;
    $('#leave').onclick = () => {
      remember();
      render(main);
    };
    function updateIndex() {
      const count = done();
      $('#total').textContent = count + ' / ' + rows.length;
      $('#answer-progress').value = count;
      $('#numbers').innerHTML = rows
        .map(
          (q, i) =>
            `${mode === 'exam' && [0, 24].includes(i) ? `<p class="full">Phần ${i === 0 ? 'I' : 'II'}</p>` : ''}<button type="button" data-q="${i}" class="number ${i === state.pos ? 'here' : ''} ${complete(q, state.answers[q.id]) ? 'answered' : ''} ${state.flags.includes(i) ? 'marked' : ''}" aria-label="Câu ${i + 1}${state.flags.includes(i) ? ', đã gắn cờ' : ''}">${i + 1}</button>`
        )
        .join('');
      $$('[data-q]').forEach((b) => (b.onclick = () => show(Number(b.dataset.q))));
      remember();
    }
    function show(i) {
      state.pos = Math.min(i, rows.length - 1);
      const q = rows[state.pos],
        answer = state.answers[q.id];
      const explain = mode === 'practice' && complete(q, answer);
      $('#question').innerHTML =
        `<div class="spread"><strong class="accent">Câu ${state.pos + 1} / ${rows.length}</strong><button id="mark" class="chip ${state.flags.includes(i) ? 'active' : ''}">${icon('flag', 16)} ${state.flags.includes(i) ? 'Bỏ cờ' : 'Gắn cờ'}</button></div>${stem(q)}${choices(q, answer, explain)}${explain ? feedback(q, answer) : ''}
        <div class="spread"><button class="soft compact" id="previous" ${i === 0 ? 'disabled' : ''}>${icon('prev', 16)} Câu trước</button><button class="action compact" id="continue">${i === rows.length - 1 ? 'Nộp bài' : 'Câu tiếp'} ${icon('next', 16)}</button></div>`;
      $$('#question input').forEach(
        (radio) =>
          (radio.onchange = () => {
            if (q.type === 'mcq') state.answers[q.id] = Number(radio.value);
            else {
              state.answers[q.id] ||= [null, null, null, null];
              state.answers[q.id][Number(radio.dataset.index)] = radio.value === 'true';
            }
            if (mode === 'practice' && complete(q, state.answers[q.id])) show(i);
            else updateIndex();
          })
      );
      $('#mark').onclick = () => {
        state.flags = state.flags.includes(i) ? state.flags.filter((n) => n !== i) : [...state.flags, i];
        show(i);
      };
      $('#previous').onclick = () => show(i - 1);
      $('#continue').onclick = () => (i === rows.length - 1 ? askFinish() : show(i + 1));
      updateIndex();
      if ($('#question').getBoundingClientRect().top < -30) $('.quiz-header').scrollIntoView();
    }
    async function finish() {
      if (saving) return;
      saving = true;
      clearInterval(timer);
      document.querySelectorAll('dialog').forEach((d) => d.close());
      try {
        const result = await save('quizResults', {
          userId: current().id,
          score: score(rows, state.answers),
          questionIds: rows.map((q) => q.id),
          answers: state.answers,
          mode,
          duration: mode === 'exam' ? Math.min(elapsed(), LIMIT) : elapsed(),
        });
        if (mode === 'exam') {
          localStorage.removeItem(attemptKey());
          attempt = null;
          try {
            await save(
              'users',
              { avgScore: Number(average(exams().filter((r) => r.mode === 'exam'))) },
              current().id
            );
          } catch {
            toast('Đã lưu bài. Chưa đồng bộ được điểm trung bình.', true);
          }
        }
        report(result);
      } catch (err) {
        saving = false;
        toast(err.message || 'Không lưu được bài. Thử nộp lại.', true);
      }
    }
    async function askFinish() {
      if (
        await confirmAction(
          'Nộp bài?',
          `Đã hoàn thành ${done()}/${rows.length} câu. Còn ${state.flags.length} câu gắn cờ. Sau khi nộp, bạn có thể xem đáp án và lời giải.`,
          'Xác nhận nộp'
        )
      )
        await finish();
    }
    $('#submit-exam').onclick = askFinish;
    show(state.pos);
    window.scrollTo(0, 0);
    if (mode === 'exam') {
      const tick = () => {
        const left = Math.max(0, LIMIT - elapsed());
        if (!$('#timer')) {
          clearInterval(timer);
          return;
        }
        $('#timer').textContent = clock(left);
        $('#timer').classList.toggle('danger', left <= 300);
        if (!left) finish();
      };
      timer = setInterval(tick, 500);
      tick();
      $('#leave').onclick = () => {
        clearInterval(timer);
        remember();
        landing();
      };
    }
  }
  function report(result) {
    const rows = result.questionIds.map((id) => byId('quizQuestions', id)).filter(Boolean);
    const groups = [...new Set(rows.map(period))]
      .map((id) => {
        const qs = rows.filter((q) => period(q) === id);
        return [periodName(id), Math.round(score(qs, result.answers) * 10)];
      })
      .sort((a, b) => b[1] - a[1]);
    const weak = groups
      .filter(([, v]) => v < 70)
      .map(([p]) => p)
      .join(', ');
    const strong = groups
      .filter(([, v]) => v >= 80)
      .map(([p]) => p)
      .join(', ');
    main.innerHTML =
      heading(
        'Kết quả làm bài',
        date(result.createdAt) + ' · ' + clock(result.duration || 0),
        '<button class="action" id="return-quiz">Về phòng luyện thi</button>'
      ) +
      `<div class="split"><section class="panel stack"><h2>Điểm theo giai đoạn</h2>${bars(groups, 'Tỉ lệ điểm theo giai đoạn')}</section><aside class="panel stack"><span>Điểm của bạn</span><h2 id="score">${result.score.toFixed(2)} / 10</h2><p>Trọn điểm ${rows.filter((q) => isRight(q, result.answers[q.id])).length}/${rows.length} câu</p><p><strong>Thế mạnh (từ 80%)</strong><br>${esc(strong || 'Chưa có giai đoạn đạt 80%.')}</p><p><strong>Cần ôn thêm (dưới 70%)</strong><br>${esc(weak || 'Không có giai đoạn dưới 70%.')}</p></aside></div>
    <section class="panel review-block"><h2>Đáp án và giải thích</h2>${rows.map((q) => reviewQuestion(q, result.answers[q.id])).join('')}</section>`;
    $('#return-quiz').onclick = () => render(main);
    window.scrollTo(0, 0);
  }
  const eventId = param('event');
  if (attempt && Date.now() - attempt.start >= LIMIT * 1000) return start(official, 'exam');
  if (eventId) {
    const qs = bank.filter((q) => q.relatedEventId === eventId);
    if (qs.length) {
      historyReplace();
      return start(qs, 'practice');
    }
    const related = bank.filter((q) => period(q) === byId('events', eventId)?.periodId);
    if (related.length) {
      historyReplace();
      toast('Đang luyện các câu cùng giai đoạn.');
      return start(related.slice(0, 5), 'practice');
    }
  }
  function historyReplace() {
    window.history.replaceState({}, '', location.pathname);
  }
  const mode = param('mode');
  historyReplace();
  landing(['practice', 'history'].includes(mode) ? mode : 'exam');
}
