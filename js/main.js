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

  /* 문의: 서버가 없어 메일 앱에 내용을 채워 연다 */
  var last = '';
  function send(data) {
    var ko = { name: '이름', company: '회사명', contact: '연락처', type: '문의 종류', message: '내용' };
    var lines = Object.keys(data).map(function (k) { return (ko[k] || k) + ': ' + data[k]; });
    last = lines.join('\n');
    w.location.href = 'mailto:harry@harry-code.com?subject=' + encodeURIComponent('[해리코드 홈페이지 문의] ' + (data.company || data.contact || '')) +
      '&body=' + encodeURIComponent(lines.join('\n'));
  }
  var form = d.querySelector('form.form:not(.checkout)');
  if (form) form.noValidate = true;
  if (form) form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var data = {};
    form.querySelectorAll('input,select,textarea').forEach(function (f) { if (f.name) data[f.name] = f.value.trim(); });
    var empty = ['name', 'contact', 'message'].filter(function (k) { return !data[k]; })[0];
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
    form.classList.toggle('invalid', !!empty);
    if (empty) { form.elements[empty].setAttribute('aria-invalid', 'true'); form.elements[empty].focus(); return; }
    send(data); form.classList.add('sent');
  });
  var copy = form && form.querySelector('.copy');
  if (copy) copy.addEventListener('click', function () {
    var done = function (t) { copy.textContent = t; };
    if (!navigator.clipboard) { done('복사하지 못했습니다'); return; }
    navigator.clipboard.writeText(last).then(function () { done('복사했습니다'); }, function () { done('복사하지 못했습니다'); });
  });
})();
