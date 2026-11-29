/* Octopus v2 — Retornos de e-mail. Compartilhada: Emanuel (consulta + revisões) e Gustavo (registro e encerramento). */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const R = O.rules; const { esc, money, date, icon, toast } = U;
  const F = { emanuel: { f: 'todos', q: '', o: 'recentes' }, gustavo: { f: 'todos', q: '', o: 'recentes' } };
  // Dias sem resposta: só para cobranças aguardando retorno, contados desde o envio.
  const semResposta = c => (c.status === 'aguardando' ? U.daysSince(c.enviadaEm) : null);
  const ageCell = d => (d == null ? '<span class="muted">—</span>' : `<span class="age${d >= 30 ? ' age-bad' : d >= 10 ? ' age-warn' : ''}">${d} dia${d === 1 ? '' : 's'}</span>`);

  function log(c, acao) { const now = U.today(); c.historico.push({ em: now, por: O.app.user().nome, acao }); c.ultimoRetornoEm = now; }

  O.screens.retornos = function (el, { role, params }) {
    const f = F[role]; const g = role === 'gustavo'; const p = g ? 'g' : 'e';
    if (params.f) f.f = params.f; if (params.o) f.o = params.o;
    const s = O.db.state; const q = f.q.trim().toLowerCase(); const base = s.cobrancas.filter(c => U.inPeriod(c.enviadaEm));
    const n = { todos: base.length, revisao: base.filter(c => c.revisao && c.revisao.status === 'pendente').length };
    Object.keys(R.COB).forEach(k => n[k] = base.filter(c => c.status === k).length);
    const rows = base.filter(c => (f.f === 'todos' || (f.f === 'revisao' ? c.revisao && c.revisao.status === 'pendente' : c.status === f.f)) &&
      (!q || [c.id, c.nome, c.setor, c.destinatario, c.emailCadastrado, c.justificativa].join(' ').toLowerCase().includes(q)))
      .sort(f.o === 'antigas' ? (a, b) => ((semResposta(b) ?? -1) - (semResposta(a) ?? -1)) || a.enviadaEm.localeCompare(b.enviadaEm) : (a, b) => b.enviadaEm.localeCompare(a.enviadaEm));
    const tabs = [['todos', 'Todas'], ['aguardando', 'Aguardando retorno'], ['aceita', 'Aceitas'], ['contestada', 'Contestadas'], ['parcial', 'Parcialmente aceitas'], ['encerrada', 'Encerradas'], ['revisao', 'Revisão solicitada']];

    el.innerHTML = `<div class="page page-fill">
      <div class="page-head"><div><h1>Retornos de e-mail</h1><p class="muted">${g ? 'Registre o retorno de cada cobrança, solicite revisões ao Emanuel e encerre as tratadas.' : 'Consulte as cobranças enviadas e trate as solicitações de revisão do Gustavo.'}</p></div></div>
      <div class="tabs">${tabs.map(([k, t]) => `<button class="tab${f.f === k ? ' active' : ''}${k === 'contestada' && n[k] ? ' tab-bad' : ''}" data-f="${k}">${t}<span>${n[k]}</span></button>`).join('')}</div>
      <div class="toolbar"><label class="search">${icon('search')}<input type="search" placeholder="Pesquisar cobrança, responsável, setor ou justificativa…" value="${esc(f.q)}"></label>${U.periodFilter()}
        <span class="lbl">Ordenar</span><select data-o aria-label="Ordenação"><option value="recentes"${f.o === 'recentes' ? ' selected' : ''}>Envio mais recente</option><option value="antigas"${f.o === 'antigas' ? ' selected' : ''}>Mais antigas sem retorno</option></select></div>
      <div class="table-wrap"><table class="grid-table">
        <thead><tr><th>Cobrança</th><th>Responsável</th><th>Setor</th>${g ? '<th>Destinatário</th>' : ''}<th class="r">Lanç.</th><th class="r">Valor</th><th class="r">Aceito</th><th>Enviada em</th><th class="r">Dias sem resposta</th><th>Último retorno</th><th>Situação</th><th>Justificativa</th><th>Revisão</th><th class="act"></th></tr></thead>
        <tbody>${rows.map(c => `<tr data-id="${c.id}" class="${c.status === 'contestada' ? 'row-bad' : ''}">
          <td><strong>${esc(c.id)}</strong></td><td>${esc(c.nome)}</td><td>${esc(c.setor)}</td>${g ? `<td><span class="trunc">${esc(c.destinatario)}</span></td>` : ''}
          <td class="r">${c.lancamentoIds.length}</td><td class="r"><strong>${money(c.total)}</strong></td><td class="r">${c.valorAceito != null ? money(c.valorAceito) : '—'}</td>
          <td>${U.dateTime(c.enviadaEm)}</td><td class="r">${ageCell(semResposta(c))}</td><td>${U.dateTime(c.ultimoRetornoEm)}</td><td>${U.cobChip(c.status)}</td>
          <td><span class="trunc trunc-w" title="${esc(c.justificativa)}">${esc(c.justificativa) || '<span class="muted">—</span>'}</span></td>
          <td>${c.revisao ? (c.revisao.status === 'pendente' ? U.chip('Pendente', 'warn') : U.chip('Respondida', 'ok')) : '—'}</td>
          <td class="act"><button class="icon-btn" data-open="${c.id}" title="Abrir">${icon('eye')}</button></td></tr>`).join('') || `<tr><td colspan="14" class="empty">Nenhuma cobrança neste filtro.</td></tr>`}</tbody></table></div>
      <div class="table-foot"><span>${rows.length} cobrança(s)</span><span>Total no filtro: <strong>${money(rows.reduce((a, c) => a + c.total, 0))}</strong></span></div></div>`;

    const rerender = () => O.screens.retornos(el, { role, params: {} });
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { f.f = b.dataset.f; rerender(); });
    el.querySelector('[data-o]').onchange = e => { f.o = e.target.value; rerender(); };
    U.bindPeriod(el, rerender);
    const qi = el.querySelector('input[type=search]'); let t;
    qi.oninput = () => { clearTimeout(t); t = setTimeout(() => { f.q = qi.value; rerender(); const i = el.querySelector('input[type=search]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); };
    el.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => open(tr.dataset.id, role));
    if (params.id || params.f || params.o) history.replaceState(null, '', location.pathname + location.search + `#/${p}/retornos`);
    if (params.id && O.db.cobranca(params.id)) open(params.id, role);
  };

  function open(id, role) {
    const c = O.db.cobranca(id); if (!c) return; const g = role === 'gustavo'; const p = g ? 'g' : 'e';
    const ls = c.lancamentoIds.map(O.db.lancamento).filter(Boolean); const closed = c.status === 'encerrada'; const rev = c.revisao;
    const d = U.drawer({
      title: `Cobrança ${c.id}`, subtitle: `${U.cobChip(c.status)} <span class="muted">${esc(c.nome)} · ${esc(c.setor)}</span>`,
      body: `<dl class="dl">
        <div><dt>Responsável</dt><dd>${esc(c.nome)}</dd></div><div><dt>Destinatário</dt><dd>${esc(c.destinatario)} <span class="muted tiny">(teste; cadastrado: ${esc(c.emailCadastrado || '—')})</span></dd></div>
        <div><dt>Valor cobrado</dt><dd><strong>${money(c.total)}</strong></dd></div><div><dt>Valor aceito</dt><dd>${c.valorAceito != null ? money(c.valorAceito) : '—'}</dd></div>
        <div><dt>Enviada em</dt><dd>${U.dateTime(c.enviadaEm)}${c.status === 'aguardando' ? ` · ${ageCell(semResposta(c))} sem resposta` : ''}</dd></div><div><dt>Último retorno</dt><dd>${U.dateTime(c.ultimoRetornoEm)}</dd></div>
        <div class="span2"><dt>Assunto</dt><dd>${esc(c.assunto)}</dd></div>
        <div class="span2"><dt>Justificativa</dt><dd>${esc(c.justificativa) || '—'}</dd></div>
        ${c.observacoes ? `<div class="span2"><dt>Observações</dt><dd>${esc(c.observacoes)}</dd></div>` : ''}</dl>
        <h3>Lançamentos vinculados <a class="link" href="#/${p}/lancamentos?cobranca=${c.id}" data-close-nav>abrir na planilha</a></h3>
        <table class="grid-table compact"><thead><tr>${!g && rev && rev.status === 'pendente' ? '<th class="chk"></th>' : ''}<th>ID</th><th>NF</th><th>Fornecedor</th><th>Pagamento</th><th class="r">Juros</th></tr></thead>
          <tbody>${ls.map(l => `<tr>${!g && rev && rev.status === 'pendente' ? `<td class="chk"><input type="checkbox" data-reopen="${l.id}" aria-label="Reabrir ${l.id}"></td>` : ''}<td>${esc(l.id)}</td><td>${esc(l.nf)}</td><td><span class="trunc">${esc(l.fornecedor)}</span></td><td>${date(l.dataPagamento)}</td><td class="r">${money(l.juros)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sem lançamentos vinculados.</td></tr>'}</tbody></table>
        ${rev ? `<h3>Solicitação de revisão</h3><div class="review ${rev.status === 'pendente' ? 'review-open' : ''}">
          <p><strong>Gustavo · ${U.dateTime(rev.solicitadaEm)}</strong><br>${esc(rev.motivo)}</p>
          ${rev.resposta ? `<p><strong>Emanuel · ${U.dateTime(rev.respondidaEm)}</strong><br>${esc(rev.resposta)}</p>` : ''}</div>` : ''}
        ${!g && rev && rev.status === 'pendente' ? `<form class="form" id="f-rev"><label class="field"><span>Resposta ao Gustavo *</span><textarea name="resposta" rows="3" placeholder="Descreva a análise realizada…"></textarea></label>
          <p class="muted tiny">Marque acima os lançamentos que precisam de correção: eles voltam para a planilha como pendentes e saem desta cobrança.</p></form>` : ''}
        ${g && !closed ? `<h3>Registrar retorno</h3><form class="form" id="f-ret">
          <div class="grid2"><label class="field"><span>Situação *</span><select name="status">${[['aceita', 'Aceita'], ['contestada', 'Contestada'], ['parcial', 'Parcialmente aceita'], ['aguardando', 'Aguardando retorno']].map(([v, t]) => `<option value="${v}"${c.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field"><span>Valor aceito</span><input type="number" step="0.01" min="0" max="${c.total}" name="valorAceito" value="${c.valorAceito ?? ''}" placeholder="${U.brl(c.total)}"></label></div>
          <label class="field"><span>Justificativa do responsável</span><textarea name="justificativa" rows="2">${esc(c.justificativa)}</textarea></label>
          <label class="field"><span>Observações internas</span><textarea name="observacoes" rows="2">${esc(c.observacoes)}</textarea></label>
          <div class="row-actions"><button type="button" class="btn btn-primary" data-act="ret">${icon('check')}Registrar retorno</button></div></form>
          <div class="future"><strong>${icon('flask', 'ic-xs')}Automação futura</strong><p class="muted tiny">Estes botões serão incluídos no e-mail para resposta direta do responsável. Não funcionais nesta versão.</p>
            <div class="row-actions"><span class="btn btn-sm btn-mint is-disabled">Aceitar cobrança</span><span class="btn btn-sm btn-ghost-danger is-disabled">Contestar cobrança</span></div></div>` : ''}
        <h3>Histórico da cobrança</h3><ul class="timeline">${c.historico.slice().reverse().map(h => `<li><span>${U.dateTime(h.em)} · ${esc(h.por)}</span>${esc(h.acao)}</li>`).join('')}</ul>`,
      footer: g ? `${!closed ? `<button class="btn" data-act="rev" ${rev && rev.status === 'pendente' ? 'disabled title="Já existe revisão pendente"' : ''}>${icon('undo')}Solicitar revisão ao Emanuel</button><span class="grow"></span><button class="btn btn-ghost-danger" data-act="close">${icon('lock')}Encerrar cobrança</button>` : '<span class="grow"></span>'}<button class="btn" data-dclose>Fechar</button>`
        : `<span class="grow"></span><button class="btn" data-dclose>Fechar</button>${rev && rev.status === 'pendente' ? `<button class="btn btn-primary" data-act="answer">${icon('send')}Responder revisão</button>` : ''}`
    });
    d.querySelectorAll('[data-dclose],[data-close-nav]').forEach(b => b.addEventListener('click', U.closeDrawer));
    const on = (q, fn) => { const b = d.querySelector(q); if (b) b.addEventListener('click', fn); };
    const reopenDrawer = () => { O.app.refresh(); open(id, role); };

    on('[data-act="ret"]', () => {
      const f = d.querySelector('#f-ret'); const st = f.status.value; let va = f.valorAceito.value === '' ? null : Math.round(parseFloat(f.valorAceito.value) * 100) / 100;
      if (st === 'aceita' && va == null) va = c.total;
      if (st === 'contestada') va = va ?? 0;
      if (st === 'parcial' && !(va > 0 && va < c.total)) return toast('Informe o valor aceito (maior que zero e menor que o total).', 'bad');
      if (va != null && (va < 0 || va > c.total)) return toast('Valor aceito fora do intervalo da cobrança.', 'bad');
      c.status = st; c.valorAceito = st === 'aguardando' ? null : va; c.justificativa = f.justificativa.value.trim(); c.observacoes = f.observacoes.value.trim();
      log(c, `Retorno registrado: ${R.COB[st][0]}${va != null && st !== 'aguardando' ? ' · aceito ' + money(va) : ''}${c.justificativa ? ' — ' + c.justificativa : ''}`);
      toast('Retorno registrado.'); reopenDrawer();
    });
    on('[data-act="rev"]', () => U.modal({
      title: 'Solicitar revisão ao Emanuel', confirm: 'Solicitar',
      body: `<label class="field"><span>Motivo da revisão *</span><textarea id="rv" rows="4" placeholder="Ex.: o responsável contesta a data de lançamento da NF…"></textarea></label>`,
      onConfirm(root) {
        const m = root.querySelector('#rv').value.trim(); if (!m) { toast('Descreva o motivo da revisão.', 'bad'); return false; }
        c.revisao = { status: 'pendente', motivo: m, solicitadaEm: U.today() }; log(c, 'Revisão solicitada ao Emanuel: ' + m); toast('Revisão solicitada ao Emanuel.'); reopenDrawer();
      }
    }));
    on('[data-act="close"]', () => U.confirmDialog('Encerrar cobrança', `Encerrar a cobrança <strong>${esc(c.id)}</strong> (${money(c.total)})? Após o encerramento não será possível registrar novos retornos.`, () => {
      c.status = 'encerrada'; log(c, 'Cobrança encerrada'); toast(`Cobrança ${c.id} encerrada.`); reopenDrawer();
    }, { confirm: 'Encerrar', danger: true }));
    on('[data-act="answer"]', () => {
      const resp = d.querySelector('#f-rev').resposta.value.trim(); if (!resp) return toast('Escreva a resposta da revisão.', 'bad');
      const ids = [...d.querySelectorAll('[data-reopen]:checked')].map(i => i.dataset.reopen);
      const now = U.today(); const user = O.app.user().nome;
      ids.forEach(lid => { const l = O.db.lancamento(lid); if (!l) return; l.etapa = 'aberto'; l.cobrancaId = null; l.finalizadoEm = null; l.historico.push({ em: now, por: user, acao: `Reaberto para correção (revisão da cobrança ${c.id})` }); });
      c.lancamentoIds = c.lancamentoIds.filter(x => !ids.includes(x)); c.total = +c.lancamentoIds.map(O.db.lancamento).filter(Boolean).reduce((a, l) => a + l.juros, 0).toFixed(2);
      c.revisao = Object.assign(c.revisao, { status: 'respondida', resposta: resp, respondidaEm: now });
      log(c, `Revisão respondida pelo Emanuel${ids.length ? ` · ${ids.length} lançamento(s) reaberto(s): ${ids.join(', ')}` : ''}`);
      if (!c.lancamentoIds.length) { c.status = 'encerrada'; log(c, 'Cobrança encerrada automaticamente: todos os lançamentos foram reabertos'); }
      toast(ids.length ? `Revisão respondida · ${ids.length} lançamento(s) reaberto(s) na planilha.` : 'Revisão respondida.'); reopenDrawer();
    });
  }
})();
