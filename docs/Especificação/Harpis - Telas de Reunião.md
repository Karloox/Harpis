---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Telas de reunião (T-13 a T-16)

> Estas são as telas mais importantes do MVP: aqui nasce a rastreabilidade. Se uma tela tiver que ficar perfeita, é a T-15.

---

## T-13 — Lista de reuniões (`/reunioes` e aba "Reuniões" do projeto)
```
 Reuniões                         [Projeto ▾] [Status ▾]   [+ Nova reunião]
 HOJE
 09:00  Daily Samaúma        Samaúma   (A)(J)(I)   ● Em andamento
 14:00  Revisão do pitch     LeDuc     (C)(A)      ○ Agendada
 ESTA SEMANA
 qui 10/12 10:00  Planejamento   Samaúma  (A)(C)   ○ Agendada
 ANTERIORES
 02/12  Sprint review        Samaúma   ✓ Concluída  ⚠ 2 pendências
```
**Agrupamento:** Hoje, Esta semana, Próximas e Anteriores (paginadas de 20 em 20).
**Linha:** data e hora, título, projeto, avatares, badge de status (RN-009) e, nas concluídas, alerta de próximos passos pendentes (RN-011).
**Na aba do projeto:** igual, sem a coluna Projeto.
**Estado vazio:** "Nenhuma reunião ainda. A primeira ata é onde o Harpis começa a fazer sentido." + [Nova reunião].

---

## T-14 — Nova reunião (modal médio)
**Campos:**
- Título (obrigatório).
- Projeto (obrigatório, RN-007; vem preenchido se aberto de dentro de um projeto).
- Data e hora de início (padrão: agora arredondado para os próximos 30 min) e duração (padrão: 30 min).
- Participantes: membros do workspace, com o criador já incluído.
- Pauta inicial (opcional): os tópicos podem ser digitados já aqui.

**Ações:**
- **Criar** → status *Agendada* e permanece na tela anterior.
- **Criar e abrir ata** → vai direto para T-15 com status *Em andamento* (o caso "já estamos na call").

---

## T-15 — Reunião: ata (`/reunioes/[id]`)
**Objetivo:** registrar a reunião enquanto ela acontece, sem atrapalhar a conversa, e sair dela com as tarefas criadas.
```
 Samaúma › Reuniões › Sprint review
 Sprint review                       ● Em andamento   [Concluir reunião]
 qua, 02/12 · 09:00–09:30 · (A)(J)(I)(C)  Autor: Carlos
 ─────────────────────────────────────────────────────────────────────
 1  PAUTA
    • Status da medição por estimativa
    • Contrato como entidade
    • [digite um tópico e Enter...]

 2  DECISÕES                                                    (2)
    ◆ A medição vai usar a média das últimas 3 pesagens      C · 09:12
    ◆ Contrato será obrigatório para gerar comprovante       A · 09:20
    [+ Registrar decisão]

 3  PRÓXIMOS PASSOS                                   [Criar todas (2)]
    ┌──────────────────────────────────────────────────────────────┐
    │ Implementar cálculo da média   (J) João  sex 05/12           │
    │ ◆ ligado à decisão 1                        [Criar tarefa →] │
    ├──────────────────────────────────────────────────────────────┤
    │ Revisar contrato da cooperativa (A) Ana  [prazo?]            │
    │                                              [Criar tarefa →]│
    ├──────────────────────────────────────────────────────────────┤
    │ ✓ Atualizar documentação   (C) Carlos  04/12                 │
    │   → Tarefa criada no quadro                    [Ver tarefa]  │
    └──────────────────────────────────────────────────────────────┘
    [+ Adicionar próximo passo]
 ─────────────────────────────────────────────────────────────────────
 [Exportar ata em PDF]                    Salvo automaticamente · 09:24
```

### Cabeçalho
- Título editável, badge de status, data, horário, participantes (editável) e autor.
- O botão principal muda conforme o status (RN-009): *Agendada* → **Iniciar reunião**; *Em andamento* → **Concluir reunião**; *Concluída* → **Reabrir** (só autor ou Dono).

### Bloco 1: Pauta (RN-008)
- Lista de tópicos. Enter cria o próximo, Backspace num tópico vazio apaga, Tab indenta um nível.
- Fica travada depois de concluída (RN-009).

### Bloco 2: Decisões (RN-008, RN-012)
- Cada decisão é uma linha com o ícone ◆, o texto e, à direita, as iniciais do autor e o horário (automáticos).
- "+ Registrar decisão" abre um campo inline; Enter salva.
- Passar o mouse mostra: **Criar próximo passo desta decisão** (o próximo passo fica "ligado à decisão"; ao virar tarefa, a origem é a decisão).

### Bloco 3: Próximos passos (RN-008, RN-010)
- Cada item tem três campos na mesma linha: **o quê** (texto), **quem** (seletor de pessoa com busca) e **até quando** (data com atalhos).
- Campo faltando aparece como um placeholder destacado em `warning` ("prazo?").
- **Criar tarefa →:** se o item está completo, cria na hora e o item vira ✓ "Tarefa criada no quadro" com [Ver tarefa]. Se falta algo, o foco vai para o campo vazio e aparece "Escolha um prazo para criar a tarefa".
- **Criar todas (n):** cria todas as completas; o número mostra quantas estão prontas.
- Depois de virar tarefa, o texto do próximo passo não pode mais ser editado aqui; a edição passa a ser feita na tarefa.

### Atalhos da ata
`Ctrl+1/2/3` pula para o bloco; `Ctrl+D` registra decisão; `Ctrl+Enter` cria tarefa do item com foco.

### Salvamento e colaboração
- Salvamento automático a cada alteração (debounce de 800 ms), com o indicador no rodapé.
- Várias pessoas podem editar ao mesmo tempo: cada item é um registro separado, e o Realtime atualiza para todos. No MVP não há edição simultânea no mesmo item; vale o último que salvar, e o item mostra quem está editando.

### Critérios de aceite
- [ ] Criar uma tarefa a partir de um próximo passo leva no máximo 1 clique quando o item está completo.
- [ ] A tarefa criada aparece na coluna *A fazer* do projeto com o chip "Reunião DD/MM · título".
- [ ] A tarefa vinda de um próximo passo ligado a uma decisão tem origem *decisão*.
- [ ] Recarregar a página no meio da reunião não perde nada.

---

## T-16 — Concluir reunião (modal pequeno)
**Caso 1, tudo convertido:** "Concluir a reunião? A pauta será travada." [Cancelar] [Concluir].
**Caso 2, há pendências (RN-011):**
```
 2 próximos passos ainda não viraram tarefa
 • Revisar contrato da cooperativa — falta prazo
 • Ligar para a prefeitura — falta responsável
 [Revisar]   [Concluir mesmo assim]   [Criar as completas e concluir]
```
- **Revisar:** fecha o modal e leva o foco ao primeiro item incompleto.
- **Concluir mesmo assim:** conclui, e as pendências aparecem em Meu dia do autor.
- **Criar as completas e concluir:** só aparece se houver itens completos.

**Depois de concluir:** toast "Reunião concluída · 3 tarefas criadas" + [Exportar ata em PDF].
