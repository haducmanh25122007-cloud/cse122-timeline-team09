import assert from 'node:assert/strict';
import { complete, score, points, clock } from '../js/modules/scoring.js';
const q = { type: 'tf', id: 'group', answer: [true, false, true, false] };
for (let i = 0; i <= 4; i++) {
  const answer = q.answer.map((v, j) => (j < i ? v : !v));
  assert.equal(points(q, answer), [0, 0.1, 0.25, 0.5, 1][i]);
}
assert.equal(complete(q, [true, null, false, false]), false);
assert.equal(complete(q, q.answer), true);
assert.equal(score([q], { group: q.answer }), 10);
assert.equal(score([q], {}), 0);
assert.equal(clock(3000), '50:00');
assert.equal(clock(0), '00:00');
console.log('PASS • 5 mức điểm đúng/sai, câu bỏ trống và giới hạn đồng hồ.');
