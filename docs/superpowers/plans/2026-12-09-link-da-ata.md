# Link de leitura da ata Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O autor ou o Dono gera, na ata concluída, um link secreto de leitura (`/p/<código>`) que o cliente abre sem conta.

**Architecture:** Tabela `meeting_shares` guarda só o hash SHA-256 do código. A função `shared_minutes(hash)` (SECURITY DEFINER, liberada para `anon`) devolve um jsonb só com campos de exibição, ou null. Uma rota pública `/p/[codigo]` renderiza esse jsonb. Nenhuma policy existente é afrouxada.

**Tech Stack:** Next.js 16.5 App Router, Supabase (Postgres + RLS), PGlite nos testes (`tests/db.test.mjs`), zod.

**Spec:** `docs/superpowers/specs/2026-12-09-link-da-ata-design.md`

## Global Constraints

- Validade padrão 30 dias; opções 7, 30 e 90 dias; não existe "nunca expira".
- Só funciona com a reunião `done` e não excluída; reabrir suspende, concluir de novo reativa o mesmo link.
- Cliente vê só nomes de participantes (sem e-mail, sem ids de usuário) e só aquela reunião.
- Código do link: `newInviteToken()` e `inviteHash()` de `src/lib/invite-token.ts`. O código aparece uma única vez, na criação.
- Falha de qualquer tipo (inexistente, expirado, revogado, reaberta, excluída) devolve null, sem distinguir o motivo.
- Antes de escrever código Next.js, ler o guia relevante em `node_modules/next/dist/docs/` (AGENTS.md). Cada `page.tsx` precisa de `loading.tsx` ao lado (teste `tests/loading.test.mjs` cobre `src/app/(app)`; a rota pública também deve ter).
- Interface em português do Brasil. Rodar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` antes do commit final.

## Review Focus

- Link com reunião reaberta depois de concluir: deve parar de abrir e voltar ao concluir de novo.
- Reunião no lixo, ou projeto no lixo/arquivado: o link não pode abrir a ata.
- Código com espaços, vazio, gigante ou com caracteres estranhos na URL: 404, nunca erro 500.
- Ata sem decisões, sem passos, sem participantes ou sem pauta: página abre com mensagem "Nenhuma" em cada seção vazia.
- Texto com HTML ou `<script>` em título/decisão: aparece como texto (React escapa), nunca executa.

---

### Task 1: Banco — tabela, regras e função (migração 007)

**Files:**
- Create: `supabase/migrations/20261209000007_link_da_ata.sql`
- Modify: `tests/db.test.mjs` (teste "anon não acessa..." na linha ~109 passa a permitir `shared_minutes`; novos testes no fim do arquivo)

**Interfaces:**
- Produces: tabela `meeting_shares(id uuid pk, workspace_id, meeting_id, token_hash text unique, expires_at timestamptz, revoked_at timestamptz, created_by uuid default auth.uid(), created_at)`; função `shared_minutes(p_hash text) returns jsonb`.
- Formato do jsonb (usado pela Task 4): `{ title, starts_at, duration_min, concluded_at, expires_at, timezone, workspace_name, project_name, participants: string[], agenda: [{text, level}], decisions: string[], steps: [{text, assignee: string|null, due_date: string|null}] }`.

- [ ] **Step 1: Escrever os testes que falham** no fim de `tests/db.test.mjs`, usando `team()`, `as`, `one`, `changed`, `trash`, `sha`. Cada um conclui a reunião antes (`update meetings set status='done'` como Dono). Nomes e asserções:
  - `"link da ata: válido devolve só campos de exibição"`: Dona insere `meeting_shares` com `token_hash = sha('abc')`; `shared_minutes` como `anon` (uid `null`) devolve `title === "Reunião"`, `decisions` contém `"Decidido"`, `steps[0].text === "Fazer algo"`; `JSON.stringify` do resultado não contém o e-mail da Dona nem o uuid dela.
  - `"link da ata: expirado, revogado, reaberto, excluído e código errado devolvem null"`: cinco chamadas, cada uma `null`; reaberto volta a funcionar depois de concluir de novo.
  - `"link da ata: projeto arquivado ou na lixeira esconde a ata"`.
  - `"link da ata: só autor da reunião ou Dono cria e revoga; Membro que não é autor não"`: Membro recebe erro `/row-level security|Só o autor/`; Dona revoga com `update ... set revoked_at = now()` (1 linha); `update ... set expires_at = ...` falha com `/só revoked_at/`.
  - `"link da ata: não cria link de reunião não concluída"`.
  - `"link da ata: anon não lê meeting_shares; membro de outra empresa não vê"`.
- [ ] **Step 2: Rodar `npm test` e ver os testes novos falharem** (tabela inexistente).
- [ ] **Step 3: Escrever a migração.**
  - `meeting_shares` com RLS ligado; `select` para `is_member(workspace_id)`; `insert` com check: `created_by = auth.uid()`, a reunião é da mesma empresa, `status = 'done'`, `deleted_at is null`, e (`meetings.created_by = auth.uid()` ou `is_owner(workspace_id)`); `update` com a mesma condição de autoria; sem `delete`. Policy restritiva de projeto aberto reutilizando `meeting_open()` do arquivo `20261208000006_permissoes.sql`.
  - Trigger `before update` que lança "só revoked_at pode mudar" se qualquer outra coluna mudar.
  - `shared_minutes(p_hash)`: `language sql`/`plpgsql`, `security definer`, `set search_path = public`; join `meeting_shares` → `meetings` → `projects` → `workspaces`; filtros: hash igual, `revoked_at is null`, `expires_at > now()`, reunião `done` e `deleted_at is null`, projeto `deleted_at is null` e `archived_at is null`. Nomes vêm de `profiles` (ou da tabela que `getMembers` em `src/lib/context.ts` usa). `revoke all ... from public; grant execute ... to anon, authenticated;` no mesmo padrão de `get_invite`.
- [ ] **Step 4: Rodar `npm test`**; esperado: todos passam (45 anteriores + os novos).
- [ ] **Step 5: Commit** `feat: link de leitura da ata no banco (migração 007)`.

### Task 2: Server actions de compartilhamento

**Files:**
- Modify: `src/app/(app)/e/[codigo]/reunioes/actions.ts`

**Interfaces:**
- Consumes: `guard(meetingId)` (já no arquivo), `newInviteToken`, `inviteHash` de `@/lib/invite-token`.
- Produces:
  - `shareMinutes(meetingId: string, days: 7 | 30 | 90): Promise<{ error?: string; url?: string }>` — `url` é absoluta (`${origin}/p/${token}`), origin de `headers()` (`x-forwarded-host`/`host` + proto) ou `NEXT_PUBLIC_SITE_URL` se existir; só o autor ou o Dono; erro em português "A ata precisa estar concluída para compartilhar." se status ≠ `done`.
  - `revokeShare(shareId: string): Promise<{ error?: string }>`.
  - `listShares(meetingId: string): Promise<{ id: string; expires_at: string; created_at: string }[]>` — só links ativos (não revogados, não expirados).

- [ ] **Step 1:** Escrever teste de unidade em `tests/` só se houver lógica pura nova (o cálculo de `expires_at` a partir de `days`); caso contrário a cobertura é o teste de banco da Task 1.
- [ ] **Step 2:** Implementar as três funções validando entradas com zod (`z.uuid()`, `z.union([z.literal(7), z.literal(30), z.literal(90)])`), seguindo o estilo de `changeStatus`. `revalidatePath("/e/[codigo]/reunioes", "page")` depois de criar ou revogar.
- [ ] **Step 3:** `npm run typecheck && npm run lint`; esperado sem erros.
- [ ] **Step 4: Commit** `feat: ações para criar e revogar link da ata`.

### Task 3: Botão e diálogo "Compartilhar" na ata

**Files:**
- Modify: `src/components/meetings/minutes.tsx` (rodapé em `<footer>` perto da linha 654, ao lado de "Exportar ata em PDF")
- Create: `src/components/meetings/share-dialog.tsx`

**Interfaces:**
- Consumes: `shareMinutes`, `revokeShare`, `listShares` (Task 2); `Modal` e `toast` já usados no projeto (`src/components/tasks/toast.tsx`).
- Produces: `<ShareDialog meetingId={string} canShare={boolean} />`.

- [ ] **Step 1:** `ShareDialog`: botão "Compartilhar" (ícone `Link2`), visível só com a reunião `done` e `canShare` (autor ou Dono; quem não pode vê o botão desabilitado com título explicando). Diálogo: seletor de validade (7, 30 ou 90 dias, padrão 30), botão "Gerar link"; ao gerar, mostra a URL em campo somente leitura com "Copiar" (`navigator.clipboard.writeText` + `toast("Link copiado.")`) e o aviso "Este link só aparece agora. Quem tem o link vê esta ata até ele expirar ou ser revogado."; lista de links ativos (criado em, expira em) com "Revogar" (confirmação via `Modal`, nunca `window.confirm`).
- [ ] **Step 2:** Montar `ShareDialog` no `<footer>` de `minutes.tsx` passando `canShare` calculado como no `changeStatus` (Dono ou `created_by` igual ao usuário).
- [ ] **Step 3:** `npm run typecheck && npm run lint`.
- [ ] **Step 4:** Conferir no navegador (app aberto, com consentimento já dado para o app): gerar link, copiar, revogar. Não deixar dados de teste: mandar a reunião de teste para a lixeira.
- [ ] **Step 5: Commit** `feat: botão Compartilhar na ata concluída`.

### Task 4: Página pública `/p/[codigo]`

**Files:**
- Create: `src/app/p/[codigo]/page.tsx`, `src/app/p/[codigo]/loading.tsx`
- Modify: `tests/loading.test.mjs` (também cobrir `src/app/p`); `src/proxy.ts` só se `/p` não passar como pública (deve passar: não está em `PRIVATE`)

**Interfaces:**
- Consumes: `shared_minutes(p_hash)` (Task 1) via cliente Supabase sem sessão (`@/lib/supabase`, o cliente de servidor existente basta; a função não exige login); `inviteHash`.
- Produces: página de leitura. Formato do dado: o jsonb descrito na Task 1.

- [ ] **Step 1:** Teste `tests/loading.test.mjs` estendido: toda `page.tsx` sob `src/app/p` tem `loading.tsx`. Rodar: falha antes do arquivo existir.
- [ ] **Step 2:** `page.tsx` (server component): `inviteHash(codigo)` só se `codigo` bate `/^[A-Za-z0-9_-]{20,64}$/`, senão `notFound()`; chama `rpc("shared_minutes", { p_hash })`; `null` ou erro → `notFound()`. `export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer", title: ... }`. Página dinâmica sem cache (`connection()` ou o equivalente documentado em `node_modules/next/dist/docs/` para `cacheComponents`). Seções: cabeçalho (logo Harpis, empresa, projeto, título, data na timezone devolvida, duração), Participantes, Pauta, Decisões, Próximos passos (texto, responsável, prazo); cada vazia mostra "Nenhuma …". Rodapé "Link válido até DD/MM/AAAA". Estilos `print:` para imprimir limpo em A4. Sem scripts de cliente.
- [ ] **Step 3:** `loading.tsx` simples (esqueleto com o mesmo layout).
- [ ] **Step 4:** Rodar `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; esperado: tudo passa.
- [ ] **Step 5:** Aplicar a migração 007 no Supabase (projeto Harpis_BD, São Paulo) **só depois de o usuário autorizar**, como na 006; então testar o link no navegador anônimo (aba nova sem login) e um código inválido (404).
- [ ] **Step 6:** Atualizar `README.md` (migrações "001 a 007") e `docs/O que falta.md` (linha do link de leitura). **Commit** `feat: página pública de leitura da ata`.
