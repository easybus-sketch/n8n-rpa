---
name: rpa-orchestration
description: >-
  Contrato task-json, labels de fluxo, critério de ajuste direto versus decisão
  humana, limite de voltas e regras rígidas de governança (proibição de
  publicar, gastar, alterar produção ou fazer merge sem Leonardo).
---

# RPA Orchestration & Governança de Entrega

## Objetivo
Padronizar a execução segura, auditável e dentro de escopo de tarefas no fluxo **Muse + Antigravity + Claude + n8n + GitHub**. Consulte o contrato completo em [docs/rpa-workflow-contract.md](../../../docs/rpa-workflow-contract.md).

## Contrato `task-json`
Validar antes de implementar:
- `task_id`, `issue_number`, `branch`, `objective`, `acceptance_criteria`, `out_of_scope` e `revision_feedback`.
- Nenhuma entrega pode violar os itens em `out_of_scope` (ex.: banco real, API externa, publicação, login, pagamento, app do cliente ou dados reais).

## Labels e fluxo de decisão
- **Labels operacionais**: `task:ready`, `in-progress`, `review:claude`, `changes:requested`, `decision:leonardo`, `approved:ready-for-human`.
- **Ajuste direto**: correções objetivas dentro do escopo (bugs, acessibilidade, responsivo, testes, evidências visuais, texto/links do PR) podem seguir no ciclo de revisão sem reabrir escopo.
- **Decisão de Leonardo**: obrigatória para mudança de escopo, alteração de regra do projeto, exceção de limite de voltas, publicação, gasto ou merge.

## Limite de voltas
- Limite padrão: **3 voltas** por tarefa.
- **4ª volta ou além**: somente com autorização explícita de Leonardo (ex.: `/leonardo ajustes: ...`), preservando integralmente o escopo autorizado.

## Proibições absolutas sem autorização expressa de Leonardo
- **Nunca** publicar em ambiente externo ou produção.
- **Nunca** incorrer em gasto financeiro ou provisionar serviço pago.
- **Nunca** alterar produção nem utilizar dados reais de clientes.
- **Nunca** fazer merge (e, quando o trabalhador local controlar Git/PR, não executar `git commit`, `git push` nem abrir/alterar PR diretamente).
- **Nunca** gravar credenciais, tokens, senhas ou `.env*` nem incluir scripts de rede nas skills.

## Padrão de entrega e corpo do PR
Antes de encerrar:
1. Executar todos os testes automatizados e confirmar 100% de aprovação.
2. Capturar e inspecionar screenshots desktop/mobile e `qa-report.json` do código atual.
3. Entregar resumo completo em português **sem texto cortado nem links imprecisos**, informando:
   - `Closes #<issue>` (referência para o PR)
   - O que mudou (visual e funcional) e arquivos principais com caminhos exatos
   - Testes rodados e resultado real
   - Evidências visuais e verificação de ausência de overflow
   - Tempo gasto, voltas/retrabalho acumulados e **custo de IA declarado como não calculável automaticamente** (nunca inventar valor monetário)
   - Limitações ou riscos transparentes.
