---
name: frontend-product-design
description: >-
  Pesquisa de referências funcionais, direção visual própria, tokens, estados e
  arquitetura responsiva desktop/mobile para interfaces operacionais de turismo
  (Central de Operação do Píer). Use ao projetar ou redesenhar telas do
  repositório.
---

# Frontend Product Design — Central de Operação do Píer

## Objetivo
Projetar interfaces operacionais de turismo legíveis em segundos sob luz natural (balcão desktop e celular em campo), evitando dashboards genéricos de 4 KPIs + tabela e garantindo identidade visual própria, limpa e funcional.

## Pesquisa de referências e regra de originalidade
- Usar exclusivamente padrões funcionais genéricos de operação turística: manifesto cronológico, capacidade/vagas com barra, fila de exceções/pendências e painel lateral de detalhe contextual.
- **Nunca copiar** identidade, layout característico, paleta reconhecível, ícones, textos ou imagens de FareHarbor, Peek Pro, Bókun, Checkfront, Xola, Rezdy, Dockwa, Booqable, Jobber ou Rentman.
- Não usar gradientes chamativos, fotos de praia atrás da operação ou excesso de cards muito arredondados.

## Direção visual e tokens obrigatórios
Consulte a tabela completa em [docs/design-system-pier.md](../../../docs/design-system-pier.md):
- **Fundo principal**: claro quente (`#F5F3EE`) com superfícies brancas (`#FFFFFF`) e areia clara secundária (`#EDE8DC`).
- **Texto**: azul-marinho quase preto (`#0D1E2D`) e secundário ardósia (`#3C5264`).
- **Ação / seleção**: verde-petróleo profundo (`#0F5C66`).
- **Atenção / próxima saída / pendência**: coral/laranja queimado (`#C24922` / texto `#9B3615`) usado exclusivamente para sinalizar atenção operacional.
- **Tipografia**: fonte de sistema sem CDN, com `font-variant-numeric: tabular-nums` em horários, contadores e vagas.
- **Status sempre com texto + ícone**, nunca apenas cor.

## Estrutura da tela Agenda do dia
1. **Resumo compacto operacional** (barra enxuta com métricas essenciais, substituindo blocos grandes de KPIs).
2. **Linha do tempo agrupada por Manhã, Tarde e Noite**, com marcador do horário simulado atual e destaque de próxima saída e exceções/pendências.
3. **Ordem de leitura por saída**:
   1. Horário grande
   2. Status com texto e ícone
   3. Passeio e cliente
   4. Embarcação/veículo
   5. Responsável
   6. Ocupação/capacidade com barra e vagas
   7. Ponto de encontro
   8. Pendência e próxima ação (quando aplicável)
4. **Desktop (`>= 1024px`)**: navegação lateral estreita (`Agenda`, `Reservas`, `Clientes`, `Embarcações/Veículos`, `Financeiro`, `Configurações`), topo com data e busca, filtros em chips e painel lateral de detalhes ao selecionar uma saída.
5. **Mobile (`<= 768px` / `390px`)**: cards cronológicos curtos sem repetir rótulos de tabela:
   - 1ª linha: horário, status e ocupação/vagas
   - 2ª linha: passeio e cliente
   - 3ª linha: recurso, responsável e ponto de encontro
   - Faixa de pendência impossível de ignorar quando aplicável
   - Alvos de toque grandes (`>= 44px`) e contraste forte.

## Estados e higiene de conteúdo
- Cobrir explicitamente: estado padrão, estado filtrado, estado vazio com ação de limpar filtros, item selecionado, item com pendência/exceção e ausência de próxima saída futura em relação ao horário simulado.
- Em protótipos isolados, manter aviso claro no topo e no rodapé sobre ambiente somente leitura e dados fictícios, **sem repetir "fictício" em todos os campos**.
- Sem fontes externas, sem chamadas de rede e sem controles de escrita/mutação em telas somente leitura.
