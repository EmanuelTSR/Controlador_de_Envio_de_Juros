/* Octopus v2 — Lançamentos (planilha inteligente). Compartilhada: Emanuel (edição) e Gustavo (somente leitura). */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const R = O.rules; const { esc, money, date, icon, toast } = U;
  const F = { emanuel: { q: '', st: 'todos', empresa: '', setor: '', classe: '', cob: '', x: '' }, gustavo: { q: '', st: 'todos', empresa: '', setor: '', classe: '', cob: '', x: '' } };
  const sel = new Set();
  let sort = { k: 'dataPagamento', d: -1 };
  let colOpen = false;

  // Ordem priorizada: Status, Fluig, Responsável, Fornecedor e Juros primeiro.
  const COLS = [
    ['status', 'Status'], ['fluig', 'Fluig'], ['resp', 'Resp. pelo atraso'], ['fornecedor', 'Fornecedor'], ['juros', 'Juros/multa', 'r'],
    ['req', 'Requisitante'], ['setor', 'Setor'], ['empresa', 'Empresa/filial'], ['dataLancamento', 'Lançamento'], ['vencimento', 'Vencimento'], ['dataPagamento', 'Pagamento'],
    ['nf', 'NF'], ['valorOriginal', 'Valor original', 'r'], ['valorPago', 'Valor pago', 'r'], ['email', 'E-mail'], ['classe', 'Análise']
  ];
  const LOCKED = ['status'];
  const DEFAULT_COLS = ['status', 'fluig', 'resp', 'fornecedor', 'juros', 'req', 'setor', 'dataLancamento', 'vencimento', 'dataPagamento', 'nf', 'classe'];
  const colKey = role => 'octopus.v2.cols.' + role;
  function visibleCols(role) {
    let v; try { v = JSON.parse(localStorage.getItem(colKey(role)) || 'null'); } catch (e) { v = null; }
    if (!Array.isArray(v)) v = DEFAULT_COLS;
    return COLS.filter(c => LOCKED.includes(c[0]) || v.includes(c[0]));
  }
  function saveCols(role, keys) { try { localStorage.setItem(colKey(role), JSON.stringify(keys)); } catch (e) { /* ignora */ } }
  document.addEventListener('click', e => { const d = document.querySelector('details.colpick[open]'); if (d && !d.contains(e.target)) { d.removeAttribute('open'); colOpen = false; } });
  const CLASS_TONE = { requester: 'info', investigate: 'warn', no_delay: 'bad', calendar: 'warn', invalid: 'bad', pending: 'muted', none: 'muted' };

  function enrich(l) {
    const req = O.db.contato(l.requisitanteId), resp = O.db.contato(l.responsavelId);
    const issues = R.issues(l); const st = R.status(l); const cl = R.classify(l); const div = R.divergencia(l);
    return { l, req, resp, issues, st, cl, div, email: R.emailDe(l), reqNome: req ? req.nome : '', respNome: resp ? resp.nome : '' };
  }

  function filtered(role) {
    const f = F[role]; const q = f.q.trim().toLowerCase();
    let rows = inPeriod().map(enrich).filter(r => {
      const l = r.l;
      if (f.st === 'divergencia') { if (!isDiv(l)) return false; } else if (f.st !== 'todos' && r.st !== f.st) return false;
      if (f.x === 'semresp' && (l.etapa !== 'aberto' || l.responsavelId)) return false;
      if (f.empresa && l.empresa !== f.empresa) return false;
      if (f.setor && l.setor !== f.setor) return false;
      if (f.classe && r.cl.code !== f.classe) return false;
      if (f.cob && l.cobrancaId !== f.cob) return false;
      if (q && ![l.id, l.nf, l.fornecedor, l.fluig, r.reqNome, r.respNome, l.setor, l.empresa, r.email, l.cobrancaId].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    const key = r => ({ status: r.st, req: r.reqNome, resp: r.respNome, email: r.email, classe: r.cl.label }[sort.k] ?? r.l[sort.k] ?? '');
    rows.sort((a, b) => { const x = key(a), y = key(b); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR')) * sort.d; });
    return rows;
  }

  // Divergência a conferir: mesma regra usada na Home (lançamento em aberto, divergência não conferida).
  const isDiv = l => l.etapa === 'aberto' && Math.abs(R.divergencia(l)) >= 0.01 && !l.divergenciaConferida;
  const inPeriod = () => O.db.state.lancamentos.filter(l => U.inPeriod(U.lancDate(l)));
  function counts() {
    const c = { todos: 0, pendente: 0, completo: 0, finalizado: 0, enviado: 0, divergencia: 0 };
    inPeriod().forEach(l => { c.todos++; c[R.status(l)]++; if (isDiv(l)) c.divergencia++; });
    return c;
  }

  function cell(r, k, ro) {
    const l = r.l;
    switch (k) {
      case 'status': return U.statusChip(r.st, r.issues.join(' · '));
      case 'req': return r.req ? `<span class="trunc" title="${esc(r.reqNome)} · matrícula ${esc(r.req.matricula)}">${esc(r.reqNome)}</span>` : '<span class="miss">não identificado</span>';
      case 'resp': return r.resp ? `<span class="trunc" title="${esc(r.respNome)}">${esc(r.respNome)}</span>` : '<span class="miss">definir</span>';
      case 'dataLancamento': case 'vencimento': case 'dataPagamento': return l[k] ? date(l[k]).slice(0, 6) + l[k].slice(2, 4) : '<span class="miss">—</span>';
      case 'valorOriginal': case 'valorPago': return money(l[k]);
      case 'juros': return `<strong>${money(l.juros)}</strong>`;
      case 'email': return r.email ? `<span class="trunc" title="${esc(r.email)}">${esc(r.email)}</span>` : '<span class="miss">sem e-mail</span>';
      case 'classe': return U.chip(r.cl.label, CLASS_TONE[r.cl.code]) + (Math.abs(r.div) >= 0.01 ? ' ' + U.chip('Div. ' + money(r.div), l.divergenciaConferida ? 'muted' : 'bad', 'Valor pago − original − juros') : '');
      case 'nf': case 'fluig': return l[k] ? esc(l[k]) : '<span class="miss">—</span>';
      case 'empresa': return `<span class="trunc" title="${esc(l.empresa)}">${esc(l.empresa)}</span>`;
      default: return `<span class="trunc" title="${esc(l[k])}">${esc(l[k])}</span>`;
    }
  }

  function opts(list, cur, all) { return `<option value="">${all}</option>` + list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join(''); }

  O.screens.lancamentos = function (el, { role, readOnly, params }) {
    const f = F[role];
    if (params.status) { f.st = params.status; f.x = params.x || ''; }
    if (params.cobranca) { f.cob = params.cobranca; f.st = 'todos'; }
    if (params.q !== undefined) f.q = params.q;
    const COLV = visibleCols(role);
    if (params.status || params.cobranca || params.q !== undefined) history.replaceState(null, '', location.pathname + location.search + '#/' + (role === 'gustavo' ? 'g' : 'e') + '/lancamentos');
    if (readOnly) sel.clear();
    for (const id of [...sel]) if (!O.db.lancamento(id)) sel.delete(id);

    const rows = filtered(role); const c = counts(); const s = O.db.state;
    const setores = [...new Set(s.lancamentos.map(l => l.setor).filter(Boolean))].sort();
    const totalF = rows.reduce((a, r) => a + r.l.juros, 0);
    const selRows = s.lancamentos.filter(l => sel.has(l.id)); const totalSel = selRows.reduce((a, l) => a + l.juros, 0);
    const tabs = [['todos', 'Todos'], ['pendente', 'Pendentes'], ['completo', 'Completos'], ['finalizado', 'Prontos p/ envio'], ['enviado', 'Enviados'], ['divergencia', 'Divergências']];

    el.innerHTML = `<div class="page page-fill">
      <div class="page-head"><div><h1>Lançamentos</h1><p class="muted">${readOnly ? 'Consulta gerencial de todos os lançamentos — somente leitura.' : 'Confira, complete, defina a responsabilidade e finalize. Finalizados seguem para a fila de envio do Gustavo.'}</p></div>
        <div class="actions">${readOnly ? '' : `<button class="btn btn-primary" data-act="novo">${icon('plus')}Novo lançamento</button>`}<button class="btn" data-act="csv">${icon('download')}Exportar CSV</button></div></div>
      <div class="tabs">${tabs.map(([k, t]) => `<button class="tab${f.st === k ? ' active' : ''}" data-st="${k}">${t}<span>${c[k]}</span></button>`).join('')}</div>
      <div class="toolbar">
        <label class="search">${icon('search')}<input type="search" placeholder="Pesquisar NF, fornecedor, Fluig, requisitante, e-mail…" value="${esc(f.q)}" data-f="q"></label>
        <select data-f="empresa" aria-label="Empresa/filial">${opts(O.db.EMPRESAS, f.empresa, 'Todas as filiais')}</select>
        <select data-f="setor" aria-label="Setor">${opts(setores, f.setor, 'Todos os setores')}</select>
        <select data-f="classe" aria-label="Análise"><option value="">Toda análise</option>${[['requester', 'Requisitante (< 5 d.u.)'], ['investigate', 'Investigar (≥ 5 d.u.)'], ['no_delay', 'Juros sem atraso'], ['calendar', 'Vencimento não útil'], ['pending', 'Dados pendentes']].map(([v, t]) => `<option value="${v}"${f.classe === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
        ${U.periodFilter()}
        ${f.cob ? `<span class="filter-pill">Cobrança ${esc(f.cob)}<button data-act="clearcob" aria-label="Remover filtro">${icon('x', 'ic-xs')}</button></span>` : ''}
        ${f.x === 'semresp' ? `<span class="filter-pill">Sem responsável definido<button data-act="clearx" aria-label="Remover filtro">${icon('x', 'ic-xs')}</button></span>` : ''}
        <span class="grow"></span>
        <details class="colpick"${colOpen ? ' open' : ''}><summary class="btn btn-sm">${icon('cols')}Colunas (${COLV.length}/${COLS.length})</summary>
          <div class="colpick-menu">${COLS.map(([k, t]) => `<label class="${LOCKED.includes(k) ? 'locked' : ''}"><input type="checkbox" data-col="${k}" ${COLV.some(c => c[0] === k) ? 'checked' : ''} ${LOCKED.includes(k) ? 'disabled' : ''}>${t}</label>`).join('')}
            <div class="colpick-foot"><button type="button" class="btn btn-sm btn-ghost" data-act="cols-all">Todas</button><button type="button" class="btn btn-sm btn-ghost" data-act="cols-reset">Restaurar padrão</button></div></div></details>
        ${!readOnly && sel.size ? `<span class="sel-info"><strong>${sel.size}</strong> selecionado(s) · ${money(totalSel)}</span>
          <button class="btn btn-sm btn-mint" data-act="fin-sel">${icon('check')}Finalizar</button><button class="btn btn-sm btn-ghost-danger" data-act="del-sel">${icon('trash')}Excluir</button><button class="btn btn-sm btn-ghost" data-act="clear-sel">Limpar</button>` : ''}
        ${!readOnly && !sel.size ? `<button class="btn btn-sm" data-act="fin-all" title="Finaliza todos os lançamentos completos">${icon('check')}Finalizar completos (${c.completo})</button>` : ''}
      </div>
      <div class="table-wrap"><table class="grid-table">
        <thead><tr>${readOnly ? '' : `<th class="chk"><input type="checkbox" data-act="all" aria-label="Selecionar todos" ${rows.length && rows.every(r => sel.has(r.l.id)) ? 'checked' : ''}></th>`}
          ${COLV.map(([k, t, a]) => `<th class="${a || ''} sortable${sort.k === k ? ' sorted' : ''}" data-sort="${k}">${t}${sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th class="act"></th></tr></thead>
        <tbody>${rows.length ? rows.map(r => `<tr data-id="${r.l.id}" class="${r.st === 'pendente' ? 'row-pend' : ''}${sel.has(r.l.id) ? ' row-sel' : ''}">
          ${readOnly ? '' : `<td class="chk"><input type="checkbox" data-chk="${r.l.id}" ${sel.has(r.l.id) ? 'checked' : ''} aria-label="Selecionar ${r.l.id}"></td>`}
          ${COLV.map(([k, , a]) => `<td class="${a || ''} c-${k}">${cell(r, k, readOnly)}</td>`).join('')}
          <td class="act">${readOnly ? `<button class="icon-btn" data-open="${r.l.id}" title="Detalhes">${icon('eye')}</button>` :
            `${r.st === 'completo' ? `<button class="icon-btn ok" data-fin="${r.l.id}" title="Finalizar">${icon('check')}</button>` : ''}<button class="icon-btn" data-open="${r.l.id}" title="${r.st === 'enviado' ? 'Detalhes' : 'Editar'}">${icon(r.st === 'enviado' ? 'eye' : 'edit')}</button>${r.st !== 'enviado' ? `<button class="icon-btn danger" data-del="${r.l.id}" title="Excluir">${icon('trash')}</button>` : ''}`}</td></tr>`).join('')
          : `<tr><td colspan="${COLV.length + 2}" class="empty">Nenhum lançamento encontrado para os filtros atuais.</td></tr>`}</tbody>
      </table></div>
      <div class="table-foot"><span>${rows.length} de ${c.todos} lançamentos · ${esc(U.periodLabel())}</span><span>Juros no filtro: <strong>${money(totalF)}</strong></span></div>
    </div>`;

    const rerender = () => O.screens.lancamentos(el, { role, readOnly, params: {} });
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { f.st = b.dataset.st; rerender(); });
    el.querySelectorAll('select[data-f]').forEach(s => s.onchange = () => { f[s.dataset.f] = s.value; rerender(); });
    const qi = el.querySelector('input[data-f="q"]'); let t;
    qi.oninput = () => { clearTimeout(t); t = setTimeout(() => { f.q = qi.value; rerender(); const n = el.querySelector('input[data-f="q"]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
    el.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => { sort = { k: th.dataset.sort, d: sort.k === th.dataset.sort ? -sort.d : 1 }; rerender(); });
    const on = (sel_, fn) => el.querySelectorAll(sel_).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fn(b, e); }));
    on('[data-act="csv"]', () => exportCsv(rows));
    on('[data-act="clearcob"]', () => { f.cob = ''; rerender(); });
    on('[data-act="clearx"]', () => { f.x = ''; rerender(); });
    U.bindPeriod(el, rerender);
    const cp = el.querySelector('details.colpick'); cp.addEventListener('toggle', () => { colOpen = cp.open; });
    el.querySelectorAll('[data-col]').forEach(cb => cb.addEventListener('change', () => { saveCols(role, [...el.querySelectorAll('[data-col]:checked')].map(i => i.dataset.col)); rerender(); }));
    on('[data-act="cols-all"]', () => { saveCols(role, COLS.map(c => c[0])); rerender(); });
    on('[data-act="cols-reset"]', () => { saveCols(role, DEFAULT_COLS); rerender(); });
    on('[data-open]', b => open(b.dataset.open, readOnly));
    el.querySelectorAll('tbody tr[data-id]').forEach(tr => tr.addEventListener('click', e => { if (e.target.closest('input,button')) return; open(tr.dataset.id, readOnly); }));
    if (readOnly) return;
    on('[data-act="novo"]', () => open(null, false));
    on('[data-act="all"]', b => { rows.forEach(r => b.checked ? sel.add(r.l.id) : sel.delete(r.l.id)); rerender(); });
    el.querySelectorAll('[data-chk]').forEach(cb => cb.addEventListener('change', () => { cb.checked ? sel.add(cb.dataset.chk) : sel.delete(cb.dataset.chk); rerender(); }));
    on('[data-act="clear-sel"]', () => { sel.clear(); rerender(); });
    on('[data-fin]', b => finalizar([b.dataset.fin]));
    on('[data-act="fin-sel"]', () => finalizar([...sel]));
    on('[data-act="fin-all"]', () => finalizar(O.db.state.lancamentos.filter(l => R.status(l) === 'completo').map(l => l.id)));
    on('[data-del]', b => excluir([b.dataset.del]));
    on('[data-act="del-sel"]', () => excluir([...sel]));
  };

  function log(l, acao) { l.historico = l.historico || []; l.historico.push({ em: U.today(), por: O.app.user().nome, acao }); l.atualizadoEm = U.today(); }

  function finalizar(ids) {
    const all = ids.map(O.db.lancamento).filter(Boolean);
    const ok = all.filter(l => R.status(l) === 'completo'); const skip = all.length - ok.length;
    if (!ok.length) return toast(skip ? 'Nenhum dos selecionados está completo. Revise as pendências antes de finalizar.' : 'Nenhum lançamento completo para finalizar.', 'bad');
    const total = ok.reduce((a, l) => a + l.juros, 0);
    U.confirmDialog('Finalizar lançamentos', `<strong>${ok.length}</strong> lançamento(s) · <strong>${money(total)}</strong> serão enviados à fila de envio do Gustavo, agrupados por responsável.${skip ? `<br><span class="muted">${skip} selecionado(s) com pendências ou já finalizados serão ignorados.</span>` : ''}`, () => {
      ok.forEach(l => { l.etapa = 'finalizado'; l.finalizadoEm = U.today(); log(l, 'Finalizado e enviado à fila do gestor'); sel.delete(l.id); });
      toast(`${ok.length} lançamento(s) finalizado(s).`); U.closeDrawer(); O.app.refresh();
    }, { confirm: 'Finalizar' });
  }

  function excluir(ids) {
    const all = ids.map(O.db.lancamento).filter(Boolean); const ok = all.filter(l => l.etapa !== 'enviado');
    if (!ok.length) return toast('Lançamentos já enviados não podem ser excluídos.', 'bad');
    U.confirmDialog('Excluir lançamentos', `Excluir definitivamente <strong>${ok.length}</strong> lançamento(s) (${money(ok.reduce((a, l) => a + l.juros, 0))})? Esta ação não pode ser desfeita.${all.length > ok.length ? `<br><span class="muted">${all.length - ok.length} enviado(s) serão mantidos.</span>` : ''}`, () => {
      const set = new Set(ok.map(l => l.id)); const s = O.db.state; s.lancamentos = s.lancamentos.filter(l => !set.has(l.id));
      ok.forEach(l => delete s.rascunhos[l.responsavelId]);
      set.forEach(id => sel.delete(id)); toast(`${ok.length} lançamento(s) excluído(s).`); U.closeDrawer(); O.app.refresh();
    }, { confirm: 'Excluir', danger: true });
  }

  function exportCsv(rows) {
    const H = ['ID', 'Status', 'Empresa/filial', 'Requisitante', 'Matrícula', 'Setor', 'Responsável pelo atraso', 'Data de lançamento', 'Vencimento', 'Data de pagamento', 'NF', 'Fornecedor', 'Valor original', 'Valor pago', 'Juros/multa', 'Fluig', 'E-mail', 'Análise', 'Pendências', 'Cobrança'];
    const data = rows.map(r => [r.l.id, O.rules.STATUS[r.st][0], r.l.empresa, r.reqNome, r.req ? r.req.matricula : '', r.l.setor, r.respNome, date(r.l.dataLancamento), date(r.l.vencimento), date(r.l.dataPagamento), r.l.nf, r.l.fornecedor, U.brl(r.l.valorOriginal), U.brl(r.l.valorPago), U.brl(r.l.juros), r.l.fluig, r.email, r.cl.label, r.issues.join(' | '), r.l.cobrancaId || '']);
    U.download(`octopus_lancamentos_${new Date().toISOString().slice(0, 10)}.csv`, U.csv(H, data)); toast(`${rows.length} lançamento(s) exportado(s).`);
  }

  // ---------- Painel lateral ----------
  function analysisBox(l) {
    const cl = R.classify(l); const div = R.divergencia(l); const iss = R.issues(l);
    return `<div class="analysis">
      <div><span>Antecedência</span><strong>${cl.advance === null ? '—' : cl.advance + ' dia(s) úteis'}</strong></div>
      <div><span>Atraso no pagamento</span><strong>${cl.late === null ? '—' : cl.late + ' dia(s)'}</strong></div>
      <div><span>Classificação</span><strong>${esc(cl.label)}</strong></div>
      <div><span>Divergência</span><strong class="${Math.abs(div) >= 0.01 ? 'txt-bad' : ''}">${Math.abs(div) >= 0.01 ? money(div) : 'Nenhuma'}</strong></div>
    </div>
    <p class="rule-note">${icon('info', 'ic-xs')}Regra: antecedência inferior a ${R.MIN_DU} dias úteis entre lançamento e vencimento atribui responsabilidade inicial ao requisitante; ${R.MIN_DU} ou mais exigem investigação interna.</p>
    ${iss.length ? `<div class="issues"><strong>${iss.length} pendência(s)</strong><ul>${iss.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>` : `<div class="issues issues-ok">${icon('check', 'ic-xs')}Lançamento completo — pronto para finalizar.</div>`}`;
  }

  function historyList(l) { return (l.historico || []).slice().reverse().map(h => `<li><span>${U.dateTime(h.em)} · ${esc(h.por)}</span>${esc(h.acao)}</li>`).join('') || '<li class="muted">Sem histórico.</li>'; }

  function open(id, readOnly) {
    const l0 = id ? O.db.lancamento(id) : null;
    if (id && !l0) return;
    if (readOnly || (l0 && l0.etapa === 'enviado')) return details(l0, readOnly);
    const l = l0 ? { ...l0 } : { id: null, empresa: O.db.EMPRESAS[0], requisitanteId: '', setor: '', responsavelId: '', dataLancamento: '', vencimento: '', dataPagamento: '', nf: '', fornecedor: '', valorOriginal: 0, valorPago: 0, juros: 0, fluig: '', etapa: 'aberto', divergenciaConferida: false, observacao: '', origem: 'Manual' };
    const cs = O.db.state.contatos.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const cOpt = (cur, empty) => `<option value="">${empty}</option>` + cs.map(c => `<option value="${c.id}"${c.id === cur ? ' selected' : ''}>${esc(c.nome)} · ${esc(c.matricula)} · ${esc(c.setor)}${c.email ? '' : ' (sem e-mail)'}</option>`).join('');
    const fin = l.etapa === 'finalizado';
    const d = U.drawer({
      title: l.id ? `Lançamento ${l.id}` : 'Novo lançamento manual',
      subtitle: l.id ? `${U.statusChip(R.status(l))} <span class="muted">Origem: ${esc(l.origem)}${l.importacaoId && l.origem === 'Importação' ? ' · ' + esc(l.importacaoId) : ''}</span>` : 'Preencha os campos obrigatórios para que o lançamento fique completo.',
      body: `<form class="form" id="lform" novalidate>
        ${fin ? `<div class="notice">${icon('info', 'ic-xs')}Lançamento na fila de envio do Gustavo. Reabra para editar.</div>` : ''}
        <fieldset ${fin ? 'disabled' : ''}>
        <h3>Identificação</h3>
        <div class="grid2">
          <label class="field"><span>Empresa/filial *</span><select name="empresa">${O.db.EMPRESAS.map(e => `<option${e === l.empresa ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select></label>
          <label class="field"><span>Solicitação Fluig *</span><input name="fluig" value="${esc(l.fluig)}" inputmode="numeric"></label>
          <label class="field"><span>NF *</span><input name="nf" value="${esc(l.nf)}"></label>
          <label class="field"><span>Fornecedor *</span><input name="fornecedor" value="${esc(l.fornecedor)}" list="dl-forn"></label>
        </div><datalist id="dl-forn">${O.db.FORNECEDORES.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
        <h3>Pessoas e responsabilidade</h3>
        <div class="grid2">
          <label class="field span2"><span>Requisitante *</span><select name="requisitanteId">${cOpt(l.requisitanteId, '— selecione —')}</select></label>
          <label class="field"><span>Setor *</span><input name="setor" value="${esc(l.setor)}"></label>
          <label class="field"><span>E-mail (cadastro)</span><input name="email" value="${esc(R.emailDe(l))}" readonly tabindex="-1" placeholder="sem e-mail cadastrado"></label>
          <label class="field span2"><span>Responsável pelo atraso *</span><select name="responsavelId">${cOpt(l.responsavelId, '— definir —')}</select></label>
        </div>
        <h3>Datas</h3>
        <div class="grid3">
          <label class="field"><span>Lançamento *</span><input type="date" name="dataLancamento" value="${l.dataLancamento}"></label>
          <label class="field"><span>Vencimento *</span><input type="date" name="vencimento" value="${l.vencimento}"></label>
          <label class="field"><span>Pagamento *</span><input type="date" name="dataPagamento" value="${l.dataPagamento}"></label>
        </div>
        <h3>Valores</h3>
        <div class="grid3">
          <label class="field"><span>Valor original *</span><input type="number" step="0.01" min="0" name="valorOriginal" value="${l.valorOriginal || ''}"></label>
          <label class="field"><span>Valor pago *</span><input type="number" step="0.01" min="0" name="valorPago" value="${l.valorPago || ''}"></label>
          <label class="field"><span>Juros/multa *</span><input type="number" step="0.01" min="0" name="juros" value="${l.juros || ''}"></label>
        </div>
        <label class="check"><input type="checkbox" name="divergenciaConferida" ${l.divergenciaConferida ? 'checked' : ''}> Divergência financeira conferida (manter Jur/Multa do FINR190)</label>
        <label class="field"><span>Observação</span><textarea name="observacao" rows="2">${esc(l.observacao)}</textarea></label>
        </fieldset>
        <h3>Análise</h3><div id="lanalysis">${analysisBox(l)}</div>
        ${l.id ? `<h3>Histórico</h3><ul class="timeline">${historyList(l)}</ul>` : ''}
      </form>`,
      footer: fin ? `<button class="btn" data-dclose>Fechar</button><button class="btn btn-primary" data-act="reabrir">${icon('undo')}Reabrir para edição</button>`
        : `${l.id ? `<button class="btn btn-ghost-danger" data-act="del">${icon('trash')}Excluir</button>` : ''}<span class="grow"></span><button class="btn" data-dclose>Cancelar</button><button class="btn" data-act="save">Salvar</button><button class="btn btn-mint" data-act="savefin">${icon('check')}Salvar e finalizar</button>`
    });
    d.querySelectorAll('[data-dclose]').forEach(b => b.addEventListener('click', U.closeDrawer));
    const form = d.querySelector('#lform');
    const read = () => {
      const v = Object.fromEntries(new FormData(form)); const o = { ...l };
      ['empresa', 'fluig', 'nf', 'fornecedor', 'requisitanteId', 'setor', 'responsavelId', 'dataLancamento', 'vencimento', 'dataPagamento', 'observacao'].forEach(k => { if (k in v) o[k] = String(v[k]).trim(); });
      ['valorOriginal', 'valorPago', 'juros'].forEach(k => { if (k in v) o[k] = Math.round((parseFloat(v[k]) || 0) * 100) / 100; });
      o.divergenciaConferida = !!form.divergenciaConferida.checked; return o;
    };
    let respTouched = !!l.responsavelId;
    if (form.responsavelId) form.responsavelId.addEventListener('change', () => { respTouched = true; });
    form.addEventListener('input', e => { if (e && e.target === form.responsavelId) respTouched = true;
      if (!respTouched && form.requisitanteId && form.requisitanteId.value && R.classify(read()).code === 'requester') form.responsavelId.value = form.requisitanteId.value;
      const o = read(); form.email.value = R.emailDe(o); d.querySelector('#lanalysis').innerHTML = analysisBox(o); });
    form.requisitanteId && form.requisitanteId.addEventListener('change', () => {
      const c = O.db.contato(form.requisitanteId.value); if (!c) return;
      form.setor.value = c.setor;
      form.dispatchEvent(new Event('input'));
    });
    const save = finalizeAfter => {
      const o = read();
      if (!o.requisitanteId || !o.nf || !o.fornecedor) { toast('Informe ao menos requisitante, NF e fornecedor.', 'bad'); return; }
      const s = O.db.state;
      if (s.lancamentos.some(x => x.id !== o.id && x.nf === o.nf && x.fornecedor === o.fornecedor && x.dataPagamento === o.dataPagamento)) { toast('Possível duplicidade: já existe lançamento com a mesma NF, fornecedor e data de pagamento.', 'bad'); return; }
      if (finalizeAfter && R.issues(o).length) { toast('Ainda há pendências: ' + R.issues(o).join('; ') + '.', 'bad'); return; }
      if (!o.id) { o.id = O.db.next('lancamento', 'L', 3); o.criadoEm = U.today(); o.historico = []; o.importacaoId = null; s.lancamentos.unshift(o); log(o, 'Cadastro manual'); }
      else { const t = O.db.lancamento(o.id); Object.assign(t, o); log(t, 'Edição de dados'); }
      const t = O.db.lancamento(o.id);
      if (finalizeAfter) { t.etapa = 'finalizado'; t.finalizadoEm = U.today(); log(t, 'Finalizado e enviado à fila do gestor'); }
      toast(finalizeAfter ? `Lançamento ${t.id} finalizado.` : `Lançamento ${t.id} salvo.`); U.closeDrawer(); O.app.refresh();
    };
    const b = s => d.querySelector(s);
    b('[data-act="save"]') && b('[data-act="save"]').addEventListener('click', () => save(false));
    b('[data-act="savefin"]') && b('[data-act="savefin"]').addEventListener('click', () => save(true));
    b('[data-act="del"]') && b('[data-act="del"]').addEventListener('click', () => excluir([l.id]));
    b('[data-act="reabrir"]') && b('[data-act="reabrir"]').addEventListener('click', () => {
      const t = O.db.lancamento(l.id); t.etapa = 'aberto'; t.finalizadoEm = null; delete O.db.state.rascunhos[t.responsavelId]; log(t, 'Reaberto para edição (removido da fila de envio)');
      toast(`Lançamento ${t.id} reaberto.`); O.app.refresh(); open(t.id, false);
    });
  }

  function details(l, readOnly) {
    const r = enrich(l); const cob = l.cobrancaId ? O.db.cobranca(l.cobrancaId) : null;
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const d = U.drawer({
      title: `Lançamento ${l.id}`, subtitle: `${U.statusChip(r.st)} <span class="muted">${readOnly ? 'Somente leitura' : 'Vinculado a cobrança enviada — edição bloqueada'}</span>`,
      body: `<dl class="dl">${[
        ['Empresa/filial', esc(l.empresa)], ['Requisitante', r.req ? `${esc(r.req.nome)} <span class="muted">· ${esc(r.req.matricula)}</span>` : '—'], ['Setor', esc(l.setor) || '—'],
        ['Responsável pelo atraso', r.resp ? esc(r.resp.nome) : '<span class="miss">não definido</span>'], ['E-mail', esc(r.email) || '<span class="miss">sem e-mail</span>'],
        ['Data de lançamento', date(l.dataLancamento)], ['Vencimento', date(l.vencimento)], ['Data de pagamento', date(l.dataPagamento)],
        ['NF', esc(l.nf) || '—'], ['Fornecedor', esc(l.fornecedor)], ['Fluig', esc(l.fluig) || '—'],
        ['Valor original', money(l.valorOriginal)], ['Valor pago', money(l.valorPago)], ['Juros/multa', `<strong>${money(l.juros)}</strong>`],
        ['Cobrança', cob ? `${esc(cob.id)} · ${U.cobChip(cob.status)}` : '—']].map(([k, v]) => row(k, v)).join('')}</dl>
        <h3>Análise</h3>${analysisBox(l)}
        ${l.observacao ? `<h3>Observação</h3><p>${esc(l.observacao)}</p>` : ''}
        <h3>Histórico</h3><ul class="timeline">${historyList(l)}</ul>`,
      footer: `<span class="grow"></span>${cob ? `<a class="btn" href="#/${readOnly ? 'g' : 'e'}/retornos?id=${cob.id}">${icon('inbox')}Ver cobrança</a>` : ''}<button class="btn btn-primary" data-dclose>Fechar</button>`
    });
    d.querySelectorAll('[data-dclose]').forEach(b => b.addEventListener('click', U.closeDrawer));
    d.querySelectorAll('a.btn').forEach(a => a.addEventListener('click', U.closeDrawer));
  }

  O.lanc = { open, enrich };
})();
