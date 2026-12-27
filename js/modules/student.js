import { active, db } from '../api.js';
import { current } from '../auth.js';
import { esc, asset, link, heading, icon, events, empty, date, status, pic } from '../ui.js';
import { bars, average, kpis } from './charts.js';
import { noteList } from './ai-assistant.js';

export function render(main) {
  const user = current();
  const known = events().filter((e) => user.learned?.includes(e.id));
  const exams = db.quizResults
    .filter((r) => r.userId === user.id && r.mode === 'exam')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const work = active('assignments')
    .filter((a) => a.className === user.className)
    .sort((a, b) => a.due.localeCompare(b.due));
  const pending = work.filter(
    (a) =>
      !db.submissions.some(
        (s) => s.userId === user.id && s.assignmentId === a.id && ['submitted', 'graded'].includes(s.status)
      )
  );
  const progress = active('periods').map((p) => {
    const total = events().filter((e) => e.periodId === p.id).length;
    return [p.title, Math.round((known.filter((e) => e.periodId === p.id).length / (total || 1)) * 100)];
  });
  const next = events().find((e) => !user.learned?.includes(e.id)) || events()[0];
  main.innerHTML =
    heading(
      'Chào ' + esc(user.name.split(' ').at(-1)) + '!',
      'Lớp ' + esc(user.className) + ' · Hôm nay bạn muốn khám phá điều gì?',
      link('student-quiz', icon('cap') + ' Ôn thi THPT'),
      'Góc học tập'
    ) +
    kpis([
      ['Sự kiện đã học', known.length + '/' + events().length, 'Trên tất cả giai đoạn'],
      ['Điểm trung bình', average(exams), 'Thang điểm 10'],
      ['Lượt thi thử', exams.length, 'Đề tốt nghiệp THPT'],
      ['Bài cần làm', pending.length, 'Gồm cả bài cần sửa'],
    ]) +
    `<div class="split"><div class="stack">
      ${next ? `<article class="study-banner">${pic(next, '', true)}<div class="stack"><small>MỐC HỌC TIẾP THEO · ${next.year}</small><h2>${esc(next.title)}</h2>${link('student-timeline', 'Mở trục thời gian ' + icon('arrow'), 'light-btn compact', '?event=' + next.id)}</div></article>` : ''}
      <section class="panel stack"><div class="spread"><h2>Tiến độ theo giai đoạn</h2><img src="${asset('icons/badge.svg')}" width="43" height="43" alt="Huy hiệu học tập" loading="lazy"></div>
        ${progress.length ? bars(progress, 'Tỉ lệ sự kiện đã học') : empty()}</section></div>
      <aside class="stack"><section class="panel"><div class="spread"><h2>Bài tập cần làm</h2>${link('student-submission', 'Tất cả', 'text-link small')}</div>
      ${
        pending
          .slice(0, 4)
          .map(
            (a) =>
              `<article class="row-item"><div>${link('student-submission', esc(a.title), '', '?id=' + a.id)}<small>Hạn nộp · ${date(a.due)}</small></div>${status(db.submissions.find((s) => s.assignmentId === a.id && s.userId === user.id)?.status || 'due')}</article>`
          )
          .join('') || empty('Bạn đã hoàn tất bài được giao.')
      }</section>
      <section class="panel"><div class="spread"><h2>Lịch sử thi thử</h2>${link('student-quiz', 'Xem lại', 'text-link small', '?mode=history')}</div>
        ${
          exams
            .slice(0, 4)
            .map(
              (r) =>
                `<div class="row-item"><div>${date(r.createdAt)}<small>${r.questionIds.length} câu</small></div><strong class="accent">${r.score.toFixed(2)} / 10</strong></div>`
            )
            .join('') || empty('Chưa có lượt thi.')
        }</section>
      <section class="panel"><h2>Ghi chú đã lưu</h2>${noteList()}</section></aside></div>`;
}
