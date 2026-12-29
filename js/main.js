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
  function send(data) {
    var ko = { name: '이름', company: '상호', contact: '연락처', type: '문의 종류', message: '내용' };
    var lines = Object.keys(data).map(function (k) { return (ko[k] || k) + ': ' + data[k]; });
    w.location.href = 'mailto:harry@harry-code.com?subject=' + encodeURIComponent('[해리코드 홈페이지 문의] ' + (data.company || data.contact || '')) +
      '&body=' + encodeURIComponent(lines.join('\n'));
  }
  var form = d.querySelector('form.form:not(.checkout)');   // 비공개 주문 폼은 order.js 가 처리
  if (form) form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var data = {};
    form.querySelectorAll('input,select,textarea').forEach(function (f) { if (f.name) data[f.name] = f.value.trim(); });
    var empty = ['name', 'contact', 'message'].filter(function (k) { return !data[k]; })[0];
    form.classList.toggle('invalid', !!empty);
    if (empty) { form.elements[empty].focus(); return; }
    send(data); form.classList.add('sent');
  });
})();
