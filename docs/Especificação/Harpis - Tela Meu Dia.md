---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# T-06 — Meu dia (`/inicio`)

**Objetivo:** ao abrir o Harpis de manhã, a pessoa sabe em 3 segundos o que precisa fazer hoje.
**Quem acessa:** todos. Cada pessoa vê só o seu dia (RN-025).

## Layout
```
 Bom dia, Carlos                                  segunda, 7 de dezembro
 3 tarefas para hoje · 1 atrasada · 2 reuniões

┌─ ⚠ Pendências de reunião ─────────────────────────────────────────┐
│ 2 próximos passos da "Sprint review" ainda não viraram tarefa.   │
│                                         [Revisar]  [Criar todas] │
└──────────────────────────────────────────────────────────────────┘

 REUNIÕES DE HOJE                       │ MINHAS TAREFAS
 ┌───────────────────────────────────┐  │ Atrasadas (1)
 │ 09:00  Daily Samaúma   ● Agendada │  │ ☐ Revisar contrato     ◷ Reunião 02/12
 │        Samaúma · 4 pessoas  [Abrir]│ │   Samaúma · venceu ontem   ⚠
 ├───────────────────────────────────┤  │ Vencem hoje (3)
 │ 14:00  Revisão do pitch           │  │ ☐ Ajustar slide 3       ▤ Pitch LeDuc
 │        LeDuc · 3 pessoas    [Abrir]│ │ ☐ Enviar ata ao time    ◷ Reunião 07/12
 └───────────────────────────────────┘  │ ☐ Corrigir tela login   ✎ Manual
                                        │ ▸ Próximos 7 dias (5)
```
- **Desktop:** duas colunas, com reuniões em 40% e tarefas em 60%. O banner de pendências ocupa a largura toda, no topo.
- **Celular:** uma coluna, na ordem pendências → reuniões → tarefas.

## Elementos
| Elemento | Detalhe | Regra |
|---|---|---|
| Saudação | "Bom dia / Boa tarde / Boa noite, {primeiro nome}" + data por extenso | — |
| Resumo | contagem de tarefas de hoje, atrasadas e reuniões | RN-015 |
| Banner de pendências | só aparece se houver próximos passos não convertidos em reuniões criadas pelo usuário. Um banner por reunião, no máximo 3; se houver mais, "+ 2 reuniões com pendências" | RN-011 |
| Reuniões de hoje | horário, título, projeto, número de participantes e badge de status. O cartão "Em andamento" tem borda `primary`. Clique ou "Abrir" → T-15 | RN-009 |
| Minhas tarefas | grupos: **Atrasadas** (badge vermelho), **Vencem hoje**, **Próximos 7 dias** (recolhido). Cada linha: checkbox, título, chip de origem, projeto e prazo relativo | RN-013, RN-015, RN-025 |

## Ações
- **Checkbox da tarefa:** move a tarefa para *Feito* (RN-016), risca o texto, mostra um toast "Tarefa concluída · Desfazer" e tira a linha da lista depois de 2 s.
- **Clique no título:** abre o detalhe da tarefa (T-11) em painel lateral, sem sair de Meu dia.
- **Clique no chip de origem:** vai para a reunião, decisão ou documento de origem.
- **Criar todas** (banner): converte os próximos passos completos. Os incompletos abrem a revisão (T-16).

## Estados
- **Vazio total:** ilustração simples + "Nada para hoje. Que tal planejar a próxima reunião?" + [Nova reunião].
- **Sem reuniões:** "Nenhuma reunião hoje" (texto `text-subtle`, sem botão).
- **Sem tarefas:** "Nenhuma tarefa para hoje 🎉".
- **Carregando:** skeleton de 3 linhas em cada coluna.

## Critérios de aceite
- [ ] Só aparecem tarefas cujo responsável é o usuário logado.
- [ ] "Hoje" é calculado no fuso horário do workspace (detectado do navegador de quem criou o workspace e editável em T-22).
- [ ] A lista atualiza sem recarregar quando a tarefa muda em outra aba (Supabase Realtime).
- [ ] A tela carrega em menos de 1,5 s com 200 tarefas no workspace.
