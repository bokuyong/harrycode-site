/* 예약 예시 "오후의 흙"(가상 공방)의 업무 규칙과 저장소.
   화면과 분리돼 있어 node tests/demo.test.js 로 시험한다. 데이터는 방문자 브라우저(localStorage)에만 저장된다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make;
  else root.Demo = make({ getItem: k => root.localStorage.getItem(k), setItem: (k, v) => root.localStorage.setItem(k, v) }, () => new Date());
})(typeof self !== 'undefined' ? self : this, function (storage, now) {
  const KEY = 'harrycode-demo-v1', SEATS = 8, DEPOSIT = 10000, DAYS_AHEAD = 60;
  const TIMES = ['11:00', '14:00', '17:00'];
  const CLASSES = [
    { id: 'hand', name: '손으로 빚는 컵', min: 90, price: 38000, desc: '컵 한 점을 만듭니다. 물레를 쓰지 않아 처음이어도 됩니다.' },
    { id: 'wheel', name: '물레 첫 수업', min: 120, price: 55000, desc: '그릇 두 점을 물레로 만들고, 마음에 드는 한 점을 굽습니다.' },
    { id: 'plate', name: '그림 접시', min: 100, price: 45000, desc: '한 번 구운 접시에 그림을 그립니다. 아이도 할 수 있습니다.' }
  ];
  const OPTIONS = [
    { id: 'extra', name: '한 점 더 굽기', price: 12000, per: '예약' },
    { id: 'wrap', name: '선물 포장', price: 5000, per: '예약' },
    { id: 'ship', name: '완성품 택배', price: 4000, per: '예약' }
  ];
  const METHODS = ['카드', '카카오페이', '네이버페이', '토스페이', '계좌이체'];
  const STATUSES = ['결제 대기', '확정', '수업 완료', '취소'];
  const WD = ['일', '월', '화', '수', '목', '금', '토'];

  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(now());
  const won = n => n.toLocaleString('ko-KR') + '원';
  const dateText = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
  const cls = id => CLASSES.find(c => c.id === id);
  const digits = s => String(s || '').replace(/\D/g, '');
  const fail = m => { throw new Error(m); };

  let mem = null; const subs = new Set();

  function quote({ cls: id, people, opts = [] }) {
    const c = cls(id); if (!c) fail('수업을 골라 주세요.');
    const n = Number(people); if (!Number.isInteger(n) || n < 1 || n > SEATS) fail(`인원은 1명부터 ${SEATS}명까지 고를 수 있습니다.`);
    const lines = [{ name: `${c.name} × ${n}명`, amount: c.price * n }];
    OPTIONS.filter(o => opts.includes(o.id)).forEach(o => lines.push({ name: o.name, amount: o.price }));
    return { lines, total: lines.reduce((a, l) => a + l.amount, 0), deposit: DEPOSIT * n };
  }

  function seed() {
    const s = { seq: 1000, bookings: [], closed: {}, messages: [] };
    const openDay = (from) => { let d = add(today(), from); while (parse(d).getDay() === 1) d = add(d, 1); return d; };
    const rows = [
      [-6, '14:00', 'wheel', 2, ['wrap'], '김서윤', '010-0000-0101', '수업 완료', '전액', '카드'],
      [-3, '11:00', 'plate', 3, [], '박도현', '010-0000-0102', '수업 완료', '전액', '네이버페이'],
      [0, '14:00', 'hand', 2, [], '이하준', '010-0000-0103', '확정', '예약금', '카카오페이'],
      [0, '17:00', 'wheel', 4, ['extra'], '최지우', '010-0000-0104', '확정', '전액', '카드'],
      [1, '11:00', 'plate', 4, ['ship'], '정민서', '010-0000-0105', '확정', '예약금', '토스페이'],
      [2, '14:00', 'wheel', 8, [], '한마음 동호회', '010-0000-0106', '확정', '전액', '계좌이체'],
      [3, '11:00', 'hand', 2, ['wrap'], '김서윤', '010-0000-0101', '확정', '예약금', '카드'],
      [4, '17:00', 'hand', 1, [], '오유진', '010-0000-0107', '결제 대기', '', ''],
      [6, '14:00', 'plate', 6, [], '박도현', '010-0000-0102', '확정', '전액', '카드']
    ];
    if (parse(today()).getDay() === 1) s.closed[today()] = false;   // 월요일에 열어도 오늘 수업이 보이게
    const first = today().slice(0, 8) + '01';                        // 월초에도 이번 달 결제가 보이게
    rows.forEach(([n, time, id, people, opts, name, phone, status, kind, method], i) => {
      const date = n > 0 ? openDay(n) : add(today(), n), q = quote({ cls: id, people, opts });
      const b = { id: ++s.seq, date, time, cls: id, people, opts, name, phone, memo: '', note: '', status, total: q.total, deposit: q.deposit, payments: [], created: add(today(), Math.min(n, 0) - 4) };
      if (n >= 0 && b.created < first) b.created = today();
      if (name === '김서윤') b.note = '선물 포장 자주 하심';
      if (kind) b.payments.push({ at: b.created, kind, method, amount: kind === '전액' ? q.total : q.deposit });
      s.bookings.push(b);
    });
    return s;
  }
  function stored() { try { const v = JSON.parse(storage.getItem(KEY)); return v && Array.isArray(v.bookings) ? v : null; } catch (e) { return null; } }
  function state() {
    if (!mem) { mem = stored(); if (!mem) { mem = seed(); write(); } }
    return mem;
  }
  function write() { try { storage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 저장이 막힌 브라우저에서는 이 화면에서만 유지 */ } }
  function commit() { write(); subs.forEach(f => f()); }
  function reload() { mem = stored() || mem; subs.forEach(f => f()); }     // 다른 창에서 바뀐 내용 다시 읽기
  function fresh() { mem = stored() || mem; return state(); }               // 바꾸기 직전에 최신 상태로
  function reset() { mem = seed(); commit(); }

  const live = b => b.status !== '취소';
  const left = (date, time) => SEATS - state().bookings.filter(b => live(b) && b.date === date && b.time === time).reduce((a, b) => a + b.people, 0);
  const isClosed = date => { const c = state().closed[date]; return c === undefined ? parse(date).getDay() === 1 : c; };
  function slots(date, people = 1) {
    const t = now(), nowText = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
    return TIMES.map(time => {
      const n = left(date, time), past = date < today() || (date === today() && time <= nowText);
      return { time, left: n, ok: !past && !isClosed(date) && n >= people, why: past ? '지난 시간' : isClosed(date) ? '휴무' : n < 1 ? '마감' : n < people ? `${n}자리 남음` : '' };
    });
  }
  function day(date, people = 1) {
    if (date < today()) return { date, state: 'past', label: '지난 날' };
    if (date > add(today(), DAYS_AHEAD)) return { date, state: 'far', label: '예약 전' };
    if (isClosed(date)) return { date, state: 'closed', label: '휴무' };
    const s = slots(date, people), seats = s.filter(x => x.ok).reduce((a, x) => a + x.left, 0);
    if (!seats) return { date, state: 'full', label: '마감' };
    return { date, state: seats <= 8 ? 'few' : 'open', label: seats <= 8 ? '얼마 안 남음' : '가능' };
  }
  function month(y, m, people = 1) {     // m: 0~11. 앞쪽 빈칸은 null
    const out = Array(new Date(y, m, 1).getDay()).fill(null), last = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= last; d++) out.push(day(iso(new Date(y, m, d)), people));
    return out;
  }

  const get = id => state().bookings.find(b => b.id === Number(id));
  const need = id => { fresh(); return get(id) || fail('예약을 찾을 수 없습니다.'); };
  const paid = b => b.payments.reduce((a, p) => a + p.amount, 0);
  function tell(b, title, text) { state().messages.unshift({ at: now().toISOString(), booking: b.id, to: b.phone, title, text }); }

  function book(f) {
    fresh();
    const q = quote(f), name = String(f.name || '').trim(), phone = digits(f.phone), n = Number(f.people);
    if (!f.date || !f.time) fail('날짜와 시간을 골라 주세요.');
    if (!TIMES.includes(f.time) || f.date > add(today(), DAYS_AHEAD)) fail('예약할 수 없는 날짜나 시간입니다.');
    const s = slots(f.date, n).find(x => x.time === f.time);
    if (!s.ok) fail(`고른 시간은 예약할 수 없습니다 (${s.why}). 다른 시간을 골라 주세요.`);
    if (!name) fail('이름을 적어 주세요.');
    if (phone.length < 10 || phone.length > 11) fail('휴대전화 번호를 확인해 주세요.');
    const st = state();
    const b = { id: ++st.seq, date: f.date, time: f.time, cls: f.cls, people: n, opts: OPTIONS.filter(o => (f.opts || []).includes(o.id)).map(o => o.id), name: name.slice(0, 30), phone: phone.replace(/^(\d{3})(\d+)(\d{4})$/, '$1-$2-$3'), memo: String(f.memo || '').trim().slice(0, 200), note: '', status: '결제 대기', total: q.total, deposit: q.deposit, payments: [], created: today() };
    st.bookings.push(b);
    tell(b, '예약 접수', `${b.name}님, ${dateText(b.date)} ${b.time} ${cls(b.cls).name} 예약이 접수됐습니다. 예약금을 결제하면 확정됩니다.`);
    commit(); return b;
  }
  function payable(b) {
    if (!b || b.status === '취소' || paid(b) >= b.total) return [];
    if (!paid(b)) return [{ kind: '예약금', amount: b.deposit }, { kind: '전액', amount: b.total }];
    return [{ kind: '잔금', amount: b.total - paid(b) }];
  }
  function pay(id, kind, method) {
    const b = need(id), p = payable(b).find(x => x.kind === kind);
    if (!p) fail('결제할 금액이 없습니다.');
    if (!METHODS.includes(method)) fail('결제 수단을 골라 주세요.');
    b.payments.push({ at: today(), kind, method, amount: p.amount });
    if (b.status === '결제 대기') b.status = '확정';
    tell(b, '결제 완료', `${won(p.amount)} 결제를 확인했습니다. ${dateText(b.date)} ${b.time}에 뵙겠습니다.`);
    commit(); return b;
  }
  /* 수업 이틀 전까지는 전액, 그 뒤에는 예약금을 뺀 금액을 돌려준다 */
  function refundOf(b) { return b.date >= add(today(), 2) ? paid(b) : Math.max(0, paid(b) - b.deposit); }
  function cancel(id) {
    const b = need(id);
    if (b.status === '취소' || b.status === '수업 완료') fail('취소할 수 없는 예약입니다.');
    const back = refundOf(b);
    if (back) b.payments.push({ at: today(), kind: '환불', method: b.payments[0].method, amount: -back });
    b.status = '취소';
    tell(b, '예약 취소', back ? `예약을 취소했습니다. ${won(back)}을 돌려드립니다.` : '예약을 취소했습니다.');
    commit(); return b;
  }
  function setStatus(id, status) {
    const b = need(id);
    if (status === '취소') return cancel(id);
    if (!STATUSES.includes(status)) fail('없는 상태입니다.');
    if (b.status === '취소') fail('취소한 예약은 되돌릴 수 없습니다. 새로 예약해 주세요.');
    if (status === '결제 대기' && paid(b)) fail('이미 결제한 예약은 결제 대기로 되돌릴 수 없습니다.');
    b.status = status; commit(); return b;
  }
  function setNote(id, note) { const b = need(id); b.note = String(note).slice(0, 300); commit(); return b; }
  function setClosed(date, closed) {
    fresh();
    if (closed && state().bookings.some(b => live(b) && b.date === date)) fail('이 날에는 예약이 있어 휴무로 바꿀 수 없습니다. 예약을 먼저 정리해 주세요.');
    state().closed[date] = !!closed; commit();
  }
  function list({ q = '', status = '', date = '' } = {}) {
    const k = q.trim().toLowerCase(), kd = digits(q);
    return state().bookings.filter(b => (!status || b.status === status) && (!date || b.date === date) &&
      (!k || b.name.toLowerCase().includes(k) || String(b.id).includes(k) || (kd && digits(b.phone).includes(kd))))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.id - b.id);
  }
  function customers() {
    const m = new Map();
    state().bookings.forEach(b => {
      const c = m.get(b.phone) || { name: b.name, phone: b.phone, visits: 0, spent: 0, last: '' };
      if (live(b)) { c.visits++; if (b.date > c.last) c.last = b.date; }
      c.spent += paid(b); m.set(b.phone, c);
    });
    return [...m.values()].sort((a, b) => b.visits - a.visits || b.spent - a.spent);
  }
  function summary() {
    const t = today(), bs = state().bookings, td = bs.filter(b => live(b) && b.date === t), mon = t.slice(0, 7);
    return { todayCount: td.length, todayPeople: td.reduce((a, b) => a + b.people, 0), waiting: bs.filter(b => b.status === '결제 대기').length,
      monthSales: bs.reduce((a, b) => a + b.payments.filter(p => p.at.startsWith(mon)).reduce((x, p) => x + p.amount, 0), 0) };
  }
  function csv() {
    const safe = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const rows = list().map(b => [b.id, b.date, b.time, cls(b.cls).name, b.people, b.name, b.phone, b.status, b.total, paid(b)]);
    return '\uFEFF' + [['예약번호', '날짜', '시간', '수업', '인원', '이름', '전화', '상태', '총액', '결제액'], ...rows].map(r => r.map(safe).join(',')).join('\r\n');
  }
  return { SEEDS: 1009, KEY, SEATS, TIMES, CLASSES, OPTIONS, METHODS, STATUSES, WD, cls, won, dateText, today, add, parse, quote, day, month, slots, isClosed, get, paid, book, payable, pay, refundOf, cancel, setStatus, setNote, setClosed, list, customers, summary, csv, reset, reload,
    messages: id => state().messages.filter(m => !id || m.booking === Number(id)), subscribe: f => { subs.add(f); return () => subs.delete(f); } };
});
