'use strict';
// Prévia isolada, sem modificar status nem permitir envio.
function testGrouping(rows){
 const groups=new Map(),pending=[];
 for(const r of rows){
  if(!Number.isFinite(r.interest)||r.interest<=0)continue;
  if(!r.name?.trim()||(r.source_key&&!r.link_confirmed)){pending.push(r);continue;}
  const key=r.name.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
  if(!groups.has(key))groups.set(key,{name:r.name,email:r.email,rows:[],cents:0});
  const g=groups.get(key);g.rows.push(r);g.cents+=Math.round(r.interest*100);
 }
 return {groups:[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),pending};
}
function renderTestGroups(){
 const {groups,pending}=testGrouping(batchTest?records.filter(r=>r.status==='approved'):records),total=groups.reduce((a,g)=>a+g.cents,0),pend=pending.reduce((a,r)=>a+Math.round(r.interest*100),0);
 return `${head('Cobranças · Teste de agrupamento',batchTest?'Prévia dos lançamentos conferidos pelo Gustavo.':'Prévia de todos os juros identificados, antes da aprovação.',`<button class="btn btn-soft" onclick="navigate('entries')">Ver planilha</button>`)}<div class="banner">${i('info')}<span><strong>Somente demonstração:</strong> destinatário padrão ${esc(testEmail)}. Vencimento provisório do FINR190. Nenhuma cobrança será enviada ou marcada como enviada. O agrupamento é por nome do responsável, não pelo e-mail.</span></div><div class="cards">${[['Grupos identificados',groups.length],['Ocorrências agrupadas',groups.reduce((a,g)=>a+g.rows.length,0)],['Juros agrupados',money(total/100)],['Juros pendentes',money(pend/100)]].map(([k,v])=>`<div class="metric"><div class="metric-title">${k}</div><div class="metric-number">${v}</div></div>`).join('')}</div><section class="panel"><div class="panel-heading"><div><h2>Prévia por responsável</h2><p>${batchTest?'Somente ocorrências conferidas no teste; não representa autorização de cobrança real.':'Inclui lançamentos ainda não conferidos; não representa autorização de cobrança.'}</p></div></div><div class="group-grid">${groups.map(g=>`<article class="group-card"><h3>${esc(g.name)}</h3><div class="email">${esc(g.email)}</div><div class="group-stats"><span>${g.rows.length} ocorrência(s)</span><strong>${money(g.cents/100)}</strong></div><button class="btn btn-main" onclick="previewTestGroup(${g.rows[0].id})">${i('mail','ico-sm')} Visualizar agrupamento</button></article>`).join('')||'<div class="empty">Nenhum responsável confirmado.</div>'}</div></section><section class="panel" style="margin-top:16px"><div class="panel-heading"><div><h2>${batchTest?'Registros conferidos sem vínculo':'Pendências e casos especiais'}</h2><p>${pending.length} ocorrência(s) · ${money(pend/100)} — não atribuídas a uma pessoa sem vínculo confirmado.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Fornecedor</th><th>NF</th><th>Fluig</th><th>Vencimento provisório</th><th>Juros</th><th>Motivo</th></tr></thead><tbody>${pending.map(r=>`<tr><td>${esc(r.supplier)}</td><td>${esc(r.nf)}</td><td>${esc(r.fluig||'—')}</td><td>${date(r.due)}</td><td>${money(r.interest)}</td><td>${esc(r.note||'Responsável pendente')}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function previewTestGroup(id){const g=testGrouping(batchTest?records.filter(r=>r.status==='approved'):records).groups.find(g=>g.rows.some(r=>r.id===id));if(!g)return;previewIds=[];setModal('Prévia de agrupamento — sem envio',`${g.rows.length} ocorrência(s) de ${g.name}. Não equivale a uma cobrança aprovada.`,groupHTML(g.rows,g.name,g.email),['<button class="btn btn-soft" onclick="closeModal()">Fechar</button>'],true);}
if(typeof module!=='undefined')module.exports={testGrouping};
