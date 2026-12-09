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

  // The five steps play in turn, two seconds each, and the page holds still while they do. On a wide screen the
  // steps sit in a row: once the row comes up the screen the page holds for the whole run, about ten seconds,
  // while the line runs from dot to dot. On a narrow screen the steps run down the page and the page holds two
  // seconds at each step as it arrives, then scrolling carries on. If the steps are cut off when the hold starts,
  // the page first moves the least it can to show them whole. Escape, Tab, a click on any link or button, or the
  // Show all steps button at the foot of the screen ends the hold at once with every step shown. It plays once a
  // visit: anyone carried past the steps by a jump, or coming back up to them, sees them finished. With motion
  // turned off every step shows at once, finished, and nothing holds. Turning the mouse wheel down while the steps
  // play speeds them up, up to six times, and the speed eases back once the wheel stops. They still play in order.
  const STEP_MS = 2000;
  const MOVE_MS = 500;
  const MAX_PACE = 6;
  const SCROLL_KEYS = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
  let stepsSeen = false;
  // When the reader last scrolled by hand, so a hold starts only for someone moving down the page themselves,
  // or once the page has come to rest after a jump.
  let lastInput = 0;
  const noteInput = (e) => { if (e.type !== 'keydown' || SCROLL_KEYS.includes(e.key)) lastInput = performance.now(); };
  window.addEventListener('wheel', noteInput, { passive: true });
  window.addEventListener('touchmove', noteInput, { passive: true });
  window.addEventListener('keydown', noteInput, { passive: true });

  function setUpSteps() {
    const list = document.querySelector('.steps');
    if (!list) return;
    const wrap = list.closest('.steps-wrap');
    const host = wrap || list;
    const items = Array.from(list.children);
    let at = -2;
    let frame = 0;
    let settle = 0;
    let timer = 0;
    // How fast the steps play: 1 is normal. Each turn of the wheel adds to it; the extra halves every 600 ms.
    let pace = 1;
    let paceAt = 0;
    let paceFrom = 0;
    let arriveTimer = 0;
    let played = -1;
    let holding = false;
    let finished = false;
    let lastY = window.scrollY;
    // While holding: where the page is kept, whether it is still gliding there, and what starts on arrival.
    let holdY = 0;
    let arriving = false;
    let onArrive = null;
    // Below the state above, since setRun reads the pace when the line is timed.
    if (reduce() || stepsSeen) { list.classList.add('ended'); setRun(Infinity, Infinity); return; }
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'steps-skip';
    let label = 'Show all steps';
    try { if (window.I18N) label = window.I18N.t('steps_skip') || label; } catch (e) { /* strings not loaded */ }
    skip.textContent = label;
    skip.addEventListener('click', () => finishAll());

    function paceNow() {
      const now = performance.now();
      pace = 1 + (pace - 1) * Math.pow(0.5, (now - paceAt) / 600);
      paceAt = now;
      return pace;
    }
    // A wheel turn down while the steps play. The turns that brought the steps onto the screen, and any glide
    // still running when the hold begins, do not count.
    function onPace(e) {
      if (!holding || arriving || performance.now() < paceFrom || e.deltaY <= 0) return;
      const turn = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 800 : e.deltaY;
      pace = Math.min(MAX_PACE, paceNow() + Math.min(1.5, turn / 100) * 0.75);
      host.style.setProperty('--move', (MOVE_MS / pace / 1000).toFixed(3) + 's');
    }
    // Waits ms of play time, which runs faster at a higher pace.
    function wait(ms, fn) {
      cancelAnimationFrame(timer);
      let left = ms;
      let last = performance.now();
      const tick = (now) => {
        left -= Math.max(0, now - last) * paceNow();
        last = now;
        if (left <= 0) { timer = 0; fn(); } else timer = requestAnimationFrame(tick);
      };
      timer = requestAnimationFrame(tick);
    }
    function setRun(x, y) {
      // The line's glide to the next dot takes as long as the pace allows.
      if (host.classList.contains('timed')) host.style.setProperty('--move', (MOVE_MS / paceNow() / 1000).toFixed(3) + 's');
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
    function barBottom() {
      const bar = document.querySelector('.top');
      return bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    }
    // Where each step's dot sits along the line, and whether the steps sit in a row.
    function measure() {
      const box = list.getBoundingClientRect();
      const rtl = getComputedStyle(list).direction === 'rtl';
      const dots = items.map((li) => {
        const r = li.getBoundingClientRect();
        return { x: rtl ? box.right - r.right : r.left - box.left, y: r.top - box.top };
      });
      return { box, dots, across: dots.length > 1 && Math.abs(dots[1].y - dots[0].y) < 4 };
    }
    // The scroll position that shows a box whole, moving the page as little as it can: down until its foot is
    // clear of the screen's edge, but never so far that its top goes under the bar.
    function placeFor(r) {
      const top = barBottom() + 16;
      const bottom = window.innerHeight - 16;
      let d = 0;
      if (r.top < top) d = r.top - top;
      else if (r.bottom > bottom) d = Math.min(r.bottom - bottom, r.top - top);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      return Math.round(Math.max(0, Math.min(window.scrollY + d, room)));
    }

    // ---- holding the page still
    function blockInput(e) { if (holding) e.preventDefault(); }
    function onKey(e) {
      if (!holding) return;
      if (e.key === 'Escape' || e.key === 'Tab') { finishAll(); return; }
      const t = e.target;
      const own = t && t.closest && t.closest('input, textarea, select, [contenteditable]');
      if (SCROLL_KEYS.includes(e.key) && !own) e.preventDefault();
    }
    function onPress(e) {
      if (holding && e.target.closest && e.target.closest('a, button, input, select, textarea, label, summary')) finishAll();
    }
    // Focus moving anywhere outside the steps, by a screen reader or otherwise, ends the hold too.
    function onFocus(e) {
      if (holding && !host.contains(e.target)) finishAll();
    }
    function arrived() {
      arriving = false;
      paceFrom = performance.now() + 300;
      clearTimeout(arriveTimer);
      const go = onArrive;
      onArrive = null;
      if (go) go();
    }
    function keepStill() {
      if (!holding) return;
      const y = window.scrollY;
      if (arriving) { if (Math.abs(y - holdY) < 2) arrived(); return; }
      if (Math.abs(y - holdY) > 1) window.scrollTo(0, holdY);
    }
    function startHold(y, then) {
      holding = true;
      holdY = y;
      onArrive = then;
      window.addEventListener('wheel', blockInput, { passive: false });
      window.addEventListener('wheel', onPace, { passive: true });
      window.addEventListener('touchmove', blockInput, { passive: false });
      window.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onPress, true);
      document.addEventListener('focusin', onFocus);
      window.addEventListener('scroll', keepStill, { passive: true });
      host.classList.add('timed');
      if (!skip.isConnected) document.body.append(skip);
      if (Math.abs(window.scrollY - y) > 2) {
        arriving = true;
        window.scrollTo({ top: y, behavior: 'smooth' });
        arriveTimer = setTimeout(arrived, 900);
      } else {
        // Stop any glide the wheel or a flick left going, so the page does not drift against the hold.
        window.scrollTo({ top: y, behavior: 'instant' });
        arrived();
      }
    }
    function endHold() {
      holding = false;
      arriving = false;
      onArrive = null;
      clearTimeout(arriveTimer);
      window.removeEventListener('wheel', blockInput);
      window.removeEventListener('wheel', onPace);
      window.removeEventListener('touchmove', blockInput);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('focusin', onFocus);
      window.removeEventListener('scroll', keepStill);
      skip.remove();
      lastY = window.scrollY;
    }
    function finishAll() {
      cancelAnimationFrame(timer);
      if (holding) endHold();
      finished = true;
      stepsSeen = true;
      played = items.length - 1;
      setRun(Infinity, Infinity);
      show(items.length);
    }

    // ---- wide screens: one hold for the whole row
    function playRow(m) {
      setRun(m.dots[0].x, 0);
      startHold(placeFor(m.box), () => {
        let k = 0;
        show(0);
        const next = () => {
          if (k + 1 >= items.length) {
            setRun(Infinity, 0);
            wait(MOVE_MS, finishAll);
            return;
          }
          k += 1;
          setRun(measure().dots[k].x, 0);
          wait(MOVE_MS, () => { show(k); wait(STEP_MS - MOVE_MS, next); });
        };
        wait(STEP_MS - MOVE_MS, next);
      });
    }

    // ---- narrow screens: a hold at each step
    function holdStep(k) {
      startHold(placeFor(items[k].getBoundingClientRect()), () => {
        setRun(0, measure().dots[k].y);
        wait(MOVE_MS, () => {
          show(k);
          wait(STEP_MS - MOVE_MS, () => {
            played = k;
            if (k + 1 >= items.length) { finishAll(); return; }
            endHold();
            host.classList.remove('timed');
          });
        });
      });
    }

    function update(settled) {
      frame = 0;
      if (!list.isConnected || finished || holding) return;
      const y = window.scrollY;
      const down = y > lastY + 0.5;
      lastY = y;
      const m = measure();
      const vh = window.innerHeight;
      const byHand = performance.now() - lastInput < 500;
      const above = m.box.bottom < barBottom();
      if (above) { if (settled) finishAll(); return; }
      if (m.across) {
        if (m.box.top <= vh * 0.72 && ((byHand && down) || settled)) playRow(m);
        return;
      }
      // In a column the line follows the reading point, a little below the middle of the screen, but stops at
      // the next step that has not been held yet.
      const next = played + 1;
      const run = vh * 0.62 - m.box.top;
      const cap = m.dots[next].y;
      setRun(0, Math.max(played >= 0 ? m.dots[played].y : 0, Math.min(run, cap)));
      if (run >= cap && ((byHand && down) || settled)) holdStep(next);
    }

    const onMove = () => {
      if (!frame) frame = requestAnimationFrame(() => update(false));
      clearTimeout(settle);
      settle = setTimeout(() => update(true), 180);
    };
    // Once finished the line stays full whatever the width.
    const onResize = () => { if (finished) setRun(Infinity, Infinity); else onMove(); };
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onResize);
    show(-1);
    setRun(0, 0);
    stopSteps = () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      cancelAnimationFrame(timer);
      if (holding) endHold();
      window.removeEventListener('scroll', onMove);
      window.removeEventListener('resize', onResize);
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
