/* Octopus v2 — regras de negócio no cliente (espelham src/services/responsabilidade.js, sem alterá-lo). */
(function () {
  'use strict';
  const O = (window.O = window.O || {});
  const DAY = 86400000;
  const FIXED = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']);
  const MIN_DU = 5;
  const cents = v => Math.round((Number(v) || 0) * 100);

  function isBusiness(d) { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !FIXED.has(d.slice(5)); }
  function days(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / DAY); }
  function businessDays(a, b) {
    const n = days(a, b); if (!Number.isFinite(n)) return null; if (n < 0) return -businessDays(b, a);
    let c = 0; for (let i = 1; i <= n; i++) { if (isBusiness(new Date(Date.parse(a) + i * DAY).toISOString().slice(0, 10))) c++; } return c;
  }
  const divergencia = l => (cents(l.valorPago) - cents(l.valorOriginal) - cents(l.juros)) / 100;

  function classify(l) {
    const r = { code: 'pending', label: 'Dados pendentes', advance: null, late: null };
    if (!(l.juros > 0)) return { ...r, code: 'none', label: 'Sem juros' };
    if (l.vencimento && l.dataPagamento) r.late = Math.max(0, days(l.vencimento, l.dataPagamento));
    if (l.dataLancamento && l.vencimento) r.advance = businessDays(l.dataLancamento, l.vencimento);
    if (!l.dataLancamento || !l.vencimento || !l.dataPagamento) return r;
    if (l.dataLancamento > l.dataPagamento) return { ...r, code: 'invalid', label: 'Datas inconsistentes' };
    if (!isBusiness(l.vencimento)) return { ...r, code: 'calendar', label: 'Vencimento em dia não útil' };
    if (l.dataPagamento <= l.vencimento) return { ...r, code: 'no_delay', label: 'Juros sem atraso' };
    if (l.dataLancamento >= l.vencimento || r.advance < MIN_DU) return { ...r, code: 'requester', label: `Requisitante · ${Math.max(0, r.advance)} d.u.` };
    return { ...r, code: 'investigate', label: `Investigar · ${r.advance} d.u.` };
  }

  function emailDe(l) { const c = O.db.contato(l.responsavelId) || O.db.contato(l.requisitanteId); return c ? c.email : ''; }

  function issues(l) {
    const out = [];
    const req = O.db.contato(l.requisitanteId);
    if (!l.empresa) out.push('Empresa/filial não informada');
    if (!req) out.push('Requisitante não identificado');
    if (!l.setor) out.push('Setor não informado');
    if (!l.fluig) out.push('Sem vínculo Fluig');
    if (!l.nf) out.push('NF não informada');
    if (!l.fornecedor) out.push('Fornecedor não informado');
    if (!l.dataLancamento) out.push('Data de lançamento ausente');
    if (!l.vencimento) out.push('Vencimento ausente');
    if (!l.dataPagamento) out.push('Data de pagamento ausente');
    if (!(l.valorOriginal > 0) || !(l.valorPago > 0)) out.push('Valores financeiros inválidos');
    if (!(l.juros > 0)) out.push('Juros/multa deve ser positivo');
    if (l.dataLancamento && l.dataPagamento && l.dataLancamento > l.dataPagamento) out.push('Lançamento posterior ao pagamento');
    if (Math.abs(divergencia(l)) >= 0.01 && !l.divergenciaConferida) out.push('Divergência financeira não conferida');
    if (!l.responsavelId) out.push('Responsável pelo atraso não definido');
    else if (!emailDe(l)) out.push('Responsável sem e-mail cadastrado');
    return out;
  }

  function status(l) { if (l.etapa === 'enviado') return 'enviado'; if (l.etapa === 'finalizado') return 'finalizado'; return issues(l).length ? 'pendente' : 'completo'; }

  const STATUS = { pendente: ['Pendente', 'warn'], completo: ['Completo', 'info'], finalizado: ['Pronto p/ envio', 'ok'], enviado: ['Enviado', 'navy'] };
  const COB = { aguardando: ['Aguardando retorno', 'warn'], aceita: ['Aceita', 'ok'], contestada: ['Contestada', 'bad'], parcial: ['Parcialmente aceita', 'info'], encerrada: ['Encerrada', 'muted'] };

  function grupos() {
    const map = new Map();
    O.db.state.lancamentos.filter(l => l.etapa === 'finalizado').forEach(l => {
      const k = l.responsavelId; if (!map.has(k)) map.set(k, { contato: O.db.contato(k), lancamentos: [], total: 0 });
      const g = map.get(k); g.lancamentos.push(l); g.total = +(g.total + l.juros).toFixed(2);
    });
    return [...map.values()].sort((a, b) => b.total - a.total);
  }

  function template(contato, itens) {
    const n = itens.length; const nome = contato ? contato.nome : '';
    return {
      assunto: `Juros por atraso de pagamento — ${nome} (${n} lançamento${n > 1 ? 's' : ''})`,
      corpo: `Olá, ${nome.split(' ')[0]},\n\nIdentificamos juros/multa no pagamento de ${n > 1 ? n + ' solicitações' : '1 solicitação'} sob sua responsabilidade. O lançamento ocorreu com antecedência inferior a 5 dias úteis do vencimento, o que impediu o pagamento no prazo.\n\nOs lançamentos e valores estão detalhados abaixo.\n\nPedimos que responda a esta mensagem confirmando o aceite ou apresentando justificativa para contestação.\n\nAtenciosamente,\nGustavo\nFinanceiro`
    };
  }

  O.rules = { MIN_DU, cents, isBusiness, businessDays, days, divergencia, classify, issues, status, emailDe, grupos, template, STATUS, COB };
})();
