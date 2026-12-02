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

  // A block that takes the keyboard before it has risen in shows at once, so the focused link is never faint.
  document.addEventListener('focusin', (e) => {
    const b = e.target.closest && e.target.closest('.rv:not(.in)');
    if (b) { b.style.transition = 'none'; b.classList.add('in'); }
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

  // The five steps follow the scroll. As the list moves up the screen the line runs along it, the small
  // sheet rides at its end, and each step lights and plays its drawing once the line reaches its dot; the
  // steps still to come wait dimmed. Scrolling back runs it back, and when the reader stops, it stops, so
  // nothing moves once the list is off screen. On narrow screens the steps run down the page and the line
  // follows the reading point instead. With motion turned off every step shows at once, finished.
  function setUpSteps() {
    const list = document.querySelector('.steps');
    if (!list) return;
    const wrap = list.closest('.steps-wrap');
    const host = wrap || list;
    const items = Array.from(list.children);
    if (reduce()) { list.classList.add('ended'); setRun(Infinity, Infinity); return; }
    let at = -2;
    let frame = 0;

    function setRun(x, y) {
      const box = list.getBoundingClientRect();
      host.style.setProperty('--run-x', Math.max(0, Math.min(x, box.width)).toFixed(1) + 'px');
      host.style.setProperty('--run-y', Math.max(0, Math.min(y, box.height)).toFixed(1) + 'px');
    }
    function show(n) {
      if (n === at) return;
      at = n;
      items.forEach((li, k) => {
        li.classList.toggle('on', k === n);
        li.classList.toggle('done', k < n || n >= items.length);
      });
      const ended = n >= items.length;
      list.classList.toggle('ended', ended);
      list.classList.toggle('playing', !ended);
    }
    function update() {
      frame = 0;
      if (!list.isConnected) return;
      const box = list.getBoundingClientRect();
      const vh = window.innerHeight;
      const rtl = getComputedStyle(list).direction === 'rtl';
      // Where each step's dot sits along the line.
      const dots = items.map((li) => {
        const r = li.getBoundingClientRect();
        return { x: rtl ? box.right - r.right : r.left - box.left, y: r.top - box.top };
      });
      const across = dots.length > 1 && Math.abs(dots[1].y - dots[0].y) < 4;
      let run;
      if (across) {
        // In a row: the line starts once the list is in the lower part of the screen and reaches the end
        // when it is near the top, just under the bar.
        const bar = document.querySelector('.top');
        const top = (bar ? bar.getBoundingClientRect().bottom : 0) + 32;
        const from = vh * 0.72;
        const to = Math.min(from - 120, Math.max(top, vh * 0.22));
        const p = Math.max(0, Math.min(1, (from - box.top) / (from - to)));
        run = p * box.width;
        setRun(run, 0);
        show(p <= 0 ? -1 : p >= 1 ? items.length : lastReached(dots.map((d) => d.x), run));
      } else {
        // In a column: the line runs down to the reading point, a little below the middle of the screen.
        run = vh * 0.62 - box.top;
        setRun(0, run);
        const end = box.height - 8;
        show(run <= 0 ? -1 : run >= end ? items.length : lastReached(dots.map((d) => d.y), run));
      }
    }
    // The last step whose dot the line has reached.
    function lastReached(stops, run) {
      let n = -1;
      stops.forEach((v, k) => { if (run >= v - 1) n = k; });
      return n;
    }
    const onMove = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    update();
    stopSteps = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onMove);
      window.removeEventListener('resize', onMove);
    };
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
      // On past 40 px, off again under 8 px. The bar is 14 px shorter when on, so a page with little room to
      // scroll cannot drop back under the line and start it switching back and forth.
      if (bar) {
        if (y > 40) bar.classList.add('scrolled');
        else if (y < 8) bar.classList.remove('scrolled');
      }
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
