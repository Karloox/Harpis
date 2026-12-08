---
up: "[[Projeto Harpis]]"
tipo: documento
status: em-andamento
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-06
---
### `PROPOSTA DE VALOR` 
Posicionamento Central
	O Harpis é um workspace operacional unificado que conecta visão panorâmica de gestão à execução diária da equipe em uma única interface. Em vez de espalhar projetos em um quadro, reuniões na agenda, notas em documentos soltos e entregas em mensagens perdidas, o Harpis mantém tudo vinculado ao mesmo contexto.

Dores que o Harpis Resolve
	**Fragmentação de contexto**: A equipe perde tempo alternando ferramentas e reconstruindo o motivo de uma tarefa ou decisão.
	**Cegueira de entrega**: Gestores não enxergam com clareza o que está travado, o que vence hoje e o que já foi efetivamente entregue com evidências/anexos.
	**Desconexão entre agenda e execução**: Compromissos ocupam o dia, mas não mostram o impacto real no andamento das colunas do Kanban ou nas entregas publicadas.

Promessa e Diferencial
	**Promessa**: "Da visão do todo à entrega do dia, sem trocar de tela."
	**Diferencial prático**: O ciclo contextual conectado - uma anotação vira card no Kanban, o card entra na agenda diária e a conclusão gera uma Publicação de Entrega com o estado/recorte do Kanban e arquivos anexados para revisão e histórico.

### `5 PILARES DA HARPIS`
| **Módulo**                      | **O que faz na prática**                                                                                                         | **Valor para o usuário**                                                                 |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Visão Executiva (Dashboard)** | Painel panorâmico com o status geral da empresa, gargalos, prazos críticos e progresso dos projetos ativos.                      | Clareza imediata para tomada de decisão sem precisar cobrar status manual.               |
| **Projetos & Kanban Integrado** | Quadros Kanban visuais onde cada card carrega contexto completo, responsáveis, prazos e anexos de entrega.                       | Fluxo contínuo do planejamento até a conclusão, com visibilidade total do andamento.     |
| **Compromissos Diários**        | Agenda integrada às tarefas do Kanban, mostrando reuniões, marcos de projeto e prioridades do dia na mesma linha do tempo.       | O time sabe exatamente o que precisa ser feito hoje, sem choque entre agenda e execução. |
| **Anotações & Base Viva**       | Documentos e notas rápidas conectados diretamente aos projetos ou compromissos (atas de reunião que viram tarefas em um clique). | Nenhuma ideia ou decisão de reunião se perde fora do fluxo de trabalho.                  |
| **Publicações & Entregas**      | Espaço dedicado para registrar avanços, publicar entregas oficiais com arquivos/Kanban anexados e validar resultados.            | Histórico claro de tudo que foi produzido e entregue pela equipe, pronto para revisão.   |

### `TAM SAM SOM`
|**Camada**|**Definição no Contexto do Harpis**|**Como Estimar (Sem Inventar Dados)**|
|---|---|---|
|**TAM** (_Total Addressable Market_)|Demanda global ou nacional total por softwares de produtividade, gestão de projetos, colaboração e _workspaces_ digitais.|Somar o mercado total endereçável de ferramentas de gestão de trabalho e colaboração no recorte geográfico alvo (ex.: Brasil ou mercado global de SaaS B2B), citando fonte oficial.|
|**SAM** (_Serviceable Available Market_)|Parcela do TAM que o Harpis consegue atender com seu escopo atual (idiomas, modelo de cobrança, foco em equipes que precisam de Kanban + agenda + notas + entregas unificadas).|Filtrar o TAM por faixa de tamanho de empresa (ex.: micro, pequenas e médias empresas / startups / equipes digitais) e regiões atendidas inicialmente.|
|**SOM** (_Serviceable Obtainable Market_)|Fatia realista do SAM que o Harpis consegue conquistar no curto/médio prazo (ex.: primeiros 12 a 24 meses) com sua capacidade de distribuição, produto e suporte.|Definir meta de aquisição com base em canais reais de entrada, conversão estimada, ticket médio e capacidade operacional da equipe.|
### `FUNCIONALIDADES E PÁGINAS DE APLICAÇÃO / SITE`
Para manter o produto coeso, separe claramente **páginas públicas (site institucional / aquisição)** das **páginas internas do produto (workspace)**.

#### A. Páginas Públicas (Site / Aquisição)
1. **Home (`/`)** — Apresenta a proposta de valor, o problema da fragmentação, tour interativo da interface unificada, fluxo de entrega com Kanban anexado, prova/casos e CTAs de teste ou acesso antecipado.
2. **Funcionalidades (`/funcionalidades`)** — Detalhamento por módulo (_Visão Geral_, _Projetos & Kanban_, _Compromissos Diários_, _Anotações_, _Publicações & Entregas_) mostrando entradas, saídas e integrações entre eles.
3. **Fluxo de Trabalho (`/como-funciona`)** — Passo a passo visual do ciclo orgânico (da nota à entrega publicada com anexo do Kanban).
4. **Planos (`/planos`)** — Estrutura de tiers (ex.: _Starter/Gratuito_ para validação, _Equipe/Pro_ para operação contínua, _Organização_ para múltiplos times e governança).
5. **Acesso / Cadastro (`/entrar`, `/criar-conta`)** — Autenticação e criação do _workspace_ inicial.

#### B. Páginas Internas do Produto (_Workspace_)

1. **Visão Executiva (`/visao-geral`)**
    - Resumo de projetos ativos, tarefas atrasadas, entregas aguardando validação e foco do dia.
    - Alertas de gargalo (ex.: colunas do Kanban acumulando itens ou compromissos sem vínculo com execução).
        
2. **Projetos e Quadros Kanban (`/projetos` e `/projetos/[id]`)**
    - Criação de projetos, etapas/colunas customizáveis e cards com responsável, prioridade, prazo, checklist, comentários e anexos.
    - Ação direta de **anexar card/seleção do Kanban a uma publicação de entrega**.
        
3. **Compromissos Diários (`/agenda`)**
    - Visão diária e semanal unindo reuniões, blocos de foco e prazos de cards do Kanban.
    - Criação rápida de compromisso vinculado a um projeto ou card específico.
        
4. **Anotações (`/notas` e `/notas/[id]`)**
    - Editor estruturado para atas de reunião, especificações e rascunhos.
    - Conversão de trechos ou notas inteiras em **cards do Kanban** ou **compromissos** mantendo o link de origem.
        
5. **Publicações e Entregas (`/entregas`)**
    - Feed/registro formal de entregas concluídas ou submetidas para revisão.
    - Suporte a **anexar arquivos**, **vincular cards/estado do Kanban** (ex.: itens movidos para _Concluído_ ou pacote de tarefas da entrega), resumo do que foi feito e status (_Em revisão_, _Aprovado_, _Ajustes solicitados_).
        
6. **Equipe e Configurações (`/configuracoes`)**
    - Gestão de membros, papéis/permissões, preferências do _workspace_ e integrações.

### `FLUXO DE USUÁRIO ORGÂNICO E MELHORADO`
Em vez de obrigar o usuário a preencher formulários longos antes de ver valor, o fluxo deve seguir uma progressão natural do **registro rápido** até a **prestação de contas formal**:

1. **Onboarding Direto ao Contexto**
    - O usuário cria o _workspace_, define o nome da equipe/empresa e já inicia com **1 projeto modelo opcional** (ou em branco) — sem questionários excessivos antes da tela principal.
        
2. **Manhã: Leitura do Dia e Alinhamento (`/visao-geral` + `/agenda`)**
    - Abre o painel, vê os compromissos do dia, os prazos críticos do Kanban e o que ficou pendente de revisão nas entregas.
        
3. **Durante a Operação: Captura e Execução (`/notas` + `/projetos/[id]`)**
    - Durante uma reunião ou revisão, escreve na **Anotação** e transforma itens acionáveis diretamente em **cards no Kanban**, já com responsável, prazo e vínculo com o compromisso do dia.
    - À medida que executa, move os cards entre colunas e anexa arquivos/evidências relevantes.
        
4. **Fechamento do Ciclo: Publicação de Entrega (`/entregas`)**
    - Ao concluir um bloco de trabalho ou marco do projeto, o usuário cria uma **Publicação de Entrega**, anexa os arquivos finais e **vincula/anexa o recorte do Kanban** correspondente àquela entrega.
    - O responsável ou cliente/gestor visualiza o que foi entregue, o contexto no Kanban e os anexos no mesmo lugar — reduzindo cobranças avulsas e retrabalho.
        
5. **Revisão Contínua (`/visao-geral`)**
    - Entregas aprovadas ou pendências alimentam novamente a visão executiva, fechando o ciclo sem perda de histórico.
