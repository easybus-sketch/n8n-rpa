# Protótipo isolado — Agenda do dia (`turismo-agenda-dia-001`)

Protótipo visual e funcional **100% isolado e somente leitura** da tela **Agenda do dia**, redesenhado como **Central de Operação do Píer**, listando saídas fictícias de operação turística com **horário**, **cliente fictício** e **embarcação/veículo fictício**.

## Escopo atendido (somente leitura)
- **Cabeçalho de comando do píer** com data fictícia, horário de referência simulado, condição simulada do cais e aviso explícito de ambiente isolado e somente leitura
- **Destaque "Embarque em andamento / Próxima saída"** com horário, janela de embarque, cliente, passageiros, recurso e deck/ponto de encontro
- **Resumo operacional (KPIs)** com contadores reativos ao filtro: saídas, embarcações, veículos e passageiros fictícios
- **Filtros locais** por busca textual (sem acento), tipo de recurso (`Todos`, `Embarcações`, `Veículos`), turno (`Dia todo`, `Manhã`, `Tarde`) e status (`Em embarque`, `Confirmada`, `Pendente`)
- **Quadro cronológico de saídas** com semântica ARIA de tabela preservada no desktop e cartões acessíveis no mobile
- **Radar lateral do píer (somente leitura)**:
  - **Ficha da saída selecionada** (consulta detalhada com lotação simulada e observação operacional)
  - **Decks e pontos de encontro** agregados pelo filtro atual
  - **Cadência por turno** (Manhã vs. Tarde)
- **Dados estritamente fictícios** em `data/mock-departures.js`, sem integração externa, CDN, persistência ou ações de escrita

## Fora de escopo
- Banco de dados real, APIs ou alteração de produção
- Dados reais de clientes
- Publicação, aplicativo do cliente, edição/escrita ou pagamentos

## Skills próprias adicionadas ao repositório
As skills reutilizáveis da operação foram adicionadas em `.agents/skills/`:
- `.agents/skills/design-operacao-pier/SKILL.md` — direção visual e sistema de design operacional do píer
- `.agents/skills/qa-visual/SKILL.md` — procedimento de QA visual e script WebKit (`scripts/capture_screenshots.swift`)
- `.agents/skills/acessibilidade-ui/SKILL.md` — checklist WCAG 2.1 AA para interfaces operacionais e tabelas responsivas
- `.agents/skills/orquestracao-entrega/SKILL.md` — governança de escopo, segurança, testes e relatório de entrega

## Evidências visuais (QA Desktop e Mobile)
Screenshots capturados localmente via WebKit (`overflowX = false` e `tableOverflowX = false` em ambos os viewports):
- Desktop (`1440px`): `prototypes/agenda-do-dia/screenshots/desktop-1440.png`
- Mobile (`390px`): `prototypes/agenda-do-dia/screenshots/mobile-390.png`

Para regenerar os screenshots localmente no macOS:

```bash
swift -module-cache-path /tmp/swift-module-cache \
  .agents/skills/qa-visual/scripts/capture_screenshots.swift \
  prototypes/agenda-do-dia/index.html \
  prototypes/agenda-do-dia/screenshots
```

## Como abrir no navegador
Abra diretamente o arquivo `prototypes/agenda-do-dia/index.html` no navegador ou sirva localmente com Python:

```bash
python3 -m http.server 8080 --directory prototypes/agenda-do-dia
```

Depois acesse `http://127.0.0.1:8080`.

## Como rodar os testes
A partir da raiz do repositório:

```bash
python3 -m unittest discover -s prototypes/agenda-do-dia/tests -v
```

Também é possível executar diretamente a suíte JavaScript (com `node` ou macOS `jsc`):

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc prototypes/agenda-do-dia/tests/agenda-dia.test.js
```
