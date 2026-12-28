import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = new URL(process.env.QA_BASE || 'http://127.0.0.1:8080/');
const browser = await chromium.launch(
  process.env.QA_BROWSER === 'bundled' ? {} : { channel: process.env.QA_BROWSER || 'chrome' }
);
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  locale: 'vi-VN',
  reducedMotion: 'reduce',
  timezoneId: 'Asia/Ho_Chi_Minh',
});
const p = await ctx.newPage();
p.setDefaultTimeout(30000);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
});
const go = async (page) => {
  await p.goto(new URL(page, base).href);
  await p.waitForSelector('main[data-ready]');
  await p.evaluate(() => document.fonts.ready);
};
const click = (selector) => p.locator(selector).first().click();
const login = async (role) => {
  await go('pages/login.html');
  await click('[data-role="' + role + '"]');
  await p.waitForURL('**/' + role + '-dashboard.html');
  await p.waitForSelector('main[data-ready]');
};
async function capture(name) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name);
  if (process.argv.includes('--screenshots'))
    await p.screenshot({
      timeout: 45000,
      path: 'design/mockups/' + name + '-390-flow.jpg',
      quality: 87,
      animations: 'disabled',
    });
}
try {
  await go('404.html');
  await p.waitForURL(new URL('pages/404.html', base).href);
  await go('pages/visitor-preview.html');
  await click('#in');
  assert.equal(await p.innerText('#scale'), '120%');
  await click('#out');
  await click('#fit');
  assert.equal(await p.innerText('#scale'), 'Toàn cảnh');
  await click('#direction');
  const mark = p.locator('[data-jump]').nth(2);
  const id = await mark.getAttribute('data-jump');
  await mark.click();
  const offset = await p.locator('[data-event="' + id + '"]').evaluate((el) => {
    const frame = document.querySelector('#viewport');
    return Math.abs(el.offsetTop + el.offsetHeight / 2 - frame.scrollTop - frame.clientHeight / 2);
  });
  assert(offset < 2, 'Mốc đã chọn phải nằm giữa trục dọc');
  await p.fill('#f-query', 'không có mục này');
  await click('#clear');
  await p.fill('#f-query', 'dien bien phu');
  await click('[data-event="e16"]');
  await p.waitForSelector('dialog .detail-art');
  await capture('dien-bien-phu');
  await p.keyboard.press('Escape');
  await login('student');
  await go('pages/student-timeline.html?view=gallery');
  await p.locator('[data-art]').filter({ hasText: 'Điện Biên Phủ' }).first().click();
  const initial = await p.innerText('#art-num');
  await p.keyboard.press('ArrowRight');
  assert.notEqual(await p.innerText('#art-num'), initial);
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.innerText('#art-num'), initial);
  await capture('lightbox');
  await p.keyboard.press('Escape');
  console.log('PASS • 404, xoay trục, zoom, lọc, căn mốc và chuyển tranh bằng bàn phím.');
  await go('pages/student-causality.html?event=e13');
  assert.equal(await p.getAttribute('.node.chosen', 'data-node'), 'e13');
  for (const topic of ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', '']) {
    await p.selectOption('#f-topic', topic);
    await click('#overview');
    assert(
      await p
        .locator('#canvas')
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1),
      'Vừa khung ' + topic
    );
  }
  await click('#increase');
  assert(await p.locator('#canvas').evaluate((el) => el.scrollHeight > el.clientHeight));
  await p.locator('[data-node="e13"]').press('Enter');
  assert.equal(await p.getAttribute('.node.chosen', 'data-node'), 'e13');
  assert((await p.locator('.node.prior').count()) > 0);
  assert((await p.locator('.node.later').count()) > 0);
  await click('#relationship a');
  await p.waitForSelector('dialog #learned');
  await click('dialog a[href*="student-quiz"]');
  await p.waitForSelector('#question');
  await click('#a-0');
  await click('.feedback a[href*="student-timeline"]');
  await p.waitForSelector('dialog #learned');
  assert.equal(new URL(p.url()).searchParams.get('event'), 'e13');
  console.log('PASS • 8 chuyên đề và toàn bộ sơ đồ vừa khung, nối sơ đồ → mốc → luyện tập → mốc.');
  await go('pages/notifications.html');
  await click('#messages a[href*="student-submission.html?id=a4"]');
  await p.waitForSelector('[data-work="a4"].selected');
  await go('pages/student-quiz.html');
  await click('#start-exam');
  await click('#a-1');
  await click('#leave');
  await p.evaluate(() => {
    const key = 'sk09.attempt.hs1';
    const attempt = JSON.parse(localStorage.getItem(key));
    attempt.start = Date.now() - 3000000 + 2200;
    localStorage.setItem(key, JSON.stringify(attempt));
  });
  await p.reload();
  await p.waitForSelector('#start-exam');
  await p.waitForSelector('#score');
  assert.equal(await p.innerText('#score'), '0.25 / 10');
  assert.equal(await p.evaluate(() => localStorage.getItem('sk09.attempt.hs1')), null);
  await capture('timeout');
  await login('teacher');
  await go('pages/notifications.html');
  await click('#messages a[href*="teacher-assignment.html?grade="]');
  await p.waitForSelector('dialog #f-score');
  await capture('grading');
  await p.keyboard.press('Escape');
  await go('pages/notifications.html');
  await click('#messages a[href*="teacher-event-manage.html?event="]');
  await p.waitForSelector('#catalog-list [data-edit]');
  assert.equal(await p.locator('#catalog-list [data-edit]').count(), 1);
  console.log('PASS • Liên kết thông báo theo vai trò và hết giờ sau khi lưu và thoát.');
  for (const [file, name] of [
    ['teacher-event-manage', 'summary'],
    ['teacher-causality-build', 'chain'],
    ['teacher-assignment', 'question'],
  ]) {
    await go('pages/' + file + '.html');
    await click('.ai-open');
    await p.selectOption('#f-anchor', 'e11');
    if (name === 'summary') await p.selectOption('#f-sequence', 'e16');
    await click('#analyze');
    await p.waitForSelector('#ai-review');
    assert(await p.isDisabled('#save-ai'));
    await click('#accept-ai');
    assert(await p.isEnabled('#save-ai'));
    await p.fill('#f-output', (await p.inputValue('#f-output')) + ' Bổ sung.');
    assert(await p.isDisabled('#save-ai'));
    await p.locator('dialog').evaluate((el) => (el.scrollTop = 0));
    await capture('ai-' + name);
    await click('#reject-ai');
    await p.keyboard.press('Escape');
  }
  await go('pages/settings.html');
  await p.evaluate(() => {
    localStorage.setItem('sk.log', 'other-app');
    localStorage.setItem('sk09.draft.hs1.a4', 'sample');
  });
  await click('#restore');
  await click('[data-ok]');
  await p.waitForURL('**/login.html');
  assert.deepEqual(
    await p.evaluate(() => [localStorage.getItem('sk.log'), localStorage.getItem('sk09.draft.hs1.a4')]),
    ['other-app', null]
  );
  assert.deepEqual(errors, []);
  console.log('PASS • Sửa sau khi duyệt phải duyệt lại ở cả ba AI, khôi phục đúng phạm vi dữ liệu.');
} finally {
  await browser.close();
}
