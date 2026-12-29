/* 움직임 (GSAP). 불러오지 못하거나 "동작 줄이기"를 켠 방문자에게는 움직임 없는 화면이 그대로 보인다.
   밤 11시 이야기: 스크롤이 곧 재생 위치. 글은 .beat, 휴대폰과 관리자 그림은 index.html 의 template.film-art 를 쓴다. */
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return gsap.utils.toArray(s, r); };
  var make = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var mm = gsap.matchMedia();

  function screens() {     // 다음 토요일 예약을 예로 든다
    var art = $('.film-art').content.cloneNode(true), d = new Date(), i;
    d.setDate(d.getDate() + 3); while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    var y = d.getFullYear(), m = d.getMonth(), grid = $('.grid', art), day = (m + 1) + '월 ' + d.getDate() + '일 토요일';
    for (i = 0; i < new Date(y, m, 1).getDay(); i++) grid.append(make('i'));
    for (i = 1; i <= new Date(y, m + 1, 0).getDate(); i++) grid.append(make('i', (new Date(y, m, i).getDay() === 1 ? 'off' : '') + (i === d.getDate() ? ' hit' : ''), String(i)));
    $('.mon', art).textContent = (m + 1) + '월';
    art.querySelectorAll('.when').forEach(function (e) { e.textContent = day; });
    return art;
  }

  mm.add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 861px)', mouse: '(hover: hover) and (pointer: fine)' }, function (ctx) {
    var c = ctx.conditions; if (!c.ok) return;
    var undo = [];

    /* ---------- 밤 11시 이야기 ---------- */
    var film = $('.story');
    if (film) {
      var beats = $$('.beat', film), clock = $('.clock-face', film), when = $('.clock-when', film), stage = $('.film-stage', film), now = '', at = -1;
      film.classList.add('is-live'); stage.replaceChildren(screens());
      var show = function (i) {
        if (i === at) return; at = i; film.dataset.beat = String(i);
        var t = beats[i].dataset.time; when.textContent = beats[i].dataset.when;
        beats.forEach(function (b, k) { gsap.to(b, { autoAlpha: k === i ? 1 : 0, y: k === i ? 0 : k < i ? -36 : 36, duration: .45, ease: 'power2.out', overwrite: true }); });
        if (t === now) return;
        clock.replaceChildren.apply(clock, t.split('').map(function (ch, k) { return make('span', now && now[k + now.length - t.length] !== ch ? 'roll' : '', ch); }));
        now = t;
      };
      gsap.set(beats, { autoAlpha: 0, y: 36 }); show(0);

      var scr = $$('.scr', stage), tap = $('.tap', stage), ph = $('.phone', stage);
      var center = function (sel, size, side) {          // 손가락이 갈 자리 (휴대폰 안 위치)
        return function () { var e = $(sel, ph), a = e[size] / 2; while (e && e !== ph) { a += e[side]; e = e.offsetParent; } return a; };
      };
      gsap.set(scr.slice(1), { xPercent: 100 }); gsap.set($('.lap', stage), { xPercent: 130, autoAlpha: 0 }); gsap.set(tap, { autoAlpha: 0 });
      var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: $('.film', film), start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true,
        onUpdate: function (s) { show(Math.min(4, Math.floor(s.progress * 5))); } } });
      var press = function (sel, t, fill) {
        tl.to(tap, { autoAlpha: 1, x: center(sel, 'offsetWidth', 'offsetLeft'), y: center(sel, 'offsetHeight', 'offsetTop'), duration: .16 }, t)
          .to(tap, { scale: .55, duration: .04 }, t + .17).to(tap, { scale: 1, duration: .05 }, t + .21);
        if (fill) tl.to($(sel, ph), { backgroundColor: '#254e43', color: '#fff', duration: .03 }, t + .19);
      };
      var turn = function (i, t) { tl.to(scr[i - 1], { xPercent: -30, duration: .2 }, t).to(scr[i], { xPercent: 0, duration: .2 }, t); };
      tl.fromTo('.typed', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .3, ease: 'steps(9)' }, .08)
        .from('.found', { y: 40, autoAlpha: 0, duration: .15 }, .4).from('.ghost', { y: 40, autoAlpha: 0, duration: .15, stagger: .04 }, .44);
      press('.found', .68); turn(1, .92);
      tl.from('.s-book .grid i', { scale: .4, autoAlpha: 0, duration: .12, stagger: .004 }, 1.0);
      press('.grid .hit', 1.24, true); press('.hit2', 1.48, true); press('.s-book .cta', 1.7); turn(2, 1.92);
      press('.hit3', 2.2, true); press('.s-pay .cta', 2.45);
      tl.to('.paid', { clipPath: 'circle(130% at 50% 86%)', duration: .2 }, 2.66).to(tap, { autoAlpha: 0, duration: .05 }, 2.68)
        .fromTo('.paid path', { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: .12 }, 2.78);
      turn(3, 2.95);
      tl.from('.talk', { yPercent: -160, autoAlpha: 0, duration: .22, ease: 'back.out(1.4)' }, 3.25)
        .to(ph, c.wide ? { xPercent: -46, scale: .84, rotation: -5, duration: .4 } : { yPercent: 60, autoAlpha: 0, duration: .3 }, 3.86)
        .to('.lap', { xPercent: 0, autoAlpha: 1, duration: .4 }, 3.9)
        .from('.lap-row', { y: 30, autoAlpha: 0, duration: .15, stagger: .06 }, 4.2).from('.lap-card', { y: 40, autoAlpha: 0, duration: .16 }, 4.5).to({}, { duration: .3 }, 4.7);
      // 달이 지고 해가 뜬다
      tl.fromTo('.sky i', { x: 0, y: 0 }, { x: '5vw', y: '30vh', duration: 3.7, ease: 'none' }, 0).to('.sky i', { y: '120vh', duration: .3 }, 3.7)
        .set('.sky i', { backgroundColor: '#d1342b', x: c.wide ? '-66vw' : '-8vw', y: '125vh', scale: c.wide ? 3 : 2.2 }, 4.02).to('.sky i', { y: c.wide ? '84vh' : '86vh', duration: .6, ease: 'power2.out' }, 4.04);
      undo.push(function () { film.classList.remove('is-live'); stage.replaceChildren(); });
    }

    /* ---------- 스크롤에 따라 들어오는 화면들 ---------- */
    if (c.wide) {
      if ($('.live')) {
        gsap.from('.live-admin iframe', { xPercent: 12, scale: .94, transformOrigin: '100% 50%', ease: 'none', scrollTrigger: { trigger: '.live', start: 'top 95%', end: 'top 25%', scrub: .6 } });
        gsap.from('.live-shop iframe', { y: 170, ease: 'none', scrollTrigger: { trigger: '.live', start: 'top 95%', end: 'top 25%', scrub: .6 } });
      }
      $$('.show-phone .pic img, .svc-img-phone img').forEach(function (i) { gsap.fromTo(i, { y: 90 }, { y: -40, ease: 'none', scrollTrigger: { trigger: i.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }); });
      $$('.show-web .pic img').forEach(function (i) { gsap.from(i, { y: 110, ease: 'none', scrollTrigger: { trigger: i.parentNode, start: 'top bottom', end: 'center center', scrub: .6 } }); });
      if ($('.hero .desk')) gsap.to('.hero .desk', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    // 실적 문장: 읽는 속도로 진해진다
    if ($('.tally')) gsap.from('.tally .w', { opacity: .16, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.tally', start: 'top 88%', end: 'top 42%', scrub: .4 } });
    if ($('.call')) gsap.from('.call span', { yPercent: 110, stagger: .035, duration: .9, ease: 'power4.out', scrollTrigger: { trigger: '.call', start: 'top 86%' } });

    /* ---------- 마우스 ---------- */
    if (c.mouse) {
      var cur = make('div', 'cur'), label = make('span'), index = $('.svc-index'), reel = $('.peek-art'), peek, px, py, first = true;
      cur.setAttribute('aria-hidden', 'true'); cur.append(label); document.body.append(cur);
      var cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
      if (index && reel) {
        peek = make('div', 'peek'); peek.setAttribute('aria-hidden', 'true'); peek.append(reel.content.cloneNode(true)); document.body.append(peek);
        px = gsap.quickTo(peek, 'x', { duration: .6, ease: 'power3' }); py = gsap.quickTo(peek, 'y', { duration: .6, ease: 'power3' });
      }
      var desk = $('.desk'), rx = desk && gsap.quickTo(desk, 'rotationX', { duration: .7, ease: 'power2' }), ry = desk && gsap.quickTo(desk, 'rotationY', { duration: .7, ease: 'power2' });
      if (desk) gsap.set(desk, { transformPerspective: 1500 });
      var last = null;
      var move = function (e) {
        last = e;
        if (first) { gsap.set(cur, { x: e.clientX, y: e.clientY }); if (peek) gsap.set(peek, { x: e.clientX, y: e.clientY }); first = false; cur.classList.add('on'); }
        cx(e.clientX); cy(e.clientY);
        var over = e.target.closest ? e.target : document.body, t = over.closest('[data-cur]'), row = peek && over.closest('.svc-index li');
        cur.classList.toggle('big', !!t); if (t) label.textContent = t.dataset.cur;
        if (peek) {
          peek.classList.toggle('on', !!row); px(e.clientX); py(e.clientY);
          if (row) gsap.to('.peek-reel', { yPercent: -25 * [].indexOf.call(index.children, row), duration: .55, ease: 'power3.out', overwrite: true });
        }
        if (desk && scrollY < innerHeight) { ry((e.clientX / innerWidth - .5) * 11); rx((.5 - e.clientY / innerHeight) * 7); }
      };
      // 마우스는 가만히 두고 스크롤만 해도 지금 밑에 있는 것에 맞춘다
      var scrolled = function () { if (last && !first) move({ clientX: last.clientX, clientY: last.clientY, target: document.elementFromPoint(last.clientX, last.clientY) || document.body }); };
      var leave = function () { cur.classList.remove('on'); first = true; if (peek) peek.classList.remove('on'); };
      addEventListener('pointermove', move, { passive: true }); addEventListener('scroll', scrolled, { passive: true }); document.documentElement.addEventListener('mouseleave', leave);
      undo.push(function () { removeEventListener('pointermove', move); removeEventListener('scroll', scrolled); document.documentElement.removeEventListener('mouseleave', leave); cur.remove(); if (peek) peek.remove(); });
    }
    return function () { undo.forEach(function (f) { f(); }); };
  });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
