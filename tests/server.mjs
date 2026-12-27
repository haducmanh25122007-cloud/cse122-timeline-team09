import { chromium } from 'playwright';
import jsonServer from 'json-server';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { once } from 'node:events';

// Dữ liệu hoàn toàn trong bộ nhớ. Không ghi vào db.json dùng để trình diễn.
const seed = JSON.parse(readFileSync('db.json', 'utf8'));
const mock = jsonServer.create();
mock.use(jsonServer.defaults({ logger: false }));
mock.use(jsonServer.router(seed));
const http = mock.listen(0, '127.0.0.1');
await once(http, 'listening');
const endpoint = 'http://127.0.0.1:' + http.address().port;
const browser = await chromium.launch(
  process.env.QA_BROWSER === 'bundled' ? {} : { channel: process.env.QA_BROWSER || 'chrome' }
);
try {
  const p = await browser.newPage();
  const url = 'http://127.0.0.1:8080/pages/settings.html';
  await p.goto(url);
  await p.waitForSelector('#f-mode');
  await p.selectOption('#f-mode', 'api');
  await p.fill('#f-base', endpoint);
  await p.locator('#source button').first().click();
  await p.waitForFunction(() => document.querySelector('#foot small')?.textContent === 'API');
  const row = await p.evaluate(async () => {
    const api = await import('../js/api.js');
    const created = await api.save('periods', {
      title: 'Thử kết nối',
      start: 2000,
      end: 2002,
      topic: 'Minh họa',
    });
    await api.save('periods', { title: 'Đã sửa' }, created.id);
    const saved = await api.archive('periods', created.id);
    if (saved.status !== 'archived') throw Error('Không lưu trữ được');
    return api.archive('periods', created.id);
  });
  assert.equal(row.status, 'active');
  const remote = await (await fetch(endpoint + '/periods/' + row.id)).json();
  assert.equal(remote.title, 'Đã sửa');
  assert.equal(remote.status, 'active');
  await p.reload();
  await p.waitForSelector('main[data-ready]');
  assert.equal(await p.evaluate(async () => (await import('../js/api.js')).db.periods.length), 10);
  console.log('PASS • JSON Server đọc / tạo / sửa / lưu trữ / khôi phục / tải lại.');
  http.close();
  http.closeAllConnections();
  await p.reload();
  await p.waitForSelector('main[data-ready]');
  const fallback = await p.evaluate(async () => {
    const api = await import('../js/api.js');
    return [api.usingFallback(), api.db.periods.length];
  });
  assert.deepEqual(fallback, [true, 9]);
  await p.click('#restore');
  await p.click('[data-ok]');
  await p.waitForURL('**/login.html');
  assert.equal(await p.evaluate(() => localStorage.getItem('sk09.api')), '');
  console.log('PASS • Dừng API thử nghiệm → bản cục bộ còn nguyên 9 giai đoạn → đặt lại thành công.');
} finally {
  if (http.listening) http.close();
  await browser.close();
}
