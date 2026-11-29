# Octopus — instruções do projeto

## Interface aprovada (homologação visual de 29/11/2026)
A identidade visual, os componentes e a navegação das 10 telas estão **aprovados** e são a referência oficial. Detalhes em `docs/HOMOLOGACAO_VISUAL.md`.

- Preserve identidade (naval `#101E35`, menta `#29C7A2`, azul `#2F80ED`, Montserrat), layout, componentes e navegação. Não redesenhe telas sem necessidade funcional e aprovação.
- Reutilize os componentes existentes (`public/octopus/js/ui.js`, `public/octopus/css/octopus.css`).
- Próxima etapa: integração e homologação funcional, não redesenho.

## Restrições
- Não reescrever motores de conciliação, seleção de juros, classificação de responsabilidade e agrupamento sem justificativa.
- Ambiente de teste isolado do banco de produção; envio real desativado. `nunesalmeidae@gmail.com` é destinatário exclusivo de teste e não sobrescreve contatos reais.
- Gustavo não altera dados financeiros; edição de lançamentos é exclusiva do Emanuel. Autenticação simulada não é segurança: autorização real deve ficar no backend.
- Nunca versionar relatórios corporativos, bancos, credenciais ou `.env`.
