import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = new URL(process.env.QA_BASE || 'http://127.0.0.1:8080/').href;
const names = [
  'index',
  'visitor-preview',
  'register',
  'student-dashboard',
  'student-timeline',
  'student-causality',
  'student-quiz',
  'student-submission',
  'teacher-dashboard',
  'teacher-event-manage',
  'teacher-timeline-build',
  'teacher-causality-build',
  'teacher-assignment',
  'admin-dashboard',
  'admin-user-management',
  'admin-config',
  'login',
  'forgot-password',
  'profile',
  'settings',
  'notifications',
  '403',
  '404',
];
const phase4 = async ({ p, click, open, fill, select, capture, assert }) => {
  await open(4);
  await click('#gallery-tab');
  await click('[data-period="p2"]');
  await fill('#f-gallery-search', 'Điện Biên');
  await click('[data-art]');
  await p.waitForSelector('#lightbox img');
  await click('#enlarge');
  await click('#art-next');
  await p.keyboard.press('Escape');
  await fill('#f-gallery-search', '');
  await capture(p, 'gallery');
  await click('.ai-open');
  await select('#f-anchor', 'e16');
  await select('#f-sequence', 'e11');
  await select('#f-scenario', 'error');
  await click('#analyze');
  await click('#retry-ai');
  await p.waitForSelector('#f-output');
  assert.match(await p.inputValue('#f-output'), /^1945/);
  await click('#edit-ai');
  await click('#accept-ai');
  await click('#save-ai');
  await click('.ai-notes');
  assert.match(await p.innerText('.saved-note summary'), /Điện Biên/);
  await p.keyboard.press('Escape');
  await open(4, '?event=e35');
  await click('#learned');
  await p.waitForSelector('#learned:disabled');
  await p.keyboard.press('Escape');
  await open(3);
  assert.match(await p.innerText('.kpis'), /16\/35/);
};

const phase5 = async ({ p, click, assert, select, capture }) => {
  await click('#increase');
  await click('#decrease');
  await click('#overview');
  await click('[data-node="e13"]');
  assert((await p.locator('.node.prior').count()) > 0);
  assert((await p.locator('.node.later').count()) > 0);
  await click('[data-edge] text');
  await p.waitForSelector('dialog');
  await p.keyboard.press('Escape');
  await click('#trace');
  await p.waitForFunction(() => document.querySelector('#trace-status').textContent.includes('Bước 2/'));
  await click('#trace');
  await click('.ai-open');
  await select('#f-anchor', 'e16');
  await click('#analyze');
  await p.waitForSelector('#f-output');
  await click('#accept-ai');
  await click('#save-ai');
  await click('.ai-notes');
  await p.waitForSelector('.saved-note');
  await p.keyboard.press('Escape');
  await select('#f-topic', 't2');
  await capture(p, 'international');
};

const phase6 = async ({ p, open, click, fill, select, capture, assert }) => {
  await open(6);
  await click('#start-exam');
  assert.equal(await p.locator('[data-q]').count(), 28);
  await click('#mark');
  await click('[data-q="24"]');
  await capture(p, 'tf');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await click('#start-exam');
  await p.waitForSelector('[data-q="0"].marked');
  await p.waitForSelector('[data-q="24"].here');
  const answers = await p.evaluate(() =>
    JSON.parse(localStorage.getItem('sk09.data.v1'))
      .quizQuestions.filter((q) => q.examCode === '0801')
      .map((q) => q.answer)
  );
  for (let i = 0; i < 28; i++) {
    await click('[data-q="' + i + '"]');
    const a = answers[i];
    if (i < 24) await click('#a-' + a);
    else for (let j = 0; j < 4; j++) await click('#a-' + j + '-' + a[j]);
  }
  assert.equal(await p.innerText('#total'), '28 / 28');
  await click('#submit-exam');
  await click('[data-ok]');
  await p.waitForSelector('#score');
  assert.equal(await p.innerText('#score'), '10.00 / 10');
  await capture(p, 'result');
  await click('#return-quiz');
  await click('[data-mode="practice"]');
  await select('#f-year', '2021');
  await click('#practice button');
  await click('#a-0');
  await p.waitForSelector('.feedback');
  await click('#continue');
  await click('#leave');
  await click('#start-exam');
  await click('#a-1');
  await p.evaluate(() => {
    const k = 'sk09.attempt.hs1',
      a = JSON.parse(localStorage.getItem(k));
    a.start = Date.now() - 3001000;
    localStorage.setItem(k, JSON.stringify(a));
  });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#score');
  assert.equal(await p.innerText('#score'), '0.25 / 10');
  await click('#return-quiz');
  await click('[data-mode="history"]');
  await click('#wrong');
  await p.waitForSelector('#question');
  await open(7);
  await fill('#f-text', 'Bản thảo lịch sử Việt Nam năm 1945.');
  await click('#draft');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#f-text');
  assert.match(await p.inputValue('#f-text'), /1945/);
  await click('#send-essay');
  await click('[data-ok]');
  await p.waitForFunction(() => document.querySelector('#work .tag')?.textContent === 'Chờ chấm');
  assert.equal(await p.innerText('#work .tag'), 'Chờ chấm');
  await click('[data-work="a4"]');
  await fill('#f-text', 'Bổ sung dẫn chứng về chính sách Đổi mới năm 1986.');
  await click('#send-essay');
  await click('[data-ok]');
  await p.waitForFunction(() => document.querySelector('#work .tag').textContent === 'Chờ chấm');
};

const phase7 = async ({ p, click, open, fill, select, capture, assert, as }) => {
  await open(9);
  await click('#add-record');
  await fill('#f-title', 'Sự kiện kiểm thử');
  await fill('#f-date', '1950-03-05');
  await select('#f-periodId', 'p2');
  await fill('#f-type', 'Chính trị');
  await fill('#f-figures', 'Nhân vật minh họa');
  await fill('#f-summary', 'Bối cảnh kiểm tra sự kiện mới.');
  await fill('#f-detail', 'Diễn biến dùng để kiểm thử giao diện.');
  await fill('#f-meaning', 'Kiểm tra kết quả lưu dữ liệu.');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await fill('#f-find', 'sự kiện kiểm thử');
  await click('[data-edit]');
  await fill('#f-title', 'Sự kiện kiểm thử sửa');
  await click('#save-record');
  await click('[data-archive]');
  await click('[data-ok]');
  await p.waitForSelector('#catalog-list .warning');
  await click('[data-archive]');
  await p.waitForSelector('#catalog-list .good');
  await click('[data-tab="periods"]');
  assert.equal(await p.locator('[data-edit]').count(), 9);
  await open(10);
  await click('#new-track');
  await fill('#f-title', 'Trục kiểm thử');
  await fill('#f-description', 'Hai mốc thử nghiệm');
  await click('#add-event');
  await click('#add-event');
  await click('[data-at="1"][data-delta="-1"]');
  await click('#save-track');
  await p.waitForFunction(() => document.querySelector('#track-list').innerText.includes('Trục kiểm thử'));
  await open(11);
  await select('#f-from', 'e11');
  await select('#f-to', 'e11');
  assert(await p.isDisabled('#save-edge'));
  await select('#f-to', 'e10');
  assert.match(await p.innerText('#edge-check'), /vòng lặp/);
  await select('#f-to', 'e13');
  await fill('#f-label', 'Ảnh hưởng');
  await fill('#f-explanation', 'Giành chính quyền dẫn tới nhu cầu bảo vệ nền độc lập.');
  await click('#save-edge');
  await p.waitForFunction(() => document.querySelector('#relations').innerText.includes('Ảnh hưởng'));
  await p.locator('[data-change]').last().click();
  await fill('#f-label', 'Bảo vệ thành quả');
  await click('#save-edge');
  await p.locator('[data-remove]').last().click();
  await click('[data-ok]');
  await p.waitForFunction(() => document.querySelectorAll('[data-remove]').length === 28);
  await open(12);
  await click('#add-task');
  await fill('#f-title', 'Bài kiểm thử giáo viên');
  await fill('#f-instructions', 'Trình bày các dấu mốc lịch sử đã học trên lớp.');
  await click('#save-record');
  await p.waitForFunction(() =>
    document.querySelector('#task-rows').innerText.includes('Bài kiểm thử giáo viên')
  );
  await click('.ai-open');
  await click('#analyze');
  await click('#accept-ai');
  await click('#save-ai');
  await p.waitForSelector('#bank [data-edit]');
  await click('#bank [data-edit]');
  await fill('#f-question', 'Chọn sự kiện phù hợp với dữ liệu đã cho.');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await click('[data-tab="grading"]');
  await click('[data-grade="s2"]');
  await fill('#f-score', '8.5');
  await fill('#f-feedback', 'Bài có dẫn chứng tốt và bố cục rõ ràng.');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await as('hs1');
  await open(7, '?id=a3');
  assert.match(await p.innerText('#work'), /8.5\/10/);
  assert.match(await p.innerText('#work'), /dẫn chứng tốt/);
};

const phase8 = async ({ p, as, open, fill, click, select, capture, assert }) => {
  await open(14);
  await click('#new-user');
  await fill('#f-name', 'Học sinh thử nghiệm');
  await fill('#f-email', 'sample8@suky.example');
  await fill('#f-password', '12345678Demo!');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await fill('#f-user-search', 'sample8');
  await click('[data-user]');
  await select('#f-role', 'teacher');
  await select('#f-className', '12A2');
  await click('#save-record');
  await p.waitForFunction(() => document.querySelector('#users').innerText.includes('Giáo viên 12A2'));
  await click('[data-toggle]');
  await click('[data-ok]');
  await p.waitForSelector('#users .warning');
  await select('#f-filter-active', 'archived');
  assert.equal(await p.locator('[data-user]').count(), 1);
  await click('[data-toggle]');
  await p.waitForSelector('#users .empty');
  await select('#f-filter-active', 'active');
  await p.waitForSelector('#users .good');
  await open(15);
  await click('#add-record');
  await fill('#f-title', 'Giai đoạn mới');
  await fill('#f-start', '2020');
  await fill('#f-end', '1999');
  await fill('#f-topic', 'Hội nhập');
  await click('#save-record');
  await p.waitForSelector('.form-error');
  await fill('#f-end', '2025');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await fill('#f-find', 'Giai đoạn mới');
  assert.equal(await p.locator('[data-edit]').count(), 1);
  await click('[data-archive]');
  await click('[data-ok]');
  await p.waitForSelector('.tag.warning');
  await click('[data-archive]');
  await p.waitForSelector('.tag.good');
  await click('[data-tab="source"]');
  await select('#f-sim', 'error');
  await click('#source button');
  await p.waitForLoadState('domcontentloaded');
  await p.goto(base + 'pages/admin-dashboard.html', { waitUntil: 'domcontentloaded' });
  await click('#retry');
  await p.waitForSelector('main[data-ready]');
  for (const i of [9, 11, 12]) {
    await as('gv1');
    await open(i);
    await click('.ai-open');
    await select('#f-anchor', 'e11');
    await select('#f-scenario', 'empty');
    await click('#analyze');
    await click('#change-ai');
    await select('#f-scenario', 'error');
    await click('#analyze');
    await click('#retry-ai');
    await p.waitForSelector('#ai-review');
    await click('#reject-ai');
    await click('#manual');
    await p.waitForSelector('#ai-review');
    await click('#edit-ai');
    await fill('#f-output', 'Nội dung chỉnh sửa minh họa cho quy trình duyệt thủ công.');
    if (i === 12) {
      for (let j = 0; j < 4; j++) await fill('#f-choice' + j, 'Phương án ' + j);
      await fill('#f-why', 'Giải thích đáp án mẫu.');
    }
    await click('#accept-ai');
    await click('#save-ai');
    await p.waitForSelector('dialog', { state: 'hidden' });
  }
  await open(12);
  await click('.ai-open');
  await select('#f-format', 'essay');
  await click('#analyze');
  await click('#accept-ai');
  await click('#save-ai');
  await p.waitForSelector('#bank');
  await click('[data-tab="tasks"]');
  await click('#add-task');
  assert.equal(await p.locator('#f-prompt option').count(), 2);
  await p.keyboard.press('Escape');
};

async function accountChecks({ p, open, click, fill, select, assert }) {
  for (const [role, n] of [
    ['visitor', 1],
    ['student', 3],
    ['teacher', 8],
    ['admin', 13],
  ]) {
    await open(16);
    await click('[data-role="' + role + '"]');
    await p.waitForURL('**/' + names[n] + '.html');
    await p.waitForSelector('main[data-ready]');
  }
  await p.goto(base + 'pages/student-quiz.html');
  await p.waitForURL('**/403.html*');
  await p.waitForSelector('main[data-ready]');
  await click('main a');
  await p.waitForURL('**/admin-dashboard.html');
  await open(16);
  await click('[data-role="visitor"]');
  await p.waitForURL('**/visitor-preview.html');
  await open(2);
  await fill('#f-name', 'Bạn Đọc');
  await fill('#f-email', 'hs1@suky.example');
  await p.waitForSelector('#f-email[aria-invalid="true"]');
  await fill('#f-email', 'bandoc@example.org');
  await select('#f-role', 'student');
  await select('#f-className', '12A2');
  await fill('#f-password', 'TestCourse2026!');
  await fill('#f-repeat', 'TestCourse2026!');
  await click('form button');
  await p.waitForURL('**/student-dashboard.html');
  await open(18);
  await fill('#info #f-name', 'Người Đọc');
  await click('#info button');
  await p.waitForFunction(() => document.querySelector('.profile-menu strong').textContent === 'Người Đọc');
  await click('.profile-menu summary');
  await click('#logout');
  await p.waitForURL('**/index.html');
  await open(17);
  await fill('#f-email', 'bandoc@example.org');
  await click('form button');
  const otp = await p.innerText('#otp');
  await fill('#f-code', otp);
  await click('form button');
  await fill('#f-password', 'NewTestCourse!');
  await fill('#f-repeat', 'NewTestCourse!');
  await click('form button');
  await p.waitForURL('**/login.html');
  await fill('#f-email', 'bandoc@example.org');
  await fill('#f-password', 'NewTestCourse!');
  await click('form button');
  await p.waitForURL('**/student-dashboard.html');
  await open(20);
  await click('#read-all');
  await click('#unread');
  await p.waitForSelector('#messages .empty');
  await open(19);
  await click('#reduce');
  await select('#f-theme', 'dark');
  await select('#f-size', '110');
  await click('#prefs button');
  assert.equal(await p.getAttribute('html', 'data-theme'), 'dark');
  await select('#f-sim', 'empty');
  await click('#source button');
  await p.waitForLoadState('domcontentloaded');
  await p.goto(base + 'index.html');
  await click('#retry');
  await p.waitForSelector('main[data-ready]');
  await open(19);
  await click('#restore');
  await click('[data-ok]');
  await p.waitForURL('**/login.html');
  await p.waitForSelector('main[data-ready]');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('sk09.data.v1')).users.length), 8);
}
async function crossRole({ p, open, click, fill, select, assert }) {
  const login = async (role, n) => {
    await open(16);
    await click('[data-role="' + role + '"]');
    await p.waitForURL('**/' + names[n] + '.html');
  };
  await login('teacher', 8);
  await open(12);
  await click('#add-task');
  await fill('#f-title', 'Bài liên thông mới');
  await fill('#f-instructions', 'Phân tích tác động của chiến thắng Điện Biên Phủ.');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await login('student', 3);
  await open(7);
  await p.locator('[data-work]').filter({ hasText: 'Bài liên thông mới' }).click();
  await fill('#f-text', 'Thắng lợi đã làm thay đổi tương quan trên bàn đàm phán.');
  await click('#send-essay');
  await click('[data-ok]');
  await p.waitForSelector('#work .pre-line');
  await login('teacher', 8);
  await open(12);
  await click('[data-tab="grading"]');
  await p
    .locator('#grade-rows .row-item')
    .filter({ hasText: 'Bài liên thông mới' })
    .locator('button')
    .click();
  await fill('#f-score', '9.5');
  await fill('#f-feedback', 'Lập luận có cơ sở và diễn đạt tốt.');
  await click('#save-record');
  await p.waitForSelector('dialog', { state: 'hidden' });
  await login('student', 3);
  await open(7);
  await p.locator('[data-work]').filter({ hasText: 'Bài liên thông mới' }).click();
  assert.match(await p.innerText('#work'), /9.5\/10/);
  await open(20);
  assert.match(await p.innerText('#messages'), /Có phản hồi · Bài liên thông mới/);
}
const browser = await chromium.launch(
  process.env.QA_BROWSER === 'bundled' ? {} : { channel: process.env.QA_BROWSER || 'chrome' }
);
try {
  const groups = [
    ['Tài khoản, OTP, phân quyền và cài đặt', accountChecks, ''],
    ['Tiến độ, Gallery và AI-1', phase4, 'hs1'],
    ['Sơ đồ và AI-2', phase5, 'hs1'],
    ['Điểm, hết giờ, cờ, lịch sử, tự luận', phase6, 'hs1'],
    ['CRUD giáo viên và AI-3', phase7, 'gv1'],
    ['Quản trị và ba nhánh AI', phase8, 'admin'],
    ['Giao → nộp → chấm → xem điểm và nhận xét', crossRole, ''],
  ];
  for (const [title, flow, who] of groups) {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      locale: 'vi-VN',
      reducedMotion: 'reduce',
    });
    const p = await ctx.newPage(),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push([m.text(), m.location().url].filter(Boolean).join(' '));
    });
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.setDefaultTimeout(30000);
    const as = async (user) =>
      p.evaluate(
        (id) => (id ? sessionStorage.setItem('sk09.session', id) : sessionStorage.removeItem('sk09.session')),
        user
      );
    const open = async (i, query = '') => {
      await p.goto(base + (i ? 'pages/' : '') + names[i] + '.html' + query, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
      await p.waitForSelector('main[data-ready]');
      assert.equal(await p.getAttribute('body', 'data-page'), names[i]);
    };
    const click = (s) => p.locator(s).first().click(),
      fill = (s, v) => p.fill(s, v),
      select = (s, v) => p.selectOption(s, v);
    const capture = async (p, name) => {
      if (process.argv.includes('--screenshots'))
        await p.screenshot({ timeout: 45000, path: 'design/mockups/' + name + '-flow.jpg', quality: 86 });
    };
    await open(0);
    await as(who);
    if (flow === phase5) await open(5);
    try {
      await flow({ as, open, p, click, fill, select, capture, assert });
      assert.deepEqual(errors, []);
      console.log('PASS • ' + title);
    } catch (err) {
      console.error(title, p.url(), errors, (await p.innerText('body')).slice(-550));
      throw err;
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
