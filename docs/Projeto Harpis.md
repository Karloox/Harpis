---
up: "[[Projeto Group_Horebe]]"
tipo: hub
status: em-andamento
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Projeto Harpis

> **Em uma frase:** o Harpis conecta reunião, decisão, tarefa, prazo e entrega, para que a equipe saiba de onde cada coisa veio e se foi entregue.

## Fase atual
**Validação (3 semanas):** conversar com equipes e testar um protótipo antes de programar o produto. Ver [[Harpis - Plano de Validação]].

## Documentos
| Documento | Para que serve |
|---|---|
| [[HARPIS]] | Proposta original: 5 pilares, páginas e fluxo do usuário |
| [[Harpis - Diagnóstico da Dor]] | O problema real, com o caso do Samaúma |
| [[Harpis - Mercado e Negócio]] | Concorrência, preço, receita e captação |
| [[Harpis - Escopo do MVP]] | O que entra na primeira versão e o que fica para depois |
| [[Harpis - Plano de Validação]] | Roteiro de entrevistas e critério para seguir ou parar |
| [[Harpis - Arquitetura Técnica]] | Stack, modelo de dados e fases (base herdada do Valem) |

## Especificação para desenvolvimento
Comece pelo [[Harpis - Guia de Início do Desenvolvimento]].

| Documento | Conteúdo |
|---|---|
| [[Harpis - Regras de Negócio]] | 26 regras (RN-001 a RN-026) |
| [[Harpis - Telas Principais]] | Mapa de navegação e inventário das 27 telas |
| [[Harpis - Design System]] | Cores, tipografia, layout e componentes |
| [[Harpis - Telas de Acesso e Onboarding]] | T-01 a T-05 |
| [[Harpis - Tela Meu Dia]] | T-06 |
| [[Harpis - Telas de Projeto e Kanban]] | T-07 a T-12 |
| [[Harpis - Telas de Reunião]] | T-13 a T-16 |
| [[Harpis - Telas de Documentos]] | T-17 a T-21 |
| [[Harpis - Telas de Configurações]] | T-22 a T-26 |
| [[Harpis - Banco de Dados]] | SQL do Supabase, testado |

## Decisões tomadas
- [x] Stack: Next.js + Supabase (Django foi considerado; o Supabase ganhou pelo tempo real e pela velocidade até o MVP).
- [x] O centro do produto é a **rastreabilidade** (reunião → decisão → tarefa → entrega), não "mais um workspace".
- [x] O primeiro grupo de teste é o time do [[Samaúma]].
- [x] Nenhuma ideia nova de produto até o fim da validação (anotar e deixar para depois).

## Decisões em aberto
- [ ] O Harpis **substitui** Trello e Notion ou **se conecta** a eles no início?
- [ ] O recorte do Kanban na entrega é **foto congelada**, **link vivo** ou os dois?
- [ ] Quem aprova uma entrega, e o cliente externo entra no sistema ou só recebe um link?

## Relação com o Valem
O [[Projeto Valem]] foi a versão anterior e pessoal da mesma ideia (notas + agenda + projetos) e foi **incorporado ao Harpis**. Vieram dele a stack, os lembretes nativos, a sincronização com o Google Agenda, o painel do dia e o módulo de IA, que no Harpis vira a ata automática. Ver [[Harpis - Arquitetura Técnica]].

## Notas ligadas a esta (automático)
```dataview
TABLE tipo, status
WHERE up = this.file.link
SORT tipo, file.name
```
