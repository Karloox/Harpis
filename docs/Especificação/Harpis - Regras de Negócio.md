---
up: "[[Projeto Harpis]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
Regras de negócio do Harpis para o MVP (fases 1 e 2 de [[Harpis - Arquitetura Técnica]]). As telas em [[Harpis - Telas Principais]] citam estas regras pelo código.

---

## Catálogo

| ID | Regra | Categoria | Status |
|---|---|---|---|
| RN-001 | Cadastro cria um workspace próprio | Estrutural | Proposta |
| RN-002 | Papéis do workspace: Dono e Membro | Autorização | Proposta |
| RN-003 | Convite expira em 7 dias e vale uma vez | Estado | Proposta |
| RN-004 | Dados isolados por workspace | Autorização / Integridade | Proposta |
| RN-005 | Colunas fixas do Kanban no MVP | Estrutural | Proposta |
| RN-006 | Projeto arquivado vira somente leitura | Estado | Proposta |
| RN-007 | Toda reunião pertence a um projeto | Estrutural | Proposta |
| RN-008 | Ata com três blocos fixos | Estrutural | Proposta |
| RN-009 | Ciclo de vida da reunião | Estado | Proposta |
| RN-010 | Próximo passo vira tarefa com um clique | Comportamental | Proposta |
| RN-011 | Alerta de próximos passos não convertidos | Comportamental | Proposta |
| RN-012 | Decisão registra autor e data | Integridade | Proposta |
| RN-013 | Toda tarefa tem origem, e a origem não muda | Integridade | Proposta |
| RN-014 | Campos obrigatórios da tarefa | Estrutural | Proposta |
| RN-015 | Cálculo de tarefa atrasada | Cálculo | Proposta |
| RN-016 | Data de conclusão automática | Estado | Proposta |
| RN-017 | Histórico de atividade da tarefa | Integridade | Proposta |
| RN-018 | Documento nasce de um modelo ou em branco | Estrutural | Proposta |
| RN-019 | Cabeçalho padrão preenchido automaticamente | Cálculo | Proposta |
| RN-020 | Rascunho, publicação e versão do documento | Estado | Proposta |
| RN-021 | PDF com a identidade do workspace | Comportamental | Proposta |
| RN-022 | Trecho de documento vira tarefa | Comportamental | Proposta |
| RN-023 | Modelos padrão do sistema | Estrutural | Proposta |
| RN-024 | Só o Dono altera identidade e modelos | Autorização | Proposta |
| RN-025 | Composição da tela Meu dia | Cálculo | Proposta |
| RN-026 | Exclusão lógica com lixeira de 30 dias | Integridade | Proposta |

---

## Acesso e workspace

### RN-001 — Cadastro cria um workspace próprio
**Descrição:** ao criar a conta, o usuário cria também um workspace (a "empresa" ou equipe) e vira o Dono dele. Quem entra por convite não cria workspace: entra direto no workspace que convidou.
**Tipo:** Estrutural.
**Aplica-se a:** todos.
**Status:** Proposta.

### RN-002 — Papéis do workspace
**Descrição:** no MVP existem dois papéis.
- **Dono:** tudo o que o Membro faz, mais convidar e remover pessoas, editar a identidade visual, editar modelos e arquivar ou excluir projetos.
- **Membro:** cria e edita projetos, reuniões, tarefas e documentos.

Um workspace sempre tem pelo menos um Dono. O papel "Convidado" (somente leitura, para cliente externo) fica para a fase de entregas.
**Tipo:** Autorização.
**Status:** Proposta.

### RN-003 — Convite expira em 7 dias e vale uma vez
**Descrição:** o convite é enviado por e-mail com um link. O link vale por 7 dias e só pode ser usado uma vez. O Dono pode reenviar (gera um link novo e invalida o anterior) ou cancelar.
**Tipo:** Estado.
**Status:** Proposta.

### RN-004 — Dados isolados por workspace
**Descrição:** nenhuma consulta retorna dados de um workspace do qual o usuário não é membro. A regra é garantida no banco (RLS do Supabase), não só na interface.
**Tipo:** Autorização / Integridade.
**Status:** Proposta.

---

## Projetos

### RN-005 — Colunas fixas do Kanban no MVP
**Descrição:** todo projeto tem três colunas fixas: **A fazer**, **Fazendo** e **Feito**. Colunas personalizadas ficam para depois.
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-006 — Projeto arquivado vira somente leitura
**Descrição:** o Dono pode arquivar um projeto. Arquivado, ele some da lista principal (aparece no filtro "Arquivados"), e nada dentro dele pode ser criado ou editado. Pode ser reativado a qualquer momento.
**Tipo:** Estado.
**Status:** Proposta.

---

## Reuniões

### RN-007 — Toda reunião pertence a um projeto
**Descrição:** não existe reunião solta. Ao criar, o usuário escolhe o projeto. Isso garante que as tarefas geradas caiam no Kanban certo.
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-008 — Ata com três blocos fixos
**Descrição:** toda ata tem, nesta ordem:
1. **Pauta:** texto livre, com lista de tópicos.
2. **Decisões:** itens curtos, um por decisão.
3. **Próximos passos:** itens com *o quê*, *quem* e *até quando*.

Os blocos não podem ser removidos. Um bloco vazio aparece com um texto de ajuda.
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-009 — Ciclo de vida da reunião
**Descrição:** `Agendada` → `Em andamento` → `Concluída`.
- Abrir a ata de uma reunião agendada no dia dela pergunta se deve iniciá-la.
- "Concluir reunião" trava a pauta, mas decisões e próximos passos ainda podem ser corrigidos, e cada correção fica no histórico.
- Uma reunião concluída pode ser reaberta pelo autor ou pelo Dono.
**Tipo:** Estado.
**Status:** Proposta.

### RN-010 — Próximo passo vira tarefa com um clique
**Descrição:** cada próximo passo tem o botão **Criar tarefa**. A tarefa nasce na coluna *A fazer* do projeto da reunião, com origem igual à reunião (RN-013). Para converter, o próximo passo precisa ter responsável e prazo. Se faltar algum, o botão abre um mini formulário pedindo o que falta. Também existe **Criar todas**, que converte de uma vez os itens completos.
**Tipo:** Comportamental.
**Status:** Proposta.

### RN-011 — Alerta de próximos passos não convertidos
**Descrição:** ao concluir uma reunião com próximos passos ainda não convertidos, o sistema mostra: "X próximos passos ainda não viraram tarefa", com as opções *Criar todas*, *Revisar* e *Concluir mesmo assim*. Esses itens também aparecem em Meu dia (RN-025) para o autor da reunião.
**Tipo:** Comportamental.
**Status:** Proposta.

### RN-012 — Decisão registra autor e data
**Descrição:** cada decisão guarda automaticamente quem a registrou e quando. Editar uma decisão depois que a reunião foi concluída grava a versão anterior no histórico.
**Tipo:** Integridade.
**Status:** Proposta.

---

## Tarefas

### RN-013 — Toda tarefa tem origem, e a origem não muda
**Descrição:** toda tarefa guarda o tipo de origem (`reuniao`, `decisao`, `documento` ou `manual`) e o identificador dela. A origem é definida na criação e nunca é alterada. A interface sempre mostra a origem com um chip clicável (ex.: "Reunião de 07/12 · Sprint review").
**Tipo:** Integridade.
**Status:** Proposta.

### RN-014 — Campos obrigatórios da tarefa
**Descrição:** o título (3 a 140 caracteres) é sempre obrigatório. Responsável e prazo são opcionais na criação manual e obrigatórios quando a tarefa vem de uma reunião (RN-010).
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-015 — Cálculo de tarefa atrasada
**Descrição:** uma tarefa está **atrasada** quando tem prazo, o prazo é anterior a hoje (no fuso do workspace) e ela não está em *Feito*. Ela **vence hoje** quando o prazo é igual a hoje e não está em *Feito*.
**Tipo:** Cálculo.
**Status:** Proposta.

### RN-016 — Data de conclusão automática
**Descrição:** mover uma tarefa para *Feito* grava a data e a hora de conclusão. Tirar de *Feito* apaga essa data.
**Tipo:** Estado.
**Status:** Proposta.

### RN-017 — Histórico de atividade da tarefa
**Descrição:** o sistema registra quem fez e quando: criação, mudança de coluna, de responsável, de prazo e de título, além de comentários. O histórico não pode ser editado nem apagado.
**Tipo:** Integridade.
**Status:** Proposta.

---

## Documentos e modelos

### RN-018 — Documento nasce de um modelo ou em branco
**Descrição:** ao criar um documento, o usuário escolhe um modelo (RN-023) ou "Em branco". O documento pertence a um projeto.
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-019 — Cabeçalho padrão preenchido automaticamente
**Descrição:** todo documento criado a partir de um modelo tem um cabeçalho com nome da empresa, logo, projeto, título, autor, data da última atualização e versão. Esses campos são preenchidos pelo sistema e não são editados à mão.
**Tipo:** Cálculo.
**Status:** Proposta.

### RN-020 — Rascunho, publicação e versão do documento
**Descrição:** o documento começa como **Rascunho** (versão 0.x). **Publicar versão** gera a versão 1.0, depois 2.0 e assim por diante, e guarda uma cópia daquela versão. Editar um documento publicado o volta para *Rascunho* (ex.: 1.1) até a próxima publicação. Versões publicadas podem ser consultadas e exportadas.
**Tipo:** Estado.
**Status:** Proposta.

### RN-021 — PDF com a identidade do workspace
**Descrição:** exportar em PDF usa o logo, a cor principal e o nome da empresa configurados em Configurações. O rodapé mostra o número da página e "Gerado pelo Harpis em DD/MM/AAAA".
**Tipo:** Comportamental.
**Status:** Proposta.

### RN-022 — Trecho de documento vira tarefa
**Descrição:** ao selecionar um trecho no editor, aparece a opção **Criar tarefa**. A tarefa nasce com o trecho como título (cortado em 140 caracteres) e a origem igual ao documento (RN-013).
**Tipo:** Comportamental.
**Status:** Proposta.

### RN-023 — Modelos padrão do sistema
**Descrição:** todo workspace começa com três modelos: **Ata de reunião**, **Especificação de funcionalidade** e **Relatório de entrega**. O Dono pode editar a cópia do workspace e criar modelos novos. Os modelos originais do sistema nunca são alterados.
**Tipo:** Estrutural.
**Status:** Proposta.

### RN-024 — Só o Dono altera identidade e modelos
**Descrição:** logo, cor principal, nome da empresa e modelos só são editados pelo Dono. Membros usam os modelos, mas não os alteram.
**Tipo:** Autorização.
**Status:** Proposta.

---

## Meu dia e exclusão

### RN-025 — Composição da tela Meu dia
**Descrição:** Meu dia mostra, para o usuário logado e só para ele:
1. Reuniões de hoje em que ele participa, por horário.
2. Tarefas atrasadas atribuídas a ele (RN-015).
3. Tarefas que vencem hoje atribuídas a ele.
4. Próximos passos não convertidos de reuniões que ele criou (RN-011).
5. Tarefas que vencem nos próximos 7 dias (recolhido por padrão).
**Tipo:** Cálculo.
**Status:** Proposta.

### RN-026 — Exclusão lógica com lixeira de 30 dias
**Descrição:** projetos, reuniões, tarefas e documentos excluídos vão para a lixeira e podem ser restaurados por 30 dias. Depois disso são apagados de vez. Excluir uma reunião **não** exclui as tarefas que ela gerou; a origem delas passa a mostrar "Reunião excluída".
**Tipo:** Integridade.
**Status:** Proposta.
