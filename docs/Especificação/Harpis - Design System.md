---
up: "[[Projeto Harpis]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Harpis: design system

> Proposta inicial. As cores foram conferidas para contraste mínimo AA (4,5:1 em texto). Trocar a marca depois é só mudar os tokens.

## Personalidade
- **Sério e calmo:** é uma ferramenta de trabalho, não um app de lazer. Pouca cor, muito espaço em branco.
- **Claro antes de bonito:** cada tela responde "o que eu preciso fazer agora?" em 3 segundos.
- **A origem sempre visível:** o chip de origem (ver Componentes) é a "assinatura" visual do produto.
- **Inspiração na harpia:** azul profundo (o céu, a visão do alto) e âmbar (o olho atento), usado só em detalhes.

## Cores (tokens)
### Marca
| Token | Hex | Uso |
|---|---|---|
| `primary` | #1F4E79 | Botão principal, links, item ativo da barra lateral |
| `primary-hover` | #173B5C | Hover e pressionado do botão principal |
| `primary-soft` | #E8F0F8 | Fundo de item selecionado, chip de origem (texto em `primary`) |
| `accent` | #D9922E | **Só decorativo:** ícone do logo, indicador de "hoje", foco de onboarding. Nunca como cor de texto |

### Neutros
| Token | Hex | Uso |
|---|---|---|
| `text` | #0F172A | Texto principal |
| `text-muted` | #475569 | Texto secundário, rótulos |
| `text-subtle` | #64748B | Placeholder, metadados, datas |
| `border` | #E2E8F0 | Bordas de cards, inputs e divisórias |
| `surface` | #FFFFFF | Cards, modais, painéis |
| `surface-alt` | #F1F5F9 | Colunas do Kanban, hover de linhas |
| `background` | #F8FAFC | Fundo do app |

### Status
| Token | Texto | Fundo suave | Uso |
|---|---|---|---|
| `success` | #15803D | #DCFCE7 (texto #14532D) | Feito, concluída, publicado |
| `warning` | #B45309 | #FEF3C7 (texto #78350F) | Vence hoje, rascunho |
| `danger` | #B91C1C | #FEE2E2 (texto #7F1D1D) | Atrasada, excluir, erro |
| `info` | #1D4ED8 | #DBEAFE | Em andamento, dicas |

## Tipografia
- **Fonte:** Inter (Google Fonts), com fallback `system-ui, sans-serif`.
- **Títulos e logotipo:** Geom (Google Fonts); o restante fica em Inter.
- **Pesos:** 400 (texto) e 600 (títulos e botões). Nada acima de 600.

| Token | Tamanho / altura de linha | Uso |
|---|---|---|
| `display` | 28 / 36 | Título da página |
| `h2` | 20 / 28 | Título de seção |
| `h3` | 16 / 24, peso 600 | Título de card e de bloco da ata |
| `body` | 14 / 22 | Texto geral |
| `small` | 12 / 16 | Metadados, chips, datas |

O editor de documentos usa `body` em 16/26 para leitura confortável.

## Espaçamento, bordas e sombras
- **Base de 4 px:** usar 4, 8, 12, 16, 24, 32 e 48.
- **Raio:** 6 px (inputs, chips), 8 px (botões, cards), 12 px (modais).
- **Sombra:** só em elementos que flutuam (modal, menu, card sendo arrastado): `0 4px 16px rgba(15,23,42,.12)`. Cards parados usam borda, não sombra.

## Layout base
```
┌────────────┬───────────────────────────────────────────────┐
│  LOGO      │  Breadcrumb               [Busca] [+ Novo] (A)│ ← topbar 56px
│            ├───────────────────────────────────────────────┤
│ ☀ Meu dia  │                                               │
│ ▦ Projetos │                                               │
│ ◷ Reuniões │            conteúdo (máx. 1200px,             │
│ ▤ Documen. │             padding 32px)                     │
│            │                                               │
│ PROJETOS   │                                               │
│ • Samaúma  │                                               │
│ • LeDuc    │                                               │
│            │                                               │
│ ⚙ Config.  │                                               │
│ (A) Carlos │                                               │
└────────────┴───────────────────────────────────────────────┘
  240px
```
- **Barra lateral:** 240 px, recolhível para 64 px (só ícones). Lista até 8 projetos recentes.
- **Botão "+ Novo":** abre um menu com Tarefa, Reunião, Documento e Projeto.
- **Painel lateral de detalhe:** 480 px, desliza da direita (usado no detalhe da tarefa).

## Responsivo
| Faixa | Comportamento |
|---|---|
| ≥ 1024 px | Layout completo |
| 768–1023 px | Barra lateral recolhida (64 px) |
| < 768 px | Barra lateral vira menu com botão ☰; Kanban com rolagem horizontal, uma coluna por tela; painéis laterais ocupam a tela inteira |

O MVP é pensado para desktop primeiro, mas toda tela precisa funcionar no celular a partir de 360 px.

## Componentes
| Componente | Variações | Regras |
|---|---|---|
| **Botão** | primário, secundário (borda), fantasma, perigo | Altura 36 px (32 no compacto). Estados: normal, hover, foco, pressionado, desabilitado, carregando (spinner no lugar do texto, largura fixa). Um único botão primário por área |
| **Input / Textarea** | normal, erro, desabilitado | Rótulo sempre visível acima. Erro em `danger` abaixo do campo, com ícone |
| **Select / Combobox** | simples, com busca, com avatar (pessoas) | A partir de 7 opções, ter busca |
| **Seletor de data** | data, data e hora | Atalhos: Hoje, Amanhã, Próxima segunda |
| **Avatar** | 24, 32 e 40 px | Foto ou iniciais sobre cor gerada a partir do nome |
| **Badge de status** | Rascunho, Publicado, Agendada, Em andamento, Concluída, Atrasada, Vence hoje | Fundo suave + texto escuro da mesma cor |
| **Chip de origem** | reunião ◷, decisão ◆, documento ▤, manual ✎ | Fundo `primary-soft`, texto `primary`, ícone + texto curto. Clicável: leva à origem. Se a origem foi excluída: cinza, "Reunião excluída" |
| **Card de tarefa** | normal, atrasada, concluída, arrastando | Ver [[Harpis - Telas de Projeto e Kanban]] |
| **Modal** | pequeno (440 px), médio (640 px) | Fecha com Esc e com clique fora (pede confirmação se houver dados digitados) |
| **Toast** | sucesso, erro, com ação "Desfazer" | Canto inferior direito, some em 5 s. Toda exclusão mostra "Desfazer" |
| **Estado vazio** | por tela | Ícone simples + uma frase + um botão de ação |
| **Skeleton** | lista, card, documento | Usar no carregamento em vez de spinner de página inteira |

## Ícones
Lucide React (traço de 1,5 px, tamanho 16 ou 20 px). Ícones de navegação: `sun` (Meu dia), `layout-grid` (Projetos), `calendar-clock` (Reuniões), `file-text` (Documentos), `settings` (Configurações).

## Acessibilidade
- Contraste AA em todo texto (os tokens acima já atendem).
- Foco visível: contorno de 2 px em `primary` com 2 px de afastamento.
- Tudo funciona pelo teclado, inclusive mover card no Kanban (selecionar + setas).
- Nunca usar só cor para passar informação: "Atrasada" tem ícone e texto, além do vermelho.

## Tom de voz
- Português do Brasil, direto, tratando o usuário por "você".
- Botões com verbo: "Criar tarefa", "Concluir reunião", "Publicar versão".
- Mensagens de erro dizem o que fazer: "Escolha um responsável para criar a tarefa", e não "Campo inválido".
- Datas relativas até 7 dias ("hoje", "amanhã", "ontem", "em 3 dias"); depois disso, DD/MM.
