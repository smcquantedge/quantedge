// MAQS site. Every figure comes pre-computed in data.js (QE); this file only draws it.
const $ = id => document.getElementById(id);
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
table('t-cmp', ['', 'Absolute return', 'CAGR', 'Max DD', 'Volatility', 'Sharpe', 'Correlation'],
  QE.cmp.map(r => r.map((c, j) => j === 3 ? { t: c, c: 'neg' } : c)), i => i ? '' : 'me');
$('cmp-note').textContent = QE.period + '. Correlation of ' + QE.name + '’s monthly returns with each index.';
table('t-trail', ['Period', QE.name, ...IDX, QE.name + ' vs NIFTY 500'],
  QE.trail.map(r => [{ t: r.period, s: [/^\d/.test(r.period) ? '' : r.months + ' months', r.pa != null ? pct(r.pa, 1, false) + ' a year' : ''].filter(Boolean).join(' · ') },
    signed(r.maqs), ...r.idx.map(signed), signed(r.maqs - r.idx[IDX.indexOf('NIFTY 500')])]));
$('trail-note').textContent = 'Completed months to ' + QE.asof + ', profit reinvested every month.';
QE.feats.forEach(([a, t]) => { const d = el('div'); d.appendChild(el('b', a)); d.appendChild(el('p', t)); $('feat').appendChild(d); });

// ---- monthly grid
(function () {
  const M = QE.monthly, by = Object.fromEntries(M.months.map((m, i) => [m, M.maqs[i]]));
  const rows = QE.yearly.years.map((y, k) => {
    let full = true;
    const cells = MON.map((_, i) => {
      const v = by[y + '-' + String(i + 1).padStart(2, '0')];
      if (v == null) { full = false; return { t: '–', c: 'na' }; }
      if (v < 0) return { t: pct(v, 1, false), bg: '#fbe4e1', fg: '#b42318' };
      const a = Math.min(v / .12, 1) * .55 + .08;
      return { t: pct(v, 1, false), bg: `rgba(18,163,138,${a.toFixed(2)})`, fg: a > .4 ? '#fff' : '#1d2130' };
    });
    const yv = QE.yearly.maqs[k];
    return [y + (full ? '' : '*'), ...cells, { t: pct(yv, 1, false), c: 'yr' + (yv < 0 ? ' neg' : '') },
      ...IDX.map(n => ({ t: pct(QE.yearly.idx[n][k], 1, false), c: 'ix' + (QE.yearly.idx[n][k] < 0 ? ' neg' : '') }))];
  });
  table('t-grid', ['Year', ...MON, 'Year', ...IDX], rows);
  $('grid-note').textContent = '* Part year. Year = the months compounded. Index columns: price change over the same months.';
})();

// ---- rolling table
table('t-roll', ['Holding period', 'Start dates', 'Made money', 'Worst', 'Average', 'Best', 'Nifty 500 average', 'Nifty 500 worst', 'Beat Nifty 500'],
  QE.roll.map(r => [r.period, String(r.windows), r.positive + ' of ' + r.windows, signed(r.worst), signed(r.avg), signed(r.best),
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
    const Y = QE.yearly, o = base(p1); o.scales.y.ticks.callback = p0; o.plugins.legend.labels.pointStyle = 'rect';
    const bar = (label, d, c) => ({ label, data: d.map(v => v * 100), backgroundColor: c, borderRadius: 4, borderColor: '#fff', borderWidth: 1, maxBarThickness: 46 });
    new Chart($('c-year'), { type: 'bar', options: o, data: { labels: Y.years, datasets: [bar(QE.name, Y.maqs, COL.MAQS), bar('NIFTY 500', Y.idx['NIFTY 500'], COL['NIFTY 500'])] } });
  },
  rolling() {
    const R = QE.roll[0], o = base(p1); o.scales.y.ticks.callback = p0; o.scales.x.ticks.maxTicksLimit = 9;
    new Chart($('c-roll'), { type: 'line', plugins: [crosshair], options: o,
      data: { labels: R.ends.map(monthName), datasets: [line(QE.name, R.maqs.map(v => v * 100), 2.4), line('NIFTY 500', R.idx.map(v => v * 100))] } });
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
show(draw[location.hash.slice(1)] ? location.hash.slice(1) : 'overview');
