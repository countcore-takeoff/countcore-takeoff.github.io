// Small movements that answer scrolling and pointing. Nothing here changes what a page says: with this file
// missing, with motion turned off in the system settings, or in an old browser, every page reads the same.
(function () {
  'use strict';
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let lastRoute = null;
  let observers = [];
  let safety = null;

  // ---------- once per page ----------

  window.addEventListener('takeoff:rendered', () => {
    observers.forEach((o) => o.disconnect());
    observers = [];
    clearTimeout(safety);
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

  // The line through the five steps draws itself once the steps are on screen.
  function setUpSteps() {
    const steps = document.querySelector('.steps');
    if (!steps) return;
    if (reduce() || !('IntersectionObserver' in window)) { steps.classList.add('in'); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { steps.classList.add('in'); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(steps);
    observers.push(io);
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
