# AGENTS.md

Instruções curtas para agentes de desenvolvimento neste repositório (`Muse + Antigravity + Claude + n8n + GitHub`).

## Regras essenciais
- Trabalhe somente dentro do escopo definido pela issue/tarefa atual e preserve o modo **somente leitura** e **dados 100% fictícios** nos protótipos isolados.
- Nunca grave credenciais, tokens, senhas, arquivos `.env*` ou dados reais de clientes.
- Nunca faça `commit`, `push`, abertura/edição direta de PR, merge, publicação, gasto pago ou alteração de produção sem autorização explícita de Leonardo (o trabalhador local gerencia Git/PR após conferir o diff).
- Não invente custo de IA quando não for calculável automaticamente; declare explicitamente como não calculável automaticamente.

## Base de skills obrigatória
Consulte e siga as skills em `.agents/skills/` (espelhadas em `.claude/skills/`):
- `frontend-product-design` — pesquisa de referências, direção visual própria, tokens, estados e layout responsivo.
- `visual-qa-screenshots` — captura de screenshots desktop/mobile do código atual e evidência verificável de ausência de overflow.
- `accessibility-qa` — checklist WCAG 2.1 AA, teclado, preservação de foco, contraste, labels e semântica.
- `rpa-orchestration` — contrato `task-json`, labels, ajuste direto vs. decisão, limite de voltas e governança de entrega.

## Documentação compartilhada
- [docs/design-system-pier.md](docs/design-system-pier.md)
- [docs/rpa-workflow-contract.md](docs/rpa-workflow-contract.md)

## Verificação mínima antes de responder
1. Rodar a suíte automatizada (`python3 -m unittest discover -s prototypes/agenda-do-dia/tests -v`).
2. Gerar e inspecionar screenshots desktop (`1440px`) e mobile (`390px`) com relatório verificável (`qa-report.json`).
3. Conferir `git status` e entregar resumo em português sem texto cortado nem links imprecisos.
