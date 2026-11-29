/* Octopus v2 — componentes de interface compartilhados. */
(function () {
  'use strict';
  const O = (window.O = window.O || {});
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = v => (Number(v) || 0).toLocaleString('pt-BR');
  const date = d => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—');
  const dateTime = iso => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  const icon = (n, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const chip = (label, tone = 'muted', title = '') => `<span class="chip chip-${tone}"${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</span>`;
  const statusChip = (s, title) => { const [l, t] = O.rules.STATUS[s]; return chip(l, t, title); };
  const cobChip = s => { const [l, t] = O.rules.COB[s]; return chip(l, t); };
  const today = () => new Date().toISOString();

  function toast(msg, tone = 'ok') {
    const el = document.createElement('div'); el.className = 'toast toast-' + tone; el.setAttribute('role', 'status');
    el.innerHTML = icon(tone === 'bad' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3600);
  }

  function modal({ title, body, confirm = 'Confirmar', cancel = 'Cancelar', danger = false, onConfirm, wide = false }) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="overlay" data-close><section class="modal${wide ? ' modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Fechar">${icon('x')}</button></header>
      <div class="modal-body">${body}</div>
      <footer class="modal-foot"><button class="btn" data-close>${esc(cancel)}</button>${confirm ? `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(confirm)}</button>` : ''}</footer></section></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', e => { if (e.target === b || b.tagName === 'BUTTON') close(); }));
    const ok = root.querySelector('[data-ok]');
    if (ok) ok.addEventListener('click', () => { if (onConfirm && onConfirm(root) === false) return; close(); });
    const first = root.querySelector('input,select,textarea,[data-ok]'); if (first) first.focus();
    return close;
  }
  const confirmDialog = (title, text, onConfirm, opts = {}) => modal({ title, body: `<p>${text}</p>`, onConfirm, ...opts });

  function drawer({ title, subtitle = '', body, footer = '' }) {
    const root = $('#drawer-root');
    root.innerHTML = `<div class="drawer-overlay" data-dclose></div><aside class="drawer" role="dialog" aria-label="${esc(title)}">
      <header class="drawer-head"><div><h2>${esc(title)}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div><button class="icon-btn" data-dclose aria-label="Fechar painel">${icon('x')}</button></header>
      <div class="drawer-body">${body}</div>${footer ? `<footer class="drawer-foot">${footer}</footer>` : ''}</aside>`;
    root.querySelectorAll('[data-dclose]').forEach(b => b.addEventListener('click', closeDrawer));
    return root.querySelector('.drawer');
  }
  function closeDrawer() { $('#drawer-root').innerHTML = ''; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#modal-root').innerHTML) $('#modal-root').innerHTML = ''; else closeDrawer(); } });

  function download(name, text, type = 'text/csv;charset=utf-8') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  function csv(headers, rows) {
    const cell = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [headers, ...rows].map(r => r.map(cell).join(';')).join('\r\n');
  }
  const brl = v => (Number(v) || 0).toFixed(2).replace('.', ',');

  function kpi(label, value, sub = '', tone = '', href = '') {
    const tag = href ? 'a' : 'div';
    return `<${tag} class="kpi ${tone ? 'kpi-' + tone : ''}"${href ? ` href="${href}"` : ''}><span class="kpi-label">${esc(label)}</span><strong class="kpi-value">${value}</strong>${sub ? `<span class="kpi-sub">${sub}</span>` : ''}</${tag}>`;
  }

  // Barras verticais, série única (sem legenda; título nomeia a série). Rótulo apenas no maior e no último valor.
  function barChart(points, { color = 'var(--blue)', height = 180 } = {}) {
    const W = 560, H = height, pad = { l: 44, r: 8, t: 18, b: 24 };
    const max = Math.max(1, ...points.map(p => p.v)); const step = Math.pow(10, Math.floor(Math.log10(max))); const top = Math.ceil(max / step) * step;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, bw = Math.min(46, iw / points.length - 10);
    const maxI = points.findIndex(p => p.v === max);
    let g = '';
    for (let i = 0; i <= 4; i++) { const y = pad.t + ih - ih * i / 4; g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" class="grid"/><text x="${pad.l - 6}" y="${y + 3}" class="ax" text-anchor="end">${(top * i / 4).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</text>`; }
    points.forEach((p, i) => {
      const x = pad.l + (iw / points.length) * i + (iw / points.length - bw) / 2; const h = Math.max(p.v ? 2 : 0, ih * p.v / top); const y = pad.t + ih - h;
      const r = Math.min(4, h);
      g += `<g class="bar"><title>${esc(p.label)}: ${money(p.v)}</title><rect x="${x - 4}" y="${pad.t}" width="${bw + 8}" height="${ih}" fill="transparent"/>
        <path d="M${x},${pad.t + ih} V${y + r} q0,-${r} ${r},-${r} H${x + bw - r} q${r},0 ${r},${r} V${pad.t + ih} Z" fill="${color}"/>
        <text x="${x + bw / 2}" y="${H - 6}" class="ax" text-anchor="middle">${esc(p.label)}</text>
        ${(i === maxI || i === points.length - 1) && p.v ? `<text x="${x + bw / 2}" y="${y - 5}" class="val" text-anchor="middle">${money(p.v)}</text>` : ''}</g>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de barras">${g}</svg>`;
  }
  // Barras horizontais ordenadas, série única.
  function hBars(points, { color = 'var(--mint)' } = {}) {
    const max = Math.max(1, ...points.map(p => p.v));
    return `<div class="hbars">${points.map(p => `<div class="hbar" title="${esc(p.label)}: ${money(p.v)}"><span class="hbar-l">${esc(p.label)}</span><span class="hbar-t"><span style="width:${(p.v / max * 100).toFixed(1)}%;background:${color}"></span></span><span class="hbar-v">${money(p.v)}</span></div>`).join('')}</div>`;
  }


  // Período global (compartilhado por Home, Lançamentos e Retornos; persistido no navegador).
  const PKEY = 'octopus.v2.period';
  const PERIODS = [['todos', 'Todo o período'], ['mes', 'Mês atual'], ['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias'], ['ano', 'Ano atual'], ['custom', 'Personalizado']];
  let period; try { period = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { period = null; }
  if (!period || !PERIODS.some(p => p[0] === period.k)) period = { k: 'todos', de: '', ate: '' };
  const iso = d => d.toISOString().slice(0, 10);
  function periodRange() {
    const t = new Date(); const back = n => iso(new Date(t.getTime() - n * 86400000));
    switch (period.k) {
      case 'mes': return [iso(t).slice(0, 8) + '01', ''];
      case '30': return [back(29), ''];
      case '90': return [back(89), ''];
      case 'ano': return [iso(t).slice(0, 4) + '-01-01', ''];
      case 'custom': return [period.de || '', period.ate || ''];
      default: return ['', ''];
    }
  }
  function inPeriod(d) { const [a, b] = periodRange(); if (!a && !b) return true; if (!d) return false; const x = d.slice(0, 10); return (!a || x >= a) && (!b || x <= b); }
  const lancDate = l => l.dataPagamento || l.dataLancamento || (l.criadoEm || '').slice(0, 10);
  function periodLabel() { const [a, b] = periodRange(); if (period.k !== 'custom') return PERIODS.find(p => p[0] === period.k)[1]; return (a ? date(a) : 'início') + ' – ' + (b ? date(b) : 'hoje'); }
  function periodFilter() {
    return `<span class="period" title="Filtra pela data de pagamento (lançamentos) e pela data de envio (cobranças)">${icon('cal')}<select data-p="k" aria-label="Período">${PERIODS.map(([k, t]) => `<option value="${k}"${period.k === k ? ' selected' : ''}>${t}</option>`).join('')}</select>${period.k === 'custom' ? `<input type="date" data-p="de" value="${esc(period.de)}" aria-label="De"><span class="muted">até</span><input type="date" data-p="ate" value="${esc(period.ate)}" aria-label="Até">` : ''}</span>`;
  }
  function bindPeriod(el, onChange) {
    el.querySelectorAll('[data-p]').forEach(i => i.addEventListener('change', () => { period[i.dataset.p] = i.value; try { localStorage.setItem(PKEY, JSON.stringify(period)); } catch (e) { /* ignora */ } onChange(); }));
  }
  const daysSince = isoStr => (isoStr ? Math.max(0, Math.floor((Date.now() - Date.parse(isoStr)) / 86400000)) : null);
  const fileSize = b => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : b >= 1024 ? Math.round(b / 1024) + ' KB' : (b || 0) + ' B');

  O.ui = { $, $$, esc, money, num, date, dateTime, icon, chip, statusChip, cobChip, toast, modal, confirmDialog, drawer, closeDrawer, download, csv, brl, kpi, barChart, hBars, today, periodFilter, bindPeriod, inPeriod, periodLabel, periodRange, lancDate, daysSince, fileSize };
  O.screens = O.screens || {};
})();
