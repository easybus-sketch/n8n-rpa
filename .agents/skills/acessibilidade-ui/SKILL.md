---
name: acessibilidade-ui
description: >-
  Checklist e regras práticas de acessibilidade WCAG 2.1 AA para interfaces web
  operacionais, tabelas responsivas, filtros dinâmicos e painéis de leitura. Use
  ao criar, revisar ou validar HTML, CSS e JavaScript de telas neste repositório.
---

# Acessibilidade de UI (WCAG 2.1 AA)

## Objetivo

Assegurar que todas as telas do repositório sejam operáveis por teclado, compreensíveis em leitores de tela e legíveis sob diferentes condições de luz e zoom, sem degradar a semântica em layouts responsivos.

## Regras Obrigatórias

1. **Estrutura de Landmarks e Navegação**
   - Incluir link de atalho para pular diretamente ao conteúdo principal (`<a class="skip-link" href="#main-content">Pular para a agenda</a>`).
   - Usar landmarks semânticos únicos e rotulados: `<header>`, `<main id="main-content">`, `<section aria-label="...">` ou `aria-labelledby`, `<aside aria-label="...">` e `<footer>`.
   - Hierarquia única de títulos (`h1` principal seguido de `h2`/`h3` sem pulos arbitrários).

2. **Tabelas Responsivas com Semântica Preservada**
   - Declarar explicitamente `role="table"`, `<thead role="rowgroup">`, `<tbody role="rowgroup">`, `<tr role="row">`, `<th scope="col" role="columnheader">`, `<th scope="row" role="rowheader">` e `<td role="cell">`, pois alterar `display` para `block` no CSS mobile pode remover a semântica implícita em motores como WebKit.
   - **Nunca** aplicar `display: none` no `thead` no mobile; ocultar visualmente mantendo acessibilidade via `clip-path: inset(50%)` (padrão `sr-only`).
   - Rótulos repetidos por célula no mobile (`.cell-mobile-label`) devem usar `aria-hidden="true"` para evitar leitura duplicada no leitor de tela; evitar `content: attr(data-label)` em pseudo-elementos.

3. **Foco, Teclado e Controles Interativos**
   - Todos os controles interativos usam elementos nativos (`<button type="button">`, `<input>`, `<select>`) com `outline` visível em `:focus-visible` (`>= 2px`, alto contraste).
   - Grupos segmentados de filtro usam `role="group"` + `aria-labelledby` e `aria-pressed="true|false"` nos botões.
   - Alvos interativos em mobile têm altura/largura mínima confortável (`>= 44px` quando possível).

4. **Feedback Dinâmico e Estados**
   - Contadores de resultados visíveis e resumos de filtro devem estar em região com `aria-live="polite"` (e `aria-atomic="true"` quando apropriado) para anunciar mudanças sem interromper o usuário.
   - Nunca usar apenas cor para indicar status ou tipo de recurso; combinar ícone/marcador (`aria-hidden="true"`) + texto explícito.

5. **Contraste e Movimento Reduzido**
   - Contraste mínimo **4.5:1** para texto normal e **3:1** para texto grande e componentes de interface/bordas de foco.
   - Qualquer animação sutil (como indicador de `Em embarque` ou transições) deve ser desativada sob `@media (prefers-reduced-motion: reduce)`.

## Verificação

- Conferir via testes automatizados (`test_agenda_dia.py` e `agenda-dia.test.js`) que papéis ARIA, rótulos mobile `aria-hidden`, labels de formulário e `clip-path` do `thead` permanecem intactos.
- Testar navegação por `Tab` / `Shift+Tab` / `Enter` / `Space` nos filtros e na inspeção de saídas.
