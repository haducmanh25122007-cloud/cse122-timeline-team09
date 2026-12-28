import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const read = (name) => fs.readFileSync(name, 'utf8').replaceAll('\r\n', '\n');
assert(
  fs.readFileSync('db.json').equals(fs.readFileSync('assets/data/db.json')),
  'Nội dung hai tệp khác nhau'
);
const data = read('db.json');
assert.equal(data, read('assets/data/db.json'), 'Hai bản dữ liệu phải đồng bộ');
const db = JSON.parse(data);
const minima = {
  users: 8,
  periods: 6,
  events: 18,
  timelines: 6,
  causalityLinks: 18,
  quizQuestions: 48,
  quizResults: 6,
  assignments: 6,
  submissions: 8,
};
assert.equal(Object.keys(db).length, 9);
for (const [name, min] of Object.entries(minima)) {
  const rows = db[name];
  assert(rows.length >= min, name);
  assert.equal(rows.length, new Set(rows.map((row) => row.id)).size, name);
  for (const r of rows) assert(r.id && r.status && Date.parse(r.createdAt) && Date.parse(r.updatedAt), r.id);
}
const has = (table, id) =>
  assert(
    db[table].some((row) => row.id === id),
    table + ' ' + id
  );
for (const e of db.events) {
  has('periods', e.periodId);
  assert(fs.existsSync('assets/images/' + e.image) && e.detail && e.summary && e.figures && e.meaning);
  assert(fs.existsSync('assets/images/thumbs/' + e.image.replace('.svg', '.webp')), e.image);
}
for (const t of db.timelines) t.eventIds.forEach((id) => has('events', id));
for (const link of db.causalityLinks) {
  has('events', link.fromEventId);
  has('events', link.toEventId);
}
function walk(id, trail = []) {
  assert(!trail.includes(id), 'Vòng lặp tại ' + id);
  db.causalityLinks.filter((l) => l.fromEventId === id).forEach((l) => walk(l.toEventId, [...trail, id]));
}
db.events.forEach((e) => walk(e.id));
for (const s of db.submissions) {
  has('users', s.userId);
  has('assignments', s.assignmentId);
  if (s.status === 'graded') assert(s.score >= 0 && s.score <= 10 && s.feedback);
}
for (const a of db.assignments) has('users', a.teacherId);
// Khóa theo số câu trên đề, phần II nối sau câu 24. D = đúng, S = sai.
const keys = {
  '2021-301': 'DAABAB',
  '2022-301': 'ABDDCBABAA',
  '2023-310': 'CDDCDBCDDAA',
  '2024-301': 'BDBCBBDBCD',
  '2025-0801': [...'BDABADBACBDDCABDBADDBCAC', 'SDDS', 'DDSD', 'SDDS', 'DSSS'],
  '2025-Tham khảo': [...'ACADBACABBCDBACDABADCABC', 'DSSS', 'DSDS', 'SSSD', 'SDSS'],
};
const seen = new Set();
for (const q of db.quizQuestions) {
  has('events', q.relatedEventId);
  assert(q.adapted && q.question && q.options.every((s) => s.trim()) && new Set(q.options).size === 4, q.id);
  assert(new URL(q.sourceUrl).protocol === 'https:' && new URL(q.keyUrl).protocol === 'https:', q.id);
  if (q.type === 'tf')
    assert(q.passage && q.answer.length === 4 && q.answer.every((a) => typeof a === 'boolean'), q.id);
  else assert(q.type === 'mcq' && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, q.id);
  assert(q.explanation && q.source && q.keyUrl && q.sourceUrl && q.options.length === 4);
  const k = q.examYear + '-' + q.examCode;
  const pos = q.number - 1 + (q.type === 'tf' ? 24 : 0);
  const answer = q.type === 'tf' ? q.answer.map((x) => (x ? 'D' : 'S')).join('') : 'ABCD'[q.answer];
  assert.equal(keys[k][pos], answer, q.id);
  seen.add(k + '-' + pos);
}
assert.equal(seen.size, db.quizQuestions.length);
for (const row of db.quizResults) {
  has('users', row.userId);
  let total = 0;
  for (const id of row.questionIds) {
    const q = db.quizQuestions.find((q) => q.id === id);
    if (q.type === 'mcq') total += row.answers[id] === q.answer ? 0.25 : 0;
    else total += [0, 0.1, 0.25, 0.5, 1][q.answer.filter((b, i) => b === row.answers[id][i]).length];
  }
  assert.equal(total, row.score);
}
for (const name of fs.readdirSync('js', { recursive: true }).filter((n) => n.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', 'js/' + name]);
}
console.log('PASS • 9 thực thể, ' + seen.size + ' khóa, liên kết, đồ thị, điểm mẫu, cú pháp và bản sao.');
import './scoring.mjs';

const html = [
  'index.html',
  ...fs
    .readdirSync('pages')
    .filter((n) => n.endsWith('.html'))
    .map((n) => 'pages/' + n),
];
assert.equal(html.length, 23);
for (const file of html) {
  const source = read(file);
  assert(source.startsWith('<!DOCTYPE html>') && source.includes('<html lang="vi">'));
  assert(!/\son\w+\s*=/i.test(source));
  const prefix = file.includes('/') ? 'pages/' : '';
  for (const [, url] of source.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (!url.startsWith('https:')) assert(fs.existsSync(prefix + url), file + ' → ' + url);
  }
}
const styles = fs
  .readdirSync('css')
  .map((n) => read('css/' + n))
  .join('\n');
const tokens = new Set([...read('css/tokens.css').matchAll(/(--[a-z-]+):/g)].map((m) => m[1]));
for (const token of tokens) assert(styles.includes('var(' + token + ')'), 'Biến thừa ' + token);
for (const [, reference] of styles.matchAll(/url\(['"]?(\.\.\/assets\/[^)'"\s]+)/g))
  assert(fs.existsSync('css/' + reference), reference);
console.log('PASS • 23 màn hình, ' + tokens.size + ' token có nơi sử dụng, tài nguyên nội bộ.');
