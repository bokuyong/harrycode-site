/* 첫 화면의 일력. 아래 #sample 의 두 화면과 같은 저장소(demo/core.js)를 써서, 여기서 예약하면 관리자 화면에 실제로 들어간다. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- 일력 ---------- */
  var box = document.querySelector('.desk'), minis = document.querySelector('.mini');
  if (box && minis && window.Demo) {
    var pad = box.querySelector('.pad'), cal = minis.querySelector('.mini-days'), say = box.querySelector('.say');
    var pick = { cls: 'hand', people: 2, opts: [], date: '', time: '' }, done = null, sheet = null;
    var WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    var free = function (d) { return d.state === 'open' || d.state === 'few'; };
    var tone = function (date) { var w = Demo.parse(date).getDay(); return w === 0 ? 'sun' : w === 6 ? 'sat' : ''; };

    var choose = function (date) {
      pick.date = date;
      var s = Demo.slots(date, pick.people).filter(function (x) { return x.ok; });
      if (!s.some(function (x) { return x.time === pick.time; })) pick.time = s.length ? s[0].time : '';
    };
    var days = function () {      // 이번 주 일요일부터 3주
      var t = Demo.today(), from = Demo.add(t, -Demo.parse(t).getDay()), out = [];
      for (var i = 0; i < 21; i++) out.push(Demo.day(Demo.add(from, i), pick.people));
      return out;
    };
    var ensure = function () {
      if (pick.date && free(Demo.day(pick.date, pick.people))) { choose(pick.date); return; }
      var first = days().filter(function (d) { return free(d) && d.date > Demo.today(); })[0]; if (first) choose(first.date);
    };
    var drawMini = function () {
      cal.replaceChildren.apply(cal, days().map(function (d) {
        var b = el('button', tone(d.date), String(Demo.parse(d.date).getDate()));
        b.type = 'button'; b.dataset.date = d.date; b.dataset.state = d.state; b.disabled = !free(d);
        b.setAttribute('aria-pressed', String(d.date === pick.date)); b.setAttribute('aria-label', Demo.dateText(d.date) + ' ' + d.label);
        return b;
      }));
    };
    var row = function (k, v) { var d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; };

    var book = function () {
      try {
        var b = Demo.book(Object.assign({}, pick, { name: '홈페이지 방문자', phone: '01000009999', memo: '첫 화면에서 넣은 시험 예약' }));
        done = Demo.pay(b.id, '예약금', '카드'); drawMini(); hang(false);
        say.textContent = '예약번호 ' + done.id + ', ' + Demo.dateText(done.date) + ' ' + done.time + ' 예약이 관리자 화면에 들어갔습니다.';
        sheet.querySelector('.btn').focus({ preventScroll: true });
      } catch (e) { sheet.querySelector('.sheet-err').textContent = e.message; }
    };
    var make = function () {
      var d = Demo.parse(pick.date), s = el('article', 'sheet ' + tone(pick.date)), top = el('p', 'sheet-top'), low = el('div', 'sheet-low');
      top.append(el('span', '', d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'), el('span', '', WEEK[d.getDay()]));
      var num = el('p', 'sheet-num', String(d.getDate())); num.dataset.cur = '한 장 뜯기'; num.addEventListener('click', next);
      s.append(top, num, low);
      if (done) {
        var stamp = el('p', 'stamp', '예약'), dl = el('dl', 'sheet-log'), see = el('a', 'btn btn-p', '관리자 화면에서 확인');
        dl.append(row('예약 접수', '번호 ' + done.id + ', ' + done.time), row('시험 결제', '예약금 ' + Demo.won(done.deposit)), row('안내 문자', '확정 문구 작성'), row('관리자 화면', '새 예약으로 표시'));
        see.href = '#sample-admin'; s.append(stamp); low.append(dl, see);
        return s;
      }
      var times = el('div', 'sheet-times'), q = Demo.quote(pick), info = el('p', 'sheet-info'), btn = el('button', 'btn btn-p', '시험 예약하기'), err = el('p', 'sheet-err');
      times.setAttribute('role', 'group'); times.setAttribute('aria-label', '시간');
      Demo.slots(pick.date, pick.people).forEach(function (x) {
        var b = el('button', '', x.time); b.type = 'button'; b.disabled = !x.ok; b.setAttribute('aria-pressed', String(x.time === pick.time));
        if (!x.ok) b.setAttribute('aria-label', x.time + ' ' + x.why);
        b.addEventListener('click', function () {
          pick.time = x.time;
          times.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        });
        times.append(b);
      });
      info.append(el('span', '', q.lines[0].name), el('b', '', Demo.won(q.total)));
      btn.type = 'button'; btn.addEventListener('click', book); err.setAttribute('role', 'alert');
      low.append(times, info, btn, err, el('p', 'sheet-note', '가상 공방 예시라 돈이 나가지 않습니다.'));
      return s;
    };
    // 새 장을 밑에 깔고, tear 면 위의 장을 뜯어낸다
    var hang = function (tear) {
      var old = sheet; sheet = make(); if (done) sheet.classList.add('is-booked');
      pad.querySelectorAll('.torn').forEach(function (x) { x.remove(); });
      pad.prepend(sheet);
      if (!old) return;
      if (!tear || reduce) { old.remove(); return; }
      old.classList.add('torn'); old.inert = true; old.addEventListener('animationend', function () { old.remove(); });
    };
    var go = function (date) {
      done = null; choose(date); drawMini(); hang(true); say.textContent = Demo.dateText(pick.date) + '을 골랐습니다.';
    };
    var next = function () {      // 숫자를 누르면 다음 예약 가능한 날로 한 장
      var d = days().filter(function (x) { return free(x) && x.date > pick.date; })[0] || days().filter(free)[0]; if (d) go(d.date);
    };
    cal.addEventListener('click', function (e) {
      var b = e.target.closest('[data-date]'); if (!b || (b.dataset.date === pick.date && !done)) return;
      go(b.dataset.date); var n = cal.querySelector('[data-date="' + pick.date + '"]'); if (n) n.focus({ preventScroll: true });
    });
    // 열리는 장면: 며칠 치가 차례로 뜯겨 나간다
    var open = function () {
      if (reduce) return;
      for (var i = 1; i <= 5; i++) {
        var date = Demo.add(pick.date, -i), d = Demo.parse(date), s = el('div', 'sheet torn blank ' + tone(date)), top = el('p', 'sheet-top');
        top.append(el('span', '', d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'), el('span', '', WEEK[d.getDay()]));
        s.append(top, el('p', 'sheet-num', String(d.getDate()))); s.setAttribute('aria-hidden', 'true');
        s.style.zIndex = 2 + i; s.style.animationDelay = (.45 + (5 - i) * .17) + 's';
        s.addEventListener('animationend', function () { this.remove(); }); pad.append(s);
      }
    };
    addEventListener('storage', function (e) {      // 아래 화면에서 예약하거나 되돌렸을 때
      if (e.key !== Demo.KEY && e.key !== null) return;
      Demo.reload(); var before = pick.date;
      if (done && !Demo.get(done.id)) done = null;
      if (!done) ensure(); drawMini(); hang(pick.date !== before);
    });
    ensure(); drawMini(); hang(false); open(); box.hidden = minis.hidden = false;
  }
})();
