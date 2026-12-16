---
name: qa-visual
description: >-
  Procedimento de QA visual e captura automatizada de screenshots desktop e
  mobile (via WebKit/WKWebView local ou navegador) para validar layout,
  hierarquia, contraste e ausência de overflow horizontal. Use após qualquer
  alteração visual em protótipos ou telas do repositório.
---

# QA Visual & Evidências Desktop/Mobile

## Objetivo

Garantir que nenhuma mudança de interface seja entregue sem inspeção visual real das telas renderizadas em **desktop** e **mobile**, acompanhada de screenshots reproduzíveis como evidência.

## Viewports Padrão

| Perfil | Dimensão | Objetivo da Inspeção |
| :----- | :------- | :------------------- |
| Desktop principal | `1440x900` (e página completa quando aplicável) | Dobra inicial, hierarquia de comando, alinhamento de tabela + painel lateral |
| Mobile operacional | `390x844` (largura padrão de smartphone no cais) | Zero overflow horizontal, legibilidade dos cartões, conforto de toque dos filtros |

## Procedimento de Execução

1. **Capturar screenshots offline via WebKit local (macOS)**
   Execute o script auxiliar desta skill apontando para o HTML local e diretório de saída:

   ```bash
   swift -module-cache-path /tmp/swift-module-cache \
     .agents/skills/qa-visual/scripts/capture_screenshots.swift \
     prototypes/agenda-do-dia/index.html \
     prototypes/agenda-do-dia/screenshots
   ```

   O script carrega a página real em `WKWebView`, executa o JavaScript local, verifica métricas de layout (incluindo detecção de overflow horizontal `scrollWidth > clientWidth`) e gera os arquivos PNG:
   - `desktop-1440.png` (visão desktop acima da dobra / completa)
   - `mobile-390.png` (visão mobile completa)
   - `desktop-filtered.png` (opcional/estado filtrado para confirmar reatividade visual)

2. **Inspecionar visualmente cada PNG gerado**
   Abra/leia as imagens geradas e verifique explicitamente:
   - [ ] Ausência de corte de texto, sobreposição de badges ou elementos quebrados.
   - [ ] `overflowX == false` em desktop (`1440px`) e mobile (`390px`).
   - [ ] Hierarquia clara entre cabeçalho, destaque operacional, KPIs, filtros e lista de saídas.
   - [ ] Contraste legível em badges de recurso (`Embarcação`/`Veículo`) e status (`Em embarque`/`Confirmada`/`Pendente`).
   - [ ] Avisos de protótipo isolado, modo somente leitura e dados fictícios visíveis sem poluir a tela.

3. **Corrigir e recapturar**
   - Se qualquer defeito visual for encontrado, ajuste o CSS/HTML, execute novamente a captura e reinspecione os screenshots antes de concluir a tarefa.

## Referência de Script

- Script de captura: [capture_screenshots.swift](./scripts/capture_screenshots.swift)
