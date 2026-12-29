/* 움직임 (GSAP). 불러오지 못하거나 "동작 줄이기"를 켠 방문자에게는 멈춘 화면이 그대로 보인다. */
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return gsap.utils.toArray(s, r); };
  var mm = gsap.matchMedia();

  mm.add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 861px)', mouse: '(hover: hover) and (pointer: fine)' }, function (ctx) {
    var c = ctx.conditions; if (!c.ok) return;
    var undo = [], root = document.documentElement; root.classList.add('is-moving');
    undo.push(function () { root.classList.remove('is-moving'); });

    /* 첫 화면: 실제 작업이 천천히 흐른다. 스크롤하면 빨라지고, 버튼으로 멈출 수 있다 */
    var row = $('.reel-row'), stop = $('.reel-stop');
    if (row) {
      var drift, on = true, copy = [].map.call(row.children, function (e) { return e.cloneNode(true); });
      row.append.apply(row, copy);
      drift = gsap.fromTo(row, { xPercent: 0 }, { xPercent: -50, duration: 70, ease: 'none', repeat: -1 });
      var speed = gsap.quickTo(drift, 'timeScale', { duration: .6 });
      ScrollTrigger.create({ trigger: '.reel', start: 'top bottom', end: 'bottom top', onToggle: function (s) { if (on) drift.paused(!s.isActive); },
        onUpdate: function (s) { if (!on) return; speed(1 + Math.min(1.5, Math.abs(s.getVelocity()) / 1200)); clearTimeout(row.t); row.t = setTimeout(function () { speed(1); }, 160); } });
      var toggle = function () { on = !on; drift.paused(!on); stop.setAttribute('aria-pressed', String(!on)); stop.textContent = on ? '움직임 멈추기' : '다시 움직이기'; };
      stop.hidden = false; stop.addEventListener('click', toggle);
      undo.push(function () { clearTimeout(row.t); copy.forEach(function (e) { e.remove(); }); stop.hidden = true; stop.removeEventListener('click', toggle); });
    }

    /* 앱: 스크롤하면 다음 화면으로 넘어간다 */
    $$('.app-stage').forEach(function (st) {
      var d = $$('.dev', st); if (d.length < 2) return;
      gsap.set(d, { xPercent: -50, x: 0 }); gsap.set(d.slice(1), { yPercent: 125 });
      var tl = gsap.timeline({ scrollTrigger: { trigger: st, start: 'top 75%', end: 'top 12%', scrub: .5 } });
      d.slice(1).forEach(function (e, i) { tl.to(d[i], { scale: .9, yPercent: -7, duration: 1, ease: 'none' }).to(e, { yPercent: 0, duration: 1, ease: 'power2.out' }, '<'); });
    });

    /* 웹: 창 안의 긴 화면이 실제 방문하듯 내려간다 */
    $$('.win-view img').forEach(function (img) {
      gsap.fromTo(img, { y: 0 }, { y: function () { var h = img.parentNode.offsetHeight; return -Math.min(Math.max(0, img.offsetHeight - h), h * .9); }, ease: 'none',
        scrollTrigger: { trigger: img.parentNode, start: 'top 25%', end: 'bottom 5%', scrub: .5, invalidateOnRefresh: true } });
      if (!img.complete) img.addEventListener('load', function () { ScrollTrigger.refresh(); }, { once: true });
    });

    /* 숫자는 0부터 센다 */
    $$('.nums b[data-n]').forEach(function (b) {
      var end = Number(b.dataset.n), text = b.textContent, o = { v: 0 }, won = text.indexOf('억') > 0;
      var fmt = function (v) { v = Math.round(v); return won && v >= 10000 ? Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('ko-KR') : v.toLocaleString('ko-KR'); };
      gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 88%', once: true }, onUpdate: function () { b.textContent = fmt(o.v); }, onComplete: function () { b.textContent = text; } });
      undo.push(function () { b.textContent = text; });
    });

    /* 제품 이름에 마우스를 올리면 그 제품 사진이 따라온다 */
    var list = $('.funds');
    if (c.mouse && list) {
      var peek = document.createElement('div'), pics = {}, last = null; peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
      [].forEach.call(list.children, function (li) { var i = new Image(); i.src = 'img/pf/' + li.dataset.pic + '.jpg'; i.alt = ''; pics[li.dataset.pic] = i; peek.append(i); });
      document.body.append(peek);
      var px = gsap.quickTo(peek, 'x', { duration: .5, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: .5, ease: 'power3' });
      var see = function (x, y, el) {
        var li = el && el.closest ? el.closest('.funds li') : null;
        if (li && !peek.classList.contains('on')) gsap.set(peek, { x: x, y: y });
        peek.classList.toggle('on', !!li); px(x); py(y);
        if (li) Object.keys(pics).forEach(function (k) { pics[k].classList.toggle('on', k === li.dataset.pic); });
      };
      var move = function (e) { last = e; see(e.clientX, e.clientY, e.target); }, scrolled = function () { if (last) see(last.clientX, last.clientY, document.elementFromPoint(last.clientX, last.clientY)); };
      addEventListener('pointermove', move, { passive: true }); addEventListener('scroll', scrolled, { passive: true });
      undo.push(function () { removeEventListener('pointermove', move); removeEventListener('scroll', scrolled); peek.remove(); });
    }
    return function () { undo.forEach(function (f) { f(); }); };
  });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
