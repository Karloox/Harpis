---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Telas de documentos (T-17 a T-21)

> Objetivo do módulo: todo documento da empresa sai com a mesma cara, e todo trecho importante pode virar tarefa.

---

## T-17 — Lista de documentos (`/documentos` e aba do projeto)
```
 Documentos                 [Projeto ▾] [Modelo ▾] [Status ▾]  [+ Novo documento]
 Título                           Projeto   Modelo          Versão  Atualizado
 Especificação de medição         Samaúma   Especificação   v2.0 ●  ontem · João
 Ata – Sprint review 02/12        Samaúma   Ata             v1.0 ●  02/12 · Carlos
 Rascunho do pitch                LeDuc     Em branco       0.3 ○   há 2h · Ana
```
**Colunas:** título, projeto, modelo, versão com badge (● Publicado em `success`, ○ Rascunho em `warning`, RN-020) e última atualização com autor.
**Ordenação:** última atualização (padrão) ou título. **Busca** por título.
**Estado vazio:** "Nenhum documento ainda. Comece por um modelo para manter o padrão da empresa." + [Novo documento].

---

## T-18 — Escolher modelo (modal médio)
```
 Novo documento                         Projeto: [Samaúma ▾]
 ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
 │ ▤ Ata de     │ │ ▤ Especifi-  │ │ ▤ Relatório  │ │ ＋ Em branco  │
 │   reunião    │ │   cação      │ │   de entrega │ │              │
 │ prévia...    │ │ prévia...    │ │ prévia...    │ │              │
 └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
 Título [                                  ]              [Criar]
```
**Regras:** RN-018 e RN-023. Mostra os modelos do workspace (os três padrão + os criados pelo Dono), cada um com uma miniatura da estrutura.
**Ação:** **Criar** → abre T-19 com o conteúdo do modelo e o cabeçalho preenchido (RN-019).

### Estrutura dos modelos padrão
| Modelo | Seções |
|---|---|
| **Ata de reunião** | Participantes · Pauta · Decisões · Próximos passos (quem, o quê, prazo) · Observações |
| **Especificação de funcionalidade** | Contexto e problema · Objetivo · Requisitos funcionais (RF-xx) · Regras de negócio (RN-xx) · Critérios de aceite · Fora do escopo · Pontos em aberto |
| **Relatório de entrega** | Resumo do que foi entregue · Tarefas concluídas · Evidências e anexos · Pendências · Próximos passos |

Obs.: a reunião (T-15) já é uma ata estruturada. O modelo "Ata de reunião" serve para atas feitas fora do fluxo de reuniões, como as importadas de outra ferramenta.

---

## T-19 — Editor de documento (`/documentos/[id]`)
```
 Samaúma › Documentos › Especificação de medição
 ○ Rascunho 1.1     [Histórico]  [Exportar PDF]  [Publicar versão]   [⋯]
 ┌─────────────────────────────────────────────────────────────────┐
 │ [LOGO] LUMMENUS                                                 │ ← cabeçalho
 │ Especificação de medição por estimativa                         │   automático
 │ Projeto: Samaúma · Autor: Carlos · Atualizado: 07/12/2026 · 1.1 │   (RN-019)
 ├─────────────────────────────────────────────────────────────────┤
 │ ## Contexto e problema                                          │
 │ As cooperativas não têm balança em todos os pontos...           │
 │                                                                 │
 │ ## Requisitos funcionais                                        │
 │ RF-N01 O sistema deve estimar o peso a partir de...             │
 │        └─ [selecionado] ┌──────────────────┐                    │
 │                         │ ✓ Criar tarefa   │ (RN-022)           │
 │                         │ B  I  🔗  •      │                    │
 │                         └──────────────────┘                    │
 └─────────────────────────────────────────────────────────────────┘
```
### Editor
- **Biblioteca sugerida:** Tiptap (editor em blocos), decisão em aberto em [[Harpis - Arquitetura Técnica]].
- **Blocos no MVP:** títulos H1 a H3, parágrafo, lista com marcadores, lista numerada, checklist, citação, tabela simples, divisor, imagem (upload) e link.
- **Comando "/"** abre o menu de blocos.
- **Área de leitura:** largura máxima de 760 px, centralizada, texto 16/26.

### Barra superior
- Badge de status e versão (RN-020).
- **Histórico** → T-20.
- **Exportar PDF** → T-21.
- **Publicar versão** (botão principal): abre um campo opcional "O que mudou nesta versão?" e confirma. Depois, o badge vira ● Publicado 2.0.
- **Menu ⋯:** Duplicar, Mover para outro projeto e Excluir (RN-026).

### Menu de seleção
Ao selecionar texto, aparecem as opções de formatação e **Criar tarefa** (RN-022). A tarefa criada deixa um marcador discreto ao lado do parágrafo (ícone ✓ em `primary`); passar o mouse mostra "Tarefa: título · status".

### Critérios de aceite
- [ ] O cabeçalho não é editável no corpo do texto, só pelos campos do documento (título) e pelas Configurações (logo e empresa).
- [ ] Salvamento automático com o indicador "Salvo"; nada se perde ao fechar a aba.
- [ ] Editar um documento publicado muda o status para Rascunho e incrementa a versão menor (2.0 → 2.1).

---

## T-20 — Histórico de versões (painel lateral)
Lista das versões publicadas: número, data, autor e nota "o que mudou". Clique → visualização somente leitura daquela versão, com os botões **Exportar esta versão em PDF** e **Voltar para a atual**. No MVP não existe "restaurar versão" (fica para depois).

---

## T-21 — Exportar PDF (modal pequeno)
**Opções:** versão (atual ou uma publicada), incluir sumário (sim/não) e tamanho do papel (A4).
**Resultado:** PDF com a identidade do workspace (RN-021): logo e nome no cabeçalho, cor principal nos títulos e rodapé "Página X de Y · Gerado pelo Harpis em DD/MM/AAAA".
**Nome do arquivo:** `Projeto - Título - vX.Y.pdf`.
