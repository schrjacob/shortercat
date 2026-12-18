// A short guided tour for first-time visitors. It spotlights one part of the week page at a time.
// Close (×, Esc, "Not now"): hidden for this visit, offered again on the next.
// "Don't show again" or finishing: never offered again. Settings and About can always start it.
(function () {
  'use strict';
  const KEY = 'wsc.tour';           // 'done' | 'dismissed'
  const LATER = 'wsc.tour.later';   // sessionStorage: closed for this visit
  const wide = () => window.matchMedia('(min-width: 1040px)').matches;
  const $ = (s) => document.querySelector(s);
  const icon = (n) => window.App.icon(n);

  const STEPS = [
    { title: 'Welcome',
      text: 'This site takes your household through the Westminster Shorter Catechism in a year, a few questions each week, with memory verses and a steady pattern of review. Here is a quick look at how it works.' },
    { target: () => $('main .week-head'), title: 'This week',
      text: 'The site always opens on the current week. Weeks begin on Sunday, and the year begins on the first Sunday of January. The heading shows where the week falls in the catechism.' },
    { target: () => $('main .qa .memory') || $('main .qa'), title: 'Memory verses',
      text: 'Each question has a memory verse to learn with it. Tap the reference to read the passage at BibleGateway in whatever translation you prefer.' },
    { target: () => $('main .qa .proofs'), title: 'Scripture proofs',
      text: 'These are the texts the answer rests on. Tap any of them to read it right here.' },
    { target: () => $('main .complete'), title: 'Mark the week learned',
      text: 'When your household knows the week’s questions, mark the week as learned. Progress is kept on this device only, and you can see it all under Progress & History.' },
    { target: () => $('main .review-list'), title: 'Review',
      text: 'Each week also goes back over earlier weeks so nothing is forgotten. Open one to see its questions, and tick it off when you have reviewed it.' },
    { target: () => (wide() ? $('#sidebar .toc') : $('.menu-btn')), title: 'Contents',
      text: () => (wide() ? 'The contents show where this week falls in the flow of the catechism. Jump to any week, or find the 52-week plan and your progress below.'
        : 'Open the contents to see where this week falls in the flow of the catechism, jump to any week, and find the 52-week plan and your progress.') },
    { target: () => $('#search-btn'), title: 'Search',
      text: 'Find any week or question by its number, or search for words such as “justification” or “sacrament.”' },
    { target: () => $('#settings-btn'), title: 'Settings',
      text: 'Switch between the modern and 1647 texts or compare them side by side, choose BSB or KJV verses, change the typeface, or turn on dark mode.' },
    { title: 'You’re ready',
      text: 'Add this site to your home screen and use it like an app: on an iPhone, tap Share, then Add to Home Screen; on Android, open the browser menu and choose Add to Home screen or Install app. You can take this tour again from Settings or the About page.' },
  ];

  let root = null, spot = null, card = null, step = 0, lastFocus = null;

  function start(at = 0) {
    if (root) return show(at);
    if (at > 0 && !onWeek()) return toWeek(() => start(at));
    lastFocus = document.activeElement;
    root = document.createElement('div');
    root.className = 'tour';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'tour-title');
    root.innerHTML = '<div class="tour-spot" aria-hidden="true"></div><div class="tour-card" tabindex="-1"></div>';
    document.body.append(root);
    spot = root.querySelector('.tour-spot');
    card = root.querySelector('.tour-card');
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    show(at);
  }

  // The tour's steps point at a week page: the current week, or Week 1 while getting ready for a new year
  const onWeek = () => !!document.querySelector('main .week-step');
  function toWeek(then) {
    location.hash = window.App.readyMode() ? '#/week/1' : '#/week/' + window.App.weekFor(window.App.today()).week;
    setTimeout(then, 200);
  }

  function close(mode) {
    if (!root) return;
    try {
      if (mode === 'done' || mode === 'dismissed') localStorage.setItem(KEY, mode);
      else sessionStorage.setItem(LATER, '1');
    } catch (e) { /* storage unavailable */ }
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place);
    root.remove();
    root = spot = card = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function targetOf(i) {
    const t = STEPS[i].target && STEPS[i].target();
    return t && t.getClientRects().length ? t : null;
  }

  function show(i) {
    // Skip a step whose part of the page is missing (a catch-up week has no proofs, for example)
    const dir = i >= step ? 1 : -1;
    while (i > 0 && i < STEPS.length - 1 && STEPS[i].target && !targetOf(i)) i += dir;
    step = i;
    const s = STEPS[i], first = i === 0, last = i === STEPS.length - 1;
    const text = typeof s.text === 'function' ? s.text() : s.text;
    const count = STEPS.length - 2; // the steps between the welcome and the end
    card.innerHTML = `
      ${first ? '' : `<button type="button" class="iconbtn tour-x" data-tour="later" aria-label="Close the tour">${icon('close')}</button>`}
      ${!first && !last ? `<p class="tour-count">${i} of ${count}</p>` : ''}
      <h2 id="tour-title">${s.title}</h2>
      <p>${text}</p>
      <div class="tour-actions">${first
        ? `<button type="button" class="btn" data-tour="next">Show me around</button>
           <button type="button" class="btn ghost" data-tour="later">Not now</button>
           <button type="button" class="tour-link" data-tour="dismiss">Don’t show this again</button>`
        : `<button type="button" class="btn ghost" data-tour="back">Back</button>
           <button type="button" class="btn" data-tour="${last ? 'done' : 'next'}">${last ? 'Done' : 'Next'}</button>`}</div>`;
    const t = targetOf(i);
    root.classList.toggle('no-target', !t);
    if (t && !t.closest('.topbar, .sidebar')) {
      // On a phone the card sits at the bottom, so bring the highlighted part up under the header
      if (window.innerWidth < 700) window.scrollTo(0, window.scrollY + t.getBoundingClientRect().top - 72);
      else t.scrollIntoView({ block: 'center' });
    }
    place();
    card.focus({ preventScroll: true });
  }

  function place() {
    if (!root) return;
    const t = targetOf(step);
    const vw = window.innerWidth, vh = window.innerHeight, pad = 8;
    if (!t) { card.style.cssText = ''; return; }
    const r = t.getBoundingClientRect();
    const top = Math.max(r.top - pad, 0), bottom = Math.min(r.bottom + pad, vh);
    Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${top}px`, width: `${r.width + pad * 2}px`, height: `${Math.max(bottom - top, 0)}px` });
    if (vw < 700) {
      // On a phone the card sits at the bottom of the screen, or the top when the spotlight is low
      const low = r.top + r.height / 2 > vh * 0.55;
      card.style.cssText = low ? 'top: calc(env(safe-area-inset-top) + 4.25rem); bottom: auto;' : '';
      return;
    }
    const w = Math.min(380, vw - 32), h = card.offsetHeight;
    let x = Math.min(Math.max(r.left, 16), vw - w - 16);
    let y = r.bottom + 14;
    if (y + h > vh - 16) y = r.top - h - 14;
    if (y < 16) { y = Math.min(Math.max(r.top, 16), vh - h - 16); x = r.right + 16 + w < vw ? r.right + 16 : Math.max(16, r.left - w - 16); }
    card.style.cssText = `left:${x}px; top:${y}px; width:${w}px; bottom:auto; right:auto; transform:none;`;
  }

  function onClick(e) {
    const b = e.target.closest('[data-tour]');
    if (!b) return;
    const a = b.dataset.tour;
    if (a === 'next') { if (step === 0 && !onWeek()) toWeek(() => show(1)); else show(step + 1); }
    else if (a === 'back') show(Math.max(0, step - 1));
    else if (a === 'done') close('done');
    else if (a === 'dismiss') close('dismissed');
    else close('later');
  }

  function onKey(e) {
    if (!root) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close('later'); }
    else if (e.key === 'ArrowRight' && step < STEPS.length - 1) { if (step === 0 && !onWeek()) toWeek(() => show(1)); else show(step + 1); }
    else if (e.key === 'ArrowLeft' && step > 0) show(step - 1);
    else if (e.key === 'Tab') {
      // Keep focus inside the card
      const f = [...card.querySelectorAll('button')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  window.Tour = { start };

  // Offer the tour to a first-time visitor who opens the week page
  let seen = null, later = null;
  try { seen = localStorage.getItem(KEY); later = sessionStorage.getItem(LATER); } catch (e) { /* storage unavailable */ }
  if (!seen && !later && /^#?\/?$/.test(location.hash.replace(/^#/, ''))) setTimeout(() => start(0), 700);
})();
