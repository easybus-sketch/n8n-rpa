# Protótipo isolado — Agenda do dia (`turismo-agenda-dia-001`)

Protótipo visual e funcional **100% isolado e somente leitura** da tela **Agenda do dia**, redesenhado integralmente como **Central de Operação do Píer**, sem grade de 4 KPIs grandes nem tabela genérica.

## Arquitetura da tela (somente leitura)
- **Resumo compacto operacional**: barra horizontal enxuta com saídas por turno, frota alocada, ocupação/vagas e pendências abertas.
- **Faixa de atenção imediata**:
  - **Próxima saída**: considera exclusivamente saídas com horário igual ou posterior ao horário simulado (`09:10`), sem exibir saídas já passadas.
  - **Exceções e pendências**: acesso rápido às saídas pendentes com filtro dedicado.
- **Linha do tempo agrupada por Manhã, Tarde e Noite**:
  - Marcador explícito do horário simulado atual (`09:10 · Agora`) na posição cronológica correta.
  - Ordem de leitura por saída: horário grande, status com texto e ícone, passeio e cliente, embarcação/veículo, responsável, ocupação/capacidade com barra e vagas, ponto de encontro, pendência e próxima ação quando aplicável.
- **Desktop (`>= 1024px`)**: navegação lateral estreita (`Agenda`, `Reservas`, `Clientes`, `Embarcações/Veículos`, `Financeiro`, `Configurações` — apenas `Agenda` ativa no protótipo), topo com data e busca, filtros em chips e painel lateral fixo de detalhes ao selecionar uma saída, preservando o foco de teclado.
- **Mobile (`390px`)**: cards cronológicos curtos sem repetir rótulos de tabela (1ª linha: horário/status/ocupação; 2ª linha: passeio/cliente; 3ª linha: recurso/responsável/ponto de encontro; faixa de pendência em destaque quando aplicável), alvos de toque grandes (`>= 44px`), contraste alto e gaveta contextual de detalhes com retorno de foco.
- **Dados 100% fictícios e isolados** em `prototypes/agenda-do-dia/data/mock-departures.js`, sem banco real, API externa, login, pagamento ou dados reais de clientes.

## Base de governança e skills no repositório
- Instruções na raiz: `AGENTS.md` e `CLAUDE.md`
- Documentação compartilhada: `docs/design-system-pier.md` e `docs/rpa-workflow-contract.md`
- Skills em `.agents/skills/` e espelho idêntico em `.claude/skills/`:
  - `frontend-product-design/SKILL.md`
  - `visual-qa-screenshots/SKILL.md` (com `scripts/capture_screenshots.swift`)
  - `accessibility-qa/SKILL.md`
  - `rpa-orchestration/SKILL.md`

## Evidências visuais verificáveis (QA Desktop e Mobile)
Todas as evidências visuais (14 PNGs + relatório verificável) ficam em `prototypes/agenda-do-dia/screenshots/`:
- **Desktop (`1440px` e `1024px`, 7 estados)**: Agenda (`desktop-1440.png` e `desktop-1024.png`), Reservas (`desktop-reservas-1440.png`), Clientes (`desktop-clientes-1440.png`), Embarcações (`desktop-embarcacoes-1440.png`), Financeiro (`desktop-financeiro-1440.png`) e Configurações (`desktop-configuracoes-1440.png`).
- **Mobile (`390px`, 7 estados)**: Agenda (`mobile-390.png`), menu mobile aberto (`mobile-menu-open-390.png`), Reservas (`mobile-reservas-390.png`), Clientes (`mobile-clientes-390.png`), Embarcações (`mobile-embarcacoes-390.png`), Financeiro (`mobile-financeiro-390.png`) e Configurações (`mobile-configuracoes-390.png`).
- **Relatório verificável** (`overflowX: false`, `offendingElements: []` nos 14 estados, `sidebarWidth: 248` em `1440px` e `1024px`, `focusPreserved: true` na Agenda desktop e `resizeFocusPreserved: true` entre `1024px` e `390px`): `prototypes/agenda-do-dia/screenshots/qa-report.json`.

Para regenerar screenshots e relatório localmente no macOS (100% offline via WebKit):

```bash
swift -module-cache-path /tmp/swift-module-cache \
  .agents/skills/visual-qa-screenshots/scripts/capture_screenshots.swift \
  prototypes/agenda-do-dia/index.html \
  prototypes/agenda-do-dia/screenshots
```

## Como abrir no navegador
Abra `prototypes/agenda-do-dia/index.html` diretamente no navegador ou sirva localmente com Python:

```bash
python3 -m http.server 8080 --directory prototypes/agenda-do-dia
```

Depois acesse `http://127.0.0.1:8080`.

## Como rodar os testes
A partir da raiz do repositório:

```bash
python3 -m unittest discover -s prototypes/agenda-do-dia/tests -v
```

Execução direta da suíte JavaScript (com `node` ou macOS `jsc`):

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc prototypes/agenda-do-dia/tests/agenda-dia.test.js
```
