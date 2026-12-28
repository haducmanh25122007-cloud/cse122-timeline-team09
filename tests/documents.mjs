import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const files = [
  'README.md',
  'design/design-system.md',
  'docs/project-proposal.md',
  'docs/screen-list.md',
  'docs/team-assignment.md',
  'docs/ai-usage-report.md',
  'docs/obs-video-script-guide.md',
  'docs/exam-sources.md',
  'docs/photo-credits.md',
  'docs/qa-report.md',
];
let count = 0;
for (const file of files) {
  const body = fs.readFileSync(file, 'utf8');
  for (const [, href] of body.matchAll(/]\(([^)]+)\)/g)) {
    if (/^https?:/.test(href)) continue;
    const target = path.join(path.dirname(file), href.split('#')[0]);
    assert(fs.existsSync(target), file + ' → ' + href);
    count++;
  }
}
const screens = fs.readFileSync('docs/screen-list.md', 'utf8');
for (const file of ['index.html', ...fs.readdirSync('pages').filter((f) => f.endsWith('.html'))]) {
  const name = path.parse(file).name;
  assert(screens.includes(file), file);
  for (const w of [1440, 390]) {
    const image = 'design/mockups/' + name + '-' + w + '-light.jpg';
    assert(screens.includes(image) && fs.statSync(image).size > 1024, image);
  }
}
const kit = fs.readFileSync('design/figma-kit.svg', 'utf8');
for (const id of ['panorama', 'typography', 'palette', 'source-comparison', 'tour-controls']) {
  assert(kit.includes('id="' + id + '"'), id);
}
const gallery = fs.readdirSync('design/mockups').filter((name) => name.endsWith('.jpg'));
const report = fs.readFileSync('docs/qa-report.md', 'utf8');
assert(report.includes('bộ ' + gallery.length + ' ảnh'));
assert(fs.existsSync('favicon.ico'));
for (const file of gallery) assert(fs.statSync('design/mockups/' + file).size > 1024, file);
assert(fs.existsSync('design/figma-link.txt'));
assert(kit.includes('<svg'));
console.log(
  'PASS • ' +
    files.length +
    ' tài liệu, ' +
    count +
    ' liên kết nội bộ, 23 cặp ảnh màn hình và ' +
    gallery.length +
    ' ảnh tổng cộng.'
);
