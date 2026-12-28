import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { photos } from '../js/modules/photo-data.js';
import fs from 'node:fs';
const base = new URL(process.env.QA_BASE || 'http://127.0.0.1:8080/');
const credits = fs.readFileSync('docs/photo-credits.md', 'utf8');
const errors = [];
const count = Object.keys(photos).length;
assert.equal(count, 19);
for (const [key, photo] of Object.entries(photos)) {
  assert(
    photo.author && photo.title && photo.category && photo.license && photo.year && photo.description,
    key
  );
  assert.equal(new URL(photo.source).hostname, 'commons.wikimedia.org');
  assert(
    credits.includes(photo.source) && credits.includes(photo.author) && credits.includes(photo.license),
    key
  );
  if (photo.license.startsWith('CC')) assert.equal(new URL(photo.terms).hostname, 'creativecommons.org');
  for (const suffix of ['', '-sm'])
    assert(fs.statSync('assets/images/museum/' + key + suffix + '.webp').size > 9000);
}
const browser = await chromium.launch(
  process.env.QA_BROWSER === 'bundled' ? {} : { channel: process.env.QA_BROWSER || 'chrome' }
);
async function newPage(width, reduce = false) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 550 ? 844 : 960 },
    hasTouch: width < 550,
    reducedMotion: reduce ? 'reduce' : 'no-preference',
    colorScheme: 'light',
    locale: 'vi-VN',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push([m.text(), m.location().url].filter(Boolean).join(' '));
  });
  return page;
}
async function open(p, path = 'index.html') {
  await p.goto(new URL(path, base).href, { waitUntil: 'load', timeout: 40000 });
  await p.waitForSelector('main[data-ready]');
  await p.evaluate(() => document.fonts.ready);
}
async function audit(p) {
  const result = await p.evaluate(async () => {
    const images = [...document.images];
    await Promise.all(
      images.map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => {});
      })
    );
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      failed: images.filter((i) => !i.naturalWidth || !i.hasAttribute('alt')).map((i) => i.src),
      missingLabels: [...document.querySelectorAll('button')]
        .filter((b) => !b.innerText.trim() && !b.getAttribute('aria-label') && !b.querySelector('img[alt]'))
        .map((b) => b.outerHTML.slice(0, 120)),
    };
  });
  assert.deepEqual(result, { overflow: false, failed: [], missingLabels: [] });
}
async function capture(p, name) {
  await audit(p);
  if (process.argv.includes('--screenshots')) {
    await p.screenshot({
      timeout: 45000,
      path: 'design/mockups/' + name + '-' + p.viewportSize().width + '-flow.jpg',
      quality: 89,
      animations: 'disabled',
    });
  }
}
async function swipe(p, selector, dx) {
  const client = await p.context().newCDPSession(p);
  const frame = await p.locator(selector).boundingBox();
  const start = frame.x + (frame.width - dx) / 2,
    y = frame.y + frame.height * 0.52;
  for (let i = 0; i <= 8; i++)
    await client.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: start + (dx * i) / 8, y }],
    });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
}
try {
  const p = await newPage(1440);
  // Giữ phản hồi dữ liệu để kiểm tra ngay lần đầu tải trang, kể cả khi mạng chậm.
  const seed = new URL('assets/data/db.json', base).href;
  let release;
  const pending = new Promise((resolve) => (release = resolve));
  await p.route(seed, async (route) => {
    await pending;
    await route.continue();
  });
  const request = p.waitForRequest(seed);
  await p.goto(base.href, { waitUntil: 'domcontentloaded' });
  await request;
  try {
    assert.equal(await p.locator('main[data-ready]').count(), 0);
    assert(await p.locator('.intro-actions .loader').isVisible());
    assert.match(await p.innerText('h1'), /Việt Nam/);
    await p.locator('.gate').evaluate((image) => image.decode());
    await p.evaluate(() => document.fonts.ready);
    const heading = await p.locator('h1').elementHandle();
    await heading.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const before = await heading.boundingBox();
    release();
    await p.waitForSelector('main[data-ready]');
    await p.evaluate(() => document.fonts.ready);
    const after = await heading.boundingBox();
    assert(after && Math.abs(after.y - before.y) < 4, `Tiêu đề di chuyển từ ${before.y} tới ${after?.y}`);
    assert.equal(await p.locator('.intro-actions .loader').count(), 0);
  } finally {
    release();
    await p.unroute(seed);
  }
  await audit(p);
  assert.equal(await p.locator('.chapter').count(), 4);
  assert.equal(await p.locator('[data-year]').count(), 7);
  assert(
    await p.evaluate(() =>
      document
        .querySelector('.gate')
        .getAnimations()
        .some((a) => a.animationName === 'drift' && a.playState === 'running')
    )
  );
  await p.mouse.move(1100, 350);
  assert(await p.locator('.panorama').evaluate((el) => !!el.style.getPropertyValue('--dx')));
  await p.waitForSelector('.panorama[data-scene="1"]', { timeout: 25000 });
  await p.click('#scene-play');
  assert.equal(
    await p.locator('.scene.selected img').evaluate((el) => getComputedStyle(el).animationPlayState),
    'paused'
  );
  assert(await p.locator('.panorama.paused').count());
  await p.click('#scene-play');
  await p.click('#scene-info');
  assert(await p.locator('.panorama.paused').count());
  await p.click('dialog [data-close]');
  await p.waitForSelector('.panorama:not(.paused)');
  // Escape trả tiêu điểm bàn phím về nút nguồn và giữ cảnh đứng yên để đọc.
  await p.click('#scene-info');
  await p.keyboard.press('Escape');
  await p.waitForSelector('dialog', { state: 'detached' });
  assert.equal(await p.evaluate(() => document.activeElement.id), 'scene-info');
  assert.equal(await p.getAttribute('#scene-play', 'aria-label'), 'Tự động chuyển cảnh');
  assert(await p.locator('.panorama.paused').count());
  await p.click('#scene-next');
  assert(await p.locator('.panorama.paused').count());
  await p.waitForSelector('.panorama[data-scene="2"]');
  await p.click('#scene-next');
  await p.waitForSelector('.panorama[data-scene="3"]');
  await p.click('#scene-next');
  await p.waitForSelector('.panorama[data-scene="0"]');
  await p.click('#scene-prev');
  await p.click('#scene-prev');
  await p.waitForSelector('.panorama[data-scene="2"]');
  await p.click('#scene-info');
  assert.match(await p.innerText('#photo-copy'), /Tháp Rùa/);
  await p.keyboard.press('Escape');
  await p.click('.tour-link');
  await p.waitForSelector('dialog.guided-tour');
  assert.equal(await p.locator('[data-stop]').count(), 7);
  await p.waitForSelector('[data-stop="1"][aria-pressed="true"]', { timeout: 20000 });
  await p.click('#tour-play');
  await p.keyboard.press('ArrowRight');
  assert.match(await p.innerText('#tour-stage'), /Điện Biên Phủ/);
  await capture(p, 'tour');
  await p.focus('#tour-stage a');
  await p.keyboard.press('ArrowRight');
  assert(await p.evaluate(() => document.activeElement.matches('#tour-stage a')));
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.activeElement.className), 'tour-link');
  await p.click('[data-year="2"]');
  assert.match(await p.innerText('#story'), /Điện Biên Phủ/);
  await p.keyboard.press('ArrowRight');
  assert.match(await p.innerText('#story'), /1975/);
  await p.click('#year-prev');
  await p
    .locator('#milestones')
    .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await p.locator('#compare').focus();
  await p.keyboard.press('Home');
  assert.equal(await p.inputValue('#compare'), '0');
  assert(await p.isHidden('.print-caption'));
  await p.keyboard.press('End');
  assert.equal(await p.inputValue('#compare'), '100');
  const slider = await p.locator('#compare').boundingBox();
  await p.mouse.move(slider.x + slider.width - 7, slider.y + slider.height / 2);
  await p.mouse.down();
  await p.mouse.move(slider.x + slider.width * 0.47, slider.y + slider.height / 2, { steps: 16 });
  await p.mouse.up();
  assert(Math.abs(Number(await p.inputValue('#compare')) - 47) < 4);
  await capture(p, 'comparison');
  await p.click('#story-photo');
  assert.match(await p.innerText('#photo-copy'), /Điện Biên/);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'story-photo');
  await p.click('#story a');
  await p.waitForSelector('dialog .detail');
  await p.click('#source-photo');
  assert.match(await p.innerText('#photo-copy'), /Điện Biên/);
  await p.keyboard.press('Escape');
  await p.waitForSelector('dialog .detail');
  await p.keyboard.press('Escape');
  await open(p);
  await p.click('#album-next');
  await p.waitForFunction(() => document.querySelector('.album-strip').scrollLeft > 100);
  await p.click('[data-answer="0"]');
  assert.equal(await p.locator('.sample-options .correct').count(), 1);
  await p.click('[data-answer="3"]');
  assert.match(await p.innerText('#sample-result'), /Chính xác/);
  await p.click('#credits');
  await p.waitForSelector('dialog[open] .credits li');
  assert.equal(await p.locator('.credits li').count(), count);
  await audit(p);
  await p.keyboard.press('Escape');
  console.log(
    'PASS • Chờ dữ liệu, 4 cảnh nhiều lớp, tự chuyển, tạm dừng, 7 mốc, so sánh tranh với ảnh, hồ sơ và nguồn ảnh.'
  );
  await open(p, 'pages/visitor-preview.html?view=photos');
  assert.equal(await p.locator('.photo-grid button').count(), count);
  assert.equal(await p.innerText('h1'), 'Việt Nam qua ống kính');
  assert.equal(await p.locator('#viewport img').count(), 0);
  await capture(p, 'photos');
  await p.click('[data-kind="Tư liệu"]');
  await p.fill('#photo-query', 'dien bien');
  assert.equal(await p.locator('.photo-grid button').count(), 1);
  const fullImage = new URL('assets/images/museum/dien-bien.webp', base).href;
  let showFull;
  const delayed = new Promise((resolve) => (showFull = resolve));
  await p.route(fullImage, async (route) => {
    await delayed;
    await route.continue();
  });
  try {
    await p.click('[data-photo="dien-bien"]');
    assert(await p.isDisabled('#photo-next'));
    const image = p.locator('#photo-view img');
    assert.match(await image.evaluate((i) => getComputedStyle(i).backgroundImage), /dien-bien-sm[.]webp/);
    assert.equal(await image.getAttribute('aria-busy'), 'true');
    showFull();
    await image.evaluate((img) => img.decode());
    await p.waitForSelector('#photo-view img:not([aria-busy])');
    assert.equal(await image.evaluate((i) => getComputedStyle(i).backgroundImage), 'none');
    assert.equal(await image.evaluate((i) => i.naturalWidth), photos['dien-bien'].width);
  } finally {
    showFull();
    await p.unroute(fullImage);
  }
  await p.click('#photo-zoom');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'photo-view');
  assert.equal(await p.getAttribute('#photo-zoom', 'aria-pressed'), 'true');
  assert(await p.locator('#photo-view').evaluate((el) => el.scrollWidth > el.clientWidth));
  const frame = p.locator('#photo-view');
  const startLeft = await frame.evaluate((el) => el.scrollLeft);
  const rect = await frame.boundingBox();
  await p.mouse.move(rect.x + 300, rect.y + 200);
  await p.mouse.down();
  await p.mouse.move(rect.x + 210, rect.y + 200, { steps: 9 });
  await p.mouse.up();
  assert((await frame.evaluate((el) => el.scrollLeft)) > startLeft + 50);
  assert.equal(await p.getAttribute('#photo-zoom', 'aria-pressed'), 'true');
  await p.keyboard.press('Enter');
  assert.equal(await p.getAttribute('#photo-zoom', 'aria-pressed'), 'false');
  await p.keyboard.press('Escape');
  await p.fill('#photo-query', 'không có ảnh này');
  await p.click('#reset-photos');
  await p.click('[data-photo="ngo-mon"]');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.innerText('#photo-count'), count + ' / ' + count);
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.innerText('#photo-count'), '1 / ' + count);
  await capture(p, 'photo-view');
  await p.keyboard.press('Escape');
  await p.click('#gallery-tab');
  assert.equal(await p.innerText('h1'), 'Lịch sử qua tranh');
  assert.equal(await p.locator('[data-art]').count(), 35);
  await p.click('#time-tab');
  assert.equal(await p.innerText('h1'), 'Trục thời gian');
  assert.equal(await p.locator('#viewport img').count(), 35);
  await p.click('#next');
  await p.waitForFunction(() => document.querySelector('#viewport').scrollLeft > 100);
  await p.evaluate(() => sessionStorage.setItem('sk09.session', 'hs1'));
  await open(p, 'pages/student-causality.html');
  assert(await p.locator('.edge .trace-path').count());
  assert.equal(await p.locator('.node image').count(), await p.locator('.node').count());
  await p.click('#trace');
  await p.waitForFunction(() => document.querySelector('#trace-status').textContent.startsWith('Bước 2'));
  await p.click('#trace');
  await open(p, 'pages/student-quiz.html');
  await p.click('#start-exam');
  await p.click('#a-1');
  assert.equal(await p.locator('#answer-progress').evaluate((el) => el.value), 1);
  await p.context().close();
  console.log('PASS • Thư viện khách, lọc, xem trước khi ảnh lớn đang tải, phóng to, kéo ảnh, vòng ảnh, 35 tranh, sơ đồ và tiến độ thi.');
  const mobile = await newPage(390, true);
  await open(mobile);
  assert.equal(await mobile.evaluate(() => document.getAnimations().length), 0);
  assert(await mobile.locator('.panorama.paused').count());
  await swipe(mobile, '.panorama', -150);
  await mobile.waitForSelector('.panorama[data-scene="1"]');
  assert(
    await mobile
      .locator('#scene-number')
      .evaluate((el) => el.clientHeight < 2 * parseFloat(getComputedStyle(el).lineHeight))
  );
  assert.equal(await mobile.innerText('#scene-number'), '02');
  await mobile.click('.tour-link');
  assert.equal(await mobile.locator('.playing-tour').count(), 0);
  await swipe(mobile, '.tour-stage', -130);
  assert.match(await mobile.innerText('#tour-stage'), /1945/);
  await capture(mobile, 'tour');
  await mobile.keyboard.press('Escape');
  await mobile.tap('#nav-open svg');
  assert.equal(await mobile.getAttribute('#nav-open', 'aria-expanded'), 'true');
  await mobile.keyboard.press('Escape');
  assert.equal(await mobile.getAttribute('#nav-open', 'aria-expanded'), 'false');
  assert.equal(await mobile.evaluate(() => document.activeElement.id), 'nav-open');
  await mobile.keyboard.press('Enter');
  assert.equal(await mobile.evaluate(() => document.activeElement.closest('nav')?.id), 'navigation');
  await mobile.keyboard.press('Escape');
  await mobile
    .locator('#milestones')
    .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await swipe(mobile, '#compare', -125);
  assert.equal(await mobile.getAttribute('[data-year="1"]', 'aria-pressed'), 'true');
  assert(Number(await mobile.inputValue('#compare')) < 50);
  await mobile.tap('#compare', { position: { x: 165, y: 60 } });
  await capture(mobile, 'comparison');
  await mobile.click('#nav-open');
  assert.equal(await mobile.getAttribute('#nav-open', 'aria-expanded'), 'true');
  await mobile.click('nav a[href*="view=photos"]');
  await mobile.waitForSelector('#photo-grid');
  assert.equal(await mobile.innerText('h1'), 'Việt Nam qua ống kính');
  await mobile.click('[data-photo="ngo-mon"]');
  await swipe(mobile, '#photo-view', -150);
  assert.equal(await mobile.innerText('#photo-count'), '2 / ' + count);
  assert.equal(await mobile.getAttribute('#photo-zoom', 'aria-pressed'), 'false');
  await capture(mobile, 'photo-view');
  await mobile.keyboard.press('Escape');
  await mobile.emulateMedia({ reducedMotion: 'no-preference' });
  await mobile.evaluate(() => localStorage.setItem('sk09.reduce', '1'));
  await open(mobile);
  assert.equal(await mobile.evaluate(() => document.getAnimations().length), 0);
  for (const width of [
    320, 360, 375, 390, 414, 540, 680, 720, 768, 960, 961, 1024, 1100, 1200, 1280, 1536, 1920,
  ]) {
    await mobile.setViewportSize({ width, height: 850 });
    for (const size of ['100', '120']) {
      await mobile.evaluate(async (size) => {
        localStorage.setItem('sk09.size', size);
        (await import('./js/ui.js')).applyPrefs();
        await document.fonts.ready;
      }, size);
      const overflowing = await mobile.evaluate(() =>
        [...document.querySelectorAll('.topbar,.intro-copy,#site,main,.chapter,.scene-footer')]
          .filter((el) => el.scrollWidth > el.clientWidth + 2)
          .map((el) => el.className || el.id)
      );
      assert.deepEqual(overflowing, [], width + 'px · ' + size + '% · ' + overflowing);
    }
  }
  console.log('PASS • Vuốt di động, giảm chuyển động ở hệ thống và ứng dụng, 17 chiều rộng × 2 cỡ chữ.');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
