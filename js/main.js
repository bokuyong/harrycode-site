/* 해리코드 홈페이지 공통: 메뉴, 문의 폼 */
(function () {
  'use strict';
  var d = document, w = window, b = d.body;

  /* 모바일 메뉴 */
  var menuBtn = d.querySelector('.menu-btn');
  function menu(open) {
    b.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = !b.classList.contains('menu-open'); menu(open);
      if (open) d.querySelector('.nav a').focus();
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && b.classList.contains('menu-open')) { menu(false); menuBtn.focus(); } });
    d.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  }

  /* 문의: data-send 가 있으면 바로 접수하고, 없으면 메일 앱에 내용을 채워 연다 */
  var form = d.querySelector('form.form:not(.checkout)');
  if (!form) return;
  var last = '', busy = false, btn = form.querySelector('[type=submit]'), err = form.querySelector('.form-err'), need = { name: '이름을', contact: '연락처를', message: '문의 내용을' };
  form.noValidate = true;
  function mark(el, text) {
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
    form.classList.toggle('invalid', !!el);
    if (el) { err.textContent = text; el.setAttribute('aria-invalid', 'true'); el.focus(); }
    return !el;
  }
  function deliver(data, title) {
    var body = { subject: title, '이름': data.name, '회사명': data.company, '연락처': data.contact, '문의 종류': data.type, '문의 내용': data.message, '개인정보 동의': '동의', _gotcha: data._gotcha };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact)) body.email = data.contact;   // 메일에서 바로 답장할 수 있게
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
    busy = true; btn.setAttribute('aria-disabled', 'true'); btn.textContent = '보내는 중입니다'; form.classList.remove('failed');
    fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: stop.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.classList.add('ok'); form.querySelector('.form-ok').focus(); form.reset(); })
      .catch(function () { form.classList.add('failed'); })
      .then(function () { clearTimeout(timer); busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = '문의 보내기'; });
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (busy) return;
    var data = {}, el = form.elements;
    [].forEach.call(el, function (f) { if (f.name && f.type !== 'checkbox') data[f.name] = f.value.trim(); });
    var empty = Object.keys(need).filter(function (k) { return !data[k]; })[0];
    if (!mark(empty && el[empty], need[empty] + ' 입력해 주세요.')) return;
    if (el.agree && !mark(el.agree.checked ? null : el.agree, '개인정보 수집·이용과 국외 이전에 동의해 주세요.')) return;
    last = '이름: ' + data.name + '\n회사명: ' + data.company + '\n연락처: ' + data.contact + '\n문의 종류: ' + data.type + '\n내용: ' + data.message;
    var title = '[해리코드 홈페이지 문의] ' + (data.company || data.name);
    if (form.hasAttribute('data-send')) { deliver(data, title); return; }
    w.location.href = 'mailto:harry@harry-code.com?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(last);
    form.classList.add('sent');
  });
  var copy = form.querySelector('.copy');
  if (copy) copy.addEventListener('click', function () {
    var done = function (t) { copy.textContent = t; };
    if (!navigator.clipboard) { done('복사하지 못했습니다'); return; }
    navigator.clipboard.writeText(last).then(function () { done('복사했습니다'); }, function () { done('복사하지 못했습니다'); });
  });
})();
