// Small movements that answer scrolling and pointing. Nothing here changes what a page says: with this file
// missing, with motion turned off in the system settings, or in an old browser, every page reads the same.
(function () {
  'use strict';
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let lastRoute = null;
  let observers = [];
  let safety = null;
  let stopSteps = null;

  // ---------- once per page ----------

  window.addEventListener('takeoff:rendered', () => {
    observers.forEach((o) => o.disconnect());
    observers = [];
    clearTimeout(safety);
    if (stopSteps) { stopSteps(); stopSteps = null; }
    const route = location.hash || '#/';
    const main = document.querySelector('.main');
    // A short fade when moving to another page; not when the same page is drawn again with new data.
    if (main && route !== lastRoute && lastRoute !== null && !reduce()) main.classList.add('enter');
    lastRoute = route;
    setUpReveal();
    setUpSteps();
    setUpSpy();
    setUpTilt();
    onScroll();
  });

  // Blocks that start below the fold and fit on one screen rise in as they arrive. Anything already on
  // screen stays as first painted, and a block taller than the screen is never hidden. Whatever the
  // observer misses is shown after a few seconds, so nothing can stay invisible.
  function setUpReveal() {
    if (reduce() || !('IntersectionObserver' in window)) return;
    const sel = '.home-block > h2, .hb-body > *, .systems li, .outs tbody tr, .clauses > li, .guide-part';
    const fold = window.innerHeight;
    const items = Array.from(document.querySelectorAll(sel)).filter((el) => {
      if (el.matches('.hb-body > .systems, .hb-body > .register')) return false;
      const r = el.getBoundingClientRect();
      return r.top > fold && r.height < fold;
    });
    // Neighbours in a list come in one after another.
    items.forEach((el) => {
      el.classList.add('rv');
      const list = el.parentElement;
      if (list && (list.matches('.systems') || list.matches('tbody'))) {
        const i = Array.prototype.indexOf.call(list.children, el);
        el.style.transitionDelay = Math.min(i, 8) * 60 + 'ms';
      }
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
    observers.push(io);
    safety = setTimeout(() => items.forEach((el) => el.classList.add('in')), 4000);
  }

  // The five steps play in turn once they are on screen: the line runs to a step, the small sheet travels
  // along it, that step's drawing plays, and the steps still to come wait dimmed. After the fifth the line
  // runs to the end. A button pauses it, and plays it again once it has finished. With motion turned off
  // every step shows at once in its finished state and there is nothing to play.
  function setUpSteps() {
    const list = document.querySelector('.steps');
    if (!list) return;
    const wrap = list.closest('.steps-wrap');
    const items = Array.from(list.children);
    const btn = document.querySelector('.steps-play');
    if (reduce() || !('IntersectionObserver' in window)) { list.classList.add('ended'); place(items.length); return; }
    const STEP = 3200;
    let at = -1;
    let timer = 0;
    let state = 'waiting';   // waiting, playing, paused, ended

    function word(key, fallback) {
      try { return (window.I18N && window.I18N.t(key)) || fallback; } catch (e) { return fallback; }
    }
    function label() {
      if (!btn) return;
      btn.hidden = state === 'waiting';
      btn.textContent = state === 'playing' ? word('h_pause', 'Pause') : state === 'paused' ? word('h_resume', 'Play') : word('h_replay', 'Play again');
    }
    // Where the line ends: at the dot of step n, or past the last step when n is the count of steps.
    function place(n) {
      const box = list.getBoundingClientRect();
      const rtl = getComputedStyle(list).direction === 'rtl';
      let x = box.width;
      let y = box.height;
      if (n < items.length) {
        const li = items[n].getBoundingClientRect();
        x = rtl ? box.right - li.right : li.left - box.left;
        y = li.top - box.top;
      }
      const host = wrap || list;
      host.style.setProperty('--run-x', Math.max(0, x).toFixed(1) + 'px');
      host.style.setProperty('--run-y', Math.max(0, y).toFixed(1) + 'px');
    }
    function show(n) {
      at = n;
      items.forEach((li, k) => {
        li.classList.toggle('on', k === n);
        li.classList.toggle('done', k < n);
      });
      place(n);
    }
    function next() {
      if (!list.isConnected) return;
      if (at < items.length - 1) { show(at + 1); timer = setTimeout(next, STEP); return; }
      show(items.length);
      state = 'ended';
      list.classList.remove('playing', 'paused');
      list.classList.add('ended');
      label();
    }
    function play() {
      clearTimeout(timer);
      state = 'playing';
      list.classList.remove('ended', 'paused');
      list.classList.add('playing');
      at = -1;
      next();
      label();
    }
    if (btn) btn.onclick = () => {
      if (state === 'playing') {
        clearTimeout(timer);
        state = 'paused';
        list.classList.add('paused');
      } else if (state === 'paused') {
        state = 'playing';
        list.classList.remove('paused');
        timer = setTimeout(next, STEP / 2);
      } else play();
      label();
    };
    // It starts once the first step is well on screen; on a phone the whole list is taller than the screen.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting && state === 'waiting') { io.disconnect(); play(); } });
    }, { threshold: 0.6 });
    io.observe(items[0]);
    observers.push(io);
    const onResize = () => place(at < 0 ? 0 : at);
    window.addEventListener('resize', onResize);
    stopSteps = () => { clearTimeout(timer); window.removeEventListener('resize', onResize); };
  }

  // Before sign-in the bar's links point at the home page's sections; the one being read is marked.
  function setUpSpy() {
    const links = Array.from(document.querySelectorAll('.nav-jump a[data-jump]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    const byId = new Map(links.map((a) => [a.getAttribute('data-jump'), a]));
    const sections = Array.from(byId.keys()).map((id) => document.getElementById(id)).filter(Boolean).map((h) => h.closest('section'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const a = byId.get(e.target.getAttribute('aria-labelledby'));
        if (!a) return;
        if (e.isIntersecting) {
          links.forEach((l) => l.removeAttribute('aria-current'));
          a.setAttribute('aria-current', 'location');
        } else if (a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
    observers.push(io);
  }

  // With a mouse or trackpad, the example sheet leans a few degrees towards the pointer.
  function setUpTilt() {
    const stage = document.querySelector('.hero-stage');
    const tilt = stage && stage.querySelector('.stage-tilt');
    if (!tilt || reduce() || !finePointer.matches) return;
    let frame = 0;
    stage.addEventListener('pointermove', (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.setProperty('--tx', (x * 5).toFixed(2));
        tilt.style.setProperty('--ty', (-y * 4).toFixed(2));
      });
    });
    stage.addEventListener('pointerleave', () => {
      tilt.style.setProperty('--tx', '0');
      tilt.style.setProperty('--ty', '0');
    });
  }

  // ---------- scrolling ----------

  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
    const main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
  });
  function labelToTop() {
    let text = 'Back to top';
    try { if (window.I18N) text = window.I18N.t('to_top') || text; } catch (e) { /* strings not loaded */ }
    toTop.setAttribute('aria-label', text);
    toTop.title = text;
  }
  document.body.append(toTop);
  labelToTop();
  window.addEventListener('takeoff:rendered', labelToTop);

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const bar = document.querySelector('.top');
      if (bar) bar.classList.toggle('scrolled', y > 24);
      const line = document.querySelector('.progress');
      if (line) line.style.setProperty('--p', room > 0 ? Math.min(1, y / room).toFixed(4) : '0');
      toTop.classList.toggle('show', y > window.innerHeight * 1.5);
      // The example sheet drifts up a little slower than the page.
      const tilt = document.querySelector('.stage-tilt');
      if (tilt && !reduce() && y < window.innerHeight * 1.5) tilt.style.setProperty('--sy', (y * 0.08).toFixed(1));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
})();
