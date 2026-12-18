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

  // ---------- Routing ----------
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    let m;
    if ((m = h.match(/^week\/(\d+)$/)) && +m[1] >= 1 && +m[1] <= 53) return { name: 'week', week: +m[1] };
    if ((m = h.match(/^q\/(\d+)$/)) && Q(+m[1])) return { name: 'week', week: Q(+m[1]).week, focusQ: +m[1] };
    if (['plan', 'progress', 'about', 'ready'].includes(h)) return { name: h };
    return { name: 'week', week: now().week, home: true };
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
    if (route.name === 'ready' || (route.home && A.readyMode())) renderReady();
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
      <span class="memory-label">${q.memory.length > 1 ? 'Memory verses' : 'Memory verse'}</span>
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

    // A new calendar year has begun, but the family decides when to start a new record
    if (rec.cycle < t.cycle && Progress.all.dismissed !== t.cycle && (route.home || isCurrent)) {
      html += `<div class="notice">A new year of the catechism began on ${A.fmtRange(A.weekDates(t.cycle, 1)).split(' –')[0]}. Your progress is still being recorded in <b>${esc(rec.name)}</b>. Start a new record whenever your family is ready; the old one stays in your history.
        <div class="row-actions"><button class="btn" data-act="new-record">Start ${t.cycle}</button><button class="btn ghost" data-act="dismiss-new">Not yet</button></div></div>`;
    }

    const prev = n > 1 ? n - 1 : null, next = n < 52 || (n === 52 && t.weeks === 53) ? n + 1 : null;
    const step = (to, dir) => to
      ? `<a class="iconbtn" href="#/week/${to}" aria-label="${dir === 'left' ? 'Previous' : 'Next'} week (Week ${to})" title="Week ${to}">${A.icon(dir)}</a>`
      : `<span class="iconbtn off" aria-hidden="true">${A.icon(dir)}</span>`;
    html += `<header class="week-head">
      <p class="kicker">${ROMAN[sec.n - 1]} · ${esc(sec.title)}</p>
      <div class="week-title"><h1>Week ${n}${n === 53 ? ' <span class="muted" style="font-size:.55em">continued review</span>' : ''}</h1>
        <nav class="week-step" aria-label="Previous and next week">${step(prev, 'left')}${step(next, 'chev')}</nav></div>
      <p class="dates">${dates ? `<span>${dates}</span>` : ''}${isCurrent ? '<span class="pill">This week</span>' : A.readyMode() ? '<a href="#/">Back to Getting ready ›</a>' : `<a href="#/">Go to this week (Week ${t.week}) ›</a>`}</p>
    </header>`;
    if (up && !A.readyMode() && isCurrent) html += `<p class="notice">The ${up.cycle} year begins on Sunday, ${A.MONTHS[up.start.getMonth()]} ${up.start.getDate()}. <a href="#/ready">Getting ready ›</a></p>`;

    if (n === 53) html += `<p class="section-note">This year has a fifty-third Sunday. Use it as a second catch-up week: go back over the questions from the end of the catechism, or anything your family has not yet learned.</p>`;

    if (!wk.catchUp) {
      html += wk.questions.map((q) => qaHtml(q)).join('');
      html += completeHtml(cw, false);
      html += reviewSection(cw);
    } else {
      const first = W(wk.reviews[0]).questions[0], last = W(wk.reviews.at(-1)).questions.at(-1);
      if (n !== 53) html += `<p class="section-note">No new questions this week. Catch up on any week you have not finished, then go back over the questions since the last catch-up week: Q. ${first}–${last}.</p>`;
      html += `<ul class="review-list">${wk.reviews.map((r) => reviewItem(cw, r, false)).join('')}</ul>`;
      html += completeHtml(cw, true);
    }

    html += `<nav class="weeknav" aria-label="Weeks">
      ${prev ? `<a class="prev" href="#/week/${prev}"><small>‹ Previous</small>Week ${prev} · ${esc(weekLabel(Math.min(prev, 52)))}</a>` : ''}
      ${next ? `<a class="next" href="#/week/${next}"><small>Next ›</small>Week ${next} · ${esc(weekLabel(Math.min(next, 52)))}</a>` : ''}
    </nav>`;
    main.innerHTML = html;
    document.title = `Week ${n} · ${DATA.title}`;
  }

  function completeHtml(w, catchUp) {
    const on = Progress.learnedOn(w);
    const past = Progress.all.records.filter((r) => r.id !== Progress.active.id && r.learned[w]);
    const history = past.length ? `<small class="history-note">${catchUp ? 'Completed' : 'Learned'} in ${past.map((r) => `${esc(r.name)} (${A.fmtDate(r.learned[w], false)})`).join(', ')}</small>` : '';
    if (on) {
      return `<div class="complete is-done"><span class="check">${icon('check')}</span><div class="msg">${catchUp ? 'Catch-up week complete' : 'This week’s questions are learned'}<small>Marked ${A.fmtDate(on)} in ${esc(Progress.active.name)}</small>${history}</div>
        <button class="btn ghost" data-act="learned" data-week="${w}">Undo</button></div>`;
    }
    return `<div class="complete"><span class="check"></span><div class="msg">${catchUp ? 'Finished catching up?' : 'Has your household learned this week’s questions?'}${history}</div>
      <button class="btn" data-act="learned" data-week="${w}">${catchUp ? 'Mark complete' : 'Mark as learned'}</button></div>`;
  }

  function reviewSection(w) {
    const wk = W(w);
    const first = set().firstYear;
    const items = wk.reviews.filter((r) => !(first && r > w));
    const done = items.filter((r) => Progress.isReviewed(w, r)).length;
    let html = `<h2 class="section-h">Review</h2>
      <p class="section-note">Go back over these earlier weeks, spaced one, four, sixteen and thirty-two study weeks back. ${items.length ? `${done} of ${items.length} reviewed.` : ''}</p>`;
    if (!items.length) return html + '<p class="muted">Nothing to review yet on a first time through.</p>';
    html += `<ul class="review-list">${items.map((r) => reviewItem(w, r, r > w)).join('')}</ul>`;
    const hidden = wk.reviews.length - items.length;
    if (hidden) html += `<p class="section-note" style="margin-top:.8rem">${plural(hidden, 'later week')} hidden because “First year through” is on.</p>`;
    return html;
  }
  function reviewItem(w, r, later) {
    const on = Progress.isReviewed(w, r);
    const rw = W(r);
    return `<li class="${later ? 'later' : ''} ${on ? 'is-done' : ''}"><details data-key="rv-${w}-${r}">
      <summary>
        <button type="button" class="togglecheck" data-act="reviewed" data-week="${w}" data-review="${r}" aria-pressed="${on}" aria-label="Mark Week ${r} reviewed"><span class="check">${icon('check')}</span></button>
        <span class="rv-title">Week ${r} · ${A.qRange(r)}<small>${later ? 'Not yet studied on a first time through' : esc(S(rw.section).title)}</small></span>
        <span class="chev">${icon('chev')}</span>
      </summary>
      <div class="rv-body">${rw.questions.map((q) => qaHtml(q, { idPrefix: `rv${w}-q-` })).join('')}
        <p><a href="#/week/${r}">Open Week ${r} ›</a></p></div>
    </details></li>`;
  }

  // ---------- Sidebar ----------
  function sectionStats(sec, rec = Progress.active) {
    const study = sec.weeks.filter((w) => !W(w).catchUp);
    return { total: study.length, learned: study.filter((w) => rec.learned[w]).length };
  }
  function yearStats(rec = Progress.active) {
    const learned = A.studyWeeks.filter((w) => rec.learned[w.n]).length;
    const t = now();
    let pace = 'At your own pace';
    if (rec.cycle > t.cycle) { const s = A.cycleStart(rec.cycle); pace = `Begins ${A.MONTHS[s.getMonth()]} ${s.getDate()}`; }
    else if (rec.cycle === t.cycle) {
      // Count only the weeks since this record began, so a family starting mid-year is not "behind"
      const [sy, sm, sd] = rec.started.split('-').map(Number);
      const s = A.weekFor(new Date(sy, sm - 1, sd));
      const from = s.cycle === t.cycle ? s.contentWeek : 1;
      const expected = A.studyWeeks.filter((w) => w.n >= from && w.n < t.contentWeek).length;
      const d = learned - expected;
      pace = d === 0 ? 'On pace with the calendar' : d > 0 ? `${plural(d, 'week')} ahead of the calendar` : `${plural(-d, 'week')} behind the calendar`;
    }
    return { learned, total: A.studyWeeks.length, pace };
  }
  function renderSidebar() {
    const t = now(), rec = Progress.active, ys = yearStats();
    const viewing = route.name === 'week' ? Math.min(route.week, 52) : null;
    const viewSec = viewing ? W(viewing).section : W(t.contentWeek).section;
    const text = set().text;
    let html = `<div class="close-row"><button class="iconbtn" data-act="close-side" aria-label="Close contents">${icon('close')}</button></div>
    <div class="side-block">
      <h2 class="side-title">Progress · ${esc(rec.name)}</h2>
      <div class="yearbar"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${ys.total}" aria-valuenow="${ys.learned}" aria-label="Weeks learned"><span style="width:${(100 * ys.learned) / ys.total}%"></span></div>
      <div class="stat"><span>${ys.learned} of ${ys.total} weeks learned</span></div><div class="pace">${ys.pace}</div></div>
    </div>
    <ol class="toc">`;
    for (const sec of DATA.sections) {
      const st = sectionStats(sec);
      html += `<li class="${sec.n === viewSec ? 'current-sec' : ''}"><details data-key="toc-${sec.n}" ${sec.n === viewSec ? 'open' : ''}>
        <summary><span class="roman">${ROMAN[sec.n - 1]}</span><span class="sec-name">${esc(sec.title)}</span><span class="sec-count lining">${st.learned}/${st.total}</span>
        <span class="sec-bar"><span class="bar thin"><span style="width:${(100 * st.learned) / st.total}%"></span></span></span></summary>
        <ol>${sec.weeks.map((w) => {
          const wk = W(w), done = !!rec.learned[w];
          const qs = wk.questions.map((q) => `<span>${q}. ${esc(Q(q).q[text])}</span>`).join('');
          return `<li class="wk ${w === viewing && route.week !== 53 ? 'viewing' : ''}"><a href="#/week/${w}" ${w === viewing ? 'aria-current="page"' : ''}>
            <span class="mark">${done ? icon('check', 'Learned') : ''}</span>
            <span class="wk-name">Week ${w} <small>${esc(weekLabel(w))}</small>${w === t.contentWeek ? `<span class="now">${t.week === 53 ? 'week 53' : 'this week'}</span>` : ''}</span>
            ${qs ? `<span class="qs">${qs}</span>` : ''}</a></li>`;
        }).join('')}
        ${sec.n === 12 && t.weeks === 53 ? `<li class="wk ${route.week === 53 ? 'viewing' : ''}"><a href="#/week/53"><span class="mark"></span><span class="wk-name">Week 53 <small>Continued review</small>${t.week === 53 ? '<span class="now">this week</span>' : ''}</span></a></li>` : ''}
        </ol></details></li>`;
    }
    html += `</ol>
    <ul class="side-links">
      <li><a href="#/">${icon('today')} This week</a></li>
      <li><a href="#/plan">${icon('plan')} The 52-week plan</a></li>
      <li><a href="#/progress">${icon('progress')} Progress &amp; history</a></li>
      <li><a href="compare.html#q-${viewing ? (W(viewing).questions[0] || 1) : 1}" target="_blank" rel="noopener">${icon('compare')} Compare 1647 &amp; modern ${icon('ext')}</a></li>
      <li><a href="#/about">${icon('about')} About</a></li>
    </ul>`;
    const keep = sidebar.scrollTop;
    sidebar.innerHTML = html;
    sidebar.scrollTop = keep;
    // Keep the week being viewed in sight in the index
    const cur = $('.toc .viewing', sidebar);
    if (cur && (cur.offsetTop < sidebar.scrollTop + 40 || cur.offsetTop + cur.offsetHeight > sidebar.scrollTop + sidebar.clientHeight - 40)) {
      sidebar.scrollTop = cur.offsetTop - sidebar.clientHeight / 3;
    }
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
      <div class="setting"><span class="name">Memory verses and proofs</span>${segHtml('version', [['bsb', 'BSB'], ['kjv', 'KJV']], '')}
        <span class="hint">Berean Standard Bible or King James Version.</span></div>
      <div class="setting"><label class="name" for="linkv">Open Scripture links in</label>
        <select id="linkv" data-set-select="linkVersion">${A.LINK_VERSIONS.map(([v, name]) => `<option value="${v}" ${s.linkVersion === v ? 'selected' : ''}>${name} (${v})</option>`).join('')}</select>
        <span class="hint">Tapping a memory-verse reference, or “Read in…” on a proof, opens the passage at BibleGateway in this translation.</span></div>
      <div class="setting"><label class="switch"><input type="checkbox" data-set-check="firstYear" ${s.firstYear ? 'checked' : ''}><span>First year through</span></label>
        <span class="hint">Hide reviews of weeks later in the catechism, which have not been studied yet the first time through.</span></div>
      <div class="setting"><span class="name">Typeface</span>
        <span class="seg" role="group" aria-label="Typeface">${[['serif', 'Literata', 'var(--serif)'], ['sans', 'Source Sans', 'var(--sans)']].map(([v, label, fam]) =>
          `<button type="button" data-set="font" data-value="${v}" aria-pressed="${s.font === v}" style="font-family:${fam}">${label}</button>`).join('')}</span>
        <span class="hint">Literata, a serif designed for reading on screens, or Source Sans, a clean sans serif.</span></div>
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
  function renderPlan() {
    const t0 = now(), rec = Progress.active, up = A.upcoming(A.today());
    // While getting ready the plan shows the coming year, with no week marked as this week
    const t = up ? { cycle: up.cycle, week: 0, contentWeek: 0, weeks: A.weeksInCycle(up.cycle) } : t0;
    let rows = '';
    for (const sec of DATA.sections) {
      rows += `<tr class="sec"><th colspan="4"><span class="roman">${ROMAN[sec.n - 1]}</span>${esc(sec.title)}</th></tr>`;
      for (const w of sec.weeks) {
        const wk = W(w);
        const d = A.weekDates(t.cycle, w).start;
        rows += `<tr class="${wk.catchUp ? 'catch' : ''} ${w === t.contentWeek ? 'now' : ''}">
          <td class="wk"><a href="#/week/${w}">Week ${w}</a>${rec.learned[w] ? ' ' + icon('check', 'Learned') : ''}</td>
          <td class="date">${A.MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}</td>
          <td>${wk.catchUp ? `Catch up or review (${A.catchUpRange(w)})` : A.qRange(w)}</td>
          <td class="rev">${wk.catchUp ? '' : reviewLine(w)}</td></tr>`;
      }
    }
    if (t.weeks === 53) rows += `<tr class="catch ${t.week === 53 ? 'now' : ''}"><td class="wk"><a href="#/week/53">Week 53</a></td><td class="date">${(() => { const d = A.weekDates(t.cycle, 53).start; return `${A.MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; })()}</td><td>Continued review</td><td></td></tr>`;
    main.innerHTML = `<header class="week-head"><p class="kicker">The study plan</p><h1>Fifty-Two Weeks</h1></header>
      <div class="prose">
        <p>The catechism’s 107 questions are spread over 48 study weeks, with a catch-up week after the Person and Offices of Christ, the Love for God, Sin and Redemption, and the Lord’s Prayer. The year begins on the first Sunday of January; when a year has a fifty-third Sunday, it is another week of review.</p>
        <p>Each study week also reviews four earlier weeks, spaced one, four, sixteen and thirty-two study weeks back, so that every question comes around again through the year. A review in parentheses comes later in the catechism; skip it the first time through.</p>
        <p class="row-actions"><a class="btn" href="study-plan.pdf" download>${icon('download')} Download the plan (PDF)</a><button class="btn ghost" data-act="print">Print this page</button></p>
      </div>
      <table class="plan-table">
        <thead><tr><th>Week</th><th class="date">${t.cycle}</th><th>Questions</th><th>Review</th></tr></thead>
        <tbody>${rows}</tbody></table>`;
    document.title = `The 52-week plan · ${DATA.title}`;
  }

  // ---------- Getting ready for the coming year ----------
  function renderReady() {
    const t = now(), up = A.upcoming(A.today());
    if (!up) { renderWeek(t.week); return; }
    const day = `${A.MONTHS[up.start.getMonth()]} ${up.start.getDate()}`;
    const when = up.days === 1 ? 'Tomorrow' : up.days < 7 ? 'This Sunday' : `In ${up.days} days`;
    main.innerHTML = `<header class="week-head ready-page"><p class="kicker">Getting ready</p><h1>The ${up.cycle} Year Begins ${day}</h1>
        <p class="dates"><span>Sunday, ${day}, ${up.start.getFullYear()}</span><span class="pill">${when}</span></p></header>
      <div class="prose">
        <p>Over the coming year your household will learn the Westminster Shorter Catechism together: a few questions each week, a Scripture memory verse for each, and a steady pattern of review. Week 1 begins on Sunday, ${day}, with Questions ${A.qRange(1).replace(/^Q\. /, '')}.</p>
        <p class="row-actions"><a class="btn" href="#/week/1">Preview Week 1</a><button class="btn ghost" data-act="tour">Take the tour</button></p>
        <h2>Before you begin</h2>
        <ul class="ready-list">
          <li><b>Install it on your phone.</b> Add this site to your home screen and use it like an app. iPhone: Tap share, then <i>Add to Home Screen</i>. Android: open the browser menu and choose <i>Add to Home screen</i> or <i>Install app</i>.</li>
          <li><b>Look over the plan.</b> <a href="#/plan">The 52-week plan</a> shows what each week covers. <a href="study-plan.pdf" download>Download it as a PDF</a> to print.</li>
          <li><b>Choose your settings.</b> The modern or 1647 text, BSB or KJV verses, the typeface, and dark mode are all in <a href="#" data-act="settings">Settings</a>.</li>
        </ul>
        <p class="muted">${A.readyMode() ? 'The current year is' : 'This week is'} in Week ${t.week}. <a href="#/week/${t.week}">See this week ›</a></p>
      </div>`;
    document.title = `Getting ready · ${DATA.title}`;
  }

  // ---------- Progress ----------
  function renderProgress() {
    const t = now(), all = Progress.all, active = Progress.active;
    const records = [...all.records].reverse();
    const card = (rec) => {
      const ys = yearStats(rec);
      const catchDone = DATA.weeks.filter((w) => w.catchUp && rec.learned[w.n]).length;
      const missing = A.studyWeeks.filter((w) => !rec.learned[w.n]);
      const cells = DATA.weeks.map((w) => `<a href="#/week/${w.n}" class="${w.catchUp ? 'catch' : ''} ${rec.learned[w.n] ? 'learned' : ''}" title="Week ${w.n}${w.catchUp ? ' (catch-up)' : ''}${rec.learned[w.n] ? ': ' + A.fmtDate(rec.learned[w.n]) : ''}">${w.n}</a>`).join('');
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
    main.innerHTML = `<header class="week-head"><p class="kicker">Your household</p><h1>Progress &amp; History</h1></header>
      <div class="prose"><p>Mark each week as learned from its page, and tick off its review weeks as you go. Progress is kept in a record for each year of study. When your family is ready to begin again (on the first Sunday of January, or whenever suits your own pace), start a new record. Earlier records are kept, so you can see which weeks were missed and fill those gaps.</p></div>
      <div class="row-actions"><button class="btn" data-act="new-record">Start a new record</button></div>
      <div class="records">${records.map(card).join('')}</div>
      <div class="legend"><span><i class="l"></i>Learned</span><span><i></i>Not yet</span><span><i class="c"></i>Catch-up week</span></div>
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
        <p>The Westminster Shorter Catechism (1647) teaches the Christian faith in 107 questions and answers. This site takes a household through all of it in a year: a few questions each week, a Scripture memory verse for each, and a steady pattern of review.</p>
        <p class="row-actions"><button class="btn ghost" data-act="tour">Take the tour of this site</button></p>
        <h2>Each week</h2>
        <p>The site opens on the current week, beginning each Sunday. Learn the week’s questions and answers together, along with the memory verses, and use the Scripture proofs to see where the catechism’s teaching comes from. Then go back over the four review weeks listed below. Mark the week as learned and tick off the reviews as you finish them.</p>
        <h2>The texts</h2>
        <p>The <i>modern</i> text lightly updates the 1647 catechism’s archaic words, spelling and punctuation, changing as little as possible. The <i>1647</i> text is the catechism as first published. Switch between them, or open the two side by side, in Settings. The Ten Commandments in the modern text are the 1647 catechism’s own quotations, updated in the same way.</p>
        <p>Memory verses and Scripture proofs are shown in the Berean Standard Bible or the King James Version, both in the public domain. Every reference also opens at BibleGateway in the translation you choose in Settings. The Lord’s Prayer keeps its traditional form throughout.</p>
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
    if (route.name === 'week' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const n = route.week + (e.key === 'ArrowLeft' ? -1 : 1);
      if (n >= 1 && (n <= 52 || (n === 53 && now().weeks === 53))) location.hash = `#/week/${n}`;
    }
  });

  go();
})();
