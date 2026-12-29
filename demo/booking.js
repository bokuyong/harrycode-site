const id = Number(new URLSearchParams(location.search).get('id'));
const HEAD = { '결제 대기': () => '예약금을 결제하면 확정됩니다', '확정': b => `${Demo.dateText(b.date)}에 만나요`, '수업 완료': () => '수업을 마쳤습니다', '취소': () => '취소한 예약입니다' };

function label() {
  const k = $('input[name="kind"]:checked'), p = Demo.payable(Demo.get(id)).find(x => k && x.kind === k.value);
  if (p) slot('pay-button').textContent = `${Demo.won(p.amount)} 시험 결제하기`;
}
function show() {
  const b = id && Demo.get(id);
  $('[data-view="lookup"]').hidden = !!b; $('[data-view="ticket"]').hidden = !b;
  if (!b) {
    if (id) slot('lookup-error').textContent = '예약을 찾을 수 없습니다. 예시 데이터를 처음으로 되돌리면 새 예약은 사라집니다.';
    return;
  }
  const can = Demo.payable(b), paid = Demo.paid(b);
  $('.to-admin a').href = `admin.html?id=${b.id}`;
  slot('status').textContent = b.status; slot('status').dataset.status = b.status;
  slot('headline').textContent = HEAD[b.status](b);
  pairs(slot('detail'), [['예약번호', String(b.id)], ['수업', `${Demo.cls(b.cls).name} · ${b.people}명`], ['날짜', `${Demo.dateText(b.date)} ${b.time}`], ['총액', Demo.won(b.total)], ['결제한 금액', Demo.won(paid)]]);
  $('[data-form="pay"]').hidden = !can.length;
  if (can.length) {
    slot('kinds').replaceChildren(...can.map((k, i) => choice('radio', 'kind', k.kind, !i, el('b', {}, k.kind), el('small', {}, Demo.won(k.amount)))));
    if (!slot('methods').children.length) slot('methods').replaceChildren(...Demo.METHODS.map((m, i) => choice('radio', 'method', m, !i, m)));
    label();
  }
  slot('messages').replaceChildren(...Demo.messages(b.id).map(messageItem));
  $('.cancel').hidden = b.status === '취소' || b.status === '수업 완료';
  slot('refund').textContent = paid ? `지금 취소하면 ${Demo.won(Demo.refundOf(b))}을 돌려받습니다. 수업 이틀 전까지는 전액, 그 뒤에는 예약금을 뺀 금액입니다.` : '아직 결제하지 않은 예약입니다.';
}

$('[data-form="pay"]').addEventListener('change', label);
$('[data-form="pay"]').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements;
  if (attempt(() => Demo.pay(id, f.kind.value, f.method.value))) { const h = slot('headline'); h.tabIndex = -1; h.focus(); }
});
$('[data-act="cancel"]').addEventListener('click', () => { if (confirm('이 예약을 취소할까요?')) attempt(() => Demo.cancel(id)); });
$('[data-form="lookup"]').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements, n = s => s.replace(/\D/g, ''), b = Demo.get(n(f.id.value));
  if (b && n(b.phone) === n(f.phone.value)) location.href = `booking.html?id=${b.id}`;
  else slot('lookup-error').textContent = '예약번호와 전화번호가 맞는 예약이 없습니다.';
});
Demo.subscribe(show);
show();
