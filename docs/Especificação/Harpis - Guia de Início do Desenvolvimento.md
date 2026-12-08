---
up: "[[Projeto Harpis]]"
tipo: documento
status: em-andamento
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Harpis: guia de início do desenvolvimento

> Passo a passo para sair do zero até o MVP. A stack é Next.js + Supabase (ver [[Harpis - Arquitetura Técnica]]).

## Ordem de leitura antes de programar
1. [[Harpis - Regras de Negócio]]: o que o sistema precisa garantir.
2. [[Harpis - Telas Principais]]: todas as telas e para onde cada uma leva.
3. [[Harpis - Design System]]: cores, fontes e componentes.
4. [[Harpis - Banco de Dados]]: as tabelas e as funções já prontas.

## Pré-requisitos
- [ ] Node.js LTS instalado (`node -v`).
- [ ] Git e uma conta no GitHub.
- [ ] Conta no [Supabase](https://supabase.com) e um projeto criado (região mais próxima: São Paulo).
- [ ] Conta na [Vercel](https://vercel.com) ligada ao GitHub.
- [ ] VS Code com as extensões Tailwind CSS IntelliSense, ESLint e Prettier.

## 1. Criar o projeto
```bash
npx create-next-app@latest harpis --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd harpis
npm install @supabase/supabase-js @supabase/ssr lucide-react date-fns zod
npm install @dnd-kit/core @dnd-kit/sortable
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit
```
| Pacote | Para quê |
|---|---|
| `@supabase/ssr` | Login e sessão no Next.js (App Router) |
| `@dnd-kit/*` | Arrastar e soltar no Kanban, com suporte a teclado |
| `@tiptap/*` | Editor de documentos em blocos |
| `date-fns` | Datas relativas em português ("hoje", "em 3 dias") |
| `zod` | Validação dos formulários |

**Componentes de interface:** recomendo o **shadcn/ui** (`npx shadcn@latest init`). Os componentes são copiados para dentro do projeto e você ajusta as cores do [[Harpis - Design System]] num lugar só.

**PDF (RN-021):** comece com a impressão do navegador (`window.print()` + CSS de impressão). Não precisa de biblioteca, e o cabeçalho com logo e cor sai direto do HTML. Só troque se precisar de algo que a impressão não faz.

## 2. Configurar o Supabase
1. Rode o SQL de [[Harpis - Banco de Dados]] no SQL Editor.
2. Ative o login por e-mail e por Google (Authentication → Providers).
3. Em Authentication → URL Configuration, cadastre `http://localhost:3000` e, depois, o domínio da Vercel.
4. Crie o arquivo `.env.local` na raiz do projeto:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-publica
```
> Nunca coloque a chave `service_role` no código do navegador nem no Git.

## 3. Estrutura de pastas
```
src/
├─ app/
│  ├─ (auth)/                 ← telas sem barra lateral
│  │  ├─ entrar/              T-01
│  │  ├─ criar-conta/         T-02
│  │  ├─ recuperar-senha/     T-03
│  │  ├─ onboarding/          T-04
│  │  └─ convite/[token]/     T-05
│  └─ (app)/                  ← layout com barra lateral e topbar
│     ├─ layout.tsx
│     ├─ inicio/              T-06 Meu dia
│     ├─ projetos/            T-07
│     │  └─ [id]/             T-09 (visão geral)
│     │     ├─ quadro/        T-10 (+ ?tarefa=id → T-11)
│     │     ├─ reunioes/
│     │     └─ documentos/
│     ├─ reunioes/            T-13
│     │  └─ [id]/             T-15 Ata
│     ├─ documentos/          T-17
│     │  └─ [id]/             T-19 Editor
│     └─ configuracoes/       T-22 a T-26
├─ components/
│  ├─ ui/                     ← shadcn (botão, input, modal…)
│  ├─ origin-chip.tsx         ← chip de origem (RN-013)
│  ├─ task-card.tsx
│  └─ …
├─ lib/
│  ├─ supabase/               ← clientes do navegador e do servidor
│  ├─ dates.ts                ← atrasada / vence hoje (RN-015)
│  └─ validators.ts           ← schemas zod
└─ middleware.ts              ← protege as rotas de (app)
```

## 4. Ordem de construção (sprints de 1 semana)
| Sprint | Entrega | Telas | Pronto quando… |
|---|---|---|---|
| 1 | Login, onboarding, layout base | T-01 a T-05, layout | Consigo criar conta, workspace e convidar alguém |
| 2 | Projetos e Kanban | T-07 a T-12 | Crio tarefas, arrasto entre colunas, vejo o histórico |
| 3 | **Reuniões e ata** (coração do produto) | T-13 a T-16 | Faço uma reunião real e saio com as tarefas no quadro, com origem |
| 4 | Documentos e modelos | T-17 a T-21, T-24 | Crio uma especificação pelo modelo, publico 1.0 e exporto em PDF |
| 5 | Meu dia, configurações e acabamento | T-06, T-22, T-23, T-25 a T-27 | O time do Samaúma usa por uma semana sem eu precisar explicar |

**Dica:** construa a sprint 3 com uma reunião real do Samaúma aberta do lado. Cada atrito que aparecer é um ajuste de tela.

## 5. Padrões do código
- **Dados:** leitura em Server Components; escrita com Server Actions ou chamadas `supabase.rpc(...)` para as funções do banco.
- **Toda consulta filtra `deleted_at is null`** (RN-026). Crie um helper para não esquecer.
- **Erros do banco já vêm em português** (ex.: "Escolha um prazo para criar a tarefa"): mostre `error.message` direto no toast.
- **Datas:** o "hoje" é calculado no fuso do workspace (`workspaces.timezone`), nunca no fuso do servidor.
- **Commits pequenos,** com o código da tela ou da regra na mensagem: `feat(T-15): criar tarefa a partir do próximo passo (RN-010)`.

## 6. Publicar
1. Suba o repositório no GitHub.
2. Na Vercel: Add New → Project → importe o repositório → cadastre as duas variáveis do `.env.local`.
3. Cada push na branch `main` publica sozinho.

## Checklist de "MVP pronto"
- [ ] Todos os critérios de aceite das telas T-01 a T-27 conferidos.
- [ ] Um segundo workspace de teste **não** enxerga nada do primeiro (RN-004).
- [ ] Funciona no celular a partir de 360 px.
- [ ] O time do Samaúma usou em todas as reuniões por 2 semanas (critério de [[Harpis - Escopo do MVP]]).
