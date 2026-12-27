export const complete = (q, answer) =>
  q.type === 'tf'
    ? Array.isArray(answer) &&
      answer.length === 4 &&
      [0, 1, 2, 3].every((i) => typeof answer[i] === 'boolean')
    : Number.isInteger(answer);
export const maximum = (q) => (q.type === 'tf' ? 1 : 0.25);
export function points(q, answer) {
  if (q.type === 'mcq') return q.answer === answer ? 0.25 : 0;
  const count = q.answer.filter((b, i) => b === answer?.[i]).length;
  return [0, 0.1, 0.25, 0.5, 1][count];
}
export function score(rows, answers) {
  const max = rows.reduce((sum, q) => sum + maximum(q), 0);
  const earned = rows.reduce((sum, q) => sum + points(q, answers[q.id]), 0);
  return max ? Math.round((earned / max) * 1000) / 100 : 0;
}
export function clock(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
