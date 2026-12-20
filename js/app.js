// The main page: week view with reviews, index, search, settings, plan, progress, about.
(function () {
  'use strict';
  const A = window.App;
  const { DATA, Q, W, S, ROMAN, esc, rich, icon, Progress } = A;
  const $ = (sel, el = document) => el.querySelector(sel);
  const main = $('#main'), sidebar = $('#sidebar'), scrim = $('.scrim'), sheet = $('#sheet');
  const set = () => A.settings();
  const now = () => A.weekFor(A.today());
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let route = { name: 'week', week: 1 };
  const REFLECT = 'The first time through, focus on learning the questions and answers, and use the verses for reflection.';
  const KEEP_GOING = 'Focus on building a habit, not perfection. Miss a week? Don’t worry. Just keep going with the next week. Every week comes around again in review, the catch-up weeks give you time to go back, and next year you can go over it all again. The main thing is to keep going, even if you haven’t learned it all.';
  const keepGoing = () => `<p class="encourage">${KEEP_GOING}</p>`;

  // ---------- Routing ----------
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    let m;
    if ((m = h.match(/^week\/(\d+)$/)) && +m[1] >= 1 && +m[1] <= 53) return { name: 'week', week: +m[1] };
    if ((m = h.match(/^q\/(\d+)$/)) && Q(+m[1])) return { name: 'week', week: Q(+m[1]).week, focusQ: +m[1] };
    if (['plan', 'progress', 'about', 'ready'].includes(h)) return { name: h };
    return { name: 'home', home: true };
  }
  function go() {
    const prev = route;
    route = parseRoute();
    render();
    closeSidebar();
    if (route.focusQ) {
      const el = document.getElementById('q-' + route.focusQ);
      if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); }
    } else if (!(prev.name === route.name && prev.week === route.week)) window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', go);

  function render() {
    const open = [...document.querySelectorAll('details[open][data-key]')].map((d) => d.dataset.key);
    if (route.name === 'ready') renderReady();
    else if (route.name === 'home') renderHome();
    else if (route.name === 'week') renderWeek(route.week);
    else if (route.name === 'plan') renderPlan();
    else if (route.name === 'progress') renderProgress();
    else renderAbout();
    open.forEach((k) => { const d = document.querySelector(`details[data-key="${k}"]`); if (d) d.open = true; });
    renderSidebar();
  }
  A.onChange(() => render());

  // ---------- Question & verse rendering ----------
  function qaHtml(n, { idPrefix = 'q-' } = {}) {
    const q = Q(n), text = set().text;
    const mem = q.memory.length ? `<div class="memory">
      ${q.memory.map(verseHtml).join('')}</div>` : '';
    const proofs = q.proofs.map((p, i) => `${p.with ? '<span class="sep">with</span>' : i ? '<span class="sep">·</span>' : ''}<button type="button" data-proof="${n}:${i}">${esc(p.label)}</button>`).join(' ');
    return `<article class="qa" id="${idPrefix}${n}">
      <p class="q"><span class="num">Q. ${n}</span><span>${rich(q.q[text])}</span></p>
      <p class="a"><span class="num">A.</span><span>${rich(q.a[text])}</span></p>
      ${mem}
      <p class="proofs"><span class="label">Scripture proofs:</span> ${proofs}</p>
    </article>`;
  }
  function verseHtml(m) {
    const v = set().version;
    const text = m.fixed || m[v];
    const label = m.label || v.toUpperCase();
    const lv = set().linkVersion;
    return `<p class="verse"><span class="ref"><a href="${A.bibleLink(m.ref.replace(/ \(.*\)$/, ''))}" target="_blank" rel="noopener" title="Open ${esc(m.ref)} in the ${esc(lv)} at BibleGateway">${esc(m.ref)} ${icon('ext')}</a><span class="ver">${esc(label)}</span></span>
      <span class="text">${rich(text)}</span></p>`;
  }

  function segHtml(key, options, label) {
    return `<span class="seg-wrap"><span class="seg-label">${label}</span><span class="seg" role="group" aria-label="${label}">${options.map(([v, t]) =>
      `<button type="button" data-set="${key}" data-value="${v}" aria-pressed="${set()[key] === v}">${t}</button>`).join('')}</span></span>`;
  }

  // ---------- Week page ----------
  function weekLabel(w) {
    const wk = W(w);
    return wk.catchUp ? 'Catch up or review' : A.qRange(w);
  }
  function renderWeek(n) {
    const t = now();
    const cw = Math.min(n, 52), wk = W(cw), sec = S(wk.section);
    const isCurrent = n === t.week;
    const up = A.upcoming(A.today()), ahead = up && n < t.week;
    const dates = ahead ? A.fmtRange(A.weekDates(up.cycle, n)) : n <= t.weeks ? A.fmtRange(A.weekDates(t.cycle, n)) : '';
    const rec = Progress.active;
    let html = '';

    const prev = n > 1 ? n - 1 : null, next = n < 52 || (n === 52 && t.weeks === 53) ? n + 1 : null;
    const step = (to, dir) => to
      ? `<a class="iconbtn" href="#/week/${to}" aria-label="${dir === 'left' ? 'Previous' : 'Next'} week (Week ${to})" title="Week ${to}">${A.icon(dir)}</a>`
      : `<span class="iconbtn off" aria-hidden="true">${A.icon(dir)}</span>`;
    html += `<header class="week-head">
      <p class="kicker">${ROMAN[sec.n - 1]} · ${esc(sec.title)}</p>
      <div class="week-title"><h1>Week ${n}${n === 53 ? ' <span class="muted" style="font-size:.55em">continued review</span>' : ''}</h1>
        <nav class="week-step" aria-label="Previous and next week">${step(prev, 'left')}${step(next, 'chev')}</nav></div>
      <p class="dates">${dates ? `<span>${dates}</span>` : ''}${isCurrent ? '<span class="pill">This week</span>' : A.readyMode() ? '<a href="#/">Back to Getting ready ›</a>' : `<a href="#/week/${t.week}">Go to this week (Week ${t.week}) ›</a>`}</p>
    </header>`;

    if (n === 53) html += `<p class="section-note">This year has a fifty-third Sunday. Use it as a second catch-up week: go back over the questions from the end of the catechism, or anything not yet learned.</p>`;

    if (!wk.catchUp) html += wk.questions.map((q) => qaHtml(q)).join('');
    html += checklist(cw, n === 53);

    html += `<nav class="weeknav" aria-label="Weeks">
      ${prev ? `<a class="prev" href="#/week/${prev}"><small>‹ Previous</small>Week ${prev} · ${esc(weekLabel(Math.min(prev, 52)))}</a>` : ''}
      ${next ? `<a class="next" href="#/week/${next}"><small>Next ›</small>Week ${next} · ${esc(weekLabel(Math.min(next, 52)))}</a>` : ''}
    </nav>`;
    main.innerHTML = html;
    document.title = `Week ${n} · ${DATA.title}`;
  }

  // Weeks already past in this year's record that were not marked learned (counted from when the record began)
  function startWeek(rec) {
    const [sy, sm, sd] = rec.started.split('-').map(Number);
    const s = A.weekFor(new Date(sy, sm - 1, sd));
    return s.cycle === rec.cycle ? s.contentWeek : s.cycle < rec.cycle ? 1 : 53;
  }
  function missedWeeks(rec = Progress.active) {
    const t = now();
    if (rec.cycle !== t.cycle) return [];
    const from = startWeek(rec);
    return A.studyWeeks.filter((w) => w.n >= from && w.n < t.contentWeek && !rec.learned[w.n]).map((w) => w.n);
  }
  // A review of a week later in the catechism appears only once that week has been studied: learned in any year's
  // record, or passed over in a record that learned weeks on both sides of it
  function studied(r) {
    return Progress.all.records.some((rec) => {
      const ks = Object.keys(rec.learned).map(Number);
      return rec.learned[r] || (ks.some((k) => k < r) && ks.some((k) => k > r));
    });
  }
  const weekLinks = (ws) => ws.map((w) => `<a href="#/week/${w}">${w}</a>`).join(', ');

  // One checklist for the week: learn its questions (or catch up), then the reviews, all ticked the same way
  function checklist(w, week53, { compact = false, preview = false } = {}) {
    const wk = W(w), catchUp = wk.catchUp;
    const items = catchUp ? wk.reviews : wk.reviews.filter((r) => r < w || studied(r));
    const total = items.length + 1;
    const done = preview ? 0 : (Progress.isLearned(w) ? 1 : 0) + items.filter((r) => Progress.isReviewed(w, r)).length;
    let html;
    if (compact) {
      html = `<h2 class="card-h">Checklist <span class="card-aside">${preview ? 'Starts with Week 1' : `${done} of ${total} done`}</span></h2>`;
    } else {
      let note;
      if (!catchUp) note = !items.length ? 'Learn this week’s questions.' : items.length === wk.reviews.length
        ? 'Learn this week’s questions, then go back over four earlier weeks, spaced one, four, sixteen and thirty-two study weeks back.'
        : 'Learn this week’s questions, then go back over the earlier weeks below.';
      else {
        const qa = W(wk.reviews[0]).questions[0], qb = W(wk.reviews.at(-1)).questions.at(-1);
        note = week53 ? 'Finish any week not yet learned, then go back over the end of the catechism.'
          : `No new questions this week. Finish any week not yet learned, then go back over the questions since the last catch-up week: Q. ${qa}–${qb}.`;
      }
      html = `<h2 class="section-h">Checklist</h2><p class="section-note">${note} <span class="nw">${done} of ${total} done.</span></p>`;
    }
    let list = `<ul class="review-list checklist">${learnItem(w, catchUp)}${items.map((r) => reviewItem(w, r, false)).join('')}</ul>`;
    if (preview) list = list.replace(/ data-act="(learned|reviewed)"/g, ' disabled');
    html += list;
    const hidden = wk.reviews.length - items.length;
    if (hidden && !compact) html += `<p class="section-note" style="margin-top:.8rem">${['', 'One review week is', 'Two review weeks are', 'Three review weeks are', 'Four review weeks are'][hidden]} hidden until you’ve studied ${hidden > 1 ? 'them' : 'it'}.</p>`;
    if (!compact && !preview && w === now().contentWeek && missedWeeks().length) html += keepGoing();
    return html;
  }
  function learnItem(w, catchUp) {
    const on = Progress.learnedOn(w);
    const past = Progress.all.records.filter((r) => r.id !== Progress.active.id && r.learned[w]);
    const notes = [];
    if (on) notes.push(`${catchUp ? 'Done' : 'Learned'} ${A.fmtDate(on)}`);
    if (past.length) notes.push(`also in ${past.map((r) => `${esc(r.name)} (${A.fmtDate(r.learned[w], false)})`).join(', ')}`);
    const label = catchUp ? 'Catch up on unfinished weeks' : `Learn ${A.qRange(w)}`;
    const missed = catchUp ? missedWeeks() : [];
    let sub = notes.join(' · ');
    if (!sub) sub = !catchUp ? 'This week’s questions' : missed.length ? `<span class="missed-tag">Not yet learned: Week${missed.length > 1 ? 's' : ''} ${weekLinks(missed)}</span>` : 'Any week not yet marked learned';
    return `<li class="learn-item ${on ? 'is-done' : ''}"><div class="row">
        <button type="button" class="togglecheck" data-act="learned" data-week="${w}" aria-pressed="${!!on}" aria-label="${catchUp ? 'Mark catching up done' : `Mark ${A.qRange(w)} learned`}"><span class="check">${icon('check')}</span></button>
        <span class="rv-title">${label}<small>${sub}</small></span>
      </div></li>`;
  }

  function reviewItem(w, r, later) {
    const on = Progress.isReviewed(w, r);
    const rw = W(r);
    const miss = !later && missedWeeks().includes(r);
    return `<li class="${later ? 'later' : ''} ${on ? 'is-done' : ''} ${miss ? 'missed' : ''}"><details data-key="rv-${w}-${r}">
      <summary>
        <button type="button" class="togglecheck" data-act="reviewed" data-week="${w}" data-review="${r}" aria-pressed="${on}" aria-label="Mark Week ${r} reviewed"><span class="check">${icon('check')}</span></button>
        <span class="rv-title">Review Week ${r} · ${A.qRange(r)}<small>${later ? 'Not yet studied on a first time through' : miss ? '<span class="missed-tag"><span class="ring"></span>Not yet learned</span>' : esc(S(rw.section).title)}</small></span>
        <span class="chev">${icon('chev')}</span>
      </summary>
      <div class="rv-body">${rw.questions.map((q) => qaHtml(q, { idPrefix: `rv${w}-q-` })).join('')}
        <p class="row-actions">${miss ? `<button type="button" class="btn ghost" data-act="learned" data-week="${r}">Mark Week ${r} learned</button>` : ''}<a class="btn ghost" href="#/week/${r}">Open Week ${r}</a></p></div>
    </details></li>`;
  }

  // ---------- Home ----------
  function homeCards(n, { preview = false, dates = '' } = {}) {
    const cw = Math.min(n, 52), wk = W(cw), text = set().text, rec = Progress.active;
    let html = `<section class="card home-week"><h2 class="card-h">${preview ? `Week ${n}` : 'This week'}${dates ? ` <span class="card-aside">${dates}</span>` : ''}</h2>`;
    html += wk.catchUp
      ? `<p class="home-note">${n === 53 ? 'A fifty-third Sunday: a second week of review.' : 'No new questions this week. Catch up on any week not yet learned, then go back over the weeks since the last catch-up week.'}</p>`
      : `<ol class="home-qs">${wk.questions.map((q) => `<li><a href="#/q/${q}"><span class="num">Q. ${q}</span><span>${rich(Q(q).q[text])}</span></a></li>`).join('')}</ol>`;
    html += `<div class="row-actions"><a class="btn" href="#/week/${n}">${preview ? `Preview Week ${n}` : wk.catchUp ? `Open Week ${n}` : 'Study this week'}</a></div></section>`;
    html += `<section class="card home-check">${checklist(cw, n === 53, { compact: true, preview })}</section>`;
    if (!preview) {
      const ys = yearStats(), missed = missedWeeks();
      html += `<section class="card home-year"><h2 class="card-h">Your year <span class="card-aside">${esc(rec.name)}</span></h2>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${ys.total}" aria-valuenow="${ys.learned}" aria-label="Weeks learned"><span style="width:${(100 * ys.learned) / ys.total}%"></span></div>
        <p class="year-stat">${ys.learned} of ${ys.total} weeks learned</p>
        ${missed.length ? `<p class="missed-line"><span class="ring"></span>Not yet learned: Week${missed.length > 1 ? 's' : ''} ${weekLinks(missed)}</p>${keepGoing()}` : ''}
        <p class="card-links"><a href="#/plan">The 52-week plan ›</a><a href="#/progress">Progress &amp; history ›</a></p></section>`;
    }
    return html;
  }
  function renderHome() {
    if (A.readyMode()) { renderReady(); return; }
    const t = now(), n = t.week, cw = Math.min(n, 52), sec = S(W(cw).section), rec = Progress.active, up = A.upcoming(A.today());
    let html = '';
    // A new calendar year has begun, but you decide when to start a new record
    if (rec.cycle < t.cycle && Progress.all.dismissed !== t.cycle) {
      html += `<div class="notice">The ${t.cycle} plan began on ${A.fmtRange(A.weekDates(t.cycle, 1)).split(' –')[0]}. Your progress is still being recorded in <b>${esc(rec.name)}</b>. Start a new record whenever you’re ready; the old one stays in your history.
        <div class="row-actions"><button class="btn" data-act="new-record">Start ${t.cycle}</button><button class="btn ghost" data-act="dismiss-new">Not yet</button></div></div>`;
    }
    if (up) html += `<p class="notice">The ${up.cycle} plan begins on Sunday, ${A.MONTHS[up.start.getMonth()]} ${up.start.getDate()}. <a href="#/ready">Getting ready ›</a></p>`;
    html += `<header class="week-head home-head">
        <p class="kicker">${ROMAN[sec.n - 1]} · ${esc(sec.title)}</p>
        <h1>Week ${n}${n === 53 ? ' <span class="muted" style="font-size:.55em">continued review</span>' : ''}</h1>
        <p class="dates"><span>${A.fmtRange(A.weekDates(t.cycle, n))}</span></p></header>`;
    html += homeCards(n);
    main.innerHTML = html;
    document.title = 'Shorter Catechism'; // the name a phone offers when the page is added to its home screen
  }

  // ---------- Sidebar ----------
  function sectionStats(sec, rec = Progress.active) {
    const study = sec.weeks.filter((w) => !W(w).catchUp);
    return { total: study.length, learned: study.filter((w) => rec.learned[w]).length };
  }
  function yearStats(rec = Progress.active) {
    const learned = A.studyWeeks.filter((w) => rec.learned[w.n]).length;
    const t = now();
    let pace = '';
    if (rec.cycle > t.cycle) { const s = A.cycleStart(rec.cycle); pace = `Begins ${A.MONTHS[s.getMonth()]} ${s.getDate()}`; }
    else if (rec.cycle === t.cycle) { const m = missedWeeks(rec).length; pace = m ? `${plural(m, 'week')} to catch up on` : 'All caught up'; }
    return { learned, total: A.studyWeeks.length, pace };
  }
  function renderSidebar() {
    const t = now(), rec = Progress.active, missed = missedWeeks();
    const viewing = route.name === 'week' ? Math.min(route.week, 52) : null;
    const viewSec = viewing ? W(viewing).section : W(t.contentWeek).section;
    let html = `<div class="close-row"><span class="side-title">Contents</span><button class="iconbtn" data-act="close-side" aria-label="Close contents">${icon('close')}</button></div>
    <ol class="toc">`;
    for (const sec of DATA.sections) {
      const st = sectionStats(sec);
      html += `<li class="${sec.n === viewSec ? 'current-sec' : ''}"><details data-key="toc-${sec.n}" ${sec.n === viewSec ? 'open' : ''}>
        <summary><span class="roman">${ROMAN[sec.n - 1]}</span><span class="sec-name">${esc(sec.title)}</span><span class="sec-count lining">${st.learned}/${st.total}</span></summary>
        <ol>${sec.weeks.map((w) => {
          const done = !!rec.learned[w], miss = missed.includes(w);
          return `<li class="wk ${w === viewing && route.week !== 53 ? 'viewing' : ''}"><a href="#/week/${w}" ${w === viewing ? 'aria-current="page"' : ''}>
            <span class="mark">${done ? icon('check', 'Learned') : miss ? '<span class="ring" title="Not yet learned"></span>' : ''}</span>
            <span class="wk-name">Week ${w} <small>${esc(weekLabel(w))}</small>${w === t.contentWeek ? `<span class="now">${t.week === 53 ? 'week 53' : 'this week'}</span>` : ''}</span></a></li>`;
        }).join('')}
        ${sec.n === 12 && t.weeks === 53 ? `<li class="wk ${route.week === 53 ? 'viewing' : ''}"><a href="#/week/53"><span class="mark"></span><span class="wk-name">Week 53 <small>Continued review</small>${t.week === 53 ? '<span class="now">this week</span>' : ''}</span></a></li>` : ''}
        </ol></details></li>`;
    }
    html += `</ol>
    ${missed.length ? '<p class="side-legend"><span class="ring"></span> Not yet learned</p>' : ''}
    <ul class="side-links">
      <li><a href="#/">${icon('today')} Home</a></li>
      <li><a href="#/plan">${icon('plan')} The 52-week plan</a></li>
      <li><a href="#/progress">${icon('progress')} Progress &amp; history</a></li>
      <li><a href="compare.html#q-${viewing ? (W(viewing).questions[0] || 1) : 1}" target="_blank" rel="noopener">${icon('compare')} Compare 1647 &amp; modern ${icon('ext')}</a></li>
      <li><a href="#/about">${icon('about')} About</a></li>
    </ul>`;
    const keep = sidebar.scrollTop;
    sidebar.innerHTML = html;
    sidebar.scrollTop = keep;
  }
  function openSidebar() { sidebar.classList.add('open'); scrim.classList.add('show'); const a = $('.toc .viewing a', sidebar) || $('a', sidebar); a && a.focus({ preventScroll: true }); a && a.scrollIntoView({ block: 'center' }); }
  function closeSidebar() { sidebar.classList.remove('open'); scrim.classList.remove('show'); }

  // ---------- Sheets ----------
  function openSheet(title, body, onReady) {
    sheet.innerHTML = `<div class="sheet-head"><h2>${title}</h2><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('close')}</button></div><div class="sheet-body">${body}</div>`;
    if (!sheet.open) sheet.showModal();
    onReady && onReady();
  }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

  function openPassage(n, i, version) {
    const p = Q(n).proofs[i];
    const v = version || set().version;
    let body = '';
    if (p.verses) {
      body += `<div class="toolbar" style="margin-bottom:.8rem"><span class="seg" role="group" aria-label="Version">${['bsb', 'kjv'].map((x) =>
        `<button type="button" data-passage="${n}:${i}:${x}" aria-pressed="${x === v}">${x.toUpperCase()}</button>`).join('')}</span></div>
        <div class="passage"><p>${p.verses[v].map(([num, t]) => (num === '…' ? '<span class="gap"> … </span>' : `<sup>${num}</sup>${rich(t)} `)).join('')}</p></div>`;
    } else body += `<p class="muted">${p.chapter ? 'This proof is a whole chapter (or a psalm’s title), too long to show here.' : 'This passage is too long to show here.'}</p>`;
    const lv = set().linkVersion;
    body += `<div class="sheet-actions"><a class="btn" href="${A.bibleLink(p.ref)}" target="_blank" rel="noopener">Read in the ${esc(lv)} ${icon('ext')}</a>
      <span class="muted" style="font-size:.92rem">at BibleGateway · <a href="#" data-act="settings">change version</a></span></div>
      <p class="muted" style="font-size:.92rem;margin:.9rem 0 0">Scripture proof for Q. ${n}.</p>`;
    openSheet(esc(p.ref), body);
  }

  // The first question of the week being viewed, for opening the comparison at the same place
  function viewingQuestion() {
    if (route.name !== 'week') return 1;
    const wk = W(Math.min(route.week, 52));
    return wk.questions[0] || W(wk.reviews[0]).questions[0];
  }
  function openSettings() {
    const s = set();
    openSheet('Settings', `
      <div class="setting"><span class="name">Catechism text</span>
        <div class="setting-row">${segHtml('text', [['modern', 'Modern'], ['original', '1647']], '')}
        <a class="ext" href="compare.html#q-${viewingQuestion()}" target="_blank" rel="noopener">Compare side by side ${icon('ext')}</a></div>
        <span class="hint">The modern edition lightly updates the 1647 wording and punctuation. The comparison opens in a new tab at the question you are reading.</span></div>
      <div class="setting"><span class="name">Verses and proofs</span>${segHtml('version', [['bsb', 'BSB'], ['kjv', 'KJV']], '')}
        <span class="hint">Berean Standard Bible or King James Version.</span></div>
      <div class="setting"><label class="name" for="linkv">Open Scripture links in</label>
        <select id="linkv" data-set-select="linkVersion">${A.LINK_VERSIONS.map(([v, name]) => `<option value="${v}" ${s.linkVersion === v ? 'selected' : ''}>${name} (${v})</option>`).join('')}</select>
        <span class="hint">Tapping a verse reference, or “Read in…” on a proof, opens the passage at BibleGateway in this translation.</span></div>
      <div class="setting"><span class="name">Typeface</span>
        <span class="seg" role="group" aria-label="Typeface">${[['sans', 'Source Sans', 'var(--sans)'], ['serif', 'Literata', 'var(--serif)']].map(([v, label, fam]) =>
          `<button type="button" data-set="font" data-value="${v}" aria-pressed="${s.font === v}" style="font-family:${fam}">${label}</button>`).join('')}</span>
        <span class="hint">Source Sans, a clean sans serif, or Literata, a serif designed for reading on screens.</span></div>
      <div class="setting"><span class="name">Appearance</span>${segHtml('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], '')}</div>
      <div class="setting setting-links"><a href="#/progress" data-act="close-sheet-nav">Progress, history, and backup ›</a>
        <a href="#" data-act="tour">Take the tour of this site ›</a></div>`);
  }

  // ---------- Search ----------
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'‘“”"]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  let index = null;
  function buildIndex() {
    index = DATA.questions.map((q) => ({ n: q.n, q: norm(q.q.modern + ' ' + q.q.original), all: norm([q.q.modern, q.a.modern, q.q.original, q.a.original].join(' ')) }));
  }
  function search(query) {
    const out = [];
    const raw = query.trim();
    if (!raw) return out;
    let m;
    if ((m = raw.match(/^(?:w|wk|week)\.?\s*(\d+)$/i)) || (m = raw.match(/^(\d+)$/))) {
      const n = +m[1];
      if (n >= 1 && n <= 53) out.push({ href: `#/week/${n}`, kind: 'Week', title: `Week ${n}`, sub: n === 53 ? 'Continued review' : `${weekLabel(n)} · ${S(W(n).section).title}` });
    }
    if ((m = raw.match(/^(?:q|question)\.?\s*(\d+)$/i)) || (m = raw.match(/^(\d+)$/))) {
      const n = +m[1];
      if (Q(n)) out.push({ href: `#/q/${n}`, kind: `Q. ${n}`, title: Q(n).q[set().text], sub: `Week ${Q(n).week}` });
    }
    const terms = norm(raw).split(' ').filter((t) => t.length > 1 && !/^\d+$/.test(t));
    if (!terms.length) return out;
    index || buildIndex();
    const hits = index.filter((e) => terms.every((t) => e.all.includes(t)))
      .map((e) => ({ e, score: terms.filter((t) => e.q.includes(t)).length }))
      .sort((a, b) => b.score - a.score || a.e.n - b.e.n).slice(0, 40);
    const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const hl = (s) => esc(s).replace(re, '<mark>$1</mark>');
    for (const { e } of hits) {
      const q = Q(e.n), txt = set().text;
      const inQ = terms.some((t) => norm(q.q[txt]).includes(t));
      out.push({ href: `#/q/${e.n}`, kind: `Q. ${e.n}`, title: hl(q.q[txt]), html: true, sub: (inQ ? '' : hl(snippet(q.a[txt], terms)) + ' · ') + `Week ${q.week}` });
    }
    return out;
  }
  function snippet(text, terms) {
    const low = text.toLowerCase();
    const i = Math.max(0, ...terms.map((t) => low.indexOf(t)).filter((x) => x >= 0).slice(0, 1));
    const start = Math.max(0, i - 40);
    return (start ? '…' : '') + text.slice(start, start + 110) + (start + 110 < text.length ? '…' : '');
  }
  function openSearch() {
    openSheet('Search', `<label class="visually-hidden" for="sq">Search by week, question number, or words</label>
      <input id="sq" class="search-input" type="search" placeholder="Week 14, Q. 33, or words like “justification”" autocomplete="off" enterkeyhint="search">
      <ul class="search-results" id="sr"></ul>`, () => {
      const input = $('#sq'), list = $('#sr');
      const show = () => {
        const res = search(input.value);
        list.innerHTML = res.map((r) => `<li><a href="${r.href}" data-act="close-sheet-nav"><span class="kind">${r.kind}</span> ${r.html ? r.title : esc(r.title)}<small>${r.html ? r.sub : esc(r.sub)}</small></a></li>`).join('')
          || (input.value.trim() ? '<li class="muted" style="padding:.6rem .25rem">Nothing found.</li>' : '<li class="muted" style="padding:.6rem .25rem">Type a week number, a question number, or words from the questions and answers (in either text).</li>');
      };
      input.addEventListener('input', show);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = $('a', list); if (a) { location.hash = a.getAttribute('href'); sheet.close(); } } });
      show();
      setTimeout(() => input.focus(), 50);
    });
  }

  // ---------- Plan ----------
  function reviewLine(w) {
    return W(w).reviews.map((r) => { const s = A.qRange(r).replace('Q. ', ''); return `<span class="nw">${r > w ? `(${s})` : s}</span>`; }).join(' · ');
  }
  let planView = 'catechism'; // or 'verses': the same plan for those who also memorize the verses
  function renderPlan() {
    const t0 = now(), rec = Progress.active, up = A.upcoming(A.today());
    // While getting ready the plan shows the coming year, with no week marked as this week
    const t = up ? { cycle: up.cycle, week: 0, contentWeek: 0, weeks: A.weeksInCycle(up.cycle) } : t0;
    const verses = planView === 'verses';
    const dash = (s) => s.replace(/(\d)-(\d)/g, '$1–$2');
    const dateOf = (w) => { const d = A.weekDates(t.cycle, w).start; return `${A.MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
    let rows = '';
    for (const sec of DATA.sections) {
      rows += `<tr class="sec"><th colspan="4"><span class="roman">${ROMAN[sec.n - 1]}</span>${esc(sec.title)}</th></tr>`;
      for (const w of sec.weeks) {
        const wk = W(w), miss = !up && missedWeeks().includes(w);
        let what, rev;
        if (verses) {
          what = wk.catchUp ? `Catch up or review (verses for ${A.catchUpRange(w)})`
            : wk.questions.flatMap((q) => Q(q).memory.map((m) => `<span class="pv"><span class="pvq">Q. ${q}</span> ${esc(dash(m.ref))}</span>`)).join('');
          rev = wk.catchUp ? '' : wk.reviews.map((r) => `<span class="nw">${r > w ? `(${r})` : r}</span>`).join(' · ');
        } else {
          what = wk.catchUp ? `Catch up or review (${A.catchUpRange(w)})` : A.qRange(w);
          rev = wk.catchUp ? '' : reviewLine(w);
        }
        rows += `<tr class="${wk.catchUp ? 'catch' : ''} ${w === t.contentWeek ? 'now' : ''}">
          <td class="wk"><a href="#/week/${w}">Week ${w}</a>${rec.learned[w] ? ' ' + icon('check', 'Learned') : miss ? ' <span class="ring" title="Not yet learned"></span>' : ''}</td>
          <td class="date">${dateOf(w)}</td>
          <td>${what}</td>
          <td class="rev">${rev}</td></tr>`;
      }
    }
    if (t.weeks === 53) rows += `<tr class="catch ${t.week === 53 ? 'now' : ''}"><td class="wk"><a href="#/week/53">Week 53</a></td><td class="date">${dateOf(53)}</td><td>Continued review</td><td></td></tr>`;
    const tabs = `<span class="seg" role="group" aria-label="Plan">${[['catechism', 'Catechism'], ['verses', 'Memory verses']].map(([v, l]) =>
      `<button type="button" data-act="plan-view" data-view="${v}" aria-pressed="${planView === v}">${l}</button>`).join('')}</span>`;
    main.innerHTML = `<header class="week-head"><p class="kicker">The study plan</p><h1>Fifty-Two Weeks</h1></header>
      <div class="prose">
        <p>The catechism’s 107 questions are spread over 48 study weeks, with a catch-up week after the Person and Offices of Christ, the Love for God, Sin and Redemption, and the Lord’s Prayer. The plan begins each year on the first Sunday of January; when a year has a fifty-third Sunday, it is another week of review.</p>
        <p>Each study week also reviews four earlier weeks, spaced one, four, sixteen and thirty-two study weeks back, so that every question comes around again through the year. A review in parentheses comes later in the catechism; skip it the first time through.</p>
        <h2>Memorizing the verses</h2>
        <p>For those who choose to memorize the Bible verses as well, the memory verse plan follows the same weeks: memorize the verses for each week’s questions, and go back over the verses of the same four review weeks.</p>
        <p>The catechism unfolds in a logical order: each answer builds on the ones before it, so learning it in sequence gives the whole a shape that is easier to remember. The verses, drawn from across Scripture to support individual answers, don’t follow that order and are harder to hold together on their own. So the first time through, focus on learning the questions and answers, and use the verses for reflection. Memorizing the verses comes more easily in a later year, when the catechism gives each one a place to fit.</p>
        <p class="row-actions"><a class="btn" href="study-plan.pdf" download>${icon('download')} Study plan (PDF)</a><a class="btn ghost" href="memory-verse-plan.pdf" download>${icon('download')} Memory verse plan (PDF)</a><button class="btn ghost" data-act="print">Print this page</button></p>
      </div>
      <div class="plan-tabs">${tabs}</div>
      <table class="plan-table">
        <thead><tr><th>Week</th><th class="date">${t.cycle}</th><th>${verses ? 'Verses' : 'Questions'}</th><th>${verses ? 'Review weeks' : 'Review'}</th></tr></thead>
        <tbody>${rows}</tbody></table>`;
    document.title = `The 52-week plan · ${DATA.title}`;
  }

  // ---------- Getting ready for the coming year ----------
  function renderReady() {
    const t = now(), up = A.upcoming(A.today());
    if (!up) { renderHome(); return; }
    const day = `${A.MONTHS[up.start.getMonth()]} ${up.start.getDate()}`;
    const when = up.days === 1 ? 'Tomorrow' : up.days < 7 ? 'This Sunday' : `In ${up.days} days`;
    main.innerHTML = `<header class="week-head ready-page"><p class="kicker">Getting ready</p><h1>The ${up.cycle} Plan Begins ${day}</h1>
        <p class="dates"><span>Sunday, ${day}, ${up.start.getFullYear()}</span><span class="pill">${when}</span></p></header>
      <div class="prose">
        <p>Over the coming year you’ll learn the Westminster Shorter Catechism: a few questions each week, with verses for reflection and a steady pattern of review. ${REFLECT}</p>
        <p class="row-actions"><button class="btn ghost" data-act="tour">Take the tour</button></p>
      </div>
      <h2 class="section-h">Your first week</h2>
      <p class="section-note">This is what the home page will show on ${day}.</p>
      ${homeCards(1, { preview: true, dates: A.fmtRange(A.weekDates(up.cycle, 1)) })}
      <div class="prose">
        <h2>Before you begin</h2>
        <ul class="ready-list">
          <li><b>Install it on your phone.</b> Add this site to your home screen and use it like an app. iPhone: Tap share, then <i>Add to Home Screen</i>. Android: open the browser menu and choose <i>Add to Home screen</i> or <i>Install app</i>.</li>
          <li><b>Look over the plan.</b> <a href="#/plan">The 52-week plan</a> shows what each week covers. <a href="study-plan.pdf" download>Download it as a PDF</a> to print.</li>
          <li><b>Choose your settings.</b> The modern or 1647 text, BSB or KJV verses, the typeface, and dark mode are all in <a href="#" data-act="settings">Settings</a>.</li>
        </ul>
        ${keepGoing()}
        <p class="muted">${A.readyMode() ? 'The current year is' : 'This week is'} in Week ${t.week}. <a href="#/week/${t.week}">See this week ›</a></p>
      </div>`;
    document.title = route.home ? 'Shorter Catechism' : `Getting ready · ${DATA.title}`; // as home, it names the home-screen app
  }

  // ---------- Progress ----------
  function renderProgress() {
    const t = now(), all = Progress.all, active = Progress.active;
    const records = [...all.records].reverse();
    const card = (rec) => {
      const ys = yearStats(rec);
      const catchDone = DATA.weeks.filter((w) => w.catchUp && rec.learned[w.n]).length;
      const missing = A.studyWeeks.filter((w) => !rec.learned[w.n]);
      const miss = missedWeeks(rec);
      const cells = DATA.weeks.map((w) => `<a href="#/week/${w.n}" class="${w.catchUp ? 'catch' : ''} ${rec.learned[w.n] ? 'learned' : ''} ${miss.includes(w.n) ? 'missed' : ''}" title="Week ${w.n}${w.catchUp ? ' (catch-up)' : ''}${rec.learned[w.n] ? ': ' + A.fmtDate(rec.learned[w.n]) : ''}">${w.n}</a>`).join('');
      const isActive = rec.id === active.id;
      return `<section class="record ${isActive ? 'active' : ''}">
        <h3>${esc(rec.name)} ${isActive ? '<span class="pill">Recording</span>' : ''}</h3>
        <p class="meta">Started ${A.fmtDate(rec.started)} · ${ys.learned} of ${ys.total} weeks learned · ${catchDone} of 4 catch-up weeks${isActive ? ' · ' + ys.pace.toLowerCase() : ''}</p>
        <div class="bar"><span style="width:${(100 * ys.learned) / ys.total}%"></span></div>
        <div class="grid52">${cells}</div>
        ${missing.length && missing.length < ys.total ? `<p class="gaps"><span class="muted">${isActive ? 'Not yet learned' : 'Not learned'}:</span> ${missing.map((w) => `<a href="#/week/${w.n}">${w.n}</a>`).join(', ')}</p>` : ''}
        <div class="row-actions">
          ${isActive ? '' : `<button class="btn ghost" data-act="activate" data-id="${rec.id}">Record here instead</button>`}
          <button class="btn ghost" data-act="rename" data-id="${rec.id}">Rename</button>
          ${all.records.length > 1 ? `<button class="btn ghost" data-act="delete" data-id="${rec.id}">Delete</button>` : ''}
        </div></section>`;
    };
    main.innerHTML = `<header class="week-head"><p class="kicker">Your progress</p><h1>Progress &amp; History</h1></header>
      <div class="prose"><p>Tick off each week in its checklist as you learn it and go back over its reviews. Progress is kept in a record for each year of study. When you’re ready to begin again (on the first Sunday of January, or whenever suits your own pace), start a new record. Earlier records are kept, so you can see which weeks were missed and fill those gaps.</p></div>
      <div class="row-actions"><button class="btn" data-act="new-record">Start a new record</button></div>
      <div class="records">${records.map(card).join('')}</div>
      <div class="legend"><span><i class="l"></i>Learned</span><span><i></i>Not yet</span><span><i class="m"></i>Not yet learned</span><span><i class="c"></i>Catch-up week</span></div>
      <h2 class="section-h">Backup</h2>
      <div class="prose"><p>Progress is saved only in this browser on this device. There are no accounts and nothing is sent anywhere. To move to a new phone, or to keep a copy, download a backup file and open it on the other device.</p></div>
      <div class="row-actions"><button class="btn ghost" data-act="export">${icon('download')} Download backup</button>
        <label class="btn ghost" style="cursor:pointer">Restore from backup<input type="file" accept="application/json,.json" data-act="import" class="visually-hidden"></label></div>`;
    document.title = `Progress · ${DATA.title}`;
  }

  // ---------- About ----------
  function renderAbout() {
    main.innerHTML = `<header class="week-head"><p class="kicker">About</p><h1>The Catechism in a Year</h1></header>
      <div class="prose">
        <p>The Westminster Shorter Catechism (1647) teaches the Christian faith in 107 questions and answers. This site takes you through all of it in a year: a few questions each week, with verses for reflection and a steady pattern of review.</p>
        <p class="row-actions"><button class="btn ghost" data-act="tour">Take the tour of this site</button></p>
        <h2>Each week</h2>
        <p>The site opens on a home page for the current week; weeks begin each Sunday. Open the week to learn its questions and answers, with a verse for reflection and the Scripture proofs that show where the catechism’s teaching comes from. Then work through the week’s checklist: learn the new questions and go back over four earlier weeks. ${REFLECT}</p>
        <h2>If you miss a week</h2>
        <p>${KEEP_GOING}</p>
        <h2>The texts</h2>
        <p>The <i>modern</i> text lightly updates the 1647 catechism’s archaic words, spelling and punctuation, changing as little as possible. The <i>1647</i> text is the catechism as first published. Switch between them, or open the two side by side, in Settings. The Ten Commandments in the modern text are the 1647 catechism’s own quotations, updated in the same way.</p>
        <p>Verses and Scripture proofs are shown in the Berean Standard Bible or the King James Version, both in the public domain. Every reference also opens at BibleGateway in the translation you choose in Settings. The Lord’s Prayer keeps its traditional form throughout.</p>
        <h2>Install on your phone</h2>
        <p>Add this site to your home screen and use it like an app.</p>
        <ul>
          <li><b>iPhone:</b> Tap share, then <i>Add to Home Screen</i></li>
          <li><b>Android:</b> open the browser menu and choose <i>Add to Home screen</i> or <i>Install app</i></li>
        </ul>
        <h2>AI Disclosure</h2>
        <p>An AI assistant wrote much of this site’s code and helped draft its instructions. AI created an initial draft of the modernized text of the Catechism, with the modernization approach defined by the author. The author then reviewed every change and made further revisions. Memory verses were hand-picked by the author.</p>
        <h2>Author</h2>
        <p><i>The Westminster Shorter Catechism in a Year</i> was created by Jacob Schroeder.</p>
        <h2>Copyright</h2>
        <p>© 2026 Jacob Schroeder. All rights reserved. This includes the one-year study plan, the modern edition of the catechism text, and the writing and design of this site. The 1647 text of the catechism, the Berean Standard Bible and the King James Version are in the public domain.</p>
        <p class="muted">Text last updated ${A.fmtDate(DATA.built)}.</p>
      </div>`;
    document.title = `About · ${DATA.title}`;
  }

  // ← and → step through the weeks on a week page
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || sheet.open) return;
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;
    const a = e.key === 'ArrowLeft' ? $('.week-step a:first-child') : e.key === 'ArrowRight' ? $('.week-step a:last-child') : null;
    if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); }
  });

  // ---------- Events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act],[data-set],[data-proof],[data-passage]');
    if (!t) return;
    if (t.dataset.set) { A.setSetting(t.dataset.set, t.dataset.value); if (sheet.open && $('.setting', sheet)) openSettings(); return; }
    if (t.dataset.proof) { const [n, i] = t.dataset.proof.split(':').map(Number); openPassage(n, i); return; }
    if (t.dataset.passage) { const [n, i, v] = t.dataset.passage.split(':'); openPassage(+n, +i, v); return; }
    const act = t.dataset.act;
    if (act === 'import') return;
    if (act !== 'close-sheet-nav') e.preventDefault();
    switch (act) {
      case 'learned': Progress.toggleLearned(+t.dataset.week); break;
      case 'reviewed': e.stopPropagation(); Progress.toggleReviewed(+t.dataset.week, +t.dataset.review); break;
      case 'close-side': closeSidebar(); break;
      case 'close-sheet': sheet.close(); break;
      case 'close-sheet-nav': sheet.close(); break;
      case 'settings': openSettings(); break;
      case 'tour': sheet.open && sheet.close(); window.Tour && window.Tour.start(); break;
      case 'print': window.print(); break;
      case 'plan-view': planView = t.dataset.view; renderPlan(); break;
      case 'dismiss-new': Progress.all.dismissed = now().cycle; localStorage.setItem('wsc.progress.v1', JSON.stringify(Progress.all)); render(); break;
      case 'new-record': {
        const name = prompt('Name for the new record (the old one is kept in your history):', String(A.planCycle()));
        if (name !== null) { Progress.startNewRecord(name.trim() || undefined); location.hash = '#/progress'; }
        break;
      }
      case 'activate': Progress.setActive(t.dataset.id); break;
      case 'rename': {
        const rec = Progress.all.records.find((r) => r.id === t.dataset.id);
        const name = prompt('Rename this record:', rec.name);
        if (name) Progress.rename(rec.id, name);
        break;
      }
      case 'delete': {
        const rec = Progress.all.records.find((r) => r.id === t.dataset.id);
        if (confirm(`Delete the record “${rec.name}”? Its progress cannot be recovered unless you have a backup.`)) Progress.remove(rec.id);
        break;
      }
      case 'export': {
        const blob = new Blob([Progress.exportJson()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `catechism-progress-${A.isoDate(A.today())}.json`;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        break;
      }
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.setSelect) A.setSetting(t.dataset.setSelect, t.value);
    if (t.dataset.setCheck) A.setSetting(t.dataset.setCheck, t.checked);
    if (t.dataset.act === 'import' && t.files[0]) {
      t.files[0].text().then((txt) => {
        if (!confirm('Replace the progress on this device with the backup?')) return;
        try { Progress.importJson(txt); alert('Progress restored.'); } catch (err) { alert(err.message); }
      });
    }
  });
  $('.menu-btn').addEventListener('click', openSidebar);
  scrim.addEventListener('click', closeSidebar);
  $('#search-btn').addEventListener('click', openSearch);
  $('#settings-btn').addEventListener('click', openSettings);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
    if (e.target.closest('input, textarea, select') || sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); }
  });

  go();
})();
