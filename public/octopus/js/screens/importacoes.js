/* Octopus v2 — Importações (simulação visual; os motores de conciliação do backend não são acionados nesta etapa). */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const R = O.rules; const { esc, money, date, icon, toast } = U;
  const SLOTS = [
    { k: 'finr', t: 'FINR190', d: 'Baixas a pagar · Jur/Multa', ext: '.xml' },
    { k: 'fina', t: 'FINA750', d: 'Títulos · chave composta', ext: '.xml' },
    { k: 'fluig', t: 'Fluig', d: 'Solicitações e requisitantes', ext: '.xlsx' }
  ];
  const st = { files: {}, preview: null, busy: false };

  function simulate() {
    const s = O.db.state; const n = (s.seq.importacao || 0) + 1; const p = String(n).padStart(2, '0');
    const last = s.lancamentos.slice().sort((a, b) => (b.dataPagamento || '').localeCompare(a.dataPagamento || ''))[0];
    const base = { empresa: O.db.EMPRESAS[0], dataLancamento: '2026-11-23', vencimento: '2026-11-25', dataPagamento: '2026-11-27' };
    const rows = [
      { ...base, requisitanteId: 'c09', fornecedor: O.db.FORNECEDORES[0], valorOriginal: 4120, juros: 49.44 },
      { ...base, empresa: O.db.EMPRESAS[2], requisitanteId: 'c05', fornecedor: O.db.FORNECEDORES[7], valorOriginal: 1380, juros: 16.56 },
      { ...base, empresa: O.db.EMPRESAS[1], requisitanteId: 'c08', fornecedor: O.db.FORNECEDORES[3], valorOriginal: 2905, juros: 34.86 },
      { ...base, novo: { matricula: '115' + p, nome: 'Lucas Teixeira' + (n > 1 ? ' ' + n : ''), setor: 'Patrimônio' }, fornecedor: O.db.FORNECEDORES[5], valorOriginal: 3640, juros: 43.68 },
      { ...base, requisitanteId: '', semFluig: true, fornecedor: O.db.FORNECEDORES[6], valorOriginal: 5210, juros: 62.52 },
      { ...base, requisitanteId: 'c12', dataLancamento: '2026-11-13', vencimento: '2026-11-24', fornecedor: O.db.FORNECEDORES[2], valorOriginal: 7750, juros: 93.00 }
    ].map((r, i) => ({ ...r, nf: '000' + (190000 + n * 10 + i), fluig: r.semFluig ? '' : String(107000 + n * 10 + i), valorPago: +(r.valorOriginal + r.juros).toFixed(2) }));
    if (last) rows.push({ ...last, dup: true });
    const out = rows.map(r => {
      if (r.dup) return { r, sit: 'dup', nome: (O.db.contato(r.requisitanteId) || {}).nome || '', setor: r.setor, obs: `Duplicidade de ${r.id} (NF + fornecedor + data de pagamento)` };
      const c = r.novo ? (s.contatos.find(x => x.matricula === r.novo.matricula) || null) : O.db.contato(r.requisitanteId);
      const nome = c ? c.nome : r.novo ? r.novo.nome : '';
      const setor = c ? c.setor : r.novo ? r.novo.setor : '';
      const email = c ? c.email : '';
      const tmp = { ...r, requisitanteId: c ? c.id : r.novo ? '__novo' : '', setor };
      const cl = R.classify(tmp); const obs = [];
      if (r.novo && !c) obs.push('Novo requisitante identificado no Fluig');
      if (r.semFluig) obs.push('Solicitação Fluig não localizada');
      if (!email && (c || r.novo)) obs.push('Sem e-mail cadastrado');
      if (cl.code === 'investigate') obs.push('≥ 5 dias úteis: investigar responsabilidade');
      return { r, nome, setor, email, cl, sit: obs.length ? 'pend' : 'ok', obs: obs.join(' · ') || 'E-mail recuperado do cadastro' };
    });
    const valid = out.filter(x => x.sit !== 'dup');
    return {
      n, rows: out, movimentacoes: 296 + n * 13, ocorrencias: out.length, juros: +out.reduce((a, x) => a + x.r.juros, 0).toFixed(2),
      vinculos: valid.filter(x => x.r.fluig && x.nome).length, pendencias: valid.filter(x => x.sit === 'pend').length,
      duplicidades: out.length - valid.length, emails: valid.filter(x => x.email).length, novos: valid.filter(x => x.r.novo).length
    };
  }

  function save() {
    const pv = st.preview; if (!pv) return; const s = O.db.state; const user = O.app.user().nome;
    const id = O.db.next('importacao', 'IMP-', 4); let salvos = 0;
    pv.rows.filter(x => x.sit !== 'dup').forEach(x => {
      const r = x.r; let reqId = r.requisitanteId;
      if (r.novo) {
        let c = s.contatos.find(k => k.matricula === r.novo.matricula);
        if (!c) { c = { id: O.db.next('contato', 'c', 2), matricula: r.novo.matricula, nome: r.novo.nome, setor: r.novo.setor, email: '', origem: 'Fluig', novo: true, criadoEm: U.today(), atualizadoEm: U.today() }; s.contatos.push(c); }
        reqId = c.id;
      }
      const c = O.db.contato(reqId);
      const l = { id: O.db.next('lancamento', 'L', 3), empresa: r.empresa, requisitanteId: reqId || '', setor: c ? c.setor : '', responsavelId: '', dataLancamento: r.dataLancamento, vencimento: r.vencimento, dataPagamento: r.dataPagamento, nf: r.nf, fornecedor: r.fornecedor, valorOriginal: r.valorOriginal, valorPago: r.valorPago, juros: r.juros, fluig: r.fluig, etapa: 'aberto', cobrancaId: null, divergenciaConferida: false, origem: 'Importação', importacaoId: id, observacao: '', criadoEm: U.today(), atualizadoEm: U.today(), finalizadoEm: null, historico: [{ em: U.today(), por: user, acao: `Importado e conciliado (${id})` }] };
      if (c && R.classify(l).code === 'requester') l.responsavelId = c.id;
      s.lancamentos.unshift(l); salvos++;
    });
    s.importacoes.unshift({ id, em: U.today(), por: user, arquivos: SLOTS.map(x => st.files[x.k].name), movimentacoes: pv.movimentacoes, ocorrencias: pv.ocorrencias, juros: pv.juros, vinculos: pv.vinculos, pendencias: pv.pendencias, duplicidades: pv.duplicidades, emails: pv.emails, salvos });
    st.preview = null; st.files = {};
    toast(`${salvos} lançamento(s) salvos · ${pv.duplicidades} duplicidade(s) ignorada(s).`); O.app.refresh();
  }

  // Situação de cada arquivo selecionado (validação local; o conteúdo não é lido nesta versão).
  function situacao(slot, f) {
    if (!f) return { ok: false, label: 'Aguardando arquivo', tone: 'muted' };
    if (!f.name.toLowerCase().endsWith(slot.ext)) return { ok: false, label: `Formato inválido · esperado ${slot.ext.toUpperCase()}`, tone: 'bad' };
    if (!f.size) return { ok: false, label: 'Arquivo vazio', tone: 'bad' };
    return { ok: true, label: 'Pronto para processar', tone: 'ok' };
  }
  const SIT = { ok: ['Vinculado', 'ok'], pend: ['Pendente', 'warn'], dup: ['Duplicidade', 'bad'] };

  O.screens.importacoes = function (el) {
    const ready = SLOTS.every(x => situacao(x, st.files[x.k]).ok); const pv = st.preview; const s = O.db.state;
    const pf = st.pvFilter || 'todos'; const pvRows = pv ? pv.rows.filter(x => pf === 'todos' || x.sit === pf) : [];
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1>Importações</h1><p class="muted">Envie os três relatórios, processe a conciliação e confira o preview antes de salvar.</p></div>
        <div class="actions"><button class="btn" data-act="demo">${icon('flask')}Usar arquivos de demonstração</button></div></div>
      <div class="upload-row">${SLOTS.map(x => { const f = st.files[x.k]; const si = situacao(x, f); return `<div class="drop${f ? (si.ok ? ' drop-ok' : ' drop-bad') : ''}">
        <input type="file" accept="${x.ext}" data-slot="${x.k}" id="file-${x.k}" hidden>
        <span class="drop-ic">${icon(f ? (si.ok ? 'check' : 'alert') : 'file')}</span>
        <span class="drop-t"><strong>${x.t}</strong> <em>${x.ext.slice(1).toUpperCase()}</em>
          ${f ? `<span class="drop-name" title="${esc(f.name)}">${esc(f.name)}</span><span class="drop-meta"><span class="muted tiny">${U.fileSize(f.size)}</span>${U.chip(si.label, si.tone)}</span>` : `<small>${x.d}</small>`}</span>
        <span class="drop-acts"><label class="btn btn-sm" for="file-${x.k}">${f ? 'Substituir' : 'Selecionar'}</label>${f ? `<button class="btn btn-sm btn-ghost-danger" data-rm="${x.k}" title="Remover arquivo">${icon('x', 'ic-xs')}Remover</button>` : ''}</span></div>`; }).join('')}
        <div class="upload-go"><button class="btn btn-primary" data-act="proc" ${ready && !st.busy ? '' : 'disabled'}>${icon('refresh')}${st.busy ? 'Processando…' : 'Processar e conciliar'}</button>
        <small class="muted">Somente Jur/Multa &gt; 0 · chave composta FINA750 · base Fluig</small></div>
      </div>
      ${pv ? `<section class="panel">
        <div class="panel-head"><h2>Resultado da conciliação <span class="muted">· preview, ainda não salvo</span></h2>
          <div class="actions"><button class="btn" data-act="discard">Descartar</button><button class="btn btn-mint" data-act="save">${icon('check')}Salvar lançamentos (${pv.ocorrencias - pv.duplicidades})</button></div></div>
        <div class="kpis kpis-6">
          ${U.kpi('Movimentações lidas', U.num(pv.movimentacoes), 'FINR190')}
          ${U.kpi('Juros identificados', money(pv.juros), pv.ocorrencias + ' ocorrências')}
          ${U.kpi('Vínculos encontrados', pv.vinculos, 'FINA750 → Fluig', 'ok')}
          ${U.kpi('E-mails recuperados', pv.emails, 'do cadastro', 'ok')}
          ${U.kpi('Pendências', pv.pendencias, pv.novos + ' novo(s) requisitante(s)', 'warn')}
          ${U.kpi('Duplicidades', pv.duplicidades, 'serão ignoradas', 'bad')}
        </div>
        <div class="pv-summary">${icon('info', 'ic-xs')}
          <span>Arquivos: <strong>${SLOTS.map(x => esc(st.files[x.k].name)).join(' · ')}</strong></span>
          <span>Ao salvar: <strong>${pv.ocorrencias - pv.duplicidades}</strong> lançamento(s) · <strong>${money(pv.rows.filter(x => x.sit !== 'dup').reduce((a, x) => a + x.r.juros, 0))}</strong> · <strong>${pv.novos}</strong> novo(s) requisitante(s) no cadastro · <strong>${pv.duplicidades}</strong> duplicidade(s) ignorada(s)</span></div>
        <div class="tabs">${[['todos', 'Todas', pv.rows.length], ['ok', 'Vinculadas', pv.rows.filter(x => x.sit === 'ok').length], ['pend', 'Com pendência', pv.pendencias], ['dup', 'Duplicidades', pv.duplicidades]].map(([k, t, n]) => `<button class="tab${pf === k ? ' active' : ''}" data-pf="${k}">${t}<span>${n}</span></button>`).join('')}</div>
        <div class="table-wrap"><table class="grid-table">
          <thead><tr><th>Situação</th><th>Fluig</th><th>Resp. sugerido</th><th>Fornecedor</th><th class="r">Juros/multa</th><th>Requisitante</th><th>Setor</th><th>NF</th><th>Lançamento</th><th>Vencimento</th><th>Pagamento</th><th class="r">Valor original</th><th>E-mail</th><th>Análise</th><th>Observação</th></tr></thead>
          <tbody>${pvRows.map(x => `<tr class="${x.sit === 'dup' ? 'row-dup' : x.sit === 'pend' ? 'row-pend' : ''}">
            <td>${U.chip(...SIT[x.sit])}</td><td>${esc(x.r.fluig) || '<span class="miss">—</span>'}</td>
            <td>${x.sit === 'dup' ? '—' : x.cl && x.cl.code === 'requester' && x.nome ? esc(x.nome) : '<span class="miss">definir</span>'}</td>
            <td><span class="trunc">${esc(x.r.fornecedor)}</span></td><td class="r"><strong>${money(x.r.juros)}</strong></td>
            <td>${esc(x.nome) || '<span class="miss">—</span>'}</td><td>${esc(x.setor) || '—'}</td><td>${esc(x.r.nf)}</td>
            <td>${date(x.r.dataLancamento)}</td><td>${date(x.r.vencimento)}</td><td>${date(x.r.dataPagamento)}</td>
            <td class="r">${money(x.r.valorOriginal)}</td>
            <td>${x.sit === 'dup' ? '—' : x.email ? `<span class="trunc">${esc(x.email)}</span>` : '<span class="miss">sem e-mail</span>'}</td>
            <td>${x.cl ? U.chip(x.cl.label, x.cl.code === 'requester' ? 'info' : 'warn') : '—'}</td><td class="muted">${esc(x.obs)}</td></tr>`).join('') || '<tr><td colspan="15" class="empty">Nenhuma linha nesta situação.</td></tr>'}</tbody></table></div>
      </section>` : ''}
      <section class="panel">
        <div class="panel-head"><h2>Histórico de importações</h2></div>
        <div class="table-wrap"><table class="grid-table">
          <thead><tr><th>ID</th><th>Data</th><th>Usuário</th><th>Arquivos</th><th class="r">Movimentações</th><th class="r">Ocorrências</th><th class="r">Juros</th><th class="r">Vínculos</th><th class="r">Pendências</th><th class="r">Duplicidades</th><th class="r">Salvos</th></tr></thead>
          <tbody>${s.importacoes.slice().sort((a, b) => b.em.localeCompare(a.em)).map(i => `<tr><td><strong>${esc(i.id)}</strong></td><td>${U.dateTime(i.em)}</td><td>${esc(i.por)}</td><td class="muted"><span class="trunc trunc-w" title="${esc(i.arquivos.join(', '))}">${esc(i.arquivos.join(' · '))}</span></td>
            <td class="r">${U.num(i.movimentacoes)}</td><td class="r">${i.ocorrencias}</td><td class="r">${money(i.juros)}</td><td class="r">${i.vinculos}</td><td class="r">${i.pendencias}</td><td class="r">${i.duplicidades}</td><td class="r"><strong>${i.salvos}</strong></td></tr>`).join('')}</tbody></table></div>
      </section></div>`;

    const rerender = () => O.screens.importacoes(el);
    el.querySelectorAll('input[type=file]').forEach(inp => inp.addEventListener('change', () => {
      const f = inp.files[0]; const slot = SLOTS.find(x => x.k === inp.dataset.slot); if (!f) return;
      st.files[slot.k] = { name: f.name, size: f.size }; st.preview = null;
      const si = situacao(slot, st.files[slot.k]); if (!si.ok) toast(`${slot.t}: ${si.label.toLowerCase()}.`, 'bad');
      rerender();
    }));
    el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { delete st.files[b.dataset.rm]; st.preview = null; rerender(); }));
    el.querySelectorAll('[data-pf]').forEach(b => b.addEventListener('click', () => { st.pvFilter = b.dataset.pf; rerender(); }));
    const on = (q, fn) => { const b = el.querySelector(q); if (b) b.addEventListener('click', fn); };
    on('[data-act="demo"]', () => { st.files = { finr: { name: 'finr190_demo.xml', size: 412000 }, fina: { name: 'fina750_demo.xml', size: 268000 }, fluig: { name: 'fluig_solicitacoes_demo.xlsx', size: 96000 } }; st.preview = null; rerender(); });
    on('[data-act="proc"]', () => { st.busy = true; rerender(); setTimeout(() => { st.busy = false; st.preview = simulate(); st.pvFilter = "todos"; rerender(); }, 650); });
    on('[data-act="discard"]', () => { st.preview = null; rerender(); });
    on('[data-act="save"]', save);
  };
})();
