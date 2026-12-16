---
name: visual-qa-screenshots
description: >-
  Captura automatizada e offline de screenshots desktop (1440px) e mobile
  (390px) do código atual via WebKit local, com relatório verificável de
  ausência de overflow horizontal e foco para evidência no PR.
---

# Visual QA & Evidências em Screenshots

## Objetivo
Garantir que toda alteração visual seja inspecionada em renderização real de **desktop** e **mobile**, gerando imagens PNG atualizadas do código atual e um relatório verificável em JSON (`qa-report.json`) provando ausência de overflow horizontal.

## Viewports obrigatórios
| Perfil | Viewport | Evidência gerada |
| :--- | :--- | :--- |
| Desktop | `1440x900` (página completa) | `desktop-1440.png` |
| Mobile | `390x844` (página completa) | `mobile-390.png` |
| Relatório verificável | Métricas reais do DOM WebKit | `qa-report.json` |

## Procedimento offline (sem rede, sem credenciais)
1. Execute o script local em Swift/WebKit sobre o arquivo HTML local:
   ```bash
   swift -module-cache-path /tmp/swift-module-cache \
     .agents/skills/visual-qa-screenshots/scripts/capture_screenshots.swift \
     prototypes/agenda-do-dia/index.html \
     prototypes/agenda-do-dia/screenshots
   ```
2. O script carrega apenas arquivos locais (`loadFileURL` com `websiteDataStore = .nonPersistent()`), executa o JS da tela e mede em cada viewport:
   - `clientWidth` vs. `scrollWidth` (`overflowX === false`)
   - Varredura de todos os elementos visíveis para garantir `offendingElements.length === 0`
   - Preservação de foco de teclado ao selecionar uma saída (`focusPreserved === true`)
   - Gravação de `desktop-1440.png`, `mobile-390.png` e `qa-report.json`.
   - O processo falha com código de saída diferente de zero se houver overflow horizontal ou perda de foco.
3. **Inspecione visualmente cada PNG gerado** antes de concluir:
   - [ ] Hierarquia limpa: resumo compacto, linha do tempo Manhã/Tarde/Noite, marcador do horário simulado e painel de detalhes no desktop.
   - [ ] Mobile em cards cronológicos curtos (3 linhas + faixa de pendência quando aplicável), sem repetir rótulos de tabela.
   - [ ] Contraste alto, sem cortes de texto, sem sobreposição de badges e sem overflow horizontal.
   - [ ] Nenhuma repetição excessiva de "fictício" em todos os campos.
4. Referencie os caminhos exatos das evidências no relatório final / corpo do PR.

## Script auxiliar
- [scripts/capture_screenshots.swift](./scripts/capture_screenshots.swift)
