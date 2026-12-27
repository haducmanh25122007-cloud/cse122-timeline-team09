import { active, byId, wait, uid, save } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  esc,
  modal,
  select,
  opt,
  options,
  textarea,
  input,
  submit,
  formData,
  icon,
  events,
  byTime,
  toast,
  empty,
  eventName,
} from '../ui.js';

const notesKey = () => 'sk09.ai.' + current().id;
const notes = () => JSON.parse(localStorage.getItem(notesKey()) || '[]');
export function noteList() {
  return (
    notes()
      .map(
        (n) => `<details class="saved-note"><summary>${esc(n.title)}</summary><p>${esc(n.text)}</p></details>`
      )
      .join('') || empty('Lưu bản tóm tắt hoặc chuỗi nhân quả để đọc lại tại đây.')
  );
}
const labels = { summary: 'Sắp xếp và tóm tắt', chain: 'Truy vết nhân quả', question: 'Soạn câu hỏi' };
export function assistant(host, kind, config = {}) {
  host.innerHTML = `<div class="actions"><button type="button" class="soft ai-open">${icon('sparkle')} AI · ${labels[kind]}</button>${kind !== 'question' ? '<button type="button" class="chip ai-notes">Ghi chú</button>' : ''}</div>`;
  $('.ai-open', host).onclick = () => openAssistant(kind, config);
  if ($('.ai-notes', host)) $('.ai-notes', host).onclick = () => modal('Ghi chú của tôi', noteList());
}
function openAssistant(kind, config) {
  const rows = events().sort(byTime);
  const initial = config.getId?.() || rows.find((e) => e.id === 'e16')?.id || rows[0]?.id;
  const first = rows.find((e) => e.id === initial) || rows[0];
  const box = modal(
    'AI mô phỏng · ' + labels[kind],
    `<div class="stack"><p class="note">Gợi ý dựa trên dữ liệu của bảo tàng. Bạn có thể kiểm tra, sửa và phê duyệt trước khi lưu.</p>
    <form id="ai-form" class="stack">
    ${select('anchor', 'Mốc chính', options(rows, first?.id), 'required')}
    ${kind === 'summary' ? select('sequence', 'Mốc bổ sung để xếp theo thời gian', opt('', 'Chỉ tóm tắt mốc chính') + options(rows)) : ''}
    ${kind === 'question' ? select('format', 'Dạng câu hỏi', opt('mcq', 'Trắc nghiệm') + opt('essay', 'Tự luận')) : ''}
    ${textarea('context', 'Nội dung cần phân tích', first?.summary || '', 'maxlength="2500"')}
    ${select('scenario', 'Tình huống mô phỏng', opt('normal', 'Bình thường') + opt('empty', 'Thiếu dữ liệu') + opt('error', 'Lỗi xử lý'))}
    <div class="actions"><button class="action" id="analyze">${icon('sparkle')} Phân tích</button><button type="button" class="soft" id="manual">Dùng thủ công</button><button type="button" class="chip" data-close>Bỏ qua</button></div>
    </form><div id="ai-result" aria-live="polite"></div></div>`,
    'wide'
  );
  const form = $('#ai-form', box),
    result = $('#ai-result', box);
  $('#f-anchor', box).onchange = (e) => {
    $('#f-context', box).value = byId('events', e.target.value)?.summary || '';
  };
  const back = () => {
    result.innerHTML = '';
    form.hidden = false;
    $('#f-context', box).focus();
  };
  function handleFailure(message) {
    result.innerHTML = `<div class="stack"><p class="danger">${esc(message)}</p><div class="actions"><button class="action" id="retry-ai">Thử lại</button><button class="soft" id="change-ai">Chỉnh sửa</button><button class="soft" id="manual-ai">Dùng thủ công</button><button class="chip" data-close>Bỏ qua</button></div></div>`;
    $('#retry-ai', box).onclick = () => {
      $('#f-scenario', box).value = 'normal';
      form.requestSubmit();
    };
    $('#change-ai', box).onclick = back;
    $('#manual-ai', box).onclick = () => display(formData(form), true);
  }
  $('#manual', box).onclick = () => display(formData(form), true);
  submit(form, async (data) => {
    form.hidden = true;
    if (data.context.length < 10 || data.scenario === 'empty')
      return handleFailure('Thiếu dữ liệu. Cần chọn mốc và nhập ít nhất 10 ký tự.');
    result.innerHTML = '<p class="actions"><span class="loader"></span>Đang đối chiếu mốc và dữ kiện…</p>';
    await wait(620);
    if (data.scenario === 'error')
      return handleFailure('Mô phỏng lỗi xử lý. Nội dung vừa nhập vẫn được giữ.');
    display(data, false);
  });
  function display(data, manual) {
    const item = byId('events', data.anchor);
    if (!item) return handleFailure('Chưa có mốc. Hãy thêm sự kiện trước.');
    form.hidden = true;
    const extra = byId('events', data.sequence);
    let output = '',
      explanation = '',
      fields = '',
      candidate;
    if (kind === 'summary') {
      const list = extra && extra.id !== item.id ? [item, extra].sort(byTime) : [item];
      output = list
        .map((e) => {
          const text = e.id === item.id ? data.context : e.summary;
          return `${e.year} · ${e.title}\n${text.split(/(?<=[.!?])\s/)[0]} ${e.meaning}`;
        })
        .join('\n\n');
      explanation =
        'So sánh năm và ngày của các mốc đã chọn. Mỗi đoạn giữ ý đầu tiên về bối cảnh và ý nghĩa đã ghi trong hồ sơ sự kiện.';
    } else if (kind === 'chain') {
      const info = config.trace(item.id);
      if (!info?.text && !manual)
        return handleFailure(
          'Mốc này chưa có liên kết đủ để truy vết. Hãy chọn mốc khác hoặc ghi chú thủ công.'
        );
      output = data.context + '\n\n' + (info?.text || '');
      explanation =
        'Duyệt các mũi tên theo hai chiều, đối chiếu nhãn và lý giải của từng liên kết. Thứ tự năm tự nó chưa chứng minh được quan hệ nhân quả.';
      candidate = info?.candidate;
      if (candidate)
        fields = `<div class="note">Đề xuất để xem lại · ${esc(eventName(candidate.fromEventId))} → ${esc(eventName(candidate.toEventId))}. Liên kết chỉ được tạo khi bạn lưu tại trình dựng.</div>`;
    } else {
      const essay = data.format === 'essay';
      output = essay
        ? `Từ bối cảnh sau, hãy trình bày diễn biến và phân tích ý nghĩa của sự kiện ${item.title}.\n${data.context}`
        : `Dữ kiện sau gắn với sự kiện nào?\n${data.context}`;
      explanation =
        'Bối cảnh được lấy từ phần nhập. ' +
        (essay
          ? 'Gợi ý chấm kết hợp diễn biến và ý nghĩa.'
          : 'Phương án nhiễu là tên ba sự kiện khác gần mốc chính. Kiểm tra lại để chỉ có một đáp án đúng.');
      if (!essay) {
        const choices = rows
          .filter((e) => e.id !== item.id)
          .sort((a, b) => Math.abs(a.year - item.year) - Math.abs(b.year - item.year))
          .slice(0, 3)
          .map((e) => e.title);
        choices.splice(1, 0, item.title);
        fields = `<div class="fields">${['A', 'B', 'C', 'D'].map((o, i) => input('choice' + i, 'Phương án ' + o, manual ? '' : choices[i], 'required maxlength="300"')).join('')}</div>${select('correct', 'Đáp án', ['A', 'B', 'C', 'D'].map((o, i) => opt(i, o, 1)).join(''))}`;
      }
      fields += textarea(
        'why',
        essay ? 'Hướng dẫn chấm' : 'Giải thích',
        manual ? '' : item.detail + ' ' + item.meaning,
        'required'
      );
    }
    result.innerHTML = `<form id="ai-review" class="stack"><h3>${manual ? 'Biên soạn thủ công' : 'Gợi ý để duyệt'}</h3>
      ${textarea('output', kind === 'question' ? 'Câu hỏi' : 'Nội dung', manual ? '' : output, 'required minlength="5" maxlength="10000"')}
      ${fields}<p class="note"><strong>Căn cứ</strong> · ${esc(manual ? 'Nội dung do bạn tự nhập.' : explanation)}</p>
      <div class="actions"><button type="button" class="soft" id="accept-ai">Chấp nhận</button><button type="button" class="soft" id="edit-ai">Chỉnh sửa</button><button type="button" class="chip" id="reject-ai">Từ chối</button><button class="action" id="save-ai" disabled>Lưu</button></div></form>`;
    const review = $('#ai-review', box),
      accept = $('#accept-ai', box),
      saveButton = $('#save-ai', box);
    const invalidate = () => {
      saveButton.disabled = true;
      accept.textContent = 'Chấp nhận';
    };
    review.oninput = invalidate;
    accept.onclick = () => {
      if (review.reportValidity()) {
        saveButton.disabled = false;
        accept.textContent = 'Đã duyệt';
      }
    };
    $('#edit-ai', box).onclick = () => {
      invalidate();
      $('#f-output', box).focus();
    };
    $('#reject-ai', box).onclick = back;
    submit(review, async (values) => {
      if (accept.textContent !== 'Đã duyệt') throw Error('Cần duyệt nội dung trước khi lưu.');
      if (kind === 'question') {
        const choices = data.format === 'mcq' ? [0, 1, 2, 3].map((i) => values['choice' + i]) : [];
        if (new Set(choices.map((c) => c.toLowerCase())).size !== choices.length)
          throw Error('Các lựa chọn không được trùng nhau.');
        await save('quizQuestions', {
          type: data.format,
          question: values.output,
          relatedEventId: item.id,
          source: 'Giáo viên biên soạn',
          authorId: current().id,
          examYear: new Date().getFullYear(),
          examCode: 'GV',
          number: active('quizQuestions').length + 1,
          answer: choices.length ? Number(values.correct) : null,
          options: choices,
          explanation: values.why,
        });
      } else {
        const row = {
          id: uid(),
          title: item.title + ' · ' + labels[kind],
          text: values.output,
          eventId: item.id,
        };
        localStorage.setItem(notesKey(), JSON.stringify([row, ...notes()].slice(0, 40)));
      }
      box.close();
      toast(kind === 'question' ? 'Đã thêm vào ngân hàng đề.' : 'Đã lưu vào ghi chú.');
      config.onSave?.(values.output, candidate);
    });
    result.scrollIntoView({ block: 'nearest' });
  }
}
