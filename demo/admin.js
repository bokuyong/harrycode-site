let current = null, known = new Set(Demo.list().map(b => b.id).filter(n => n <= Demo.SEEDS));   // 방문자가 넣은 예약은 눌러 볼 때까지 '새 예약'
const view = thisMonth(), filter = $('[data-form="filter"]');
slot('admin-title').textContent = `${Demo.dateText(Demo.today())} 오늘`;
filter.elements.status.append(...Demo.STATUSES.map(s => el('option', { value: s }, s)));
const badge = s => el('span', { className: 'status', 'data-status': s }, s);

function rows() {
  const f = filter.elements, t = Demo.today(), list = Demo.list({ q: f.q.value, status: f.status.value, date: f.date.value });
  const all = !f.q.value && !f.status.value && !f.date.value;
  const shown = all ? [...list.filter(b => !known.has(b.id)).reverse(), ...list.filter(b => known.has(b.id) && b.date >= t), ...list.filter(b => known.has(b.id) && b.date < t).reverse()] : list;
  if (!shown.length) return slot('rows').replaceChildren(el('p', { className: 'hint' }, '조건에 맞는 예약이 없습니다.'));
  slot('rows').replaceChildren(...shown.map(b =>
    el('button', { type: 'button', className: 'row' + (known.has(b.id) ? '' : ' is-new'), 'data-id': String(b.id), 'aria-pressed': String(b.id === current) },
      el('span', { className: 'row-when' }, el('b', {}, b.date === t ? '오늘' : Demo.dateText(b.date)), ` ${b.time}`),
      el('span', { className: 'row-who' }, el('b', {}, b.name), ` ${Demo.cls(b.cls).name} · ${b.people}명`),
      known.has(b.id) ? null : el('em', {}, '새 예약'), badge(b.status))));
}
function detail() {
  const b = current && Demo.get(current), box = slot('detail');
  if (!b) return box.replaceChildren(el('p', { className: 'hint' }, '예약을 누르면 결제 내역과 메모가 보입니다.'));
  const dl = el('dl');
  pairs(dl, [['예약번호', String(b.id)], ['날짜', `${Demo.dateText(b.date)} ${b.time}`], ['수업', `${Demo.cls(b.cls).name} · ${b.people}명`],
    ['추가 선택', Demo.OPTIONS.filter(o => b.opts.includes(o.id)).map(o => o.name).join(', ') || '없음'], ['전화', b.phone], ['남긴 말', b.memo || '없음'],
    ['총액', Demo.won(b.total)], ['결제한 금액', Demo.won(Demo.paid(b))]]);
  const status = el('select', { disabled: b.status === '취소' }, ...Demo.STATUSES.map(s => el('option', { value: s }, s)));
  status.value = b.status;
  status.addEventListener('change', () => {
    if (status.value === '취소' && !confirm(Demo.refundOf(b) ? `예약을 취소하고 ${Demo.won(Demo.refundOf(b))}을 돌려줄까요?` : '돌려줄 금액 없이 예약을 취소할까요?')) { status.value = b.status; return; }
    attempt(() => Demo.setStatus(b.id, status.value)); draw(); $('[data-slot="detail"] select')?.focus();
  });
  const note = el('textarea', { rows: 3, value: b.note, placeholder: '손님에게는 보이지 않습니다' }), saved = el('span', { role: 'status' });
  const save = el('button', { type: 'button' }, '메모 저장');
  save.addEventListener('click', () => { if (attempt(() => Demo.setNote(b.id, note.value))) $('[data-slot="detail"] [role="status"]').textContent = '저장했습니다.'; });
  box.replaceChildren(el('h2', {}, b.name, ' ', badge(b.status)), dl,
    el('ul', { className: 'payments' }, ...(b.payments.length ? b.payments.map(p => el('li', {}, `${Demo.dateText(p.at)} ${p.kind} · ${p.method}`, el('b', {}, Demo.won(p.amount)))) : [el('li', {}, '결제 내역이 없습니다.')])),
    el('label', {}, '진행 상태', status), el('label', {}, '직원 메모', note), save, saved);
}
const days = calendar(view, () => slot('calendar').replaceChildren(...Demo.month(view.y, view.m).map(d => {
  if (!d) return el('span', { 'aria-hidden': 'true' });
  const n = Demo.list({ date: d.date }).filter(b => b.status !== '취소').length, off = Demo.isClosed(d.date), text = off ? '휴무' : n ? `예약 ${n}건` : '영업';
  return el('button', { type: 'button', className: 'day', 'data-date': d.date, 'data-state': d.state === 'past' ? 'past' : off ? 'closed' : 'open', disabled: d.state === 'past', 'aria-pressed': String(off), 'aria-label': `${Demo.dateText(d.date)} ${text}` },
    el('b', {}, String(Demo.parse(d.date).getDate())), el('small', {}, text));
})));
function draw() {
  const s = Demo.summary(), m = Demo.messages(), writing = document.activeElement && document.activeElement.tagName === 'TEXTAREA';
  pairs(slot('stats'), [['오늘 수업', `${s.todayCount}건 · ${s.todayPeople}명`], ['결제 대기', `${s.waiting}건`], ['이번 달 결제', Demo.won(s.monthSales)]]);
  rows(); if (!writing) detail(); days();    // 메모를 쓰는 중에는 상세를 다시 그리지 않는다
  slot('customers').replaceChildren(...Demo.customers().map(c => el('tr', {}, el('td', {}, c.name), el('td', {}, c.phone), el('td', {}, `${c.visits}회`), el('td', {}, Demo.won(c.spent)), el('td', {}, c.last ? Demo.dateText(c.last) : '-'))));
  slot('messages').replaceChildren(...(m.length ? m.map(messageItem) : [el('li', {}, '손님 화면에서 예약하면 여기에 안내 문구가 쌓입니다.')]));
}

slot('rows').addEventListener('click', e => {
  const r = e.target.closest('[data-id]'); if (!r) return;
  current = Number(r.dataset.id); known.add(current); rows(); detail();
  slot('detail').focus({ preventScroll: innerWidth > 760 });
});
slot('calendar').addEventListener('click', e => {
  const b = e.target.closest('[data-date]'); if (!b) return;
  attempt(() => Demo.setClosed(b.dataset.date, !Demo.isClosed(b.dataset.date)));
  $(`[data-date="${b.dataset.date}"]`).focus();
});
filter.addEventListener('input', rows);
filter.addEventListener('submit', e => e.preventDefault());
$$('[data-tab]').forEach(t => t.addEventListener('click', () => {
  slot('error').textContent = '';
  $$('[data-tab]').forEach(x => x.setAttribute('aria-pressed', String(x === t)));
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
}));
$('[data-act="csv"]').addEventListener('click', () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([Demo.csv()], { type: 'text/csv' })), download: `예약목록_${Demo.today()}.csv` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('[data-act="reset"]').addEventListener('click', () => {
  if (!confirm('새로 넣은 예약을 지우고 처음 예시로 되돌릴까요?')) return;
  current = null; Demo.reset(); known = new Set(Demo.list().map(b => b.id)); draw();
});
const from = Number(new URLSearchParams(location.search).get('id'));   // 예약 확인 화면에서 넘어온 예약
if (from && Demo.get(from)) { current = from; known.add(from); }
Demo.subscribe(draw);
draw();
