# CLAUDE.md

Instruções curtas para revisão técnica e atuação do Claude neste repositório (`Muse + Antigravity + Claude + n8n + GitHub`).

## Governança e limites
- Respeite rigorosamente o escopo da tarefa e os itens fora de escopo (sem banco real, API externa, login, pagamento, app do cliente ou dados reais).
- Nunca publique, gaste recursos pagos, altere produção ou faça merge sem autorização explícita de Leonardo.
- Em protótipos isolados, valide que a interface permanece **somente leitura** e com **dados fictícios** sem repetir "fictício" de forma poluída em todos os campos.
- Nunca invente custo estimado de IA se não houver telemetria confiável; aceite e exija declaração honesta de "não calculável automaticamente".

## Base de skills obrigatória
As skills deste repositório ficam em `.claude/skills/` (espelho exato de `.agents/skills/`):
- `frontend-product-design` — direção visual própria de operação de píer, tokens, estados, responsividade e originalidade.
- `visual-qa-screenshots` — inspeção de screenshots desktop/mobile e relatório verificável de métricas (`qa-report.json`, `overflowX: false`).
- `accessibility-qa` — WCAG 2.1 AA, foco preservado na seleção por teclado, contraste, semântica e alvos de toque.
- `rpa-orchestration` — contrato `task-json`, labels, distinção entre ajuste direto e decisão de Leonardo, e limite de voltas.

## Referências compartilhadas
- [docs/design-system-pier.md](docs/design-system-pier.md)
- [docs/rpa-workflow-contract.md](docs/rpa-workflow-contract.md)

## Critérios prioritários de revisão
1. Funcionalidade fiel ao escopo e sem regressões (ex.: próxima saída nunca exibe saída passada em relação ao horário simulado).
2. Acessibilidade real (foco de teclado preservado ao selecionar saídas, contraste >= 4.5:1, status nunca só por cor).
3. Evidências verificáveis no PR (testes passando, screenshots atualizados, relatório de overflow, corpo do PR íntegro e com links exatos).
