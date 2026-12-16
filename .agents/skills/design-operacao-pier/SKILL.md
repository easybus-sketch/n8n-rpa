---
name: design-operacao-pier
description: >-
  Guia de direção visual e sistema de design para interfaces operacionais de
  turismo e centrais de operação de píer (somente leitura, alta escaneabilidade,
  uso sob luz natural e resposta rápida em desktop e mobile). Use ao projetar ou
  redesenhar telas operacionais de agenda, embarque, alocação de embarcações e
  veículos neste repositório.
---

# Design — Central de Operação do Píer

## Objetivo

Garantir que telas operacionais de turismo funcionem como uma **central de comando legível em segundos** — tanto no balcão/desktop quanto no celular no cais — mantendo foco rigoroso em clareza hierárquica, densidade controlada e escopo somente leitura quando especificado.

## Princípios de Direção Visual

1. **Hierarquia orientada à próxima decisão operacional**
   - A primeira dobra deve responder imediatamente: *o que está embarcando agora ou a seguir?*, *quantas saídas e passageiros temos no filtro?* e *qual é a fila cronológica do cais?*
   - Destaque visual reservado para estado prioritário (`Em embarque` e `Próximo embarque`), sem competir com ruído decorativo.

2. **Identidade náutica de alto contraste (sem depender de CDN)**
   - Cabeçalho de comando em marinho profundo (`#081e30` a `#0e3452`) com texto claro de alto contraste, diferenciando a barra de contexto da área operacional clara (`#f2f6fa` / `#ffffff`) para leitura prolongada sob luz solar.
   - Tipografia de sistema limpa (`ui-sans-serif, system-ui, -apple-system, ...`) com `font-variant-numeric: tabular-nums` obrigatório em horários, códigos e KPIs.
   - Códigos de saída e frota (`SAI-001`, `EMB-101`, `VEI-204`) em `ui-monospace`.

3. **Codificação visual redundante (cor + forma + rótulo)**
   - **Embarcações (náutico)**: paleta azul oceano (`#075985` / `#e0f2fe`) + ícone de embarcação/âncora + rótulo textual `Embarcação`.
   - **Veículos (terrestre)**: paleta terracota/âmbar (`#9a3412` / `#ffedd5`) + ícone de veículo/rota + rótulo textual `Veículo`.
   - **Status operacional**:
     - `Em embarque`: destaque azul vivo com marcador visual claro e filete lateral na linha.
     - `Confirmada`: verde esmeralda sóbrio.
     - `Pendente`: âmbar de atenção com borda visível.

4. **Escopo somente leitura e isolamento explícito**
   - Protótipos isolados exibem faixa discreta e inequívoca de ambiente fictício e modo somente leitura.
   - Não introduzir botões de criação, edição, exclusão, pagamento ou ações destrutivas fora de escopo.
   - Interações permitidas limitam-se à consulta: busca, filtros (recurso, turno, status), seleção de saída para ficha de leitura e limpeza de filtros.

5. **Layout responsivo pensado para o píer**
   - **Desktop (`>= 1024px`)**: cabeçalho de comando + faixa de destaque e KPIs + grade em duas colunas (quadro cronológico principal + radar lateral com ficha de leitura da saída e concentração por deck/ponto de encontro).
   - **Mobile (`<= 640px`)**: zero overflow horizontal, KPIs em grade 2×2 compacta para manter a agenda visível rapidamente, controles de filtro com alvo de toque mínimo de `44px`, linhas da tabela reorganizadas em cartões escaneáveis preservando semântica acessível.

## Checklist de Aplicação

- [ ] Sem fontes externas, scripts remotos ou chamadas `http://`/`https://`.
- [ ] Horários, contadores e passageiros usam `font-variant-numeric: tabular-nums`.
- [ ] Diferenciação imediata entre `Embarcação` e `Veículo` e entre os 3 status.
- [ ] Nenhum controle de escrita/mutação presente em telas somente leitura.
- [ ] Verificação visual realizada via skill `qa-visual` em desktop e mobile.
