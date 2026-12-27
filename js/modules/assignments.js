import { active, db, byId, save } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  $$,
  esc,
  heading,
  param,
  icon,
  events,
  options,
  select,
  opt,
  input,
  textarea,
  student,
  status,
  empty,
  date,
  norm,
  eventName,
  modal,
  byTime,
} from '../ui.js';
import { tabs, editor, titleField, actionsFor, bindActions } from './catalog.js';
import { classField } from './common-pages.js';
import { assistant } from './ai-assistant.js';

const assigned = () => db.assignments.filter((a) => a.teacherId === current().id);
const formDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export function render(main) {
  main.innerHTML =
    heading(
      'Giao và chấm bài',
      'Soạn bài tự luận, duyệt câu hỏi và trả phản hồi cho học sinh.',
      '<div id="assistant"></div>',
      'Không gian giáo viên'
    ) + '<div class="tabs" id="task-tabs"></div><div id="work-area"></div>';
  const workspace = $('#work-area');
  const views = { tasks, questions, grading };
  const show = tabs(
    $('#task-tabs'),
    [
      ['tasks', 'Bài đã giao'],
      ['questions', 'Ngân hàng câu hỏi'],
      ['grading', 'Chấm bài'],
    ],
    (key) => views[key](workspace),
    param('grade') ? 'grading' : 'tasks'
  );
  assistant($('#assistant'), 'question', { onSave: () => show('questions') });
}
function tasks(host) {
  host.innerHTML = `<section class="panel"><div class="spread"><h2>Danh sách bài tập</h2><button class="action compact" id="add-task">${icon('plus', 17)} Giao bài mới</button></div><div id="task-rows"></div></section>`;
  function draw() {
    $('#task-rows').innerHTML =
      assigned()
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(
          (a) =>
            `<article class="row-item"><div><strong>${esc(a.title)}</strong><small>Lớp ${esc(a.className)} · Hạn ${esc(new Date(a.due).toLocaleString('vi-VN'))} · ${a.maxScore} điểm · ${db.submissions.filter((s) => s.assignmentId === a.id).length} bài nộp</small></div>${status(a.status)}${actionsFor(a)}</article>`
        )
        .join('') || empty('Chưa có bài đã giao.');
    bindActions(host, 'assignments', edit, draw);
  }
  function edit(row = {}) {
    const defaultTime = new Date(Date.now() + 7 * 86400000);
    const prompts = active('quizQuestions').filter((q) => q.type === 'essay');
    const box = editor(
      row.id ? 'Sửa bài tập' : 'Giao bài mới',
      `${titleField(row.title)}<div class="fields">${classField(row.className || current().className)}
      ${input('due', 'Hạn nộp', row.due || formDate(defaultTime), 'required', 'datetime-local')}
      ${input('maxScore', 'Thang điểm', row.maxScore || 10, 'required min="1" max="100"', 'number')}
      ${select('relatedEventId', 'Sự kiện liên quan', opt('', 'Không chọn') + options(events().sort(byTime), row.relatedEventId))}</div>
      ${prompts.length ? select('prompt', 'Dùng câu hỏi tự luận đã duyệt', opt('', 'Tự nhập') + prompts.map((q) => opt(q.id, q.question.slice(0, 80))).join('')) : ''}
      ${textarea('instructions', 'Câu hỏi và yêu cầu', row.instructions, 'required minlength="10" maxlength="3500"')}`,
      async (data) => {
        if (data.due !== row.due && new Date(data.due) <= new Date())
          throw Error('Chọn thời hạn trong tương lai.');
        if (db.submissions.some((s) => s.assignmentId === row.id && s.score > Number(data.maxScore)))
          throw Error('Thang điểm mới thấp hơn điểm đã chấm.');
        if (
          row.id &&
          data.className !== row.className &&
          db.submissions.some((s) => s.assignmentId === row.id)
        )
          throw Error('Bài đã có học sinh nộp, không thể chuyển lớp.');
        delete data.prompt;
        await save(
          'assignments',
          { ...data, maxScore: Number(data.maxScore), teacherId: current().id },
          row.id
        );
        draw();
      },
      row.id ? 'Lưu thay đổi' : 'Giao bài'
    );
    if ($('#f-prompt', box))
      $('#f-prompt', box).onchange = (e) => {
        const q = byId('quizQuestions', e.target.value);
        if (q) {
          $('#f-instructions', box).value = q.question;
          $('#f-relatedEventId', box).value = q.relatedEventId;
        }
      };
  }
  $('#add-task').onclick = () => edit();
  draw();
}
function questions(host) {
  host.innerHTML = `<div class="stack"><div class="filters">${input('question-search', 'Tìm câu hỏi', '', 'placeholder="Nội dung, mã đề, năm…"', 'search')}
    ${select('kind', 'Loại', opt('', 'Tất cả') + opt('mcq', 'Trắc nghiệm') + opt('tf', 'Đúng / Sai') + opt('essay', 'Tự luận'))}
    ${select('origin', 'Nguồn', opt('', 'Tất cả nguồn') + opt('teacher', 'Giáo viên biên soạn') + opt('official', 'Đề thi và tham khảo'))}
    <button class="action" id="manual-question">Thêm câu hỏi</button></div><section class="panel" id="bank"></section></div>`;
  const bank = $('#bank');
  function draw() {
    const search = norm($('#f-question-search').value),
      kind = $('#f-kind').value,
      origin = $('#f-origin').value;
    const qs = db.quizQuestions
      .filter(
        (q) =>
          (!kind || q.type === kind) &&
          (!origin || (q.examCode === 'GV' ? 'teacher' : 'official') === origin) &&
          norm(q.source + ' ' + q.question + ' ' + q.examCode).includes(search)
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    bank.innerHTML =
      `<h2>${qs.length} câu hỏi</h2>` +
      (qs
        .map(
          (q) =>
            `<article class="row-item"><div><small>${esc(q.source)} · ${esc(eventName(q.relatedEventId))} · ${q.status === 'active' ? 'Đang dùng' : 'Đã lưu trữ'}</small><strong>${esc(q.question)}</strong></div><button class="soft compact" data-inspect="${q.id}">Xem</button>${q.examCode === 'GV' ? actionsFor(q) : ''}</article>`
        )
        .join('') || empty('Không có câu hỏi phù hợp.'));
    $$('[data-inspect]').forEach(
      (b) =>
        (b.onclick = () => {
          const q = byId('quizQuestions', b.dataset.inspect);
          modal(
            'Nội dung và đáp án',
            `<div class="stack"><small>${esc(q.source)} · Câu ${q.number}</small><p>${esc(q.passage)}</p><h3>${esc(q.question)}</h3>
        ${q.options.map((o, i) => `<div class="note">${'ABCD'[i]}. ${esc(o)} ${q.type === 'tf' ? (q.answer[i] ? ' · Đúng' : ' · Sai') : q.answer === i ? ' · Đáp án đúng' : ''}</div>`).join('')}<p>${esc(q.explanation)}</p></div>`
          );
        })
    );
    bindActions(bank, 'quizQuestions', edit, draw);
  }
  function edit(q) {
    editor(
      'Sửa câu hỏi giáo viên',
      `${textarea('question', 'Câu hỏi', q.question, 'required minlength="5"')}
      ${select('relatedEventId', 'Mốc liên quan', options(events(), q.relatedEventId), 'required')}
      ${q.type === 'mcq' ? `<div class="fields">${q.options.map((o, i) => input('opt' + i, 'Lựa chọn ' + 'ABCD'[i], o, 'required')).join('')}</div>${select('correct', 'Đáp án', [0, 1, 2, 3].map((i) => opt(i, 'ABCD'[i], q.answer)).join(''))}` : ''}
      ${textarea('explanation', 'Giải thích hoặc hướng dẫn chấm', q.explanation, 'required')}`,
      async (data) => {
        const choices = q.options.map((_, i) => data['opt' + i]);
        if (new Set(choices.map(norm)).size !== choices.length) throw Error('Phương án trùng nhau.');
        await save(
          'quizQuestions',
          {
            question: data.question,
            explanation: data.explanation,
            options: choices,
            answer: q.type === 'mcq' ? Number(data.correct) : null,
            relatedEventId: data.relatedEventId,
          },
          q.id
        );
        draw();
      }
    );
  }
  $('#manual-question').onclick = () => {
    $('.ai-open').click();
    $('#manual').click();
  };
  $$('.filters input,.filters select', host).forEach((f) => (f.oninput = draw));
  draw();
}
function grading(host) {
  const tasks = assigned();
  const rows = () => db.submissions.filter((s) => tasks.some((a) => a.id === s.assignmentId));
  host.innerHTML = `<div class="stack"><div class="filters">${select('task', 'Bài tập', opt('', 'Tất cả bài tập') + options(tasks))}
    ${select('grade-state', 'Trạng thái', opt('', 'Tất cả') + opt('submitted', 'Chờ chấm') + opt('graded', 'Đã chấm') + opt('revision_requested', 'Cần sửa'))}</div><section class="panel" id="grade-rows"></section></div>`;
  function draw() {
    const task = $('#f-task').value,
      state = $('#f-grade-state').value;
    const list = rows()
      .filter((s) => (!task || s.assignmentId === task) && (!state || s.status === state))
      .sort(
        (a, b) =>
          Number(b.status === 'submitted') - Number(a.status === 'submitted') ||
          b.updatedAt.localeCompare(a.updatedAt)
      );
    $('#grade-rows').innerHTML =
      list
        .map(
          (
            s
          ) => `<article class="row-item"><div><strong>${esc(student(s.userId))} · ${esc(byId('assignments', s.assignmentId).title)}</strong>
      <small>${date(s.updatedAt)} ${s.late ? '· Nộp muộn' : ''} ${s.score != null ? ' · ' + s.score + ' điểm' : ''}</small></div>${status(s.status)}<button data-grade="${s.id}" class="soft compact">${s.status === 'submitted' ? 'Chấm bài' : 'Xem và sửa'}</button></article>`
        )
        .join('') || empty('Không có bài nộp phù hợp.');
    $$('[data-grade]').forEach(
      (b) => (b.onclick = () => grade(rows().find((s) => s.id === b.dataset.grade)))
    );
  }
  function grade(row) {
    const task = byId('assignments', row.assignmentId);
    const box = editor(
      'Chấm bài · ' + student(row.userId),
      `<h3>${esc(task.title)}</h3><p>${esc(task.instructions)}</p><article class="note pre-line">${esc(row.text)}</article>
      <div class="fields">${select('status', 'Kết quả', opt('graded', 'Đã chấm', row.status) + opt('revision_requested', 'Yêu cầu sửa', row.status))}
      ${input('score', 'Điểm trên ' + task.maxScore, row.score ?? '', `required min="0" max="${task.maxScore}" step="0.1"`, 'number')}</div>
      ${textarea('feedback', 'Nhận xét cho học sinh', row.feedback, 'required maxlength="1800" minlength="3"')}`,
      async (data) => {
        await save(
          'submissions',
          {
            status: data.status,
            score: data.status === 'graded' ? Number(data.score) : null,
            feedback: data.feedback,
            teacherId: current().id,
          },
          row.id
        );
        draw();
      },
      'Gửi phản hồi'
    );
    const toggle = () => {
      $('#f-score', box).disabled = $('#f-status', box).value !== 'graded';
    };
    $('#f-status', box).onchange = toggle;
    toggle();
  }
  $$('.filters select', host).forEach((s) => (s.onchange = draw));
  draw();
  const target = rows().find((s) => s.id === param('grade'));
  if (target) {
    grade(target);
    window.history.replaceState({}, '', location.pathname);
  }
}
