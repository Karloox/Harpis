---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Telas de projeto e Kanban (T-07 a T-12)

---

## T-07 — Lista de projetos (`/projetos`)
**Objetivo:** ver todos os projetos e a saúde de cada um.
```
 Projetos                                    [Ativos ▾]  [+ Novo projeto]
 ┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
 │ Samaúma              │ │ LeDuc                │ │ Site Lummenus        │
 │ Sistema para coop.   │ │ Plataforma EJA       │ │                      │
 │ ▓▓▓▓▓▓░░░░ 12/20     │ │ ▓▓░░░░░░░░ 4/18      │ │ ░░░░░░░░░░ 0/3       │
 │ ⚠ 2 atrasadas        │ │ Próx. reunião: amanhã│ │ Sem reuniões         │
 │ (A)(J)(I) +1         │ │ (A)(C)               │ │ (C)                  │
 └──────────────────────┘ └──────────────────────┘ └──────────────────────┘
```
**Card do projeto:** nome, descrição (1 linha), barra de progresso (tarefas em *Feito* / total), alerta de atrasadas (se houver), próxima reunião e avatares dos membros com tarefas no projeto.
**Filtro:** Ativos (padrão), Arquivados (RN-006) e Todos. Ordenação: atividade mais recente.
**Ações:** clique no card → T-09. Menu "⋯" do card: Editar, Arquivar (Dono) e Excluir (Dono, RN-026).
**Estado vazio:** "Crie seu primeiro projeto para começar" + [Novo projeto].

---

## T-08 — Novo projeto (modal pequeno)
**Campos:** nome (obrigatório, 2 a 60 caracteres, único no workspace) e descrição (opcional, até 200).
**Ação:** **Criar projeto** → vai para T-10 (quadro vazio, com as três colunas da RN-005).
**Erro:** nome repetido → "Já existe um projeto com esse nome."

---

## T-09 — Projeto: visão geral (`/projetos/[id]`)
**Abas no topo da página:** **Visão geral** · Quadro · Reuniões · Documentos.
```
 Samaúma                                          [⋯] [+ Nova reunião]
 Visão geral | Quadro | Reuniões | Documentos
 ────────────────────────────────────────────────────────────────────
 ┌ A fazer 6 ┐ ┌ Fazendo 3 ┐ ┌ Feito 12 ┐ ┌ Atrasadas 2 ┐
 PRÓXIMAS REUNIÕES                 │ ATIVIDADE RECENTE
 • amanhã 09:00 Daily              │ Ana moveu "Tela de login" para Feito · 2h
 • sex 14:00 Revisão com cliente   │ Carlos criou 3 tarefas na reunião "Sprint" · 5h
 DOCUMENTOS RECENTES               │ João publicou "Especificação v2.0" · ontem
 • Especificação de medição v2.0   │ ...
                                   │ [Ver mais]
```
**Elementos:** 4 contadores clicáveis (abrem o quadro com filtro), próximas reuniões (até 3), documentos recentes (até 3) e feed de atividade (RN-017, 20 itens, com "Ver mais").
**Projeto arquivado:** faixa cinza no topo, "Projeto arquivado · somente leitura" + [Reativar] (Dono). Todos os botões de criar e editar ficam ocultos (RN-006).

---

## T-10 — Projeto: quadro Kanban (`/projetos/[id]/quadro`)
**Objetivo:** ver e mover o trabalho, sempre sabendo de onde cada tarefa veio.
```
 Samaúma › Quadro         [🔍 Filtrar] [Responsável ▾] [Origem ▾] [Prazo ▾]
 ┌ A fazer (6) ───────┐ ┌ Fazendo (3) ───────┐ ┌ Feito (12) ────────┐
 │ ┌────────────────┐ │ │ ┌────────────────┐ │ │ ┌────────────────┐ │
 │ │Revisar contrato│ │ │ │Tela de medição │ │ │ │~~Login~~       │ │
 │ │◷ Reunião 02/12 │ │ │ │▤ Especificação │ │ │ │✎ Manual        │ │
 │ │⚠ ontem     (A) │ │ │ │sex 12/12   (J) │ │ │ │✓ 05/12     (A) │ │
 │ └────────────────┘ │ │ └────────────────┘ │ │ └────────────────┘ │
 │ + Adicionar tarefa │ │ + Adicionar tarefa │ │  Mostrar mais (9)  │
 └────────────────────┘ └────────────────────┘ └────────────────────┘
```
### Card de tarefa
| Parte | Conteúdo |
|---|---|
| Linha 1 | Título (até 2 linhas, depois "…") |
| Linha 2 | Chip de origem (RN-013) |
| Linha 3 | Prazo relativo à esquerda, avatar do responsável à direita |
| Indicadores | Atrasada: ícone ⚠ e prazo em `danger`. Vence hoje: prazo em `warning`. Feito: título riscado e data de conclusão em `success` |

Card: fundo `surface`, borda `border`, raio 8 px, padding 12 px, largura da coluna de 280 a 320 px.

### Interações
- **Arrastar e soltar** entre colunas e para reordenar dentro da coluna. Ao arrastar: sombra, leve inclinação de 2° e espaço reservado tracejado no destino.
- **Teclado:** Tab até o card, Espaço para pegar, setas para mover, Espaço para soltar.
- Soltar em *Feito* grava a data de conclusão (RN-016).
- **+ Adicionar tarefa** no pé da coluna: campo de título inline; Enter cria (origem *manual*) e mantém o campo aberto para a próxima; Esc fecha.
- **Clique no card** → abre T-11 em painel lateral; a URL ganha `?tarefa=[id]` para ser compartilhável.
- A coluna *Feito* mostra as 10 mais recentes + "Mostrar mais".

### Filtros
Busca por título; Responsável (pessoas, "Sem responsável"); Origem (Reunião, Decisão, Documento, Manual); Prazo (Atrasadas, Hoje, Esta semana, Sem prazo). Os filtros ficam na URL e mostram um chip "3 filtros · Limpar".

### Critérios de aceite
- [ ] Mover um card atualiza na hora para quem está com o quadro aberto (Realtime).
- [ ] Se a gravação falhar, o card volta para o lugar original com o toast "Não foi possível mover. Tente de novo."
- [ ] Funciona com 300 tarefas no projeto sem travar a rolagem.

---

## T-11 — Detalhe da tarefa (painel lateral de 480 px)
```
 ┌──────────────────────────────────────────────┐
 │ [✓ Marcar como feita]           [⋯]  [✕]    │
 │ Revisar contrato da cooperativa              │ ← título editável
 │ ◷ Criada na reunião "Sprint review" · 02/12 │ ← origem (fixa)
 │ ─────────────────────────────────────────── │
 │ Coluna       [A fazer ▾]                     │
 │ Responsável  [(A) Ana ▾]                     │
 │ Prazo        [05/12 ⚠ atrasada]              │
 │ Projeto      Samaúma                         │
 │ ─────────────────────────────────────────── │
 │ Descrição                                    │
 │ [texto livre, markdown simples]              │
 │ Checklist  2/3                               │
 │ ☑ Ler cláusulas  ☑ Comparar  ☐ Enviar        │
 │ ─────────────────────────────────────────── │
 │ Atividade                                    │
 │ (C) Carlos criou a partir da reunião · 02/12 │
 │ (A) Ana mudou o prazo de 03/12 para 05/12   │
 │ [Escreva um comentário...        ] [Enviar] │
 └──────────────────────────────────────────────┘
```
**Campos editáveis:** título (RN-014), coluna, responsável, prazo, descrição e checklist (itens simples, sem prazo próprio).
**Origem:** somente leitura e clicável (RN-013). Se a origem for uma decisão, mostra também o texto da decisão entre aspas.
**Atividade:** histórico (RN-017) e comentários em ordem cronológica. Comentários aceitam @menção, que no MVP só destaca o nome; a notificação fica para a fase 3.
**Salvamento:** automático ao sair do campo, com o indicador "Salvo" discreto no topo.
**Menu ⋯:** Copiar link, Duplicar (a cópia tem origem *manual*) e Excluir (RN-026).

---

## T-12 — Nova tarefa rápida (modal pequeno, atalho `N` → Tarefa)
**Campos:** título (obrigatório), projeto (padrão: o projeto aberto ou o último usado), responsável, prazo e coluna (padrão: A fazer).
**Origem:** sempre *manual*.
**Ações:** **Criar** fecha o modal; **Criar e adicionar outra** mantém aberto, limpando só o título.
