---
up: "[[Projeto Harpis]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Harpis: arquitetura técnica

> Base herdada do [[Projeto Valem]], que nasceu da mesma ideia. O que mudou foi o foco: do uso pessoal para a equipe, com rastreabilidade no centro.

## Stack (herdada do Valem)
| Camada | Tecnologia | Por quê |
|---|---|---|
| Frontend e rotas | Next.js (App Router) + React + TypeScript | Um projeto só para site e app |
| Interface | Tailwind CSS + Lucide React | Rápido de montar e de padronizar |
| Banco de dados | Supabase (PostgreSQL) com RLS | Cada equipe só enxerga os próprios dados |
| Login | Supabase Auth (e-mail/senha e Google) | Entrada sem atrito |
| Hospedagem | Vercel (plano gratuito no início) | Custo zero enquanto valida |
| Lembretes | Web Notifications + Service Worker + áudio | Notificação nativa sem app de loja |
| Agenda | Google Calendar API (OAuth 2.0) | O time continua usando a agenda que já tem |
| App instalável | PWA (`manifest.json`) | Instala no celular e no computador |

## Modelo de dados (rascunho)
A regra central: **toda tarefa sabe de onde veio.**

| Entidade | Campos principais | Ligações |
|---|---|---|
| Workspace | nome, plano | tem membros e projetos |
| Membro | nome, e-mail, papel | pertence a um workspace |
| Projeto | nome, status | tem reuniões, tarefas, documentos e entregas |
| Reunião | data, participantes, pauta | gera decisões e tarefas |
| Decisão | texto, quem decidiu, data | nasce de uma reunião |
| Tarefa | título, responsável, prazo, coluna | **origem**: reunião, decisão ou documento |
| Documento | título, modelo, conteúdo, versão | usa um modelo; pode gerar tarefas |
| Modelo | tipo (ata, especificação, relatório), cabeçalho | define o padrão da empresa |
| Entrega | resumo, arquivos, status | agrupa tarefas concluídas |
| Evento | data e hora, vínculo | espelha reuniões e prazos na agenda |

A **linha do tempo do projeto** é só a leitura dessas ligações em ordem de data: reunião → decisão → tarefa → entrega.

## Peças do Valem reaproveitadas
| Do Valem | Vira no Harpis |
|---|---|
| Árvore de páginas e editor em blocos | Documentos e notas do projeto, agora com modelos padrão |
| Painel do dia (timeline) | Visão "meu dia": reuniões e tarefas que vencem hoje |
| Vínculo nota → compromisso | Vínculo reunião → tarefa (a origem de cada card) |
| Status de execução e progresso diário | Colunas do Kanban e progresso do projeto |
| Notificações nativas e alerta sonoro | Lembrete de prazo e de reunião |
| Sincronização com Google Agenda | Calendário do time |
| Módulo de IA "Brain Dump" (BYOK) | **Ata automática:** áudio ou transcrição da chamada vira pauta, decisões e tarefas |

O último item ataca direto a dor das chamadas de WhatsApp sem anotação (ver [[Harpis - Diagnóstico da Dor]]).

## Fases de desenvolvimento
| Fase | Etapa | Entregas |
|---|---|---|
| 1 | Setup e infraestrutura | Projeto Next.js + Tailwind; tabelas e RLS no Supabase; login; variáveis de ambiente |
| 2 | Núcleo do MVP | Reunião com ata padrão → tarefas; Kanban com origem; modelos de documento e PDF |
| 3 | Lembretes e agenda | PWA instalável; notificações; resumo diário por e-mail; sincronização com Google Agenda |
| 4 | IA | Ata automática a partir de áudio ou texto (chave do usuário, como no Valem, ou API própria) |

As fases 1 e 2 formam o [[Harpis - Escopo do MVP]].

## Decisões técnicas em aberto
- [ ] Editor de documentos: construir um editor em blocos próprio ou usar uma biblioteca pronta (como Tiptap)?
- [ ] Geração de PDF: no navegador ou no servidor?
- [ ] IA: chave do próprio usuário (BYOK) ou custo embutido no plano?
