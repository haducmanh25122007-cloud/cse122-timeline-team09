import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = new URL(process.env.QA_BASE || 'http://127.0.0.1:8080/');
const out = 'test-results';
const shots = 'design/mockups';
const saveShots = process.argv.includes('--screenshots');
const all = [
  'index',
  ...fs
    .readdirSync('pages')
    .filter((f) => f.endsWith('.html'))
    .map((f) => f.slice(0, -5)),
];
assert.equal(all.length, 23);
fs.mkdirSync(out, { recursive: true });
if (saveShots) fs.mkdirSync(shots, { recursive: true });
const reports = [],
  issues = [],
  anchors = new Map(),
  links = new Set(),
  assets = new Set();
const pages = new Set(
  all.map((name) => new URL((name === 'index' ? '' : 'pages/') + name + '.html', base).pathname)
);
const html = (name) => new URL((name === 'index' ? '' : 'pages/') + name + '.html', base).href;
const user = (name) =>
  name.startsWith('admin-')
    ? 'admin'
    : name.startsWith('teacher-')
      ? 'gv1'
      : name.startsWith('student-') || ['notifications', 'profile', '403'].includes(name)
        ? 'hs1'
        : '';
const browser = await chromium.launch(
  process.env.QA_BROWSER === 'bundled'
    ? { headless: true }
    : { channel: process.env.QA_BROWSER || 'chrome', headless: true }
);
const version = browser.version();
const ctx = await browser.newContext({
  locale: 'vi-VN',
  reducedMotion: 'reduce',
  timezoneId: 'Asia/Ho_Chi_Minh',
});
const p = await ctx.newPage();
p.setDefaultTimeout(30000);
let label = 'Khởi động';
const issue = (message) => {
  issues.push({ label, message });
  console.error(label, message);
};
p.on('pageerror', (e) => issue('pageerror ' + e.message));
p.on('console', (msg) => {
  if (msg.type() === 'error') issue('console ' + msg.text() + ' ' + msg.location().url);
});
p.on('requestfailed', (req) => issue('network ' + req.url() + ' ' + req.failure()?.errorText));
p.on('response', (r) => {
  if (r.status() >= 400) issue(r.status() + ' ' + r.url());
});
try {
  for (const width of [1440, 768, 390])
    for (const theme of ['light', 'dark']) {
      await p.setViewportSize({ width, height: width === 1440 ? 960 : width === 768 ? 1024 : 844 });
      await p.emulateMedia({ colorScheme: theme });
      for (const name of all) {
        label = `${name} ${width} ${theme}`;
        const prev = issues.length;
        try {
          // Lần đầu dùng hồ sơ trống và chủ đề hệ thống. Mở lại ngay sẽ hủy các ảnh đang tải.
          if (p.url() !== 'about:blank') {
            await p.evaluate(
              ([theme, user]) => {
                localStorage.setItem('sk09.theme', theme);
                if (user) sessionStorage.setItem('sk09.session', user);
                else sessionStorage.removeItem('sk09.session');
              },
              [theme, user(name)]
            );
          }
          await p.goto(html(name), { waitUntil: 'load', timeout: 35000 });
          await p.waitForSelector('main[data-ready]');
          const audit = await p.evaluate(async () => {
            const images = [...document.images];
            for (const img of images) img.loading = 'eager';
            await Promise.all(images.map((img) => img.decode().catch(() => {})));
            await document.fonts.ready;
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
            return {
              theme: document.documentElement.dataset.theme,
              page: document.body.dataset.page,
              overflow:
                Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
              failed: images
                .filter(
                  (i) =>
                    !i.complete ||
                    !i.naturalWidth ||
                    !i.hasAttribute('alt') ||
                    !i.getAttribute('height') ||
                    !i.getAttribute('width')
                )
                .map((i) => i.src),
              imgs: images.map((i) => i.src),
              h1: document.querySelectorAll('h1').length,
              footer: document.querySelector('footer')?.getBoundingClientRect().height || 0,
              ids,
              duplicateIds: ids.filter((id, i) => ids.indexOf(id) !== i),
              anchors: [...document.links].map((a) => a.href),
              unlabelled: [...document.querySelectorAll('input,textarea,select')]
                .filter((f) => !f.labels.length && !f.getAttribute('aria-label'))
                .map((f) => f.id),
              css: document.styleSheets.length,
              family:
                document.fonts.check('700 22px Merriweather') &&
                document.fonts.check('400 16px "Be Vietnam Pro"') &&
                document.fonts.check('600 26px "Playfair Display"'),
              badLabels: [...document.querySelectorAll('main label')]
                .filter(
                  (el) =>
                    el.clientHeight &&
                    (el.scrollHeight > el.clientHeight + 3 || el.scrollWidth > el.clientWidth + 2)
                )
                .map((el) => el.htmlFor),
              badMarkup: document.querySelectorAll('[onclick],img:not([alt])').length,
            };
          });
          anchors.set(new URL(html(name)).pathname, new Set(audit.ids));
          for (const src of audit.imgs) assets.add(src);
          for (const href of audit.anchors) {
            const dest = new URL(href);
            if (dest.origin !== base.origin) continue;
            links.add(dest.pathname + dest.hash);
            if (!pages.has(dest.pathname)) issue('Liên kết ngoài danh sách ' + href);
          }
          assert.deepEqual(audit.badLabels, []);
          assert.equal(audit.page, name);
          assert.equal(audit.theme, theme);
          assert.equal(audit.h1, 1);
          assert.equal(audit.badMarkup, 0);
          assert(audit.css >= 3);
          assert(audit.family);
          assert(audit.footer > 20);
          assert.deepEqual(audit.failed, []);
          assert.deepEqual(audit.duplicateIds, []);
          assert.deepEqual(audit.unlabelled, []);
          assert(audit.overflow <= 0, 'Tràn ngang ' + audit.overflow);
          if (
            saveShots &&
            ((theme === 'light' && width !== 768) ||
              name === 'index' ||
              (theme === 'dark' &&
                width === 1440 &&
                ['student-causality', 'student-quiz', 'admin-dashboard', 'teacher-dashboard'].includes(name)))
          ) {
            await p.screenshot({
              timeout: 45000,
              path: `${shots}/${name}-${width}-${theme}.jpg`,
              quality: 87,
              animations: 'disabled',
            });
          }
          reports.push({
            name,
            width,
            theme,
            images: audit.imgs.length,
            links: audit.anchors.length,
            overflow: audit.overflow,
            pass: prev === issues.length,
          });
        } catch (e) {
          issue(e.message.slice(0, 280));
          reports.push({ name, width, theme, pass: false });
        }
      }
      console.log(
        `${width} ${theme} · ${reports.filter((r) => r.pass).length}/${reports.length} · ${issues.length} lỗi`
      );
      fs.writeFileSync(
        path.join(out, 'matrix.json'),
        JSON.stringify({ base, version, reports, issues }, null, 2)
      );
    }
  label = 'Kiểm tra bổ sung';
  const images = ['images', 'icons'].flatMap((dir) =>
    fs
      .readdirSync('assets/' + dir, { recursive: true })
      .filter((name) => fs.statSync(path.join('assets', dir, name)).isFile())
      .map((name) => dir + '/' + name.split(path.sep).join('/'))
  );
  const broken = await p.evaluate(
    async (urls) => {
      const failed = [];
      for (const src of urls) {
        const img = new Image();
        img.src = src;
        await img.decode().catch(() => {});
        if (!(img.naturalWidth > 0)) failed.push(src);
      }
      return failed;
    },
    images.map((src) => new URL('assets/' + src, base).href)
  );
  if (broken.length) issue('Ảnh hỏng ' + broken.join(' '));
  for (const to of links) {
    const u = new URL(to, base);
    const f = decodeURIComponent(u.pathname.slice(base.pathname.length));
    if (!fs.existsSync(f)) issue('Thiếu trang ' + to);
    if (u.hash && !anchors.get(u.pathname)?.has(decodeURIComponent(u.hash.slice(1))))
      issue('Thiếu neo ' + to);
  }
  const result = {
    date: new Date().toISOString(),
    base,
    version,
    assets: images.length,
    links: links.size,
    images: reports.reduce((n, r) => n + (r.images || 0), 0),
    reports,
    issues,
  };
  fs.writeFileSync(path.join(out, 'matrix.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(
    'Trang',
    all.length,
    '· Tệp ảnh',
    images.length,
    '· Lượt ảnh',
    result.images,
    '· Đích liên kết',
    links.size,
    '· Lỗi',
    issues.length
  );
  if (reports.length !== 138 || issues.length || reports.some((r) => !r.pass)) process.exitCode = 1;
} finally {
  await browser.close();
}
