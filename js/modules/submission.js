import { db, active, byId, save } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  $$,
  esc,
  pic,
  heading,
  link,
  textarea,
  date,
  submit,
  status,
  empty,
  param,
  toast,
  confirmAction,
  student,
} from '../ui.js';

export function render(main) {
  const user = current();
  const work = active('assignments')
    .filter((a) => a.className === user.className)
    .sort((a, b) => a.due.localeCompare(b.due));
  const find = (id) => db.submissions.find((s) => s.userId === user.id && s.assignmentId === id);
  const draftKey = (id) => 'sk09.draft.' + user.id + '.' + id;
  let selected = work.find((a) => a.id === param('id')) || work[0];
  main.innerHTML =
    heading(
      'Bài tập của tôi',
      'Lớp ' + esc(user.className) + ' · Viết bài tự luận, lưu nháp và xem nhận xét của giáo viên.',
      '',
      'Góc học tập'
    ) +
    `<div class="work-grid"><aside class="panel"><h2>Bài được giao</h2><div id="work-list"></div></aside><section id="work" class="panel stack"></section></div>`;
  function draw() {
    $('#work-list').innerHTML =
      work
        .map(
          (a) =>
            `<button class="work-choice ${a.id === selected.id ? 'selected' : ''}" data-work="${a.id}"><span class="with-thumb">${byId('events', a.relatedEventId) ? pic(byId('events', a.relatedEventId), 'thumb') : ''}<strong>${esc(a.title)}</strong></span><div class="spread"><small>${date(a.due)}</small>${status(find(a.id)?.status || (localStorage.getItem(draftKey(a.id)) ? 'draft' : 'due'))}</div></button>`
        )
        .join('') || empty('Chưa có bài tập.');
    $$('[data-work]').forEach(
      (b) =>
        (b.onclick = () => {
          selected = byId('assignments', b.dataset.work);
          draw();
          if (innerWidth < 800) $('#work').scrollIntoView();
        })
    );
    if (!selected) {
      $('#work').innerHTML = empty('Giáo viên chưa giao bài cho lớp này.');
      return;
    }
    const a = selected,
      prev = find(a.id),
      key = draftKey(a.id);
    const editable = !prev || prev.status === 'revision_requested';
    const past = new Date(a.due).getTime() < Date.now();
    $('#work').innerHTML = `<div class="spread"><h2>${esc(a.title)}</h2>${status(prev?.status || 'due')}</div>
      <p>${esc(student(a.teacherId))} · Hạn nộp ${esc(new Date(a.due).toLocaleString('vi-VN'))} · ${a.maxScore} điểm</p><div class="note">${esc(a.instructions)}</div>
      ${a.relatedEventId ? link('student-timeline', 'Xem mốc liên quan', 'text-link', '?event=' + a.relatedEventId) : ''}
      ${prev?.feedback ? `<aside class="note"><strong>Phản hồi của giáo viên ${prev.score != null ? '· ' + prev.score + '/' + a.maxScore : ''}</strong><p>${esc(prev.feedback)}</p></aside>` : ''}
      ${
        editable
          ? `<form class="stack" id="essay">${textarea('text', 'Bài làm', localStorage.getItem(key) ?? prev?.text ?? '', 'required maxlength="12000" placeholder="Trình bày lập luận và dẫn chứng lịch sử…"')}
      <div class="spread"><span id="words"></span><small id="draft-info" aria-live="polite"></small></div>${past ? '<p class="warning">Đã qua hạn. Bài nộp sẽ được đánh dấu muộn.</p>' : ''}
      <div class="actions end"><button type="button" class="soft" id="draft">Lưu nháp</button><button class="action" id="send-essay">${prev ? 'Nộp lại' : 'Nộp bài'}</button></div></form>`
          : `<h3>Bài làm đã nộp</h3><p class="pre-line">${esc(prev.text)}</p>`
      }`;
    if (!editable) return;
    const field = $('#f-text');
    const count = () => {
      $('#words').textContent = (field.value.trim().match(/\S+/g) || []).length + ' từ';
    };
    const draft = () => {
      localStorage.setItem(key, field.value);
      $('#draft-info').textContent = 'Đã lưu trên thiết bị';
      count();
    };
    field.oninput = draft;
    $('#draft').onclick = () => {
      draft();
      toast('Đã lưu bản nháp.');
    };
    count();
    submit($('#essay'), async ({ text }) => {
      if (
        !(await confirmAction(
          'Nộp bài tự luận?',
          'Giáo viên sẽ nhận được bài của bạn. Bạn chỉ có thể sửa khi giáo viên yêu cầu.',
          'Xác nhận nộp'
        ))
      )
        return;
      await save(
        'submissions',
        {
          userId: user.id,
          assignmentId: a.id,
          text,
          status: 'submitted',
          score: null,
          feedback: '',
          late: new Date(a.due) < new Date(),
        },
        prev?.id
      );
      localStorage.removeItem(key);
      draw();
      toast('Đã nộp bài cho giáo viên.');
    });
  }
  draw();
}
