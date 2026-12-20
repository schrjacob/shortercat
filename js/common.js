// Shared by every page: settings, theme, calendar, progress store, text helpers.
(function () {
  'use strict';
  const DATA = window.WSC;
  const DAY = 864e5;

  // ---------- Settings ----------
  const SETTINGS_KEY = 'wsc.settings.v1';
  const DEFAULTS = { text: 'modern', version: 'bsb', linkVersion: 'ESV', firstYear: true, theme: 'auto', font: 'sans' };
  let settings = { ...DEFAULTS };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { /* fresh */ }
  // Source Sans became the default in December 2026: keep Literata only for someone who chose it
  if (!settings.fontChosen) settings.font = 'sans';
  // "First year through" became the default in December 2026: keep it off only for someone who turned it off
  if (!settings.firstYearChosen) settings.firstYear = true;
  const listeners = [];
  function setSetting(key, value) {
    settings[key] = value;
    if (key === 'font') settings.fontChosen = true;
    if (key === 'firstYear') settings.firstYearChosen = true;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ }
    if (key === 'theme' || key === 'font') applyTheme();
    listeners.forEach((fn) => fn(key, value));
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== SETTINGS_KEY) return;
    try { settings = { ...DEFAULTS, ...JSON.parse(e.newValue || '{}') }; } catch (err) { return; }
    if (!settings.fontChosen) settings.font = 'sans';
    if (!settings.firstYearChosen) settings.firstYear = true;
    applyTheme();
    listeners.forEach((fn) => fn('*'));
  });

  // ---------- Theme ----------
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.font = settings.font === 'serif' ? 'serif' : 'sans';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#132329' : '#1f4352';
  }
  media.addEventListener ? media.addEventListener('change', applyTheme) : media.addListener(applyTheme);
  applyTheme();

  // ---------- Calendar: the year begins on the first Sunday of January ----------
  const dayNum = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  const fromDayNum = (n) => { const u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
  function cycleStart(year) { const d = new Date(year, 0, 1); return new Date(year, 0, 1 + ((7 - d.getDay()) % 7)); }
  function weeksInCycle(year) { return (dayNum(cycleStart(year + 1)) - dayNum(cycleStart(year))) / 7; }
  function weekFor(date) {
    let cycle = date.getFullYear();
    if (dayNum(date) < dayNum(cycleStart(cycle))) cycle--;
    const week = Math.floor((dayNum(date) - dayNum(cycleStart(cycle))) / 7) + 1;
    return { cycle, week, contentWeek: Math.min(week, 52), weeks: weeksInCycle(cycle) };
  }
  // From the first Sunday of December until the next year begins, newcomers get ready for the coming year
  function upcoming(date) {
    const c = weekFor(date).cycle, dec = new Date(c, 11, 1);
    const from = new Date(c, 11, 1 + ((7 - dec.getDay()) % 7)), start = cycleStart(c + 1);
    if (dayNum(date) < dayNum(from) || dayNum(date) >= dayNum(start)) return null;
    return { cycle: c + 1, start, days: dayNum(start) - dayNum(date) };
  }
  // The year a new record belongs to: the coming one while getting ready, otherwise the current one
  const planCycle = () => { const d = today(); const u = upcoming(d); return u ? u.cycle : weekFor(d).cycle; };
  function today() {
    const q = new URLSearchParams(location.search).get('today'); // for testing: ?today=2027-01-03
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) { const [y, m, d] = q.split('-').map(Number); return new Date(y, m - 1, d); }
    return new Date();
  }
  function weekDates(cycle, week) {
    const start = fromDayNum(dayNum(cycleStart(cycle)) + (week - 1) * 7);
    return { start, end: fromDayNum(dayNum(start) + 6) };
  }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmtRange({ start, end }) {
    const a = `${MONTHS[start.getMonth()]} ${start.getDate()}`;
    const b = start.getMonth() === end.getMonth() ? `${end.getDate()}` : `${MONTHS[end.getMonth()]} ${end.getDate()}`;
    return `${a} – ${b}, ${end.getFullYear()}`;
  }
  const fmtDate = (iso, withYear = true) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${MONTHS[m - 1].slice(0, 3)} ${d}${withYear ? ', ' + y : ''}`;
  };
  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // ---------- Progress: one record per year of study, kept forever ----------
  const PROGRESS_KEY = 'wsc.progress.v1';
  function loadProgress() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null'); } catch (e) { /* ignore */ }
    if (!p || !Array.isArray(p.records) || !p.records.length) {
      p = { active: 'r1', records: [newRecord('r1', planCycle())] };
    }
    if (!p.records.some((r) => r.id === p.active)) p.active = p.records.at(-1).id;
    // A record with nothing marked moves on to the coming year by itself, so a newcomer is never asked to start a new one
    const a = p.records.find((r) => r.id === p.active), pc = planCycle();
    if (isEmpty(a) && a.cycle < pc && a.name === String(a.cycle)) Object.assign(a, { cycle: pc, name: String(pc), started: isoDate(today()) });
    return p;
  }
  const isEmpty = (r) => !Object.keys(r.learned).length && !Object.keys(r.reviewed).length;
  function newRecord(id, cycle) { return { id, name: `${cycle}`, cycle, started: isoDate(today()), learned: {}, reviewed: {} }; }
  let progress = loadProgress();
  const saveProgress = () => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
    listeners.forEach((fn) => fn('progress'));
  };
  window.addEventListener('storage', (e) => { if (e.key === PROGRESS_KEY) { progress = loadProgress(); listeners.forEach((fn) => fn('progress')); } });
  const Progress = {
    get all() { return progress; },
    get active() { return progress.records.find((r) => r.id === progress.active); },
    isLearned: (w, rec = Progress.active) => !!rec.learned[w],
    learnedOn: (w, rec = Progress.active) => rec.learned[w] || null,
    toggleLearned(w) {
      const r = Progress.active;
      if (r.learned[w]) delete r.learned[w]; else r.learned[w] = isoDate(today());
      saveProgress();
    },
    isReviewed: (w, rw) => !!(Progress.active.reviewed[w] || {})[rw],
    toggleReviewed(w, rw) {
      const r = Progress.active;
      const m = (r.reviewed[w] = r.reviewed[w] || {});
      if (m[rw]) delete m[rw]; else m[rw] = isoDate(today());
      if (!Object.keys(m).length) delete r.reviewed[w];
      saveProgress();
    },
    startNewRecord(name) {
      const cycle = planCycle();
      const id = 'r' + (Math.max(0, ...progress.records.map((r) => +r.id.slice(1) || 0)) + 1);
      const rec = newRecord(id, cycle);
      if (name) rec.name = name;
      else if (progress.records.some((r) => r.name === rec.name)) rec.name = `${cycle} (${progress.records.filter((r) => r.name.startsWith(String(cycle))).length + 1})`;
      progress.records.push(rec);
      progress.active = id;
      saveProgress();
      return rec;
    },
    rename(id, name) { const r = progress.records.find((x) => x.id === id); if (r && name.trim()) { r.name = name.trim(); saveProgress(); } },
    setActive(id) { progress.active = id; saveProgress(); },
    remove(id) {
      progress.records = progress.records.filter((r) => r.id !== id);
      if (!progress.records.length) progress.records.push(newRecord('r1', planCycle()));
      if (!progress.records.some((r) => r.id === progress.active)) progress.active = progress.records.at(-1).id;
      saveProgress();
    },
    exportJson: () => JSON.stringify({ app: 'wsc-in-a-year', exported: isoDate(today()), progress }, null, 2),
    importJson(text) {
      const obj = JSON.parse(text);
      const p = obj.progress || obj;
      if (!p || !Array.isArray(p.records) || !p.records.every((r) => r && r.id && r.learned && r.reviewed)) throw new Error('This file does not look like a progress export.');
      progress = p;
      if (!progress.records.some((r) => r.id === progress.active)) progress.active = progress.records.at(-1).id;
      saveProgress();
    },
  };

  // ---------- Data helpers ----------
  const Q = (n) => DATA.questions[n - 1];
  const W = (n) => DATA.weeks[n - 1];
  const S = (n) => DATA.sections[n - 1];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const studyWeeks = DATA.weeks.filter((w) => !w.catchUp);
  function qRange(w) {
    const qs = W(w).questions;
    if (!qs.length) return '';
    return qs.length > 1 ? `Q. ${qs[0]}–${qs.at(-1)}` : `Q. ${qs[0]}`;
  }
  function catchUpRange(w) {
    const r = W(w).reviews;
    return `Q. ${W(r[0]).questions[0]}–${W(r.at(-1)).questions.at(-1)}`;
  }

  // ---------- Text ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Escape, then set the divine name LORD (and GOD in "Lord GOD") in small capitals
  const rich = (s) => esc(s).replace(/\b(LORD|GOD)(?=\b|’)/g, (w) => `<span class="sc">${w[0]}${w.slice(1).toLowerCase()}</span>`);
  const LINK_VERSIONS = [['ESV', 'English Standard Version'], ['BSB', 'Berean Standard Bible'], ['KJV', 'King James Version'], ['NKJV', 'New King James Version'], ['NASB', 'New American Standard Bible'], ['CSB', 'Christian Standard Bible'], ['NIV', 'New International Version'], ['LSB', 'Legacy Standard Bible']];
  const bibleLink = (ref, version = settings.linkVersion) =>
    `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=${encodeURIComponent(version)}`;

  const ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/>',
    plan: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    compare: '<rect x="3.5" y="5" width="7.5" height="14" rx="1"/><rect x="13" y="5" width="7.5" height="14" rx="1"/>',
    progress: '<path d="M5 19V11M10 19V7M15 19v-5M20 19V4"/>',
    about: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h0"/>',
    today: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  };
  const icon = (name, label) => `<svg class="i" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${ICONS[name]}</svg>`;

  // ---------- Offline ----------
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  window.App = {
    DATA, settings: () => settings, setSetting, onChange: (fn) => listeners.push(fn),
    weekFor, today, upcoming, planCycle, isEmpty, cycleStart,
    readyMode: () => !!upcoming(today()) && isEmpty(Progress.active), weekDates, fmtRange, fmtDate, isoDate, weeksInCycle, MONTHS,
    Progress, Q, W, S, ROMAN, studyWeeks, qRange, catchUpRange,
    esc, rich, bibleLink, LINK_VERSIONS, icon,
  };
})();
