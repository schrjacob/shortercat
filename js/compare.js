// Side-by-side 1647 and modern texts, one row per question, opened at #q-N.
(function () {
  'use strict';
  const A = window.App;
  const { DATA, ROMAN, esc, rich } = A;
  const rows = document.getElementById('rows');
  const diffBox = document.getElementById('diff');
  const jump = document.getElementById('jump');
  diffBox.checked = localStorage.getItem('wsc.compare.diff') !== '0'; // on unless turned off

  // Word-level diff (longest common subsequence over words, ignoring case and punctuation for matching)
  const words = (s) => s.match(/\S+/g) || [];
  const key = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  function diff(a, b) {
    const x = words(a), y = words(b), n = x.length, m = y.length;
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      L[i][j] = key(x[i]) === key(y[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    // Tokens are [kind, html]; neighbors of the same kind share one mark
    const left = [], right = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && key(x[i]) === key(y[j])) {
        // Same word: mark it lightly when only its punctuation or capitals changed
        left.push(['', rich(x[i])]);
        right.push([x[i] === y[j] ? '' : 'p', rich(y[j])]);
        i++; j++;
      } else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) right.push(['ins', rich(y[j++])]);
      else left.push(['del', rich(x[i++])]);
    }
    const join = (toks) => {
      let out = '';
      toks.forEach(([k, h], idx) => {
        const prev = idx ? toks[idx - 1][0] : null, next = toks[idx + 1] ? toks[idx + 1][0] : null;
        const tag = k === 'p' ? 'ins' : k, open = k === 'p' ? '<ins class="p">' : `<${k}>`;
        out += (idx ? ' ' : '') + (k && k !== prev ? open : '') + h + (k && k !== next ? `</${tag}>` : '');
      });
      return out;
    };
    return [join(left), join(right)];
  }

  function render() {
    const on = diffBox.checked;
    let html = '', sec = 0;
    for (const q of DATA.questions) {
      if (q.section !== sec) {
        sec = q.section;
        html += `<div class="csec"><span class="caps" style="color:var(--gold-text)">${ROMAN[sec - 1]}</span> ${esc(DATA.sections[sec - 1].title)}</div>`;
      }
      let [oq, mq] = [rich(q.q.original), rich(q.q.modern)], [oa, ma] = [rich(q.a.original), rich(q.a.modern)];
      if (on) { [oq, mq] = diff(q.q.original, q.q.modern); [oa, ma] = diff(q.a.original, q.a.modern); }
      html += `<div class="crow ${on ? 'diff' : ''}" id="q-${q.n}">
        <div><p class="q"><span class="n">Q. ${q.n}</span>${oq}</p><p class="a">${oa}</p></div>
        <div><p class="q"><span class="n">Q. ${q.n}</span>${mq}</p><p class="a">${ma}</p><p style="margin:.3rem 0 0;font-size:.9rem"><a href="index.html#/q/${q.n}">Week ${q.week} ›</a></p></div>
      </div>`;
    }
    rows.innerHTML = html;
  }
  function target() {
    const m = location.hash.match(/^#q-(\d+)$/);
    document.querySelectorAll('.crow.target').forEach((e) => e.classList.remove('target'));
    if (!m) return;
    const el = document.getElementById('q-' + m[1]);
    if (el) { el.classList.add('target'); el.scrollIntoView({ block: 'start' }); jump.value = m[1]; }
  }
  jump.innerHTML = DATA.questions.map((q) => `<option value="${q.n}">Q. ${q.n}</option>`).join('');
  jump.addEventListener('change', () => { location.hash = '#q-' + jump.value; });
  diffBox.addEventListener('change', () => {
    localStorage.setItem('wsc.compare.diff', diffBox.checked ? '1' : '0');
    const top = [...document.querySelectorAll('.crow')].find((r) => r.getBoundingClientRect().bottom > 120);
    render();
    if (top) document.getElementById(top.id).scrollIntoView({ block: 'start' });
  });
  window.addEventListener('hashchange', target);
  render();
  requestAnimationFrame(target);
})();
