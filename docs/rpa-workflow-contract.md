# Contrato de Orquestração RPA (Muse + Antigravity + Claude + n8n + GitHub)

Documento de referência para governança de tarefas automatizadas e revisões neste repositório.

## 1. Contrato `task-json`
Cada tarefa delegada no fluxo carrega um contrato estruturado com:
- `task_id`: identificador único (ex.: `turismo-agenda-dia-001`).
- `issue_number` / `issue_url`: issue de origem no GitHub.
- `branch`: branch dedicada preparada pelo trabalhador (`task/<numero>-<slug>`).
- `objective`: objetivo verificável da entrega.
- `acceptance_criteria`: lista objetiva de critérios que definem pronto.
- `out_of_scope`: fronteiras explícitas que não podem ser invadidas (ex.: banco real, produção, pagamento, login, dado real).
- `revision_feedback`: ajustes direcionados quando há nova volta de revisão.

## 2. Labels e estados de fluxo
- `task:ready` / `in-progress`: tarefa pronta ou em execução pelo agente de desenvolvimento.
- `review:claude`: entrega pronta para revisão técnica pelo Claude.
- `changes:requested`: ajustes objetivos solicitados dentro do escopo.
- `decision:leonardo`: ponto que exige decisão de produto, exceção de limite de voltas ou aprovação de risco por Leonardo.
- `approved:ready-for-human`: revisão técnica aprovada; merge permanece sob decisão humana de Leonardo.

## 3. Ajuste direto versus decisão humana
- **Ajuste direto** (executável sem interromper o fluxo): correção de bug funcional, acessibilidade, layout responsivo, testes, evidências visuais, documentação ou texto do PR dentro do escopo aprovado.
- **Decisão de Leonardo** (obrigatória antes de agir): mudança de escopo, alteração de regras do projeto, escolha de arquitetura com impacto em custo/produção, autorização de volta adicional além do limite padrão, publicação ou merge.

## 4. Limite de voltas
- O fluxo padrão prevê até **3 voltas** (entrega inicial + até 2 rodadas de ajuste).
- Qualquer **4ª volta ou superior** só pode ser executada mediante **autorização explícita de Leonardo** (ex.: comando `/leonardo ajustes: ...`), mantendo o escopo acordado.

## 5. Proibições absolutas sem autorização de Leonardo
- Publicar em ambiente externo ou produção.
- Realizar gasto financeiro ou provisionar infraestrutura paga.
- Alterar código/dados de produção ou usar dados reais de clientes.
- Executar merge de pull request.
- Gravar credenciais, tokens, senhas ou arquivos `.env*` no repositório.

## 6. Transparência no corpo do PR
Todo PR deve apresentar, sem texto cortado nem links imprecisos:
- Referência `Closes #<numero-da-issue>`.
- Resumo visual e funcional do que mudou.
- Evidências de testes executados e screenshots desktop/mobile do código atual.
- Tempo gasto, tokens/retrabalho acumulados (quando disponíveis) e custo de IA declarado como **não calculável automaticamente** quando não houver telemetria de faturamento, sem inventar valores.
