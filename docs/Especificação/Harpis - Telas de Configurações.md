---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Telas de configurações (T-22 a T-26)

**Layout comum:** menu secundário à esquerda (Workspace, Membros, Modelos, Meu perfil, Lixeira) e conteúdo à direita, com largura máxima de 720 px. Itens que só o Dono pode mudar aparecem para o Membro em modo somente leitura, com o aviso "Só o Dono do workspace pode alterar isto" (RN-024).

---

## T-22 — Workspace (`/configuracoes/workspace`)
**Seção "Identidade" (Dono, RN-024):**
- Nome da empresa.
- Logo: upload PNG ou SVG de até 1 MB, com prévia.
- Cor principal dos documentos: seletor com 8 opções prontas + campo hex. Se a cor escolhida tiver contraste baixo com o branco, aparece o aviso "Essa cor pode ficar difícil de ler nos títulos do PDF".
- **Prévia ao vivo** do cabeçalho de documento com o logo, o nome e a cor.

**Seção "Preferências":**
- Fuso horário (padrão: o detectado na criação), usado em RN-015 e RN-025.
- Formato de data (DD/MM/AAAA, fixo no MVP).

**Zona de perigo (Dono):** **Excluir workspace**, que pede para digitar o nome do workspace para confirmar.

---

## T-23 — Membros (`/configuracoes/membros`)
```
 Membros (4)                                         [+ Convidar pessoas]
 (C) Carlos Miguel   carlos@...   Dono      —
 (A) Ana             ana@...      Membro    [⋯]
 (J) João            joao@...     Membro    [⋯]
 CONVITES PENDENTES (1)
 isabela@...   enviado há 2 dias · expira em 5 dias   [Reenviar] [Cancelar]
```
**Convidar (modal):** campo de e-mails separados por vírgula + papel (Membro ou Dono) → **Enviar convites** (RN-003).
**Menu ⋯ (Dono):** Tornar Dono / Tornar Membro e Remover do workspace. Remover pede confirmação e avisa: "As tarefas de Ana ficarão sem responsável."
**Regra:** não é possível remover nem rebaixar o último Dono (RN-002).

---

## T-24 — Modelos (`/configuracoes/modelos`)
- Lista dos modelos do workspace, com nome, número de seções, quantos documentos usam e a data da última edição.
- **Editar** (Dono) abre o mesmo editor de T-19 com a faixa "Editando modelo". O cabeçalho automático aparece só como prévia.
- **+ Novo modelo** (Dono): começa em branco ou duplicando um existente.
- **Restaurar padrão:** volta um dos três modelos padrão à versão original do sistema (RN-023).
- Alterar um modelo **não** muda documentos já criados com ele.

---

## T-25 — Meu perfil (`/configuracoes/perfil`)
Foto, nome, e-mail (alterar pede confirmação por e-mail), trocar senha e **Sair de todos os dispositivos**.

---

## T-26 — Lixeira (`/configuracoes/lixeira`)
- Lista de itens excluídos (projetos, reuniões, tarefas e documentos) com tipo, quem excluiu, quando e "apagado de vez em X dias" (RN-026).
- Ações: **Restaurar** (qualquer membro restaura o que ele mesmo excluiu; o Dono restaura tudo) e **Apagar agora** (só o Dono).
- Restaurar uma tarefa cujo projeto está na lixeira restaura também o projeto, com o aviso "O projeto Samaúma também foi restaurado".
