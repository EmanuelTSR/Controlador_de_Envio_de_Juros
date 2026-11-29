/* Octopus v2 — Home do Emanuel e Home do Gustavo. Indicadores calculados dos registros, filtrados pelo período global. */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const R = O.rules; const { esc, money, icon } = U;
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const sum = a => a.reduce((s, l) => s + (l.juros ?? l.total ?? 0), 0);

  function porMes(ls, n = 6) {
    const ref = ls.map(l => l.dataPagamento).filter(Boolean).sort().pop() || new Date().toISOString().slice(0, 10);
    let y = +ref.slice(0, 4), m = +ref.slice(5, 7) - 1; const out = [];
    for (let i = 0; i < n; i++) { const k = `${y}-${String(m + 1).padStart(2, '0')}`; out.unshift({ k, label: MESES[m] + '/' + String(y).slice(2), v: 0 }); m--; if (m < 0) { m = 11; y--; } }
    ls.forEach(l => { const p = out.find(o => l.dataPagamento && l.dataPagamento.startsWith(o.k)); if (p) p.v += l.juros; });
    return out;
  }
  function porSetor(ls) {
    const m = {}; ls.forEach(l => { m[l.setor || 'Sem setor'] = (m[l.setor || 'Sem setor'] || 0) + l.juros; });
    return Object.entries(m).map(([label, v]) => ({ label, v })).sort((a, b) => b.v - a.v);
  }
  const shortcut = (href, n, label, tone, ic) => `<a class="shortcut" href="${href}"><span class="sc-ic sc-${tone}">${icon(ic)}</span><span class="sc-t"><strong>${n}</strong> ${label}</span>${icon('chev', 'ic-xs')}</a>`;
  // Última importação pela data/hora (independe da ordem do array).
  const ultimaImportacao = () => O.db.state.importacoes.slice().sort((a, b) => b.em.localeCompare(a.em))[0] || null;
  const periodLs = () => O.db.state.lancamentos.filter(l => U.inPeriod(U.lancDate(l)));
  const periodCb = () => O.db.state.cobrancas.filter(c => U.inPeriod(c.enviadaEm));
  const responsaveis = fin => new Set(fin.map(l => l.responsavelId)).size;
  const naoConferida = l => Math.abs(R.divergencia(l)) >= 0.01 && !l.divergenciaConferida;

  O.screens.emanuelHome = function (el) {
    const s = O.db.state; const ls = periodLs(); const st = l => R.status(l);
    const pend = ls.filter(l => st(l) === 'pendente'), comp = ls.filter(l => st(l) === 'completo'), fin = ls.filter(l => st(l) === 'finalizado'), env = ls.filter(l => st(l) === 'enviado');
    const semEmail = s.contatos.filter(c => !c.email);
    const semEmailUso = semEmail.filter(c => ls.some(l => l.etapa === 'aberto' && (l.requisitanteId === c.id || l.responsavelId === c.id)));
    const div = ls.filter(l => l.etapa === 'aberto' && naoConferida(l));
    const semResp = ls.filter(l => l.etapa === 'aberto' && !l.responsavelId);
    const cbs = periodCb(); const rev = s.cobrancas.filter(c => c.revisao && c.revisao.status === 'pendente');
    const ult = ultimaImportacao(); const per = U.periodLabel();
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1>Olá, Emanuel</h1><p class="muted">Visão operacional do controle de juros${ult ? ` · última importação <strong>${esc(ult.id)}</strong> em ${U.dateTime(ult.em)} (${ult.salvos} salvos)` : ' · nenhuma importação registrada'}.</p></div>
        <div class="actions">${U.periodFilter()}<a class="btn" href="#/e/importacoes">${icon('upload')}Nova importação</a><a class="btn btn-primary" href="#/e/lancamentos?status=pendente">${icon('table')}Tratar pendências</a></div></div>
      <div class="kpis kpis-4">
        ${U.kpi('Total de juros identificados', money(sum(ls)), ls.length + ' lançamentos · ' + esc(per), '', '#/e/lancamentos?status=todos')}
        ${U.kpi('Lançamentos pendentes', pend.length, money(sum(pend)) + ' · ' + comp.length + ' completos a finalizar', 'warn', '#/e/lancamentos?status=pendente')}
        ${U.kpi('Prontos para envio', fin.length, money(sum(fin)) + ' · ' + responsaveis(fin) + ' responsável(is)', 'ok', '#/e/lancamentos?status=finalizado')}
        ${U.kpi('Requisitantes sem e-mail', semEmail.length, semEmailUso.length + ' com lançamentos em aberto', 'bad', '#/e/contatos?f=sem')}
      </div>
      <div class="cols-2-1">
        <section class="panel"><div class="panel-head"><h2>Evolução dos juros por período</h2><span class="muted">por mês de pagamento · R$ · ${esc(per)}</span></div>${U.barChart(porMes(ls), { color: 'var(--blue)' })}</section>
        <section class="panel"><div class="panel-head"><h2>Principais pendências</h2></div><div class="shortcuts">
          ${shortcut('#/e/lancamentos?status=pendente', pend.length, 'lançamentos com pendências', 'warn', 'alert')}
          ${shortcut('#/e/lancamentos?status=completo', comp.length, 'completos aguardando finalização', 'info', 'check')}
          ${shortcut('#/e/lancamentos?status=todos&x=semresp', semResp.length, 'sem responsável definido', 'warn', 'user')}
          ${shortcut('#/e/lancamentos?status=divergencia', div.length, 'divergências financeiras a conferir', 'bad', 'scale')}
          ${shortcut('#/e/contatos?f=sem', semEmailUso.length, 'requisitantes sem e-mail com pendência', 'bad', 'mail')}
          ${shortcut('#/e/retornos?f=revisao', rev.length, 'revisões solicitadas pelo Gustavo', 'navy', 'inbox')}
        </div></section>
      </div>
      <section class="panel"><div class="panel-head"><h2>Fluxo da etapa atual</h2><span class="muted">${esc(per)}</span></div>
        <ol class="flow">${[['Importação', s.importacoes.length + ' importação(ões)'], ['Conciliação', 'chaves compostas'], ['E-mails recuperados', (s.contatos.length - semEmail.length) + ' de ' + s.contatos.length], ['Conferência', pend.length + ' pendentes · ' + comp.length + ' completos'], ['Finalização', fin.length + ' na fila'], ['Envio · Gustavo', env.length + ' enviados'], ['Retorno', cbs.filter(c => c.status === 'aguardando').length + ' aguardando']].map(([t, d], i) => `<li class="${i < 5 ? 'mine' : ''}"><span>${i + 1}</span><div><strong>${t}</strong><small>${d}</small></div></li>`).join('')}</ol></section>
    </div>`;
    U.bindPeriod(el, () => O.screens.emanuelHome(el));
  };

  O.screens.gestorHome = function (el) {
    const ls = periodLs(); const fin = ls.filter(l => l.etapa === 'finalizado'); const cb = periodCb();
    const by = k => cb.filter(c => c.status === k); const per = U.periodLabel();
    const aguard = by('aguardando'); const maisAntiga = Math.max(0, ...aguard.map(c => U.daysSince(c.enviadaEm)));
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1>Olá, Gustavo</h1><p class="muted">Acompanhamento das cobranças de juros por responsável · ${esc(per)}.</p></div>
        <div class="actions">${U.periodFilter()}<a class="btn btn-primary" href="#/g/envio">${icon('send')}Revisar e enviar (${R.grupos().length})</a></div></div>
      <div class="kpis kpis-6">
        ${U.kpi('Total de juros', money(sum(ls)), ls.length + ' lançamentos', '', '#/g/lancamentos?status=todos')}
        ${U.kpi('Prontas para envio', responsaveis(fin), fin.length + ' lanç. · ' + money(sum(fin)), 'ok', '#/g/envio')}
        ${U.kpi('Cobranças enviadas', cb.length, money(sum(cb)), '', '#/g/retornos?f=todos')}
        ${U.kpi('Aguardando retorno', aguard.length, aguard.length ? money(sum(aguard)) + ' · mais antiga há ' + maisAntiga + ' d' : 'nenhuma', 'warn', '#/g/retornos?f=aguardando&o=antigas')}
        ${U.kpi('Aceitas', by('aceita').length, by('parcial').length + ' parcialmente aceita(s)', 'ok', '#/g/retornos?f=aceita')}
        ${U.kpi('Contestadas', by('contestada').length, money(sum(by('contestada'))), 'bad', '#/g/retornos?f=contestada')}
      </div>
      <div class="cols-2-1">
        <section class="panel"><div class="panel-head"><h2>Distribuição dos juros por setor</h2><span class="muted">${esc(per)}</span></div>${ls.length ? U.hBars(porSetor(ls)) : '<p class="muted">Sem lançamentos no período.</p>'}</section>
        <section class="panel"><div class="panel-head"><h2>Últimos retornos</h2><a class="link" href="#/g/retornos">Ver todos</a></div>
          <ul class="mini-list">${cb.slice().sort((a, b) => (b.ultimoRetornoEm || b.enviadaEm).localeCompare(a.ultimoRetornoEm || a.enviadaEm)).slice(0, 6).map(c => `<li><a href="#/g/retornos?id=${c.id}"><span><strong>${esc(c.nome)}</strong><small>${esc(c.id)} · ${esc(c.setor)}</small></span><span class="r">${money(c.total)}<br>${U.cobChip(c.status)}</span></a></li>`).join('') || '<li class="muted">Nenhuma cobrança no período.</li>'}</ul></section>
      </div>
    </div>`;
    U.bindPeriod(el, () => O.screens.gestorHome(el));
  };
})();
