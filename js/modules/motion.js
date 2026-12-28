import { $$, scrollBehavior } from '../ui.js';

// Không ẩn nội dung trong lúc chờ cuộn đến hoặc khi tắt chuyển động.
export function revealSections(root) {
  if (!('IntersectionObserver' in window) || scrollBehavior() === 'instant') return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!target.matches(':focus-within')) target.classList.add('in-view');
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px 30px' }
  );
  const targets = $$(
    '.chapter, #milestones, .photocard, .exam-sample .panel, .study-banner, .panel:has(.bars)',
    root
  );
  for (const item of targets) {
    if (item.getBoundingClientRect().top >= innerHeight - 40) observer.observe(item);
  }
}
