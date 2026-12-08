---
up: "[[Projeto Harpis]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Harpis: banco de dados (Supabase)

> Esquema completo do MVP, **testado** num PostgreSQL 16 local: todas as regras abaixo foram exercitadas e o isolamento entre workspaces conferido. O mesmo SQL está no arquivo `harpis-schema.sql`, nesta pasta.

## Como usar
1. No painel do Supabase: **SQL Editor → New query**.
2. Cole o bloco SQL do fim desta nota (ou o conteúdo de `harpis-schema.sql`) e clique em **Run**.
3. Em **Authentication → Providers**, ative E-mail e Google.
4. Em **Database → Publications**, confira se `supabase_realtime` tem as tabelas `tasks`, `next_steps`, `decisions` e `meetings`. O script já adiciona; isso é só para checar.

## Mapa das tabelas
| Tabela | Guarda | Regras |
|---|---|---|
| `profiles` | nome e foto de cada usuário (criado sozinho no cadastro) | — |
| `workspaces` | empresa: nome, logo, cor, fuso | RN-001, RN-021 |
| `workspace_members` | quem está em cada workspace e o papel | RN-002 |
| `invites` | convites com token e validade | RN-003 |
| `projects` | projetos | RN-006 |
| `meetings` | reuniões e a pauta (JSON) | RN-007, RN-009 |
| `meeting_participants` | participantes | — |
| `decisions` + `decision_history` | decisões e as edições depois de concluída | RN-012 |
| `next_steps` | próximos passos; `task_id` é preenchido quando viram tarefa | RN-010 |
| `tasks` | tarefas com `origin_type` + `origin_id` | RN-013 a RN-016 |
| `task_checklist_items` | checklist da tarefa | — |
| `task_events` | histórico e comentários (não editável) | RN-017 |
| `templates` | modelos (do sistema, com `workspace_id` nulo, e cópias do workspace) | RN-023 |
| `documents` + `document_versions` | documentos e versões publicadas | RN-018 a RN-020 |

## Regras garantidas pelo próprio banco
| Regra | Como |
|---|---|
| RN-002 sempre um Dono | trigger `keep_one_owner` bloqueia remover ou rebaixar o último Dono |
| RN-004 isolamento | RLS em todas as tabelas, com as funções `is_member()` e `is_owner()` |
| RN-009 pauta travada | trigger `lock_agenda_when_done` |
| RN-012 histórico de decisão | trigger `log_decision_change` |
| RN-013 origem imutável | trigger `task_rules` |
| RN-016 data de conclusão | trigger `task_rules` |
| RN-017 histórico | trigger `log_task_events`; RLS sem update e delete |
| RN-020 volta a rascunho | trigger `document_back_to_draft` |
| RN-024 modelos só do Dono | políticas `tpl_*` |

## Funções para chamar do app
| Função | Tela | O que faz |
|---|---|---|
| `create_workspace(p_name, p_timezone)` | T-04 | cria o workspace, torna o usuário Dono e copia os 3 modelos |
| `accept_invite(p_token)` | T-05 | valida o convite e adiciona o membro |
| `create_task_from_next_step(p_next_step)` | T-15 | converte um próximo passo; devolve erro amigável se faltar responsável ou prazo |
| `create_tasks_from_meeting(p_meeting)` | T-15, T-16 | "Criar todas": converte os completos e devolve quantos |
| `publish_document(p_document, p_note)` | T-19 | publica uma versão nova e devolve "1.0", "2.0"… |

Exemplo no Next.js:
```ts
const { data: taskId, error } = await supabase.rpc('create_task_from_next_step', { p_next_step: id })
if (error) toast.error(error.message) // ex.: "Escolha um prazo para criar a tarefa"
```

## Lixeira (RN-026): limpeza automática
As linhas excluídas recebem `deleted_at`; o app filtra `deleted_at is null`. Para apagar de vez depois de 30 dias, ative a extensão **pg_cron** (Database → Extensions) e rode:
```sql
select cron.schedule('limpar-lixeira', '0 6 * * *', $$
  delete from tasks     where deleted_at < now() - interval '30 days';
  delete from documents where deleted_at < now() - interval '30 days';
  delete from meetings  where deleted_at < now() - interval '30 days';
  delete from projects  where deleted_at < now() - interval '30 days';
$$);
```

## SQL completo
```sql
-- =====================================================================
-- HARPIS · Esquema do banco (Supabase / PostgreSQL) · MVP v0.1
-- Rode no Supabase: SQL Editor > New query > cole tudo > Run.
-- Regras citadas (RN-xxx) estão em "Harpis - Regras de Negócio".
-- =====================================================================

-- ---------- Tipos ----------------------------------------------------
create type member_role     as enum ('owner', 'member');                -- RN-002
create type meeting_status  as enum ('scheduled', 'in_progress', 'done'); -- RN-009
create type task_status     as enum ('todo', 'doing', 'done');          -- RN-005
create type origin_type     as enum ('meeting', 'decision', 'document', 'manual'); -- RN-013
create type doc_status      as enum ('draft', 'published');             -- RN-020
create type template_kind   as enum ('minutes', 'spec', 'delivery_report', 'custom'); -- RN-023
create type task_event_kind as enum ('created', 'moved', 'assignee_changed',
                                     'due_changed', 'title_changed', 'comment'); -- RN-017

-- ---------- Utilitário: updated_at ----------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- Perfis (1:1 com auth.users) ------------------------------
create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text not null check (char_length(full_name) between 2 and 60),
  avatar_url      text,
  onboarding_role text,
  created_at      timestamptz not null default now()
);

-- cria o perfil automaticamente quando alguém se cadastra
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- Workspaces e membros -------------------------------------
create table workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 60),
  logo_url    text,
  brand_color text not null default '#1F4E79' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  timezone    text not null default 'America/Sao_Paulo',
  created_by  uuid not null references auth.users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger workspaces_updated before update on workspaces
  for each row execute function set_updated_at();

create table workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         member_role not null default 'member',
  joined_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index on workspace_members (user_id);

-- Funções de permissão (RN-004). security definer evita recursão no RLS.
create or replace function is_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspace_members
                 where workspace_id = ws and user_id = auth.uid());
$$;

create or replace function is_owner(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspace_members
                 where workspace_id = ws and user_id = auth.uid() and role = 'owner');
$$;

-- RN-002: o workspace sempre tem pelo menos um Dono
create or replace function keep_one_owner() returns trigger
language plpgsql security definer set search_path = public as $$
declare ws uuid := coalesce(old.workspace_id, new.workspace_id);
begin
  if not exists (select 1 from workspaces where id = ws) then
    return null; -- o workspace inteiro está sendo excluído
  end if;
  if not exists (select 1 from workspace_members where workspace_id = ws and role = 'owner') then
    raise exception 'O workspace precisa ter pelo menos um Dono';
  end if;
  return null;
end $$;
create constraint trigger workspace_keeps_owner
  after update or delete on workspace_members
  deferrable initially deferred
  for each row execute function keep_one_owner();

-- ---------- Convites (RN-003) ----------------------------------------
create table invites (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email        text not null,
  role         member_role not null default 'member',
  token        uuid not null unique default gen_random_uuid(),
  invited_by   uuid not null references auth.users(id),
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now()
);
create index on invites (workspace_id);

-- ---------- Projetos -------------------------------------------------
create table projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null check (char_length(name) between 2 and 60),
  description  text check (char_length(description) <= 200),
  archived_at  timestamptz,                       -- RN-006
  deleted_at   timestamptz,                       -- RN-026
  deleted_by   uuid references auth.users(id),
  created_by   uuid not null references auth.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index projects_unique_name on projects (workspace_id, lower(name))
  where deleted_at is null;
create trigger projects_updated before update on projects
  for each row execute function set_updated_at();

-- ---------- Reuniões e ata (RN-007 a RN-012) -------------------------
create table meetings (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id   uuid not null references projects(id) on delete cascade, -- RN-007
  title        text not null check (char_length(title) between 2 and 120),
  starts_at    timestamptz not null,
  duration_min int not null default 30 check (duration_min between 5 and 600),
  status       meeting_status not null default 'scheduled',
  agenda       jsonb not null default '[]'::jsonb,  -- [{ "text": "...", "level": 0 }]
  concluded_at timestamptz,
  deleted_at   timestamptz,
  deleted_by   uuid references auth.users(id),
  created_by   uuid not null references auth.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on meetings (project_id, starts_at);
create trigger meetings_updated before update on meetings
  for each row execute function set_updated_at();

-- RN-009: pauta travada depois de concluída
create or replace function lock_agenda_when_done() returns trigger
language plpgsql as $$
begin
  if old.status = 'done' and new.status = 'done' and new.agenda is distinct from old.agenda then
    raise exception 'A pauta de uma reunião concluída não pode ser alterada';
  end if;
  if new.status = 'done' and old.status <> 'done' then
    new.concluded_at := now();
  elsif new.status <> 'done' then
    new.concluded_at := null;
  end if;
  return new;
end $$;
create trigger meetings_lock_agenda before update on meetings
  for each row execute function lock_agenda_when_done();

create table meeting_participants (
  meeting_id uuid not null references meetings(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  primary key (meeting_id, user_id)
);
create index on meeting_participants (user_id);

create table decisions (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  meeting_id   uuid not null references meetings(id) on delete cascade,
  text         text not null check (char_length(text) between 2 and 500),
  position     int not null default 0,
  created_by   uuid not null default auth.uid() references auth.users(id), -- RN-012
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on decisions (meeting_id, position);
create trigger decisions_updated before update on decisions
  for each row execute function set_updated_at();

create table decision_history (                    -- RN-012
  id          uuid primary key default gen_random_uuid(),
  decision_id uuid not null references decisions(id) on delete cascade,
  old_text    text not null,
  changed_by  uuid references auth.users(id),
  changed_at  timestamptz not null default now()
);

create or replace function log_decision_change() returns trigger
language plpgsql as $$
begin
  if new.text is distinct from old.text and exists
     (select 1 from meetings m where m.id = new.meeting_id and m.status = 'done') then
    insert into decision_history (decision_id, old_text, changed_by)
    values (old.id, old.text, auth.uid());
  end if;
  return new;
end $$;
create trigger decisions_history after update on decisions
  for each row execute function log_decision_change();

-- ---------- Tarefas (RN-013 a RN-017) --------------------------------
create table tasks (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id   uuid not null references projects(id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 140), -- RN-014
  description  text,
  status       task_status not null default 'todo',
  position     double precision not null default 0,  -- ordem dentro da coluna
  assignee_id  uuid references auth.users(id) on delete set null,
  due_date     date,
  origin_type  origin_type not null default 'manual', -- RN-013
  origin_id    uuid,                                  -- id da reunião, decisão ou documento
  completed_at timestamptz,                           -- RN-016
  deleted_at   timestamptz,
  deleted_by   uuid references auth.users(id),
  created_by   uuid not null default auth.uid() references auth.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check ((origin_type = 'manual') = (origin_id is null))
);
create index on tasks (project_id, status, position) where deleted_at is null;
create index on tasks (assignee_id, due_date) where deleted_at is null;
create index on tasks (origin_type, origin_id);
create trigger tasks_updated before update on tasks
  for each row execute function set_updated_at();

-- RN-013 (origem imutável) e RN-016 (data de conclusão)
create or replace function task_rules() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.origin_type, new.origin_id) is distinct from (old.origin_type, old.origin_id) then
    raise exception 'A origem de uma tarefa não pode ser alterada';
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger tasks_rules before insert or update on tasks
  for each row execute function task_rules();

create table task_checklist_items (
  id       uuid primary key default gen_random_uuid(),
  task_id  uuid not null references tasks(id) on delete cascade,
  text     text not null check (char_length(text) between 1 and 200),
  done     boolean not null default false,
  position int not null default 0
);
create index on task_checklist_items (task_id, position);

-- RN-017: histórico e comentários. Sem update e sem delete (ver RLS).
create table task_events (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  task_id      uuid not null references tasks(id) on delete cascade,
  actor_id     uuid references auth.users(id),
  kind         task_event_kind not null,
  payload      jsonb not null default '{}'::jsonb, -- ex.: {"from":"todo","to":"doing"} ou {"text":"comentário"}
  created_at   timestamptz not null default now()
);
create index on task_events (task_id, created_at);

create or replace function log_task_events() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    insert into task_events (workspace_id, task_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, auth.uid(), 'created',
            jsonb_build_object('origin_type', new.origin_type, 'origin_id', new.origin_id));
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into task_events (workspace_id, task_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, auth.uid(), 'moved',
            jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into task_events (workspace_id, task_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, auth.uid(), 'assignee_changed',
            jsonb_build_object('from', old.assignee_id, 'to', new.assignee_id));
  end if;
  if new.due_date is distinct from old.due_date then
    insert into task_events (workspace_id, task_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, auth.uid(), 'due_changed',
            jsonb_build_object('from', old.due_date, 'to', new.due_date));
  end if;
  if new.title is distinct from old.title then
    insert into task_events (workspace_id, task_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, auth.uid(), 'title_changed',
            jsonb_build_object('from', old.title, 'to', new.title));
  end if;
  return new;
end $$;
create trigger tasks_events after insert or update on tasks
  for each row execute function log_task_events();

-- Próximos passos da ata (RN-008, RN-010)
create table next_steps (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  meeting_id   uuid not null references meetings(id) on delete cascade,
  decision_id  uuid references decisions(id) on delete set null,
  text         text not null check (char_length(text) between 3 and 140),
  assignee_id  uuid references auth.users(id) on delete set null,
  due_date     date,
  position     int not null default 0,
  task_id      uuid unique references tasks(id) on delete set null, -- preenchido quando vira tarefa
  created_by   uuid not null default auth.uid() references auth.users(id),
  created_at   timestamptz not null default now()
);
create index on next_steps (meeting_id, position);

-- ---------- Modelos e documentos (RN-018 a RN-024) -------------------
create table templates (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid references workspaces(id) on delete cascade, -- null = modelo do sistema
  kind             template_kind not null,
  name             text not null,
  content          jsonb not null default '{}'::jsonb,               -- documento Tiptap (JSON)
  base_template_id uuid references templates(id) on delete set null, -- para "Restaurar padrão"
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger templates_updated before update on templates
  for each row execute function set_updated_at();

create table documents (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  project_id    uuid not null references projects(id) on delete cascade,
  template_id   uuid references templates(id) on delete set null,
  title         text not null check (char_length(title) between 2 and 140),
  content       jsonb not null default '{}'::jsonb,
  status        doc_status not null default 'draft',
  version_major int not null default 0,
  version_minor int not null default 1,
  deleted_at    timestamptz,
  deleted_by    uuid references auth.users(id),
  created_by    uuid not null default auth.uid() references auth.users(id),
  updated_by    uuid default auth.uid() references auth.users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on documents (project_id, updated_at desc) where deleted_at is null;
create trigger documents_updated before update on documents
  for each row execute function set_updated_at();

-- RN-020: editar um documento publicado volta para rascunho (2.0 -> 2.1)
create or replace function document_back_to_draft() returns trigger
language plpgsql as $$
begin
  if old.status = 'published' and new.status = 'published'
     and (new.content is distinct from old.content or new.title is distinct from old.title) then
    new.status := 'draft';
    new.version_minor := old.version_minor + 1;
  end if;
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end $$;
create trigger documents_draft before update on documents
  for each row execute function document_back_to_draft();

create table document_versions (
  id           uuid primary key default gen_random_uuid(),
  document_id  uuid not null references documents(id) on delete cascade,
  version      text not null,          -- "1.0", "2.0"
  title        text not null,
  content      jsonb not null,
  note         text,                   -- "o que mudou"
  published_by uuid references auth.users(id),
  published_at timestamptz not null default now(),
  unique (document_id, version)
);

-- =====================================================================
-- Funções chamadas pelo app (supabase.rpc('nome', {...}))
-- =====================================================================

-- T-04: cria workspace, torna o usuário Dono e copia os modelos (RN-001, RN-023)
create or replace function create_workspace(p_name text, p_timezone text default 'America/Sao_Paulo')
returns uuid language plpgsql security definer set search_path = public as $$
declare ws uuid;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  insert into workspaces (name, timezone, created_by)
  values (p_name, p_timezone, auth.uid()) returning id into ws;
  insert into workspace_members (workspace_id, user_id, role) values (ws, auth.uid(), 'owner');
  insert into templates (workspace_id, kind, name, content, base_template_id)
    select ws, kind, name, content, id from templates where workspace_id is null;
  return ws;
end $$;

-- T-05: aceita convite (RN-003)
create or replace function accept_invite(p_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  select * into inv from invites where token = p_token for update;
  if inv.id is null or inv.revoked_at is not null then raise exception 'Convite inválido'; end if;
  if inv.accepted_at is not null then raise exception 'Convite já usado'; end if;
  if inv.expires_at < now() then raise exception 'Convite expirado'; end if;
  if lower(inv.email) <> lower((select email from auth.users where id = auth.uid())) then
    raise exception 'Este convite é para outro e-mail';
  end if;
  insert into workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, auth.uid(), inv.role)
  on conflict (workspace_id, user_id) do nothing;
  update invites set accepted_at = now() where id = inv.id;
  return inv.workspace_id;
end $$;

-- T-15: próximo passo vira tarefa (RN-010, RN-013)
create or replace function create_task_from_next_step(p_next_step uuid)
returns uuid language plpgsql security invoker as $$
declare ns next_steps; mt meetings; new_task uuid;
begin
  select * into ns from next_steps where id = p_next_step for update;
  if ns.id is null then raise exception 'Próximo passo não encontrado'; end if;
  if ns.task_id is not null then return ns.task_id; end if;   -- já convertido
  if ns.assignee_id is null then raise exception 'Escolha um responsável para criar a tarefa'; end if;
  if ns.due_date is null then raise exception 'Escolha um prazo para criar a tarefa'; end if;
  select * into mt from meetings where id = ns.meeting_id;
  insert into tasks (workspace_id, project_id, title, assignee_id, due_date, origin_type, origin_id)
  values (ns.workspace_id, mt.project_id, ns.text, ns.assignee_id, ns.due_date,
          case when ns.decision_id is null then 'meeting'::origin_type else 'decision'::origin_type end,
          coalesce(ns.decision_id, ns.meeting_id))
  returning id into new_task;
  update next_steps set task_id = new_task where id = ns.id;
  return new_task;
end $$;

-- T-15 "Criar todas": converte só os completos e devolve quantos criou
create or replace function create_tasks_from_meeting(p_meeting uuid)
returns int language plpgsql security invoker as $$
declare r record; n int := 0;
begin
  for r in select id from next_steps
           where meeting_id = p_meeting and task_id is null
             and assignee_id is not null and due_date is not null
           order by position loop
    perform create_task_from_next_step(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- T-19: publicar versão (RN-020)
create or replace function publish_document(p_document uuid, p_note text default null)
returns text language plpgsql security invoker as $$
declare d documents; v text;
begin
  select * into d from documents where id = p_document for update;
  if d.id is null then raise exception 'Documento não encontrado'; end if;
  v := (d.version_major + 1)::text || '.0';
  insert into document_versions (document_id, version, title, content, note, published_by)
  values (d.id, v, d.title, d.content, p_note, auth.uid());
  -- marca como publicado sem disparar a volta para rascunho
  update documents
     set status = 'published', version_major = d.version_major + 1, version_minor = 0
   where id = d.id;
  return v;
end $$;

-- =====================================================================
-- Segurança: RLS (RN-004, RN-002, RN-024)
-- =====================================================================
alter table profiles             enable row level security;
alter table workspaces           enable row level security;
alter table workspace_members    enable row level security;
alter table invites              enable row level security;
alter table projects             enable row level security;
alter table meetings             enable row level security;
alter table meeting_participants enable row level security;
alter table decisions            enable row level security;
alter table decision_history     enable row level security;
alter table next_steps           enable row level security;
alter table tasks                enable row level security;
alter table task_checklist_items enable row level security;
alter table task_events          enable row level security;
alter table templates            enable row level security;
alter table documents            enable row level security;
alter table document_versions    enable row level security;

-- Perfis: eu mesmo e quem divide workspace comigo
create policy profiles_select on profiles for select using (
  id = auth.uid() or exists (
    select 1 from workspace_members a join workspace_members b using (workspace_id)
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update on profiles for update using (id = auth.uid());

-- Workspaces: membros leem; só o Dono altera ou exclui (criação via create_workspace)
create policy ws_select on workspaces for select using (is_member(id));
create policy ws_update on workspaces for update using (is_owner(id));
create policy ws_delete on workspaces for delete using (is_owner(id));

-- Membros: membros veem; Dono gerencia (entrada via create_workspace / accept_invite)
create policy wm_select on workspace_members for select using (is_member(workspace_id));
create policy wm_update on workspace_members for update using (is_owner(workspace_id));
create policy wm_delete on workspace_members for delete using (is_owner(workspace_id));

-- Convites: só o Dono
create policy inv_all on invites for all
  using (is_owner(workspace_id)) with check (is_owner(workspace_id));

-- Tabelas de trabalho: qualquer membro do workspace lê e escreve
create policy projects_rw on projects for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy meetings_rw on meetings for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy decisions_rw on decisions for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy next_steps_rw on next_steps for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy tasks_rw on tasks for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy documents_rw on documents for all
  using (is_member(workspace_id)) with check (is_member(workspace_id));

-- Tabelas filhas: acesso pelo pai
create policy mp_rw on meeting_participants for all
  using (exists (select 1 from meetings m where m.id = meeting_id and is_member(m.workspace_id)))
  with check (exists (select 1 from meetings m where m.id = meeting_id and is_member(m.workspace_id)));
create policy checklist_rw on task_checklist_items for all
  using (exists (select 1 from tasks t where t.id = task_id and is_member(t.workspace_id)))
  with check (exists (select 1 from tasks t where t.id = task_id and is_member(t.workspace_id)));
create policy dh_select on decision_history for select
  using (exists (select 1 from decisions d where d.id = decision_id and is_member(d.workspace_id)));
create policy dh_insert on decision_history for insert
  with check (exists (select 1 from decisions d where d.id = decision_id and is_member(d.workspace_id)));
create policy dv_select on document_versions for select
  using (exists (select 1 from documents d where d.id = document_id and is_member(d.workspace_id)));
create policy dv_insert on document_versions for insert
  with check (exists (select 1 from documents d where d.id = document_id and is_member(d.workspace_id)));

-- Histórico de tarefa: ler e inserir; nunca editar nem apagar (RN-017)
create policy te_select on task_events for select using (is_member(workspace_id));
create policy te_insert on task_events for insert with check (is_member(workspace_id));

-- Modelos: todos leem os do sistema e os do workspace; só o Dono escreve (RN-024)
create policy tpl_select on templates for select
  using (workspace_id is null or is_member(workspace_id));
create policy tpl_write on templates for insert with check (workspace_id is not null and is_owner(workspace_id));
create policy tpl_update on templates for update using (workspace_id is not null and is_owner(workspace_id));
create policy tpl_delete on templates for delete using (workspace_id is not null and is_owner(workspace_id));

-- =====================================================================
-- Modelos padrão do sistema (RN-023). Conteúdo em formato Tiptap (JSON).
-- =====================================================================
insert into templates (workspace_id, kind, name, content) values
(null, 'minutes', 'Ata de reunião', '{"type":"doc","content":[
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Participantes"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Pauta"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph"}]}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Decisões"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph"}]}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Próximos passos"}]},{"type":"taskList","content":[{"type":"taskItem","attrs":{"checked":false},"content":[{"type":"paragraph"}]}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Observações"}]},{"type":"paragraph"}]}'),
(null, 'spec', 'Especificação de funcionalidade', '{"type":"doc","content":[
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Contexto e problema"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Objetivo"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Requisitos funcionais"}]},{"type":"paragraph","content":[{"type":"text","text":"RF-01 "}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Regras de negócio"}]},{"type":"paragraph","content":[{"type":"text","text":"RN-01 "}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Critérios de aceite"}]},{"type":"taskList","content":[{"type":"taskItem","attrs":{"checked":false},"content":[{"type":"paragraph"}]}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Fora do escopo"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Pontos em aberto"}]},{"type":"paragraph"}]}'),
(null, 'delivery_report', 'Relatório de entrega', '{"type":"doc","content":[
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Resumo do que foi entregue"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Tarefas concluídas"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph"}]}]},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Evidências e anexos"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Pendências"}]},{"type":"paragraph"},
  {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Próximos passos"}]},{"type":"paragraph"}]}');

-- =====================================================================
-- Realtime (Kanban e ata ao vivo)
-- =====================================================================
alter publication supabase_realtime add table tasks, next_steps, decisions, meetings;
```
