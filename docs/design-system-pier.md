# Sistema de Design — Central de Operação do Píer

Documento compartilhado de direção visual, tokens e padrões responsivos para as interfaces operacionais de turismo neste repositório.

## Conceito
A interface funciona como uma **Central de Operação do Píer** voltada à leitura rápida sob luz natural, tanto no balcão (desktop) quanto no celular em campo (mobile). O eixo principal é uma **linha do tempo cronológica agrupada por turno (Manhã, Tarde e Noite)** com marcador do horário simulado atual, destaque operacional da próxima saída e exceções/pendências impossíveis de ignorar.

## Paleta própria e tokens
| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F5F3EE` | Fundo principal claro quente, confortável sob luz natural |
| `--bg-surface` | `#FFFFFF` | Superfícies de trabalho (itens da linha do tempo, painel de detalhes, topo) |
| `--bg-sand` | `#EDE8DC` | Superfície secundária em areia clara (faixas de contexto, agrupamentos sutis) |
| `--text-primary` | `#0D1E2D` | Texto principal azul-marinho quase preto (contraste > 15:1 sobre branco) |
| `--text-secondary` | `#3C5264` | Texto secundário operacional (contraste > 7.5:1 sobre branco) |
| `--accent-teal` | `#0F5C66` | Ação principal, estado ativo, seleção e indicador de embarque |
| `--accent-teal-soft` | `#E6F2F3` | Fundo suave de seleção e destaques de ação |
| `--accent-coral` | `#C24922` | Atenção exclusiva: pendência, exceção, marcador de hora atual e próxima saída |
| `--accent-coral-text` | `#9B3615` | Texto de alerta em alto contraste (>= 6.8:1 sobre branco/coral suave) |
| `--accent-coral-soft` | `#FDF1EC` | Superfície de destaque de pendência e atenção |
| `--status-confirmed` | `#1D6644` | Texto/ícone de saída confirmada |
| `--border-subtle` | `#DDD6C8` | Divisores finos e bordas arquitetônicas |

## Regras tipográficas e geométricas
- Tipografia de sistema sem CDN (`ui-sans-serif, system-ui, -apple-system, ...`).
- `font-variant-numeric: tabular-nums` obrigatório em horários, contadores, ocupação e vagas.
- Raios contidos (`4px` a `8px`), bordas finas e superfícies planas — evitar excesso de cards muito arredondados.
- Proibido usar gradientes chamativos ou foto de praia atrás da operação.

## Ordem de leitura obrigatória em cada saída
1. Horário grande
2. Status com texto e ícone (nunca apenas cor)
3. Passeio e cliente
4. Embarcação ou veículo (com tipo e código)
5. Responsável
6. Ocupação/capacidade com barra visual e vagas livres
7. Ponto de encontro
8. Pendência e próxima ação (quando aplicável)

## Arquitetura responsiva
- **Desktop (`>= 1024px`)**: navegação lateral estreita (`Agenda`, `Reservas`, `Clientes`, `Embarcações/Veículos`, `Financeiro`, `Configurações`), topo com data e busca, filtros em chips, resumo compacto operacional (sem grade de 4 KPIs grandes), faixa de próxima saída/exceções, linha do tempo agrupada por Manhã/Tarde/Noite e painel lateral fixo de detalhes ao selecionar uma saída.
- **Mobile (`<= 768px`, validado em `390px`)**: composição própria em cards cronológicos curtos sem repetir rótulos de tabela:
  - 1ª linha: horário, status e ocupação/vagas
  - 2ª linha: passeio e cliente
  - 3ª linha: recurso, responsável e ponto de encontro
  - Faixa de pendência e próxima ação destacada quando aplicável
  - Alvos de toque confortáveis (`>= 44px`), contraste forte e zero overflow horizontal.

## Originalidade e isolamento
- Não copiar identidade, layout característico, paleta reconhecível, ícones, textos ou imagens de FareHarbor, Peek Pro, Bókun, Checkfront, Xola, Rezdy, Dockwa, Booqable, Jobber ou Rentman; usar apenas padrões funcionais genéricos de manifesto, capacidade, exceções e detalhe contextual.
- Sinalizar o modo isolado, somente leitura e dados fictícios na faixa de ambiente e no rodapé, sem poluir todos os campos com a palavra "fictício".
