import { revealSections } from './modules/motion.js';
import { init, simulation, setSimulation, wait, restore } from './api.js';
import { allowed, role } from './auth.js';
import { $, shell, page, url, applyPrefs, empty, esc, toast, confirmAction } from './ui.js';

const main = $('#main');
const modules = {
  index: 'home',
  'visitor-preview': 'timeline',
  'student-timeline': 'timeline',
  'student-dashboard': 'student',
  'student-causality': 'causality',
  'student-quiz': 'quiz',
  'student-submission': 'submission',
};
async function start() {
  applyPrefs();
  try {
    await init();
    if (!allowed(page)) {
      location.replace(url(role() === 'visitor' ? 'login' : '403', '?next=' + encodeURIComponent(page)));
      return;
    }
    shell();
    const sim = simulation();
    if (!['settings', 'admin-config', '403', '404', 'login'].includes(page) && sim !== 'normal') {
      if (sim === 'slow') await wait(1200);
      else {
        main.className = 'wrap content';
        main.innerHTML = `<h1>${sim === 'empty' ? 'Chưa có dữ liệu' : 'Không thể tải dữ liệu'}</h1>${empty('Đang mô phỏng trạng thái giao diện. Dữ liệu của bạn vẫn được giữ nguyên.', '<button class="action" id="retry">Thử lại</button>')}`;
        $('#retry').onclick = () => {
          setSimulation('normal');
          location.reload();
        };
        return;
      }
    }
    const group = page.split('-')[0];
    const name = modules[page] || (['teacher', 'admin'].includes(group) ? group : 'common-pages');
    const { render } = await import(`./modules/${name}.js`);
    await render(main);
    revealSections(main);
    main.dataset.ready = 'true';
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (err) {
    main.className = 'wrap content';
    main.innerHTML = `<section class="empty"><h1>Chưa thể mở trang</h1><p>${esc(err.message)}</p><div class="actions"><button class="action" id="reload">Thử lại</button><button class="soft" id="reset">Khôi phục dữ liệu mẫu</button></div></section>`;
    $('#reload').onclick = () => location.reload();
    $('#reset').onclick = async () => {
      if (await confirmAction('Đặt lại dữ liệu?', 'Dữ liệu minh họa trong trình duyệt sẽ trở về ban đầu.')) {
        await restore();
        location.reload();
      }
    };
  }
}
window.addEventListener('unhandledrejection', (e) =>
  toast(e.reason?.message || 'Thao tác chưa hoàn tất.', true)
);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
start();
