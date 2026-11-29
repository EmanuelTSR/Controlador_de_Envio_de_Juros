/* Octopus v2 — dados fictícios centralizados e persistência local (localStorage). */
(function () {
  'use strict';
  const O = (window.O = window.O || {});
  const KEY = 'octopus.v2.state';
  const VERSION = 4; // v2.0.1: nova distribuição dos dados de demonstração
  const TEST_EMAIL = 'nunesalmeidae@gmail.com';

  const USERS = [
    { id: 'u-emanuel', nome: 'Emanuel', email: 'emanuel@octopus.demo', senha: 'octopus2026', perfil: 'emanuel', cargo: 'Operacional · Financeiro' },
    { id: 'u-gustavo', nome: 'Gustavo', email: 'gustavo@octopus.demo', senha: 'octopus2026', perfil: 'gustavo', cargo: 'Gestor · Financeiro' }
  ];

  const EMPRESAS = ['0101 · Matriz São Paulo', '0102 · Filial Campinas', '0201 · Filial Rio de Janeiro'];
  const FORNECEDORES = ['Alfa Distribuidora Ltda', 'Beta Serviços Técnicos', 'Gama Tecnologia S.A.', 'Delta Logística Ltda', 'Ômega Suprimentos', 'Sigma Manutenção Predial', 'Lumen Energia', 'Prisma Gráfica e Editora'];

  function seed() {
    const now = '2026-11-28T18:00:00.000Z';
    const contatos = [
      ['c01', '10234', 'Ana Paula Ribeiro', 'Compras', 'ana.ribeiro@octopus.demo'],
      ['c02', '10411', 'Bruno Carvalho', 'Manutenção', 'bruno.carvalho@octopus.demo'],
      ['c03', '10587', 'Carla Mendes', 'Tecnologia da Informação', 'carla.mendes@octopus.demo'],
      ['c04', '10622', 'Diego Fernandes', 'Facilities', ''],
      ['c05', '10790', 'Eduarda Lima', 'Marketing', 'eduarda.lima@octopus.demo'],
      ['c06', '10803', 'Felipe Souza', 'Jurídico', 'felipe.souza@octopus.demo'],
      ['c07', '10955', 'Gabriela Rocha', 'Recursos Humanos', 'gabriela.rocha@octopus.demo'],
      ['c08', '11020', 'Henrique Alves', 'Logística', ''],
      ['c09', '11148', 'Isabela Martins', 'Compras', 'isabela.martins@octopus.demo'],
      ['c10', '11203', 'João Pereira', 'Engenharia Clínica', 'joao.pereira@octopus.demo'],
      ['c11', '11377', 'João Pereira', 'Logística', 'joao.p.pereira@octopus.demo'],
      ['c12', '11450', 'Karina Duarte', 'Controladoria', 'karina.duarte@octopus.demo']
    ].map(([id, matricula, nome, setor, email]) => ({ id, matricula, nome, setor, email, origem: 'Fluig', novo: false, criadoEm: '2026-06-02T12:00:00.000Z', atualizadoEm: now }));

    // [id, empresa, requisitante, responsável(null = definir), lançamento, vencimento, pagamento, NF, fornecedor, original, juros, fluig, etapa, cobrança, extras]
    const L = [
      ['L001', 0, 'c01', 'c01', '2026-06-08', '2026-06-10', '2026-06-15', '000184512', 0, 3450.00, 41.40, '102345', 'enviado', 'CB-0001'],
      ['L002', 1, 'c02', 'c02', '2026-07-13', '2026-07-15', '2026-07-21', '000018833', 5, 1890.50, 22.69, '103112', 'enviado', 'CB-0002'],
      ['L003', 0, 'c09', 'c09', '2026-08-10', '2026-08-12', '2026-08-19', '000220145', 4, 6120.00, 97.92, '103870', 'enviado', 'CB-0003'],
      ['L004', 0, 'c09', 'c09', '2026-08-17', '2026-08-19', '2026-08-24', '000220391', 4, 2480.00, 29.76, '103991', 'enviado', 'CB-0003'],
      ['L005', 2, 'c03', 'c03', '2026-09-14', '2026-09-16', '2026-09-23', '000005512', 2, 12800.00, 256.00, '104455', 'enviado', 'CB-0004'],
      ['L006', 2, 'c03', 'c03', '2026-09-21', '2026-09-23', '2026-09-28', '000005601', 2, 4350.00, 52.20, '104610', 'enviado', 'CB-0004'],
      ['L007', 0, 'c05', 'c05', '2026-10-05', '2026-10-07', '2026-10-14', '000310077', 7, 7600.00, 114.00, '105020', 'enviado', 'CB-0005'],
      ['L008', 1, 'c06', 'c06', '2026-10-19', '2026-10-21', '2026-10-27', '000019450', 1, 3200.00, 38.40, '105377', 'enviado', 'CB-0006'],
      ['L009', 0, 'c07', 'c07', '2026-11-03', '2026-11-05', '2026-11-11', '000184990', 3, 980.00, 11.76, '105802', 'enviado', 'CB-0007'],
      ['L010', 0, 'c07', 'c07', '2026-11-04', '2026-11-06', '2026-11-12', '000185002', 3, 1540.00, 18.48, '105815', 'enviado', 'CB-0007'],
      ['L011', 1, 'c02', 'c02', '2026-11-09', '2026-11-11', '2026-11-17', '000019777', 5, 2750.00, 33.00, '106001', 'enviado', 'CB-0008'],
      ['L012', 0, 'c09', 'c09', '2026-11-16', '2026-11-18', '2026-11-24', '000221560', 0, 5300.00, 63.60, '106240', 'finalizado'],
      ['L013', 0, 'c09', 'c09', '2026-11-17', '2026-11-19', '2026-11-25', '000221588', 4, 1260.00, 15.12, '106251', 'finalizado'],
      ['L014', 0, 'c10', 'c10', '2026-11-16', '2026-11-18', '2026-11-25', '000186004', 2, 9870.00, 157.92, '106233', 'finalizado'],
      ['L015', 0, 'c01', 'c01', '2026-11-18', '2026-11-19', '2026-11-25', '000186110', 0, 2210.00, 26.52, '106302', 'finalizado'],
      ['L016', 1, 'c12', 'c12', '2026-11-17', '2026-11-19', '2026-11-26', '000020015', 6, 4480.00, 62.72, '106288', 'finalizado'],
      ['L017', 0, 'c02', 'c02', '2026-11-19', '2026-11-23', '2026-11-26', '000186240', 5, 1975.00, 19.75, '106340', 'aberto'],
      ['L018', 2, 'c05', 'c05', '2026-11-18', '2026-11-23', '2026-11-26', '000006120', 7, 860.00, 8.60, '106322', 'aberto'],
      ['L019', 0, 'c11', 'c11', '2026-11-19', '2026-11-23', '2026-11-27', '000186301', 3, 3320.00, 43.16, '106355', 'aberto'],
      ['L020', 0, 'c04', 'c04', '2026-11-18', '2026-11-23', '2026-11-26', '000186222', 5, 1450.00, 17.40, '106318', 'aberto'],
      ['L021', 1, 'c08', 'c08', '2026-11-19', '2026-11-23', '2026-11-27', '000020102', 3, 6230.00, 81.00, '106361', 'aberto'],
      ['L022', 0, 'c06', 'c06', '2026-11-19', '', '2026-11-27', '000186350', 1, 2100.00, 25.20, '106372', 'aberto'],
      ['L023', 2, 'c03', 'c03', '2026-11-18', '2026-11-23', '2026-11-26', '000006188', 2, 5400.00, 64.80, '106329', 'aberto', null, { valorPago: 5470.80 }],
      ['L024', 0, 'c10', 'c10', '2026-11-19', '2026-11-23', '2026-11-27', '000186377', 6, 3780.00, 45.36, '', 'aberto'],
      ['L025', 0, 'c12', null, '2026-11-09', '2026-11-18', '2026-11-25', '000185870', 4, 8900.00, 124.60, '106015', 'aberto'],
      ['L026', 1, 'c01', 'c01', '2026-11-19', '2026-11-23', '2026-11-27', '', 0, 1120.00, 13.44, '106380', 'aberto'],
      ['L027', 0, 'c04', 'c04', '2026-11-20', '2026-11-24', '2026-11-27', '000186402', 6, 2640.00, 31.68, '106391', 'aberto'],
      // Prontos para envio adicionais: Isabela (c09), João Pereira (c10) e Ana Paula (c01) com múltiplos lançamentos na fila.
      ['L028', 0, 'c10', 'c10', '2026-11-20', '2026-11-24', '2026-11-26', '000186420', 6, 2290.00, 27.48, '106395', 'finalizado'],
      ['L029', 1, 'c01', 'c01', '2026-11-20', '2026-11-24', '2026-11-27', '000020130', 7, 1640.00, 19.68, '106398', 'finalizado']
    ];
    const lancamentos = L.map(([id, e, req, resp, lanc, venc, pag, nf, f, original, juros, fluig, etapa, cobrancaId, extra]) => {
      const c = contatos.find(x => x.id === req);
      return Object.assign({
        id, empresa: EMPRESAS[e], requisitanteId: req, setor: c.setor, responsavelId: resp,
        dataLancamento: lanc, vencimento: venc, dataPagamento: pag, nf, fornecedor: FORNECEDORES[f],
        valorOriginal: original, valorPago: +(original + juros).toFixed(2), juros, fluig,
        etapa, cobrancaId: cobrancaId || null, divergenciaConferida: false, origem: 'Importação', importacaoId: 'IMP-' + (id < 'L017' ? '0001' : '0002'),
        observacao: '', criadoEm: pag + 'T12:00:00.000Z', atualizadoEm: now,
        finalizadoEm: etapa !== 'aberto' ? pag + 'T16:00:00.000Z' : null,
        historico: [{ em: pag + 'T12:00:00.000Z', por: 'Emanuel', acao: 'Importado e conciliado (FINR190 + FINA750 + Fluig)' }]
      }, extra || {});
    });

    const body = (nome, n) => `Olá, ${nome.split(' ')[0]},\n\nIdentificamos juros/multa no pagamento de ${n > 1 ? n + ' solicitações' : '1 solicitação'} sob sua responsabilidade. O lançamento ocorreu com antecedência inferior a 5 dias úteis do vencimento, o que impediu o pagamento no prazo.\n\nOs lançamentos e valores estão detalhados abaixo.\n\nPedimos que responda a esta mensagem confirmando o aceite ou apresentando justificativa para contestação.\n\nAtenciosamente,\nGustavo\nFinanceiro`;
    const C = [
      ['CB-0001', 'c01', ['L001'], 'encerrada', '2026-06-17', { justificativa: 'Requisitante reconheceu o lançamento tardio.', valorAceito: 41.40, hist: [['2026-06-19', 'Retorno registrado: Aceita'], ['2026-06-22', 'Cobrança encerrada']] }],
      ['CB-0002', 'c02', ['L002'], 'encerrada', '2026-07-23', { justificativa: 'Aceite por e-mail.', valorAceito: 22.69, hist: [['2026-07-24', 'Retorno registrado: Aceita'], ['2026-07-28', 'Cobrança encerrada']] }],
      ['CB-0003', 'c09', ['L003', 'L004'], 'aceita', '2026-08-26', { justificativa: 'Requisitante confirmou o atraso nas duas solicitações.', valorAceito: 127.68, hist: [['2026-08-28', 'Retorno registrado: Aceita']] }],
      ['CB-0004', 'c03', ['L005', 'L006'], 'contestada', '2026-09-30', { justificativa: 'A NF 000005512 foi enviada ao Financeiro em 10/09, antes do lançamento no Fluig. Solicita revisão.', hist: [['2026-10-02', 'Retorno registrado: Contestada'], ['2026-10-02', 'Revisão solicitada ao Emanuel']], revisao: { status: 'pendente', motivo: 'Verificar se a NF 000005512 foi recebida pelo Financeiro em 10/09 e se a responsabilidade deve ser reclassificada.', solicitadaEm: '2026-10-02T14:10:00.000Z' } }],
      ['CB-0005', 'c05', ['L007'], 'parcial', '2026-10-16', { justificativa: 'Aceita 50%: alega que o boleto chegou com atraso do fornecedor.', valorAceito: 57.00, hist: [['2026-10-20', 'Retorno registrado: Parcialmente aceita']] }],
      ['CB-0006', 'c06', ['L008'], 'aguardando', '2026-10-29', { hist: [] }],
      ['CB-0007', 'c07', ['L009', 'L010'], 'aguardando', '2026-11-13', { hist: [] }],
      ['CB-0008', 'c02', ['L011'], 'aguardando', '2026-11-19', { hist: [] }]
    ];
    const cobrancas = C.map(([id, resp, ids, status, enviada, x]) => {
      const c = contatos.find(k => k.id === resp);
      const itens = lancamentos.filter(l => ids.includes(l.id));
      const total = +itens.reduce((s, l) => s + l.juros, 0).toFixed(2);
      return {
        id, responsavelId: resp, nome: c.nome, setor: c.setor, emailCadastrado: c.email, destinatario: TEST_EMAIL,
        assunto: `Juros por atraso de pagamento — ${c.nome} (${ids.length} lançamento${ids.length > 1 ? 's' : ''})`,
        corpo: body(c.nome, ids.length), lancamentoIds: ids, total, status,
        enviadaEm: enviada + 'T15:00:00.000Z', ultimoRetornoEm: x.hist.length ? x.hist[x.hist.length - 1][0] + 'T15:00:00.000Z' : null,
        valorAceito: x.valorAceito ?? null, justificativa: x.justificativa || '', observacoes: '', revisao: x.revisao || null,
        historico: [{ em: enviada + 'T15:00:00.000Z', por: 'Gustavo', acao: 'E-mail enviado (simulado) para ' + TEST_EMAIL }]
          .concat(x.hist.map(([d, a]) => ({ em: d + 'T15:00:00.000Z', por: 'Gustavo', acao: a })))
      };
    });

    const importacoes = [
      { id: 'IMP-0002', em: '2026-11-27T19:05:00.000Z', por: 'Emanuel', arquivos: ['finr190_27-11.xml', 'fina750_27-11.xml', 'fluig_solicitacoes_27-11.xlsx'], movimentacoes: 316, ocorrencias: 14, juros: 522.15, vinculos: 12, pendencias: 8, duplicidades: 1, emails: 10, salvos: 13 },
      { id: 'IMP-0001', em: '2026-11-17T13:20:00.000Z', por: 'Emanuel', arquivos: ['finr190_out-nov.xml', 'fina750_out-nov.xml', 'fluig_solicitacoes_nov.xlsx'], movimentacoes: 402, ocorrencias: 18, juros: 1180.43, vinculos: 16, pendencias: 2, duplicidades: 0, emails: 15, salvos: 16 }
    ];

    return { version: VERSION, seq: { lancamento: 29, cobranca: 8, importacao: 2, contato: 12 }, contatos, lancamentos, cobrancas, importacoes, rascunhos: {} };
  }

  let state;
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
    if (!state || state.version !== VERSION) { state = seed(); save(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* armazenamento indisponível: segue em memória */ } }
  function next(kind, prefix, pad) { state.seq[kind] = (state.seq[kind] || 0) + 1; return prefix + String(state.seq[kind]).padStart(pad, '0'); }

  load();
  O.db = {
    TEST_EMAIL, USERS, EMPRESAS, FORNECEDORES,
    get state() { return state; },
    save,
    reset() { state = seed(); save(); },
    next,
    contato: id => state.contatos.find(c => c.id === id) || null,
    lancamento: id => state.lancamentos.find(l => l.id === id) || null,
    cobranca: id => state.cobrancas.find(c => c.id === id) || null
  };
})();
