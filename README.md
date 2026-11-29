# OCTOPUS v2.0.1 — Gestão de juros (protótipo do novo frontend)

Plataforma modular de automação financeira (antigo MAESTRO). Esta etapa reconstrói apenas o frontend: motores de conciliação, banco SQLite, rotas e integração Microsoft Graph não foram alterados.

- `npm run prototipo` → http://127.0.0.1:4000 (servidor estático sem dependências; não acessa o banco).
- Também funciona via `npm run demo`/`npm run dev` (Express) na raiz `/`. A interface anterior continua em `/legacy.html`.
- Credenciais: `emanuel@octopus.demo` / `octopus2026` (operacional) · `gustavo@octopus.demo` / `octopus2026` (gestor).
- Dados fictícios em `localStorage` (`octopus.v2.state`); botão **Restaurar demonstração** na barra lateral.
- Código: `public/octopus/` (`js/data.js` dados centralizados, `js/rules.js` regras, `js/ui.js` componentes, `js/screens/*` telas).
- Importação, envio de e-mails e autenticação são simulados. Destinatário de teste: `nunesalmeidae@gmail.com`.

---

# MAESTRO — Central de Juros v1.3.2

## Demonstração no Codespaces

Node.js 22.13+ (recomendado Node 24 LTS), Express 5, SQLite nativo, HTML/CSS/JS. A atualização inclui os arquivos do projeto v1.1 e mantém as rotas existentes. E-mail real está forçadamente desativado no servidor desta versão, inclusive se o .env antigo tiver Graph ativo. Envio simulado permanece disponível.

1. Pare o servidor (Ctrl+C). Faça backup de `data/` e `.env` com o servidor desligado. Não publique dados financeiros nem o .env no GitHub.
2. Extraia o ZIP de atualização na raiz do projeto (onde está package.json), substituindo arquivos de código. Preserve `data/` e `.env`. Não precisa reinstalar dependências se o Express já estiver instalado; caso contrário, `npm install`.
3. No terminal Linux do Codespaces execute `npm run demo`. Ele usa `data/maestro-demo-v13.db`, separado do banco habitual, sem os exemplos antigos. A porta deve permanecer privada. Abra a porta 3000 em **Ports → Open in Browser** (ou a porta configurada no .env). Não use Live Server.
4. Entre na área do Emanuel → Importação de baixas. Escolha `finr190.xml` (baixas), `fina750.xml` (títulos) e `Resultado da consulta de solicitações (1).xlsx` (Fluig). Clique **Processar e conciliar**; a prévia não grava dados.
5. Confira a prévia e clique **Salvar importação**. Os lançamentos aparecem na planilha. Filtre por Importados · a revisar, Casos especiais / sem título ou Fluig não exportado. Edite, consulte o boleto original e preencha o vencimento manualmente. Valide os dados e marque a caixa de conferência manual. Nome, setor, datas e NF são obrigatórios para encaminhar. E-mail pode ficar vazio para a conferência de importados; é necessário para cobrança. Divergências financeiras não são elegíveis à cobrança enquanto os valores não estiverem conciliados.
6. Encaminhe → troque para Gustavo → Conferir lançamento → Marcar como conferido ou Devolver. Não há autenticação real; use somente dados fictícios/anonimizados ou ambiente autorizado pela empresa. A porta privada não substitui autenticação nem autorização da TI para processar dados corporativos.
7. Para usar o banco habitual posteriormente, rode `npm run dev` (migrações adicionam colunas e tabela, sem apagar registros). `npm run demo` reutiliza seu banco de demonstração; não apaga a cada execução. Para repetir do zero, com servidor parado, mova o arquivo de demonstração e seus eventuais arquivos WAL/SHM para uma pasta de backup. Nunca mova/apague o banco principal por engano.

## Regra implementada

- FINR190: `Jur/Multa > 0`, mantendo valor original, total baixado, fornecedor, número do documento e data da baixa. Valores tratados em centavos. Não se usa `Total Baixado - Valor Original` como juros; diferença apenas alerta divergência. Não se usa vencimento do Fluig ou Protheus para inferir o vencimento do boleto.
- FINA750: chave composta de filial, prefixo, número, parcela, tipo, fornecedor e data de baixa. Vínculos múltiplos ficam pendentes. Código Fluig vazio vira caso especial; código ausente no Excel fica pendente. Sugestões por filial/fornecedor/NF não são atribuídas automaticamente.
- Fluig: `Solicitação`, `Requisitante`, `descricaoCusto - SOLICITAÇÃOPAGAMENTO2` e situação. Solicitações canceladas ou ambíguas não recebem responsável automático. O Excel fica acumulado por código no SQLite; novas importações podem usar a base previamente salva. Registros já importados não são sobrescritos: pendências antigas devem ser completadas manualmente nesta versão.
- Após salvar a prévia, duplicidades exatas pela chave do movimento ou possíveis duplicidades com registros manuais são ignoradas. Chaves repetidas no mesmo relatório são bloqueadas e exigem análise. O relatório original permanece intacto. A prevenção é conservadora, não substitui conciliação de baixas parciais/estornos e não garante identidade de todos os movimentos em quaisquer exportações futuras.
- Arquivos são lidos no navegador; somente as colunas necessárias são transmitidas ao servidor via JSON. Não armazenamos o XML/XLSX integral; armazenamos os lançamentos, identificadores derivados e campos selecionados da base Fluig. Limite de 30 MB por arquivo, 30 mil linhas por relatório e 12 MB de JSON por requisição. Para Excel use .xlsx; o leitor usa APIs modernas do Chrome/Edge. XML esperado: SpreadsheetML exportado pelo Protheus.

## Resultado de referência (arquivos de 25/11/2026)

316 movimentações, 4 ocorrências positivas, R$ 187,23 de Jur/Multa, 332 solicitações na base, 1 vínculo direto com nome/setor, 1 código ausente do Excel, 1 caso sem código, 1 título não localizado com sugestão. Todos os vencimentos vazios. Repetir a importação em banco limpo: 4 novos na primeira gravação, 0 na segunda. Um vínculo direto tem divergência financeira e exige revisão.

## Testes

`npm test` — testes do núcleo e da conciliação (inclui regressões da v1.1). O motor também foi executado com dados extraídos dos três relatórios originais. Nesta entrega não foi possível executar o Express completo ou homologar o fluxo visual no navegador neste ambiente; teste no Codespaces antes de utilizar operacionalmente. Nenhum arquivo corporativo foi incluído no ZIP.

## v1.3.0 — Responsabilidade, cinco dias úteis e gargalos

**Atualização:** pare o servidor e faça backup de `data/` (com o servidor parado, incluindo arquivos WAL/SHM se existirem). Extraia a atualização na raiz do repositório; preserve `.env`, `data/` e `node_modules/`. As colunas novas são adicionadas automaticamente ao SQLite. `npm run demo` usa um banco separado (`data/maestro-demo-v13.db`); `npm run dev` usa `data/maestro.db`. Se for uma instalação nova, execute `npm install` antes. `npm test` executa a suíte automatizada. Porta privada do Codespaces, Node >=22.13.

### Como demonstrar

1. Entre na área do Emanuel, abra Importação de baixas e selecione FINR190, FINA750 e o Excel do Fluig (incluindo `datasolicitacao` do formulário). Processe e salve. A data de lançamento aparece na prévia e na planilha. Somente `Jur/Multa > 0` é importado; valores oficiais e identificadores do FINR190 são preservados, mesmo quando houver descontos e retenções. Nenhuma data programada do Fluig substitui o boleto.
2. Em Planilha de juros, clique Editar, informe a data original do PDF, marque a conferência manual e salve. Reabra para ver antecedência, dias de atraso, responsabilidade inicial e intervalos entre conclusões observadas. Os filtros incluem juros pequenos, requisitante fora do prazo, investigação interna, dados pendentes, juros sem atraso, vencimento não útil e atribuição manual.
3. Para testar os dois ramos sem dados corporativos, crie relatórios de teste anonimizados com solicitação 16/11/2026 e baixa 25/11/2026; vencimento hipotético 23/11 resulta em 4 dias úteis e atribuição inicial ao requisitante (20/11 não útil). Com solicitação 13/11 e vencimento 23/11 são 5 dias úteis e investigação interna. Nunca trate essas datas hipotéticas como vencimentos comprovados.
4. Casos sem código, códigos não localizados ou vínculos ambíguos permanecem pendentes. Uma correspondência sugerida não atribui responsabilidade. Importações adicionais podem completar registros não editados, ainda não revisados, de versão 1 que já possuam código. Para registros legados, editados ou revisados, reabra e confira o vínculo; para carregar datas antigas, reimporte o Excel do Fluig e salve a edição com revisão marcada. Não sobrescrevemos aprovações anteriores automaticamente.
5. Se faltar informação para uma atribuição automática, preencha responsável pelo atraso e justificativa quando houver evidência. Emanuel pode propor; Gustavo pode corrigir durante conferência. Não alteramos o requisitante vinculado. A classificação inicial é distinta da aprovação. Casos de investigação interna podem ser conferidos sem atribuição definitiva, mas não serão liberados para cobrança ao requisitante automaticamente. Se o responsável manual for diferente do requisitante, não há ainda encaminhamento de cobrança para ele; o envio real segue desativado.

### Calendário e parâmetros provisórios

- 5 dias úteis: contar os dias posteriores à solicitação até o vencimento, inclusive, se úteis. Excluir sábados, domingos e datas fixas pré-configuradas (01/01, 21/04, 01/05, 07/09, 12/10, 02/11, 15/11, 20/11 e 25/12). Acrescente feriados móveis, locais e fechamentos autorizados em `MAESTRO_HOLIDAYS=AAAA-MM-DD,AAAA-MM-DD`. Não é um calendário corporativo homologado. Vencimento em dia não útil exige revisão, não é ajustado automaticamente. O cálculo é derivado dos dados e calendário corrente; mudar o calendário pode recalcular classificações históricas.
- `MAESTRO_SMALL_INTEREST_CENTS=100` (até R$ 1,00, inclusive) é um limite provisório. Todos os valores positivos são mantidos. Altere no `.env` e reinicie.
- `datasolicitacao` é a data de lançamento. Com atraso efetivo no pagamento, lançamento após/no vencimento ou antecedência menor que cinco dias úteis atribui responsabilidade inicial ao requisitante. Com cinco ou mais, investigar. Pagamento no prazo com juros gera divergência; datas incoerentes exigem correção. O vínculo precisa estar confirmado.
- As colunas Atividade - ... - Responsável/Conclusão são preservadas no snapshot da solicitação; `Fim` é o marco de conclusão quando válido. A análise ordena cronologicamente os marcos, ignora conclusões fora do intervalo lançamento–baixa, mostra intervalo que contém o vencimento, maior intervalo, total e conclusão–baixa. Intervalos entre conclusões **não comprovam** tempo real em cada etapa, nem culpado: o relatório não fornece histórico completo de entradas, reaberturas, paralelismo e SLAs. As etapas internas são indicativas até homologação dos prazos.

### Limitações de validação

Testes unitários e integração do motor/SQLite foram executados com Node 22.16.0. A leitura de cabeçalhos e o cruzamento foram validados com as grades extraídas dos relatórios enviados. A navegação Chromium foi bloqueada por política do ambiente e Express não estava instalado no ambiente de teste; a homologação completa no Codespace continua necessária. Não há login/autorização real por função. Use somente dados autorizados, repositório e porta privados; nenhum relatório real foi incluído no pacote. E-mail real forçado para mock.

## v1.3.1 — Teste isolado de agrupamento

Execute `npm run teste:agrupamento` (Linux/Codespaces). Esse comando usa exclusivamente `data/maestro-teste-agrupamento-v131.db`, inicialmente vazio, e desativa a carga de exemplos. O banco normal e o banco da demonstração v1.3 não são alterados. Não é necessário instalar novas dependências se o Express já estiver instalado.

1. Entre na área do Emanuel, abra Importação de baixas, selecione FINR190, FINA750 e o Excel Fluig, processe e salve.
2. Todos os registros recebem o e-mail de teste `nunesalmeidae@gmail.com`. O vencimento vem da coluna `Vencto` do FINR190, provisório e não validado pelo PDF. Se ausente ou inválido, fica em branco.
3. Abra Cobranças para visualizar a prévia por nome do responsável, mesmo antes da conferência. Os casos sem vínculo confirmado aparecem em uma área separada. A prévia não altera status, não aprova cobranças e não envia e-mails. O endpoint de envio também está bloqueado nesse modo.
4. `npm run dev` e `npm run demo` continuam utilizando as regras normais da v1.3, com vencimento manual e e-mails não preenchidos automaticamente. Não copie o banco de teste para o ambiente normal.

Os relatórios reais não estão incluídos no ZIP. Use dados autorizados e mantenha a porta privada. O agrupamento usa o nome normalizado do requisitante confirmado para a prévia; não trata sugestões como vínculos comprovados. Homônimos ainda exigem revisão. A data provisória não serve para atribuir responsabilidade definitiva.

## v1.3.2 — Teste de encaminhamento em lote

1. Pare o servidor, preserve `.env`, `data/` e `node_modules/` e extraia o ZIP de atualização na raiz do projeto.
2. Execute `npm test` e `npm run teste:lote` (Codespaces/Linux). Use a porta privada 3000.
3. Na área Emanuel, importe FINR190, FINA750 e o Excel Fluig. Processar e salvar.
4. Na planilha, **Encaminhar todos os completos** move de uma vez os registros com dados preenchidos e vínculo Fluig confirmado para `waiting`. A confirmação mostra quantidade e total. A seleção independe do filtro da tabela. A API revalida os registros e rejeita o lote inteiro se algum estiver incompleto, alterado ou já encaminhado.
5. **Exportar completos (CSV)** gera um CSV UTF-8 com separador ponto e vírgula, para abrir no Excel, incluindo todos os completos em qualquer status. Não envia arquivo nem e-mail. Em Excel, importar NF e Fluig como texto para preservar zeros iniciais. Não publique relatórios corporativos nem exportações no GitHub.
6. Troque para Gustavo, abra Lançamentos (fila aguardando conferência), confira ou devolva. Na aba Cobranças, veja a prévia agrupada somente dos conferidos, por nome (e-mail idêntico não mistura pessoas). Envio real e simulado bloqueados.

Critérios de completude: requisitante, setor, e-mail, data de lançamento, vencimento, data da baixa, NF, fornecedor, valores financeiros válidos, juros positivos, código e vínculo Fluig confirmados. Cronologia lançamento > baixa impede encaminhamento. `Jur/Multa` é mantido mesmo se houver divergência financeira ou juros sem atraso. A classificação não impede a conferência de um registro completo neste modo, mas permanece visível como indício. O modo lote não comprova o vencimento original nem a responsabilidade; não marca `source_reviewed` como confirmado.

O e-mail padrão é `nunesalmeidae@gmail.com` para todos os cadastros e importações deste modo; `Vencto` do FINR190 preenche o vencimento provisório. Banco isolado `data/maestro-teste-lote-v132.db`. O `npm run dev` conserva o fluxo normal com vencimento manual, e `npm run teste:agrupamento` mantém o teste anterior. E-mails reais permanecem desativados. O ambiente não possui login real; mantenha privado e use apenas dados autorizados.

Validação: 46 testes automatizados; com os três relatórios de exemplo (não incluídos), 316 movimentações, 4 ocorrências, R$ 187,23, 1 pronta (R$ 0,01) e 3 pendentes (R$ 187,22). Teste de leitura das grades extraídas dos arquivos, regras, SQLite, lote, exportação e agrupamento. Express/navegação de ponta a ponta não homologados neste ambiente.
