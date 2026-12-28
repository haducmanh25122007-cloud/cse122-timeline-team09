import { esc, icon } from '../ui.js';

export function bars(rows, label, max = 100, suffix = '%') {
  const height = rows.length * 48 + 6;
  return `<svg class="bars" viewBox="0 0 480 ${height}" role="img" aria-label="${esc(label)}">
    ${rows
      .map(
        ([name, value], i) => `<g transform="translate(0 ${i * 48})" style="--row:${i}">
      <text x="1" y="17">${esc(name.length > 42 ? name.slice(0, 40) + '…' : name)}</text><text x="479" y="17" text-anchor="end">${value}${suffix}</text>
      <rect x="0" y="26" width="480" height="9" rx="4.5" fill="var(--tint)"/>
      <rect x="0" y="26" width="${Math.min(480, Math.max(0, (480 * value) / (max || 1)))}" height="9" rx="4.5" fill="${['var(--accent)', 'var(--gold)', 'var(--ok)'][i % 3]}"/></g>`
      )
      .join('')}
  </svg>`;
}
export function kpis(rows) {
  const symbols = ['book', 'medal', 'list', 'clock'];
  return `<section class="kpis" aria-label="Số liệu chính">${rows.map(([label, number, extra], i) => `<article class="panel kpi"><span>${icon({ 'Người dùng': 'users', 'Học sinh': 'users', 'Sự kiện': 'flag', 'Trục thời gian': 'time', 'Lượt thi thử': 'cap' }[label] || symbols[i] || 'book', 18)} ${esc(label)}</span><strong>${esc(number)}</strong><small>${esc(extra || '')}</small></article>`).join('')}</section>`;
}
export const average = (rows) =>
  rows.length ? (rows.reduce((sum, r) => sum + Number(r.score), 0) / rows.length).toFixed(1) : '—';
