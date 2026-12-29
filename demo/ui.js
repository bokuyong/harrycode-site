/* 세 화면이 같이 쓰는 도구. 글자는 모두 textContent 로 넣는다. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const slot = n => $(`[data-slot="${n}"]`);
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f);
    else if (k in e) e[k] = v;
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.filter(x => x != null));
  return e;
}
const pairs = (box, rows) => box.replaceChildren(...rows.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v))));
function choice(type, name, value, checked, ...text) {
  return el('label', { className: 'choice' }, el('input', { type, name, value, checked }), el('span', {}, ...text));
}
function attempt(f, box = slot('error')) {
  try { box.textContent = ''; return f(); } catch (e) { box.textContent = e.message; return null; }
}
function thisMonth(s = Demo.today()) { const d = Demo.parse(s); return { y: d.getFullYear(), m: d.getMonth() }; }
function calendar(view, render) {   // 달 넘기기: 이번 달부터 예약 가능한 마지막 달까지
  const n = d => d.getFullYear() * 12 + d.getMonth();
  const first = n(Demo.parse(Demo.today())), last = n(Demo.parse(Demo.add(Demo.today(), 60)));
  slot('week').replaceChildren(...Demo.WD.map(w => el('span', {}, w)));
  const draw = () => {
    const k = view.y * 12 + view.m;
    slot('month').textContent = `${view.y}년 ${view.m + 1}월`;
    $('[data-month="-1"]').disabled = k <= first; $('[data-month="1"]').disabled = k >= last;
    render();
  };
  $$('[data-month]').forEach(b => b.addEventListener('click', () => {
    const d = new Date(view.y, view.m + Number(b.dataset.month), 1);
    view.y = d.getFullYear(); view.m = d.getMonth(); draw();
  }));
  return draw;
}
function messageItem(m) {
  const when = new Date(m.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return el('li', {}, el('strong', {}, m.title), el('p', {}, m.text), el('small', {}, `${m.to} · ${when}`));
}
// 다른 창이나 옆 화면에서 바뀌면 바로 반영
addEventListener('storage', e => { if (e.key === Demo.KEY || e.key === null) Demo.reload(); });
// 홈페이지 안에 띄웠을 때 머리말·소개를 줄이는 용도
if (self !== top) document.documentElement.classList.add('framed');
