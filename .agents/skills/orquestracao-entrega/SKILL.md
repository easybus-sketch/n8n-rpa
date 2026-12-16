---
name: orquestracao-entrega
description: >-
  Runbook de governança e orquestração de entregas para tarefas executadas por
  agentes no fluxo Muse + Antigravity + Claude + n8n + GitHub. Use para validar
  escopo, isolamento de dados fictícios, segurança, testes, evidências e formato
  do relatório final antes de concluir uma tarefa.
---

# Orquestração & Governança de Entrega

## Objetivo

Padronizar a execução segura, auditável e revisável de tarefas delegadas a agentes no repositório, prevenindo desvios de escopo, vazamento de dados reais e retrabalho de revisão.

## Guardrails Obrigatórios

1. **Escopo e Limites**
   - Alterar somente os arquivos estritamente necessários para a tarefa e os ajustes solicitados na revisão.
   - Respeitar explicitamente todos os itens marcados como **Fora de escopo** (ex.: sem banco real, sem produção, sem pagamento, sem app do cliente).
   - Quando o escopo for **somente leitura**, não adicionar ações de escrita, edição ou persistência.

2. **Privacidade e Segurança**
   - Usar exclusivamente dados fictícios e isolados (`isMockData: true`), sem nomes reais de clientes, CPFs, telefones ou e-mails reais.
   - Nunca gravar credenciais, tokens, senhas ou arquivos `.env*` no repositório.
   - Não introduzir chamadas externas (`http://`/`https://`) em protótipos isolados.

3. **Controle de Versão em Fluxo Orquestrado**
   - Quando a tarefa indicar que o trabalhador local gerencia Git/PR, **não** executar `git commit`, `git push`, abertura de PR ou merge.
   - Garantir working tree limpo de arquivos temporários/lixo e revisar `git status` e `git diff --stat` antes da resposta final.

4. **Pirâmide de Verificação Antes de Entregar**
   - **Testes automatizados**: executar todas as suítes aplicáveis (ex.: `python3 -m unittest discover -s prototypes/agenda-do-dia/tests -v`) e confirmar 100% de aprovação.
   - **Revisão de acessibilidade**: aplicar o checklist da skill `acessibilidade-ui`.
   - **QA visual**: capturar e inspecionar screenshots desktop e mobile conforme a skill `qa-visual`.

5. **Relatório Final Padronizado (em Português)**
   Toda conclusão de tarefa deve reportar de forma objetiva:
   - **O que mudou**: resumo direto das alterações realizadas frente ao pedido.
   - **Arquivos principais**: caminhos exatos dos arquivos criados/alterados (incluindo skills e screenshots).
   - **Testes rodados e resultado**: comandos exatos e desfecho (passou/falhou).
   - **Evidências visuais**: screenshots desktop e mobile gerados e principais achados de QA.
   - **Limitações ou riscos**: transparência sobre qualquer restrição de ambiente (ex.: ausência de acesso a comentários externos, dependências locais ou pontos para próxima iteração).
