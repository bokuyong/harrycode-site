const pick = { cls: 'hand', people: 2, opts: [], date: '', time: '' };
const view = thisMonth(), form = $('[data-form="book"]');

slot('classes').replaceChildren(...Demo.CLASSES.map(c => el('article', { 'data-class': c.id },
  el('div', { className: 'class-art', 'aria-hidden': 'true' }),
  el('h3', {}, c.name), el('p', {}, c.desc),
  el('p', { className: 'class-meta' }, `${c.min}분 · 1명 ${Demo.won(c.price)}`),
  el('a', { href: '#book', on: { click: () => { pick.cls = c.id; $(`input[name="cls"][value="${c.id}"]`).checked = true; draw(); } } }, '이 수업 예약하기'))));
slot('class-options').replaceChildren(...Demo.CLASSES.map(c =>
  choice('radio', 'cls', c.id, c.id === pick.cls, el('b', {}, c.name), el('small', {}, `${c.min}분 · ${Demo.won(c.price)}`))));
slot('options').replaceChildren(...Demo.OPTIONS.map(o =>
  choice('checkbox', 'opts', o.id, false, el('b', {}, o.name), el('small', {}, `+${Demo.won(o.price)}`))));

function times() {
  if (!pick.date) return slot('times').replaceChildren(el('p', { className: 'hint' }, '날짜를 먼저 골라 주세요.'));
  slot('times').replaceChildren(...Demo.slots(pick.date, pick.people).map(s => {
    const c = choice('radio', 'time', s.time, s.ok && s.time === pick.time, el('b', {}, s.time), el('small', {}, s.ok ? `${s.left}자리` : s.why));
    $('input', c).disabled = !s.ok;
    return c;
  }));
}
function sum() {
  const q = Demo.quote(pick);
  slot('people').textContent = `${pick.people}명`;
  $('[data-people="-1"]').disabled = pick.people <= 1;
  $('[data-people="1"]').disabled = pick.people >= Demo.SEATS;
  slot('picked').textContent = !pick.date ? '날짜를 골라 주세요' : Demo.dateText(pick.date) + (pick.time ? ` ${pick.time}` : ' · 시간을 골라 주세요');
  pairs(slot('quote'), [...q.lines.map(l => [l.name, Demo.won(l.amount)]), ['합계', Demo.won(q.total)], ['예약금', Demo.won(q.deposit)]]);
  slot('quote').children[q.lines.length].className = 'total';
}
const free = d => d && ['open', 'few'].includes(d.state);
const draw = calendar(view, () => {
  if (pick.date && !free(Demo.day(pick.date, pick.people))) pick.date = pick.time = '';
  if (pick.time && !Demo.slots(pick.date, pick.people).find(s => s.time === pick.time).ok) pick.time = '';
  slot('calendar').replaceChildren(...Demo.month(view.y, view.m, pick.people).map(d => !d ? el('span', { 'aria-hidden': 'true' }) :
    el('button', { type: 'button', className: 'day', 'data-state': d.state, 'data-date': d.date, disabled: !free(d), 'aria-pressed': String(d.date === pick.date), 'aria-label': `${Demo.dateText(d.date)} ${d.label}` },
      el('b', {}, String(Demo.parse(d.date).getDate())), el('small', {}, d.label))));
  times(); sum();
});

slot('calendar').addEventListener('click', e => {
  const b = e.target.closest('[data-date]'); if (!b) return;
  pick.date = b.dataset.date; pick.time = ''; draw();
  $(`[data-date="${pick.date}"]`).focus();
});
$$('[data-people]').forEach(b => b.addEventListener('click', () => { pick.people += Number(b.dataset.people); draw(); }));
form.addEventListener('change', e => {
  if (e.target.name === 'cls') pick.cls = e.target.value;
  if (e.target.name === 'time') pick.time = e.target.value;
  if (e.target.name === 'opts') pick.opts = $$('input[name="opts"]:checked').map(x => x.value);
  sum();
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const f = form.elements;
  const b = attempt(() => Demo.book({ ...pick, name: f.name.value, phone: f.phone.value, memo: f.memo.value }));
  if (b) location.href = `booking.html?id=${b.id}`;
});
Demo.subscribe(draw);
// 월말이라 이번 달에 고를 날이 며칠 없으면 다음 달부터 보여 준다
if (Demo.month(view.y, view.m).filter(free).length < 5) Object.assign(view, thisMonth(Demo.add(Demo.today(), 7)));
draw();
