---
up: "[[Projeto Harpis]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
Inventário das telas do MVP do Harpis, derivado de [[Harpis - Escopo do MVP]] e [[Harpis - Regras de Negócio]]. Cada tela cita as regras (RN) que a justificam. A aparência segue [[Harpis - Design System]].

---

## Mapa de navegação
```
/entrar ─┬─ /criar-conta ── /onboarding ──┐
         ├─ /recuperar-senha               │
         └─ /convite/[token] ──────────────┤
                                           ▼
                                   /inicio (Meu dia)
      ┌────────────────┬──────────────────┼──────────────────┐
      ▼                ▼                  ▼                  ▼
 /projetos        /reunioes         /documentos       /configuracoes
      │                │                  │           ├ /workspace
 /projetos/[id]   /reunioes/[id]   /documentos/[id]   ├ /membros
 ├ visão geral     (ata)            (editor)          ├ /modelos
 ├ /quadro ── painel da tarefa                        └ /perfil
 ├ /reunioes
 └ /documentos
```

## Inventário
| ID | Tela | Rota | Tipo | Regras | Especificação |
|---|---|---|---|---|---|
| T-01 | Entrar | `/entrar` | Página | RN-001 | [[Harpis - Telas de Acesso e Onboarding]] |
| T-02 | Criar conta | `/criar-conta` | Página | RN-001 | idem |
| T-03 | Recuperar e redefinir senha | `/recuperar-senha` | Página | — | idem |
| T-04 | Criar workspace (onboarding) | `/onboarding` | Página | RN-001, RN-023 | idem |
| T-05 | Aceitar convite | `/convite/[token]` | Página | RN-002, RN-003 | idem |
| T-06 | Meu dia | `/inicio` | Página | RN-011, RN-015, RN-025 | [[Harpis - Tela Meu Dia]] |
| T-07 | Lista de projetos | `/projetos` | Página | RN-006 | [[Harpis - Telas de Projeto e Kanban]] |
| T-08 | Novo projeto | modal | Modal | RN-005 | idem |
| T-09 | Projeto: visão geral | `/projetos/[id]` | Página | RN-006, RN-017 | idem |
| T-10 | Projeto: quadro (Kanban) | `/projetos/[id]/quadro` | Página | RN-005, RN-013, RN-015, RN-016 | idem |
| T-11 | Detalhe da tarefa | painel lateral | Painel | RN-013, RN-014, RN-017 | idem |
| T-12 | Nova tarefa rápida | modal | Modal | RN-013, RN-014 | idem |
| T-13 | Lista de reuniões | `/reunioes` | Página | RN-009 | [[Harpis - Telas de Reunião]] |
| T-14 | Nova reunião | modal | Modal | RN-007 | idem |
| T-15 | Reunião: ata | `/reunioes/[id]` | Página | RN-008 a RN-012 | idem |
| T-16 | Concluir reunião | modal | Modal | RN-009, RN-011 | idem |
| T-17 | Lista de documentos | `/documentos` | Página | RN-020 | [[Harpis - Telas de Documentos]] |
| T-18 | Escolher modelo | modal | Modal | RN-018, RN-023 | idem |
| T-19 | Editor de documento | `/documentos/[id]` | Página | RN-019, RN-020, RN-022 | idem |
| T-20 | Histórico de versões | painel lateral | Painel | RN-020 | idem |
| T-21 | Exportar PDF | modal | Modal | RN-021 | idem |
| T-22 | Configurações: workspace | `/configuracoes/workspace` | Página | RN-021, RN-024 | [[Harpis - Telas de Configurações]] |
| T-23 | Configurações: membros | `/configuracoes/membros` | Página | RN-002, RN-003 | idem |
| T-24 | Configurações: modelos | `/configuracoes/modelos` | Página | RN-023, RN-024 | idem |
| T-25 | Meu perfil | `/configuracoes/perfil` | Página | — | idem |
| T-26 | Lixeira | `/configuracoes/lixeira` | Página | RN-026 | idem |
| T-27 | Busca rápida | `Ctrl+K` | Modal | RN-004 | ver abaixo |

## Elementos comuns a todas as telas internas
- **Layout base** com barra lateral e topbar (ver [[Harpis - Design System]]).
- **Breadcrumb** na topbar: `Projetos / Samaúma / Quadro`.
- **Botão "+ Novo"** (atalho `N`): Tarefa, Reunião, Documento e Projeto.
- **Busca rápida (T-27):** `Ctrl+K` abre um modal que busca, por título, projetos, reuniões, tarefas e documentos do workspace. Resultados agrupados por tipo, navegáveis por setas e Enter. Até 5 por grupo.
- **Atalhos:** `N` novo, `Ctrl+K` busca, `Esc` fecha painel ou modal, `?` mostra os atalhos.
- **Estados de toda tela:** carregando (skeleton), vazio (ícone + frase + ação), erro ("Não foi possível carregar. Tentar de novo") e sem permissão ("Você não tem acesso a este item").

## Fora do MVP (telas futuras)
| Tela | Fase |
|---|---|
| Calendário do time | 3 |
| Central de notificações e preferências de lembrete | 3 |
| Ata automática (enviar áudio ou transcrição) | 4 |
| Publicação de entrega e aprovação do cliente | Depois da validação |
| Linha do tempo completa do projeto | Depois da validação |
| Visão executiva (dashboard) | Depois da validação |
