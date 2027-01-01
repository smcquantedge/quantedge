// MAQS site. Every figure comes pre-computed in data.js (QE); this file only draws it.
const $ = id => document.getElementById(id);
// user, 01-01-2027: the first five months ran on two assets, which is why 2022 looks weaker
const NOTE_2022 = 'January to May 2022: the portfolio was 90% equity and 10% gold, so returns for 2022 may look lower than in later years.';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const pct = (x, d = 1, sign = true) => (x < 0 ? '−' : sign ? '+' : '') + Math.abs(x * 100).toFixed(d) + '%';
const inr = x => '₹' + Math.round(x).toLocaleString('en-IN');
const monthName = m => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const IDX = Object.keys(QE.monthly.idx);                       // NIFTY 50, NIFTY 500, BSE 500
const COL = { MAQS: css('--s-maqs'), 'NIFTY 50': css('--s-n50'), 'NIFTY 500': css('--s-n500'), 'BSE 500': css('--s-bse') };

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
// cell = string | {t: text, c: class, s: small grey suffix}
function table(id, head, rows, rowCls = () => '') {
  const t = $(id); t.replaceChildren();
  const hr = t.createTHead().insertRow();
  head.forEach(h => hr.appendChild(el('th', h)));
  const tb = t.createTBody();
  rows.forEach((r, i) => {
    const tr = tb.insertRow(); tr.className = rowCls(i);
    r.forEach(c => {
      const o = typeof c === 'object' && c ? c : { t: c };
      const td = el('td', o.t, o.c);
      if (o.s) td.appendChild(el('small', o.s));
      if (o.bg) { td.style.background = o.bg; td.style.color = o.fg; }
      if (o.m) { td.dataset.m = o.m; td.tabIndex = 0; td.setAttribute('role', 'button'); td.classList.add('mcell'); td.title = 'Open the ' + monthName(o.m) + ' portfolio'; }
      tr.appendChild(td);
    });
  });
}
const signed = x => ({ t: pct(x), c: x < 0 ? 'neg' : 'pos' });
const negIf = s => ({ t: s, c: s[0] === '−' ? 'neg' : '' });

// ---- header, hero, calculator
$('asof').textContent = 'Data to ' + QE.asof;
$('full').textContent = QE.full; $('name').textContent = QE.name; $('tag').textContent = QE.tag; $('desc').textContent = QE.desc;
$('disc').textContent = QE.disclaimer;
function calc() {
  const a = +$('amt').value.replace(/\D/g, '') || 0;
  $('calc-v').textContent = inr(a * QE.growth);
  $('calc-s').textContent = 'Profit ' + inr(a * (QE.growth - 1)) + ' · ' + QE.period + ' · back-tested, profit reinvested';
}
$('amt').addEventListener('input', e => {
  const a = e.target.value.replace(/\D/g, '').slice(0, 12);
  e.target.value = a ? (+a).toLocaleString('en-IN') : '';
  calc();
});
calc();

// ---- overview tables
QE.tiles.forEach(([v, l]) => {
  const d = el('div'); d.appendChild(el('b', v, v[0] === '−' ? 'neg' : '')); d.appendChild(el('span', l)); $('kpi').appendChild(d);
});
table('t-cmp', ['', 'Absolute return', 'Average annual return', 'Max DD', 'Volatility', 'Sharpe', 'Correlation'],
  QE.cmp.map(r => r.map((c, j) => j === 3 ? { t: c, c: 'neg' } : c)), i => i ? '' : 'me');
$('cmp-note').textContent = QE.period + '. Correlation of ' + QE.name + '’s monthly returns with each index.';
table('t-trail', ['Period', QE.name, ...IDX, 'vs NIFTY 500'],
  QE.trail.map(r => [{ t: r.period, s: [/^\d/.test(r.period) ? '' : r.months + ' months', r.pa != null ? pct(r.pa, 1, false) + ' a year' : ''].filter(Boolean).join(' · ') },
    signed(r.maqs), ...r.idx.map(signed), signed(r.maqs - r.idx[IDX.indexOf('NIFTY 500')])]));
$('trail-note').textContent = 'Completed months to ' + QE.asof + ', profit reinvested every month.';
QE.feats.forEach(([a, t]) => { const d = el('div'); d.appendChild(el('b', a)); d.appendChild(el('p', t)); $('feat').appendChild(d); });

// ---- monthly grid
let basis = 'cal', yearChart = null;                       // calendar year | financial year (April to March)
function drawYears() {
  const M = QE.monthly, by = Object.fromEntries(M.months.map((m, i) => [m, M.maqs[i]])), Y = QE.years[basis];
  const heads = basis === 'cal' ? MON : [...MON.slice(3), ...MON.slice(0, 3)], word = basis === 'cal' ? 'Calendar-year' : 'Financial-year';
  table('t-grid', ['Year', ...heads, 'Year', ...IDX], Y.map(o => [o.label + (o.part ? '*' : ''),
    ...o.keys.map(m => {
      const v = m == null ? null : by[m];
      if (v == null) return { t: '–', c: 'na' };
      if (v < 0) return { t: pct(v, 1, false), bg: '#fbe4e1', fg: '#b42318', m };
      const a = Math.min(v / .12, 1) * .55 + .08;
      return { t: pct(v, 1, false), bg: `rgba(18,163,138,${a.toFixed(2)})`, fg: a > .4 ? '#fff' : '#1d2130', m };
    }),
    { t: pct(o.ret[0], 1, false), c: 'yr' + (o.ret[0] < 0 ? ' neg' : '') },
    ...o.ret.slice(1).map(v => ({ t: pct(v, 1, false), c: 'ix' + (v < 0 ? ' neg' : '') }))]));
  $('grid-note').textContent = '* Part year. Year = the months compounded. Index columns: price change over the same months. ' + NOTE_2022;
  const row = o => [o.label + (o.part ? '*' : ''), ...o.ret.map(signed), ...o.dd.map((v, k) => ({ t: pct(v, 1, false), c: (v < 0 ? 'neg' : '') + (k ? '' : ' sep') }))];
  table('t-years', ['Year', QE.name, ...IDX, QE.name + ' max DD', ...IDX.map(n => n + ' max DD')], [...Y.map(row), row(QE.years.total)], k => k === Y.length ? 'tot' : '');
  $('year-h').textContent = word + ' returns';
  $('years-h').textContent = word + ' returns and drawdown';
  $('years-note').textContent = 'Return for the year, and max DD: the largest fall from a peak within that year. ' + (basis === 'fy' ? 'Financial year = April to March. ' : '') + '* Part year.';
  if (yearChart) {
    yearChart.data.labels = Y.map(o => o.label.replace('FY ', ''));
    yearChart.data.datasets[0].data = Y.map(o => o.ret[0] * 100);
    yearChart.data.datasets[1].data = Y.map(o => o.ret[1 + IDX.indexOf('NIFTY 500')] * 100);
    yearChart.update();
  }
}
drawYears();
document.querySelectorAll('#basis button').forEach(b => b.addEventListener('click', () => {
  basis = b.dataset.basis;
  document.querySelectorAll('#basis button').forEach(x => x.classList.toggle('on', x === b));
  drawYears();
}));

// ---- month popup: the portfolio held in a completed month (QH, holdings.js). Past months only.
const pp = (x, d = 2) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(d) + '%';
const rs = x => (x < 0 ? '−' : '') + '₹' + Math.abs(x).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const px = x => '₹' + x.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let book = null;
function drawBook() {
  const amt = +$('m-amt').value.replace(/\D/g, '') || 0;
  let inv = 0;
  const rows = book.rows.map(([s, sec, w, r, c, p, x], k) => {
    const q = p > 0 ? Math.max(1, Math.floor(amt * w / 100 / p)) : 0; inv += q * p;
    return [String(k + 1), s, sec, w.toFixed(2) + '%', { t: pp(r), c: r < 0 ? 'neg' : 'pos' }, { t: pp(c), c: c < 0 ? 'neg' : 'pos' }, px(p), px(x), q.toLocaleString('en-IN'), rs(q * p)];
  });
  table('t-book', ['#', 'Stock', 'Sector', 'Weight', 'Return', 'Contribution', 'Buy price', 'Month-end price', 'Qty', 'Amount'], rows,
    i => /ETF$/.test(book.rows[i][1]) ? 'metal' : '');
  const sum = $('m-sum'); sum.replaceChildren();
  [['Held positions', pp(book.held), book.held], ['Positions exited', pp(book.exited), book.exited], ['Portfolio return (month)', pp(book.ret), book.ret],
    ['Invested', rs(inv), 0], ['Cash left', rs(amt - inv), amt - inv]].forEach(([l, v, sign], k) => {
    const d = el('div'); d.appendChild(el('span', l)); d.appendChild(el('b', v, sign < 0 ? 'neg' : k < 3 ? 'pos' : '')); sum.appendChild(d);
  });
}
function openMonth(m) {
  if (typeof QH === 'undefined' || !QH[m]) return;
  book = QH[m];
  const i = QE.monthly.months.indexOf(m), strip = $('m-strip');
  $('m-title').textContent = monthName(m);
  $('m-sub').textContent = 'Monthly performance against the indices, and the portfolio that produced it' + (m <= '2022-05' ? '. ' + NOTE_2022 : '');
  strip.replaceChildren();
  [[QE.name, QE.monthly.maqs[i]], ...IDX.map(n => [n, QE.monthly.idx[n][i]])].forEach(([n, v]) => {
    const d = el('div'); d.appendChild(el('span', n)); d.appendChild(el('b', pct(v, 2), v < 0 ? 'neg' : 'pos')); strip.appendChild(d);
  });
  $('m-count').textContent = book.rows.length + ' holdings';
  if (!$('m-amt').value) $('m-amt').value = $('amt').value || '10,00,000';
  drawBook();
  if (!$('month').open) $('month').showModal();
}
$('m-amt').addEventListener('input', e => { const v = e.target.value.replace(/\D/g, '').slice(0, 12); e.target.value = v ? (+v).toLocaleString('en-IN') : ''; drawBook(); });
$('m-close').addEventListener('click', () => $('month').close());
$('month').addEventListener('click', e => { if (e.target === $('month')) $('month').close(); });      // click on the backdrop
$('t-grid').addEventListener('click', e => { const td = e.target.closest('td[data-m]'); if (td) openMonth(td.dataset.m); });
$('t-grid').addEventListener('keydown', e => { const td = e.target.closest('td[data-m]'); if (td && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openMonth(td.dataset.m); } });

// ---- rolling table
table('t-roll', ['Holding period', 'Start dates checked', 'Made money', 'Worst', 'Average', 'Best', 'Nifty 500 average', 'Nifty 500 worst', 'Beat Nifty 500'],
  QE.roll.map(r => [r.period, r.windows.toLocaleString('en-IN') + ' ' + r.basis, r.positive + ' of ' + r.windows, signed(r.worst), signed(r.avg), signed(r.best),
    signed(r.idx_avg), signed(r.idx_worst), r.beat + ' of ' + r.windows]));

// ---- ratio tables
Object.entries(QE.tables).forEach(([title, rows], i) => {
  const c = el('div', null, 'card'), t = el('table'); t.id = 't-r' + i; c.appendChild(t); $('tables').appendChild(c);
  table(t.id, [title, ''], rows.map(([a, v]) => [a, negIf(v)]));
});
$('note').textContent = QE.note;

// ---- charts (Chart.js). One y-axis per chart; crosshair + one tooltip listing every series.
Chart.defaults.font.family = 'Inter, "Segoe UI", system-ui, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = css('--muted');
Chart.defaults.animation = false;
const crosshair = {
  id: 'crosshair',
  afterDatasetsDraw(ch) {
    const a = ch.tooltip && ch.tooltip.getActiveElements();
    if (!a || !a.length || ch.config.type !== 'line') return;
    const { ctx, chartArea: { top, bottom } } = ch, x = a[0].element.x;
    ctx.save(); ctx.strokeStyle = '#9aa0ae'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
  },
};
const gridCol = '#eceef3';
const base = (yFmt, xTick) => ({
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', align: 'start', labels: { usePointStyle: true, pointStyle: 'line', boxWidth: 26, color: css('--ink') } },
    tooltip: { backgroundColor: '#fff', titleColor: css('--muted'), bodyColor: css('--ink'), borderColor: css('--line'), borderWidth: 1, padding: 10,
      usePointStyle: true, callbacks: { label: c => ' ' + c.dataset.label + '   ' + yFmt(c.parsed.y) } },
  },
  scales: {
    x: { grid: { display: false }, ticks: { autoSkip: !xTick, maxRotation: 0, ...(xTick ? { callback: xTick } : {}) } },
    y: { grid: { color: gridCol }, border: { display: false }, ticks: { callback: v => yFmt(v) } },
  },
});
const line = (label, data, w = 1.6) => ({ label, data, borderColor: COL[label], backgroundColor: COL[label], borderWidth: w, pointRadius: 0, pointHoverRadius: 4, pointStyle: 'line', tension: 0 });
const p0 = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(0) + '%';
const p1 = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(1) + '%';

const draw = {
  overview() {
    const D = QE.daily, yearTick = function (v, i) { return i > 0 && D.dates[i].slice(0, 4) !== D.dates[i - 1].slice(0, 4) ? D.dates[i].slice(0, 4) : null; };
    const title = { title: t => { const d = t[0].label; return d.slice(8) + ' ' + monthName(d.slice(0, 7)); } };
    const o = base(p1, yearTick); o.scales.y.ticks.callback = p0; Object.assign(o.plugins.tooltip.callbacks, title);
    new Chart($('c-growth'), { type: 'line', plugins: [crosshair], options: o,
      data: { labels: D.dates, datasets: [line(QE.name, D.maqs, 2.4), ...IDX.map(n => line(n, D.idx[n]))] } });
    const o2 = base(p1, yearTick); o2.scales.y.ticks.callback = p0; o2.plugins.legend.display = false; Object.assign(o2.plugins.tooltip.callbacks, title);
    new Chart($('c-dd'), { type: 'line', plugins: [crosshair], options: o2,
      data: { labels: D.dates, datasets: [{ label: 'Drawdown', data: D.dd, borderColor: '#c0392b', backgroundColor: 'rgba(192,57,43,.28)', fill: 'origin', borderWidth: 1, pointRadius: 0, pointHoverRadius: 3 }] } });
  },
  returns() {
    const o = base(p1); o.scales.y.ticks.callback = p0; o.plugins.legend.labels.pointStyle = 'rect';
    const bar = (label, c) => ({ label, data: [], backgroundColor: c, borderRadius: 4, borderColor: '#fff', borderWidth: 1, maxBarThickness: 46 });
    yearChart = new Chart($('c-year'), { type: 'bar', options: o, data: { labels: [], datasets: [bar(QE.name, COL.MAQS), bar('NIFTY 500', COL['NIFTY 500'])] } });
    drawYears();
  },
  rolling() {
    const R = QE.roll.find(r => r.ends), o = base(p1);          // day-wise 1-year windows
    const tick = function (v, i) { return i > 0 && R.ends[i].slice(0, 7) !== R.ends[i - 1].slice(0, 7) && /-(01|07)$/.test(R.ends[i].slice(0, 7)) ? monthName(R.ends[i].slice(0, 7)) : null; };
    o.scales.y.ticks.callback = p0; o.scales.x.ticks = { autoSkip: false, maxRotation: 0, callback: tick };
    o.plugins.tooltip.callbacks.title = t => { const d = t[0].label; return '1 year to ' + d.slice(8) + ' ' + monthName(d.slice(0, 7)); };
    new Chart($('c-roll'), { type: 'line', plugins: [crosshair], options: o,
      data: { labels: R.ends, datasets: [line(QE.name, R.maqs, 2.2), line('NIFTY 500', R.idx)] } });
  },
  risk() {},
};

// ---- tabs (a chart is drawn the first time its tab is shown: a hidden canvas has no size)
const drawn = {};
function show(tab) {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'tab-' + tab));
  if (!drawn[tab]) { drawn[tab] = true; draw[tab](); }
}
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { show(b.dataset.tab); history.replaceState(null, '', '#' + b.dataset.tab); }));
const qm = new URLSearchParams(location.search).get('m');          // ?m=2026-04 opens that month's portfolio
show(qm && typeof QH !== 'undefined' && QH[qm] ? 'returns' : draw[location.hash.slice(1)] ? location.hash.slice(1) : 'overview');
if (qm) openMonth(qm);
if (new URLSearchParams(location.search).get('year') === 'fy') { document.querySelector('#basis [data-basis=fy]').click(); if (!qm) show('returns'); }   // ?year=fy
