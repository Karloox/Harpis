---
up: "[[Projeto Harpis]]"
tipo: feature
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Harpis: escopo do MVP

> Rascunho. Só vira escopo fechado depois do [[Harpis - Plano de Validação]].

## Princípio
Construir só o que resolve a dor que aparece **toda semana** no time do [[Samaúma]]: reunião que não vira tarefa e documento sem padrão. Ver [[Harpis - Diagnóstico da Dor]].

## Entra no MVP

### 1. Reunião com ata padrão
- Criar reunião com data, participantes e projeto.
- Ata com três blocos fixos: **pauta**, **decisões**, **próximos passos** (quem, o quê, até quando).
- Cada próximo passo vira tarefa com um clique, mantendo o link para a reunião de origem.

### 2. Tarefas ligadas à origem
- Kanban simples: A fazer, Fazendo, Feito.
- Card com responsável, prazo e o link para a reunião ou nota que o gerou.
- Na tela do card, aparece a origem: "Criado na reunião de 07/12".

### 3. Modelos de documento
- Modelos fixos: ata, especificação de funcionalidade e relatório de entrega.
- Cabeçalho padrão da empresa (nome, projeto, autor, data, versão).
- Exportar em PDF com a mesma identidade visual.

## Fica para depois (em ordem)
1. Calendário do time, com sincronização com o Google Agenda (vem do Valem).
2. Lembretes: notificação nativa do PWA, resumo diário por e-mail e, depois, WhatsApp (vem do Valem).
3. Visão "meu dia": reuniões e tarefas que vencem hoje (vem do painel do dia do Valem).
4. **Ata automática com IA:** o áudio ou a transcrição da chamada vira pauta, decisões e tarefas (vem do Brain Dump do Valem).
5. Linha do tempo completa do projeto.
6. Publicação de entrega com aprovação do cliente (ver [[HARPIS]]).
7. Visão executiva (dashboard).
8. Integração com o Trello.

## Decisões em aberto
- [ ] Substituir Trello e Notion ou se conectar a eles no início?
- [ ] Recorte do Kanban na entrega: foto congelada, link vivo ou os dois?
- [ ] Papéis: quem cria, quem edita, quem aprova?

## Stack e fases
Herdadas do [[Projeto Valem]]. Detalhes, modelo de dados e fases em [[Harpis - Arquitetura Técnica]]. O MVP corresponde às fases 1 e 2.

## Critério de pronto do MVP
O time do Samaúma usa o Harpis em **todas as reuniões por 2 semanas seguidas** sem voltar para o WhatsApp para registrar decisões.
