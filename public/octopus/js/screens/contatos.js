/* Octopus v2 — Cadastro de e-mails (requisitantes identificados pelo Fluig, chave: matrícula). */
(function () {
  'use strict';
  const O = window.O; const U = O.ui; const { esc, icon, toast } = U;
  const F = { q: '', f: 'todos' };
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  O.screens.contatos = function (el, ctx = {}) {
    const params = ctx.params || {};
    if (params.f) { F.f = params.f; history.replaceState(null, '', location.pathname + location.search + '#/e/contatos'); }
    const s = O.db.state; const q = F.q.trim().toLowerCase();
    const nomes = {}; s.contatos.forEach(c => { const k = c.nome.toLowerCase(); nomes[k] = (nomes[k] || 0) + 1; });
    const usage = id => s.lancamentos.filter(l => l.requisitanteId === id || l.responsavelId === id);
    const rows = s.contatos.filter(c => {
      if (F.f === 'sem' && c.email) return false; if (F.f === 'novos' && !c.novo) return false; if (F.f === 'homo' && nomes[c.nome.toLowerCase()] < 2) return false;
      return !q || [c.nome, c.matricula, c.setor, c.email].join(' ').toLowerCase().includes(q);
    }).sort((a, b) => (Number(!!a.email) - Number(!!b.email)) || (Number(b.novo) - Number(a.novo)) || a.nome.localeCompare(b.nome, 'pt-BR'));
    const n = { todos: s.contatos.length, sem: s.contatos.filter(c => !c.email).length, novos: s.contatos.filter(c => c.novo).length, homo: s.contatos.filter(c => nomes[c.nome.toLowerCase()] > 1).length };

    el.innerHTML = `<div class="page page-fill">
      <div class="page-head"><div><h1>Cadastro de e-mails</h1><p class="muted">Requisitantes identificados pelo Fluig. O cadastro é indexado pela matrícula e o e-mail é reaproveitado automaticamente nas próximas importações.</p></div>
        <div class="actions"><button class="btn" data-act="lote" ${n.sem ? '' : 'disabled'}>${icon('mail')}Cadastrar e-mails pendentes (${n.sem})</button><button class="btn btn-primary" data-act="novo">${icon('plus')}Novo contato</button></div></div>
      <div class="tabs">${[['todos', 'Todos'], ['sem', 'Sem e-mail'], ['novos', 'Novos requisitantes'], ['homo', 'Homônimos']].map(([k, t]) => `<button class="tab${F.f === k ? ' active' : ''}" data-f="${k}">${t}<span>${n[k]}</span></button>`).join('')}</div>
      <div class="toolbar"><label class="search">${icon('search')}<input type="search" placeholder="Pesquisar nome, matrícula, setor ou e-mail…" value="${esc(F.q)}"></label></div>
      <div class="table-wrap"><table class="grid-table">
        <thead><tr><th>Nome</th><th>Matrícula (identificador)</th><th>Setor</th><th>E-mail</th><th>Origem</th><th class="r">Lançamentos</th><th class="r">Pendentes sem e-mail</th><th>Situação</th><th>Atualizado</th><th class="act"></th></tr></thead>
        <tbody>${rows.map(c => { const u = usage(c.id); const pend = u.filter(l => l.etapa === 'aberto').length; return `<tr data-id="${c.id}" class="${c.email ? '' : 'row-pend'}">
          <td><strong>${esc(c.nome)}</strong>${nomes[c.nome.toLowerCase()] > 1 ? ' ' + U.chip('Homônimo', 'info', 'Mesmo nome, matrícula diferente') : ''}</td><td class="mono">${esc(c.matricula)}</td><td>${esc(c.setor)}</td>
          <td>${c.email ? esc(c.email) : '<span class="miss">sem e-mail</span>'}</td><td>${esc(c.origem)}</td><td class="r">${u.length}</td><td class="r">${!c.email && pend ? `<strong class="txt-warn">${pend}</strong>` : '—'}</td>
          <td>${c.novo ? U.chip('Novo', 'info') + ' ' : ''}${c.email ? U.chip('Com e-mail', 'ok') : U.chip('Sem e-mail', 'warn')}</td><td class="muted">${U.dateTime(c.atualizadoEm)}</td>
          <td class="act"><button class="icon-btn" data-edit="${c.id}" title="Editar">${icon('edit')}</button></td></tr>`; }).join('') || `<tr><td colspan="10" class="empty">Nenhum contato encontrado.</td></tr>`}</tbody></table></div>
      <div class="table-foot"><span>${rows.length} de ${s.contatos.length} contatos</span><span>${n.sem} sem e-mail cadastrado</span></div></div>`;

    const rerender = () => O.screens.contatos(el);
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { F.f = b.dataset.f; rerender(); });
    const qi = el.querySelector('input[type=search]'); let t;
    qi.oninput = () => { clearTimeout(t); t = setTimeout(() => { F.q = qi.value; rerender(); const i = el.querySelector('input[type=search]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); };
    el.querySelector('[data-act="novo"]').onclick = () => edit(null);
    el.querySelector('[data-act="lote"]').onclick = lote;
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = e => { e.stopPropagation(); edit(b.dataset.edit); });
    el.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => edit(tr.dataset.id));
  };

  // Cadastro em lote: um campo por colaborador sem e-mail; o vínculo é sempre pelo id/matrícula do colaborador.
  function lote() {
    const s = O.db.state; const pend = s.contatos.filter(c => !c.email).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const abertos = id => s.lancamentos.filter(l => l.etapa === 'aberto' && (l.requisitanteId === id || l.responsavelId === id)).length;
    U.modal({
      title: `Cadastrar e-mails pendentes (${pend.length})`, wide: true, confirm: 'Salvar e-mails',
      body: `<p class="muted">Preencha os e-mails que já tiver; campos vazios continuam pendentes. Cada e-mail é vinculado à matrícula do colaborador.</p>
        <div class="bulk-wrap"><table class="grid-table compact bulk-table"><thead><tr><th>Nome</th><th>Matrícula</th><th>Setor</th><th class="r">Em aberto</th><th style="width:42%">E-mail</th></tr></thead>
        <tbody>${pend.map(c => `<tr><td><strong>${esc(c.nome)}</strong>${c.novo ? ' ' + U.chip('Novo', 'info') : ''}</td><td class="mono">${esc(c.matricula)}</td><td>${esc(c.setor)}</td><td class="r">${abertos(c.id) || '—'}</td>
          <td><input type="email" data-bulk="${c.id}" placeholder="nome@empresa.com.br" aria-label="E-mail de ${esc(c.nome)} (matrícula ${esc(c.matricula)})"></td></tr>`).join('')}</tbody></table></div>
        <p class="form-error" id="b-err"></p>`,
      onConfirm(root) {
        const inputs = [...root.querySelectorAll('[data-bulk]')]; const err = root.querySelector('#b-err'); const seen = new Map(); const bad = [];
        inputs.forEach(i => i.classList.remove('is-bad'));
        const fill = inputs.map(i => ({ i, id: i.dataset.bulk, email: i.value.trim().toLowerCase() })).filter(x => x.email);
        fill.forEach(x => {
          const dupOther = s.contatos.some(c => c.id !== x.id && c.email === x.email);
          if (!EMAIL_RE.test(x.email) || dupOther || seen.has(x.email)) { bad.push(x); if (seen.has(x.email)) bad.push(seen.get(x.email)); }
          seen.set(x.email, x);
        });
        if (!fill.length) { err.textContent = 'Informe ao menos um e-mail.'; return false; }
        if (bad.length) { bad.forEach(x => x.i.classList.add('is-bad')); err.textContent = `${new Set(bad).size} e-mail(s) inválido(s) ou já vinculado(s) a outra matrícula.`; return false; }
        const now = U.today(); let afetados = 0;
        fill.forEach(x => { const c = O.db.contato(x.id); if (!c) return; c.email = x.email; c.novo = false; c.atualizadoEm = now; afetados += abertos(c.id); });
        toast(`${fill.length} e-mail(s) cadastrado(s)${afetados ? ` · aplicados a ${afetados} lançamento(s) em aberto` : ''}.`);
        O.app.refresh();
      }
    });
  }

  function edit(id) {
    const s = O.db.state; const c = id ? O.db.contato(id) : { nome: '', matricula: '', setor: '', email: '' };
    U.modal({
      title: id ? 'Editar contato' : 'Novo contato',
      body: `<form class="form" novalidate>
        <div class="grid2"><label class="field span2"><span>Nome *</span><input name="nome" value="${esc(c.nome)}"></label>
        <label class="field"><span>Matrícula (identificador único) *</span><input name="matricula" value="${esc(c.matricula)}" ${id ? 'readonly' : ''}></label>
        <label class="field"><span>Setor *</span><input name="setor" value="${esc(c.setor)}"></label>
        <label class="field span2"><span>E-mail</span><input name="email" type="email" value="${esc(c.email)}" placeholder="nome@empresa.com.br"></label></div>
        ${id ? '<p class="muted tiny">A matrícula identifica o colaborador e evita confusão entre homônimos; por isso não pode ser alterada.</p>' : ''}
        <p class="form-error" id="c-err"></p></form>`,
      confirm: 'Salvar',
      onConfirm(root) {
        const f = root.querySelector('form'); const v = { nome: f.nome.value.trim(), matricula: f.matricula.value.trim(), setor: f.setor.value.trim(), email: f.email.value.trim().toLowerCase() };
        const err = m => { root.querySelector('#c-err').textContent = m; return false; };
        if (!v.nome || !v.matricula || !v.setor) return err('Preencha nome, matrícula e setor.');
        if (v.email && !EMAIL_RE.test(v.email)) return err('E-mail inválido.');
        if (s.contatos.some(x => x.id !== id && x.matricula === v.matricula)) return err('Já existe colaborador com esta matrícula.');
        if (v.email && s.contatos.some(x => x.id !== id && x.email === v.email)) return err('Este e-mail já está vinculado a outra matrícula.');
        const now = U.today();
        if (id) Object.assign(c, v, { novo: false, atualizadoEm: now });
        else s.contatos.push({ id: O.db.next('contato', 'c', 2), ...v, origem: 'Manual', novo: false, criadoEm: now, atualizadoEm: now });
        // Atualiza o setor dos lançamentos abertos sem setor e informa reaproveitamento do e-mail.
        const afetados = id ? s.lancamentos.filter(l => l.etapa === 'aberto' && (l.requisitanteId === id || l.responsavelId === id)).length : 0;
        toast(afetados && v.email ? `Contato salvo · e-mail aplicado a ${afetados} lançamento(s) em aberto.` : 'Contato salvo.');
        O.app.refresh();
      }
    });
  }
})();
