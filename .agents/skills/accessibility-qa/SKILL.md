---
name: accessibility-qa
description: >-
  Checklist e validação WCAG 2.1 AA para interfaces operacionais: navegação por
  teclado, preservação de foco na seleção, contraste, labels, semântica e
  estados acessíveis. Use ao criar ou revisar HTML, CSS e JavaScript.
---

# Accessibility QA (WCAG 2.1 AA)

## Objetivo
Assegurar operação integral por teclado, leitura clara em leitores de tela, contraste adequado sob luz natural e preservação estrita do foco durante interações dinâmicas.

## Regras obrigatórias

1. **Semântica e landmarks**
   - Incluir skip link funcional (`<a class="skip-link" href="#main-content">Pular para a agenda</a>`).
   - Usar landmarks semânticos rotulados: `<nav aria-label="...">`, `<header>`, `<main id="main-content">`, `<section aria-labelledby="...">`, `<aside aria-label="...">` e `<footer>`.
   - Hierarquia contínua de títulos (`h1` único, seguido de `h2` e `h3` sem saltos).
   - Agrupar turnos cronológicos (`Manhã`, `Tarde`, `Noite`) com headings claros e listas semânticas (`<ul>`/`<li>`).

2. **Teclado e preservação de foco (crítico)**
   - Todos os controles interativos usam elementos nativos (`<button type="button">`, `<input>`, `<a>`) com `:focus-visible` nítido (`outline >= 2px`, alto contraste).
   - **Nunca perder o foco ao selecionar uma saída**: atualizar o estado selecionado (`aria-pressed="true|false"` e classe `.is-selected`) no próprio elemento quando a lista não mudou; se a lista for reconstruída, restaurar explicitamente o foco para o botão correspondente ao item ativo.
   - Ao abrir painel/gaveta de detalhes no mobile, oferecer fechamento via botão e tecla `Escape`, devolvendo o foco ao gatilho que abriu o painel.
   - Itens de navegação fora do escopo do protótipo devem declarar `aria-disabled="true"` e não executar navegação destrutiva.

3. **Labels, chips e regiões dinâmicas**
   - Campo de busca associado a `<label for="...">` explícito.
   - Grupos de filtros em chips usam `role="group"` + `aria-labelledby` e `aria-pressed="true|false"`.
   - Contadores dinâmicos de resultados e avisos de filtro/navegação usam `aria-live="polite"`.
   - Ícones decorativos usam `aria-hidden="true"`; nunca usar apenas cor para indicar status ou tipo de recurso.

4. **Contraste, toque e movimento reduzido**
   - Contraste mínimo **4.5:1** para texto normal e **3:1** para texto grande, ícones funcionais e bordas de foco.
   - Alvos interativos em mobile com área mínima confortável (`>= 44px`).
   - Respeitar `@media (prefers-reduced-motion: reduce)` removendo animações e transições não essenciais.

## Verificação
- Validar via testes automatizados (`agenda-dia.test.js` e `test_agenda_dia.py`) que foco, `aria-pressed`, `aria-live`, landmarks e labels funcionam sem regressão.
- Confirmar no relatório WebKit (`qa-report.json`) que `focusPreserved === true`.
