/* Octopus v2 — Enviar e-mails (Gustavo). Agrupamento por responsável; envio simulado. */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const R = O.rules; const { esc, money, date, icon, toast } = U;
  let atual = null;
  const sd = d => (d ? date(d).slice(0, 6) + d.slice(2, 4) : '—');

  function draft(g) {
    const s = O.db.state; const base = R.template(g.contato, g.lancamentos);
    return Object.assign({}, base, s.rascunhos[g.contato.id] || {});
  }
  function itensTable(ls) {
    return `<table class="grid-table mail-table"><thead><tr><th>Fluig</th><th>NF</th><th>Fornecedor</th><th>Vencimento</th><th>Pagamento</th><th class="r">Valor original</th><th class="r">Juros/multa</th></tr></thead>
      <tbody>${ls.map(l => `<tr><td>${esc(l.fluig)}</td><td>${esc(l.nf)}</td><td>${esc(l.fornecedor)}</td><td>${sd(l.vencimento)}</td><td>${sd(l.dataPagamento)}</td><td class="r">${money(l.valorOriginal)}</td><td class="r">${money(l.juros)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="6">Total de juros</td><td class="r"><strong>${money(ls.reduce((a, l) => a + l.juros, 0))}</strong></td></tr></tfoot></table>`;
  }

  O.screens.envio = function (el) {
    const gs = R.grupos();
    if (!gs.some(g => g.contato.id === atual)) atual = gs[0] ? gs[0].contato.id : null;
    const g = gs.find(x => x.contato.id === atual); const d = g ? draft(g) : null; const edited = g && O.db.state.rascunhos[g.contato.id];
    el.innerHTML = `<div class="page page-fill">
      <div class="page-head"><div><h1>Enviar e-mails</h1><p class="muted">Cobranças agrupadas por responsável a partir dos lançamentos finalizados pelo Emanuel. Assunto e texto são editáveis; dados financeiros não.</p></div>
        <div class="actions"><span class="env-pill">${icon('flask', 'ic-xs')}Destinatário de teste: ${esc(O.db.TEST_EMAIL)}</span></div></div>
      ${gs.length ? `<div class="split">
        <aside class="split-list"><div class="split-head"><strong>${gs.length} cobrança(s) prontas</strong><span>${money(gs.reduce((a, x) => a + x.total, 0))}</span></div>
          <ul>${gs.map(x => `<li><button class="group${x.contato.id === atual ? ' active' : ''}" data-g="${x.contato.id}">
            <span class="avatar sm">${esc(x.contato.nome[0])}</span><span class="g-t"><strong>${esc(x.contato.nome)}</strong><small>${esc(x.contato.setor)} · mat. ${esc(x.contato.matricula)}</small><small>${x.lancamentos.length} lançamento(s)</small></span>
            <span class="g-v">${money(x.total)}${O.db.state.rascunhos[x.contato.id] ? '<small>editado</small>' : ''}</span></button></li>`).join('')}</ul></aside>
        <section class="split-main">
          <div class="mail-meta">
            <div class="mm-row"><span>Responsável</span><strong>${esc(g.contato.nome)}</strong><span class="muted">· ${esc(g.contato.setor)} · matrícula ${esc(g.contato.matricula)}</span></div>
            <div class="mm-row"><span>Para</span><strong>${esc(O.db.TEST_EMAIL)}</strong><small class="muted mm-note">E-mail cadastrado: ${esc(g.contato.email)} — substituído pelo destinatário de teste neste ambiente.</small></div>
            <label class="field"><span>Assunto</span><input id="m-assunto" value="${esc(d.assunto)}"></label>
            <label class="field"><span>Mensagem</span><textarea id="m-corpo" rows="9">${esc(d.corpo)}</textarea></label>
          </div>
          <div class="mail-preview">
            <div class="mp-label">Preview do e-mail</div>
            <div class="mp-card">
              <div class="mp-head"><span class="logo logo-light sm"><svg class="logo-mark" aria-hidden="true"><use href="#logo-mark"/></svg><span class="logo-word">Octopus</span></span><span class="muted tiny">Financeiro · Gestão de juros</span></div>
              <div class="mp-subject" id="p-assunto">${esc(d.assunto)}</div>
              <div class="mp-body" id="p-corpo">${esc(d.corpo).replace(/\n/g, '<br>')}</div>
              <div class="mp-locked">${icon('lock', 'ic-xs')}Lançamentos vinculados · dados financeiros não editáveis</div>
              ${itensTable(g.lancamentos)}
              <div class="mp-actions" title="Estrutura preparada para automação futura — não funcional nesta versão">
                <span class="btn btn-mint btn-sm is-disabled">${icon('check')}Aceitar cobrança</span><span class="btn btn-sm btn-ghost-danger is-disabled">${icon('x')}Contestar cobrança</span>
                <small class="muted">Botões de resposta direta no e-mail · automação futura</small></div>
            </div>
          </div>
          <div class="split-foot"><span class="muted">${g.lancamentos.length} lançamento(s) · total <strong>${money(g.total)}</strong></span><span class="grow"></span>
            ${edited ? `<button class="btn btn-ghost" data-act="restore">${icon('undo')}Restaurar texto padrão</button>` : ''}
            <button class="btn btn-primary" data-act="send">${icon('send')}Enviar (simulado)</button></div>
        </section></div>`
        : `<div class="empty-state">${icon('inbox', 'ic-xl')}<h2>Nenhuma cobrança pronta para envio</h2><p class="muted">Os lançamentos finalizados pelo Emanuel aparecem aqui automaticamente, agrupados por responsável.</p><a class="btn" href="#/g/retornos">Ir para retornos</a></div>`}
    </div>`;
    if (!g) return;
    const rerender = () => O.screens.envio(el);
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { atual = b.dataset.g; rerender(); });
    const a = el.querySelector('#m-assunto'), c = el.querySelector('#m-corpo');
    const persist = () => { O.db.state.rascunhos[g.contato.id] = { assunto: a.value, corpo: c.value }; O.db.save(); el.querySelector('#p-assunto').textContent = a.value; el.querySelector('#p-corpo').innerHTML = esc(c.value).replace(/\n/g, '<br>'); };
    a.oninput = persist; c.oninput = persist;
    const rs = el.querySelector('[data-act="restore"]'); if (rs) rs.onclick = () => { delete O.db.state.rascunhos[g.contato.id]; O.db.save(); rerender(); };
    el.querySelector('[data-act="send"]').onclick = () => {
      if (!a.value.trim() || !c.value.trim()) return toast('Assunto e mensagem são obrigatórios.', 'bad');
      U.confirmDialog('Enviar cobrança (simulado)', `Enviar para <strong>${esc(O.db.TEST_EMAIL)}</strong> a cobrança de <strong>${esc(g.contato.nome)}</strong> · ${g.lancamentos.length} lançamento(s) · <strong>${money(g.total)}</strong>?<br><span class="muted">Nenhum e-mail real será enviado. A cobrança seguirá para a central de retornos.</span>`, () => {
        const s = O.db.state; const now = U.today(); const id = O.db.next('cobranca', 'CB-', 4);
        s.cobrancas.unshift({ id, responsavelId: g.contato.id, nome: g.contato.nome, setor: g.contato.setor, emailCadastrado: g.contato.email, destinatario: O.db.TEST_EMAIL, assunto: a.value.trim(), corpo: c.value, lancamentoIds: g.lancamentos.map(l => l.id), total: g.total, status: 'aguardando', enviadaEm: now, ultimoRetornoEm: null, valorAceito: null, justificativa: '', observacoes: '', revisao: null, historico: [{ em: now, por: O.app.user().nome, acao: 'E-mail enviado (simulado) para ' + O.db.TEST_EMAIL }] });
        g.lancamentos.forEach(l => { const t = O.db.lancamento(l.id); t.etapa = 'enviado'; t.cobrancaId = id; t.historico.push({ em: now, por: O.app.user().nome, acao: `Cobrança ${id} enviada (simulado)` }); });
        delete s.rascunhos[g.contato.id]; atual = null;
        toast(`Cobrança ${id} enviada (simulado) e movida para Retornos.`); O.app.refresh();
      }, { confirm: 'Enviar' });
    };
  };
})();
