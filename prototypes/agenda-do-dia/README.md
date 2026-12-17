# Protótipo isolado — Agenda do dia (`turismo-agenda-opcao1-menus-002`)

Protótipo visual e funcional **100% isolado e somente leitura** da tela **Agenda do dia (Opção 1: Linha do Tempo Limpa — Central do Pier)**, seguindo literalmente a referência visual anexada na issue #3 (`op_o_1_agenda_do_dia_linha_do_tempo_limpa.html`) com 6 menus clicáveis e sidebar levemente ampliada sem overflow.

## Direção visual e arquitetura (Opção 1)
- **Paleta e superfícies limpas**: fundo `#F8F9FB`, sidebar branca `#FFFFFF`, superfícies brancas/cinza muito claro (`#FFFFFF`, `#F2F4F5`, `#ECEEF0`), bordas leves `#D5DCE0`, primário petróleo `#004152` e pílula ativa do menu `#CEE6F1`/`#1D333C`. Sem barra superior escura nem superfícies bege/areia.
- **Sidebar navegável (`252px` no desktop)**: itens com fonte `15px`, ícones `22px` e espaçamento confortável sem quebra nem corte em `Embarcações` e `Configurações`.
- **6 menus clicáveis (`Agenda`, `Reservas`, `Clientes`, `Embarcações`, `Financeiro`, `Configurações`)**: alternam a visão ativa com `aria-current="page"`, navegação por teclado (`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Home`/`End`/`Escape`) e atalhos de retorno para a `Agenda`.
- **Resumo operacional enxuto (4 cards limpos)**: Saídas programadas (`9/9 · 4M · 3T · 2N`), Frota alocada (`6 · 3 emb. · 3 veíc.`), Ocupação total (`79% · 101/128 pax`) e Pendências (`3`) com atalho `Filtrar`.
- **Linha do tempo limpa e painel lateral de detalhes**: filtros por turno (`Todos`, `Manhã`, `Tarde`, `Noite`), recurso e status; marcador cronológico `09:10` com tempo até a próxima saída futura (sem exibir saídas já passadas como próxima saída); cards leves e inspector sticky à direita (gaveta modal acessível com `role="dialog"`, `inert` e retorno de foco no mobile).
- **Login simples de demonstração e Sair em Configurações**: sem sessão local, a primeira tela exibe login no padrão Opção 1 (e-mail, senha e botão `Entrar`), validando e-mail e senha não vazia sem backend e sem armazenar senha; após entrar, a Agenda e os 6 menus clicáveis funcionam normalmente, e `Configurações` exibe o botão `Sair` no desktop e no celular para limpar a sessão local e retornar ao login.
- **Dados 100% fictícios e isolados** em `prototypes/agenda-do-dia/data/mock-departures.js`, sem backend, banco real, pagamento ou dados reais de clientes.

## Evidências visuais verificáveis (QA Desktop e Mobile)
Todas as evidências visuais (16 PNGs + relatório verificável) ficam em `prototypes/agenda-do-dia/screenshots/`:
- **Login (`1440px` e `390px`, 2 estados)**: desktop (`prototypes/agenda-do-dia/screenshots/desktop-login-1440.png`) e mobile (`prototypes/agenda-do-dia/screenshots/mobile-login-390.png`).
- **Desktop (`1440px` e `1024px`, 7 estados)**: Agenda (`prototypes/agenda-do-dia/screenshots/desktop-1440.png` e `prototypes/agenda-do-dia/screenshots/desktop-1024.png`), Reservas (`prototypes/agenda-do-dia/screenshots/desktop-reservas-1440.png`), Clientes (`prototypes/agenda-do-dia/screenshots/desktop-clientes-1440.png`), Embarcações (`prototypes/agenda-do-dia/screenshots/desktop-embarcacoes-1440.png`), Financeiro (`prototypes/agenda-do-dia/screenshots/desktop-financeiro-1440.png`) e Configurações (`prototypes/agenda-do-dia/screenshots/desktop-configuracoes-1440.png`).
- **Mobile (`390px`, 7 estados)**: Agenda (`prototypes/agenda-do-dia/screenshots/mobile-390.png`), menu mobile aberto (`prototypes/agenda-do-dia/screenshots/mobile-menu-open-390.png`), Reservas (`prototypes/agenda-do-dia/screenshots/mobile-reservas-390.png`), Clientes (`prototypes/agenda-do-dia/screenshots/mobile-clientes-390.png`), Embarcações (`prototypes/agenda-do-dia/screenshots/mobile-embarcacoes-390.png`), Financeiro (`prototypes/agenda-do-dia/screenshots/mobile-financeiro-390.png`) e Configurações (`prototypes/agenda-do-dia/screenshots/mobile-configuracoes-390.png`).
- **Relatório verificável** (`overflowX: false`, `offendingElements: []` nos 16 estados, `sessionHasPassword: false`, `logoutBtnVisible: true` e `logoutFlowVerified: true` em Configurações desktop/mobile, `focusPreserved: true` e `resizeFocusPreserved: true`): `prototypes/agenda-do-dia/screenshots/qa-report.json`.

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
