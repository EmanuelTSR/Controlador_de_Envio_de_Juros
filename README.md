# MAESTRO — Central de Juros | 1.0

MVP full stack para desenvolvimento local, baseado no protótipo v3. HTML/CSS/JS + Node.js + Express 5 + SQLite nativo (`node:sqlite`, SQL direto) + Microsoft Graph REST v1.0. Não há login nem autorização de perfis: a troca Emanuel/Gustavo é apenas visual. Não exponha a aplicação na rede e não utilize dados financeiros reais nesta fase.

## Iniciar no Windows (VS Code / PowerShell)

1. Instale o Node.js 24 LTS (https://nodejs.org/). A versão 22.13+ também é compatível; nela o SQLite pode exibir um aviso experimental.
2. Extraia o ZIP e abra a pasta `maestro-central-juros` no VS Code.
3. No terminal da pasta que contém `package.json`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

4. Acesse http://localhost:3000. Não abra `public/index.html` diretamente. Para parar o servidor, Ctrl+C.
5. Use `npm test` para testar o núcleo do sistema (sem chamadas reais de rede).

O servidor escuta exclusivamente em 127.0.0.1. O banco é criado em `data/maestro.db` na primeira execução, com oito registros de demonstração fictícios. Para começar vazio, defina `DEMO_SEED=0` antes da primeira execução. Depois da inicialização, mudar a variável não apaga o banco. Para reiniciar apenas uma base descartável de testes, pare o servidor e renomeie a pasta `data` inteira; nunca faça isso com dados a preservar. Não sincronize o arquivo ativo em OneDrive/SharePoint. Faça backup com o servidor parado, incluindo os arquivos SQLite auxiliares caso existam.

## Teste manual

- Entre como Emanuel, cadastre um lançamento com responsável, e-mail, setor, datas, NF, fornecedor, valor original 100,00, pago 105,00 e juros 5,00. Fluig e observações são opcionais.
- Salve, atualize a página e verifique a persistência. Abra Lançamentos e encaminhe.
- Troque para Gustavo, abra Conferir, devolva com motivo ou marque como conferido.
- Se devolvido, volte para Emanuel, corrija, salve e reencaminhe. A edição retira a aprovação anterior.
- Em Cobranças, abra a prévia e simule o envio. O histórico registra a tentativa e o lançamento sai da fila. Não há envio de e-mail no modo padrão.
- CSV/XLSX: leia o arquivo no navegador, confirme o lote para salvar. Há um modelo CSV no botão Importar. O parser XLSX é herdado do v3 (primeira aba, navegadores modernos, sem .xls). A API aceita até 1000 registros por lote. Não existe deduplicação de importações por NF/Fluig nesta versão.

## Microsoft Graph (somente teste autorizado)

A integração usa OAuth 2.0 client credentials e `POST /v1.0/users/{remetente}/sendMail`, com permissão de aplicativo Mail.Send. A autenticação do serviço Graph é necessária mesmo sem login na interface. A TI deve provisionar o aplicativo e restringir a autorização à caixa remetente aprovada (por exemplo, Exchange Online RBAC for Applications; evitar concessão ampla irrestrita de Mail.Send). Não compartilhe secrets no chat, código ou Git. Não use a conta corporativa sem autorização.

Depois de a TI configurar e autorizar o teste, preencha somente no `.env` local:

```dotenv
EMAIL_MODE=graph
GRAPH_ALLOW_REAL=true
GRAPH_TENANT_ID=ID_DO_TENANT
GRAPH_CLIENT_ID=ID_DO_APLICATIVO
GRAPH_CLIENT_SECRET=VALOR_DO_SEGREDO
GRAPH_SENDER=caixa-autorizada@empresa.exemplo
GRAPH_ALLOWED_RECIPIENTS=destinatario-de-teste@empresa.exemplo
```

O allowlist aceita destinatários separados por vírgula, ponto e vírgula ou espaço. Use uma caixa de teste e dados fictícios. Reinicie o servidor após editar `.env`. O sistema não inicia em modo Graph se faltar configuração. O status `accepted` indica HTTP 202, não entrega comprovada. Falhas confirmadas voltam à fila; resposta incerta ou interrupção do servidor bloqueiam os registros para revisão manual, sem reenvio automático. Não há interface de reconciliação de envios incertos nesta versão. Não ative envio real em produção antes de implementar autenticação, permissões, segurança e política de dados.

Documentação oficial:
- https://learn.microsoft.com/graph/api/user-sendmail?view=graph-rest-1.0
- https://learn.microsoft.com/entra/identity-platform/v2-oauth2-client-creds-grant-flow
- https://learn.microsoft.com/exchange/permissions-exo/application-rbac

## Estrutura

`public/`: frontend v3 separado em HTML, CSS e JS. `src/server.js`: servidor Express local. `src/database.js`: esquema, persistência, transições e reservas de envio. `src/routes/`: API. `src/services/email.js`: template, OAuth e Graph. `test/`: testes unitários. `data/`: SQLite. `.env.example`: configuração de exemplo sem credenciais. `.gitignore`: exclui dados, credenciais e dependências.

Valores monetários são armazenados em centavos inteiros, convertidos em reais nas respostas. A API valida lançamentos, exige versão para alterações e reserva as ocorrências em transação antes de enviar. A tabela de responsáveis é alimentada pelo cadastro/importação; o endpoint de consulta existe, mas não há cadastro independente nem preenchimento automático por responsável nesta versão. A troca de perfis não é controle de acesso. Não há atualização em tempo real; navegação e atualização da página consultam a API.

## Validação desta entrega

Seis testes do núcleo SQLite e serviço de e-mail executados com sucesso em Node 22.16.0; Graph testado com respostas simuladas. Sintaxe JavaScript validada. A instalação do Express no ambiente de geração falhou por indisponibilidade de DNS/acesso ao npm, portanto o servidor Express completo e a integração HTTP ponta a ponta não foram executados aqui. `npm install` e o roteiro manual acima precisam ser executados no seu computador. Não há package-lock porque as dependências não puderam ser resolvidas neste ambiente. Nenhum e-mail real foi enviado.
