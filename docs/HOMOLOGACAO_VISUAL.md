# Octopus — Homologação visual v2.0

**Data:** 29/11/2026  
**Referência:** protótipo v2.0.0 e refinamento visual v2.0.1  
**Status:** interface aprovada pelo responsável pelo projeto  
**Escopo:** gestão de juros financeiros — frontend navegável

## 1. Decisão

O resultado visual das dez telas foi considerado satisfatório e coeso. O layout atual passa a ser a referência visual do Octopus. As próximas etapas devem preservar a identidade, a navegação e os componentes aprovados, evitando redesenhos sem necessidade funcional.

Esta aprovação é visual. Não equivale à homologação do backend, das regras financeiras, da segurança ou das integrações.

## 2. Identidade visual

- Nome: **Octopus**.
- Slogan: “Nada passa despercebido dos tentáculos financeiros”.
- Marca: símbolo do polvo com elementos de conectividade e inteligência financeira, conforme identidade aprovada.
- Paleta de referência: azul naval `#101E35`, verde menta `#29C7A2`, azul tecnológico `#2F80ED`.
- Tipografia de referência: Montserrat.
- Interface corporativa, com sidebar escura, área de trabalho clara, tabelas densas, indicadores objetivos e estados visuais consistentes.
- Prioridade de uso: desktop. Preservar os componentes e estilos existentes nas próximas implementações.

## 3. Inventário das telas aprovadas

| Nº | Perfil | Tela | Finalidade |
|---:|---|---|---|
| 01 | Compartilhado | Login | Entrada e direcionamento conforme perfil. |
| 02 | Emanuel | Home | Indicadores operacionais e pendências. |
| 03 | Emanuel | Importações | Entrada dos relatórios, conciliação, prévia e histórico. |
| 04 | Emanuel | Lançamentos | Cadastro, edição, conferência, filtros, exportação e finalização em lote. |
| 05 | Emanuel | Retornos de e-mail | Consulta das respostas e tratamento de revisões solicitadas. |
| 06 | Emanuel | Cadastro de e-mails | Cadastro persistente de destinatários e reaproveitamento nas próximas importações. |
| 07 | Gustavo | Home | Visão gerencial simplificada. |
| 08 | Gustavo | Enviar e-mails | Agrupamentos, preview, edição da mensagem e envio. |
| 09 | Gustavo | Lançamentos | Consulta gerencial de todos os registros, sem edição. |
| 10 | Gustavo | Retornos de e-mail | Registro, acompanhamento e encerramento de cobranças. |

## 4. Contrato funcional entre os perfis

**Emanuel (operacional):** possui o controle integral dos juros, incluindo importação, conciliação, tratamento de pendências, definição de responsabilidade, cadastro de e-mails e finalização individual ou em lote.

**Gustavo (gestor):** consulta todos os lançamentos, inclusive pendentes; revisa o conteúdo da mensagem, envia cobranças, registra retornos e solicita revisões. Não altera valores, responsáveis ou demais dados financeiros. Não existe segunda aprovação financeira obrigatória.

Fluxo de referência:

`Importação → Conciliação → Recuperação de e-mails → Conferência operacional → Finalização → Agrupamento → Preview → Envio → Retorno`

Lançamentos finalizados por Emanuel devem aparecer diretamente na fila de envio do Gustavo. Agrupar por identidade do responsável, nunca exclusivamente pelo endereço de e-mail. O cadastro de contatos deve utilizar identificador único quando disponível, com tratamento de homônimos; novos contatos devem ter o e-mail informado uma única vez e reutilizado posteriormente.

## 5. Restrições para as próximas alterações

- Preservar o frontend aprovado e reutilizar componentes existentes.
- Preservar os motores de conciliação, seleção de juros, classificação de responsabilidade e agrupamento; adaptar interfaces de integração sem reescrever regras validadas sem justificativa.
- Manter ambiente de teste isolado do banco de produção.
- Manter o envio real desativado até homologação específica. O destinatário padrão `nunesalmeidae@gmail.com` é exclusivo de testes e não deve sobrescrever contatos reais.
- Não publicar relatórios corporativos, bancos, credenciais ou `.env` no Git.
- Não tratar autenticação simulada ou restrições visuais como segurança efetiva; implementar autorização no backend antes da produção.
- Não modificar a identidade visual ou adicionar funcionalidades fora do escopo sem aprovação.

## 6. Situação de homologação

| Componente | Situação |
|---|---|
| Identidade visual e dez telas | Aprovado visualmente pelo responsável pelo projeto |
| Navegação e fluxo simulado | Protótipo apresentado; validação funcional completa ainda necessária |
| Integração com os motores existentes | Pendente de homologação na nova interface |
| Persistência e migração do SQLite | Pendente de validação |
| Autenticação e permissões reais | Pendente |
| Envio real via Microsoft Graph | Pendente de homologação; desativado nesta etapa |
| Retornos automáticos pelo e-mail | Futuro |
| Consulta direta ao Fluig | Futuro, condicionado à autorização e infraestrutura de TI |

## 7. Próximo marco: homologação funcional com dados autorizados

Conectar a interface aos serviços existentes, em ambiente de testes separado. Validar:

- Importação real de FINR190, FINA750 e XLSX do Fluig.
- Seleção de `Jur/Multa > 0`, preservando o valor oficial do FINR190.
- Conciliação por chave composta, identificação de requisitante e setor, divergências e deduplicação.
- Recuperação e cadastro persistente dos e-mails.
- Conferência e finalização em lote pelo Emanuel.
- Fila e preview do Gustavo, agrupamento por responsável, envio simulado e registro de retorno.
- Consistência de indicadores, filtros e exportações com os registros persistidos.

Referência histórica de regressão (relatórios de baixas de 25/11/2026 e base Fluig de 16 a 25/11/2026): 316 movimentações, 4 ocorrências de juros, R$ 187,23 em `Jur/Multa`, 332 solicitações Fluig, 1 vínculo confirmado com nome e setor e 3 pendências. Estes são resultados históricos do motor anterior, não um teste executado na versão atual.

## 8. Registro de versão

Recomenda-se registrar esta aprovação no repositório na branch `octopus-v2`, com o documento em `docs/HOMOLOGACAO_VISUAL.md` e um commit exclusivo do marco visual, após verificar os arquivos incluídos. A documentação não atesta que o commit, a tag ou os testes foram realizados.

**Critério para encerramento desta etapa:** aprovação visual expressa das dez telas, já concedida. A próxima etapa não deve ser um novo redesenho, mas a integração e homologação funcional.
