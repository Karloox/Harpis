-- =====================================================================
-- HARPIS · Permissões da Data API, leitura de convite (T-05) e
-- isolamento entre workspaces (RN-004). Rode depois da 000001.
-- =====================================================================

-- ---------- GRANTs: o mínimo; o RLS continua decidindo as linhas ------
-- Revoga antes porque projetos antigos do Supabase liberam tudo por padrão.
revoke all on
  profiles, workspaces, workspace_members, invites, projects, meetings,
  meeting_participants, decisions, decision_history, next_steps, tasks,
  task_checklist_items, task_events, templates, documents, document_versions
from anon, authenticated;

-- anon não recebe nenhuma tabela: antes do login só existe get_invite().
grant select, update         on profiles          to authenticated;
grant select, update, delete on workspaces        to authenticated; -- criação via create_workspace
grant select, delete         on workspace_members to authenticated; -- entrada via RPC
grant update (role)          on workspace_members to authenticated; -- nunca trocar user_id/workspace_id
grant select, insert, update, delete on
  invites, projects, meetings, meeting_participants, decisions, next_steps,
  tasks, task_checklist_items, templates, documents
to authenticated;
grant select, insert on decision_history, task_events, document_versions
to authenticated; -- históricos: nunca editar nem apagar (RN-012, RN-017, RN-020)

-- ---------- Convite visto por quem ainda não entrou (T-05, RN-003) ----
-- Token desconhecido devolve zero linhas. inviter_name é null se quem
-- convidou não é mais do workspace (e não vaza nome via invited_by forjado).
create function get_invite(p_token uuid)
returns table (workspace_name text, workspace_logo_url text, inviter_name text, email text, status text)
language sql stable security definer set search_path = public as $$
  select w.name, w.logo_url, p.full_name, i.email,
         case when i.revoked_at is not null then 'revoked'
              when i.accepted_at is not null then 'used'
              when i.expires_at < now() then 'expired'
              else 'valid' end
    from invites i
    join workspaces w on w.id = i.workspace_id
    left join workspace_members m on m.workspace_id = i.workspace_id and m.user_id = i.invited_by
    left join profiles p on p.id = m.user_id
   where i.token = p_token;
$$;

-- Usuário sem e-mail (login anônimo ou por telefone) passava pela
-- comparação com <> (resultado null) e entrava no workspace.
create or replace function accept_invite(p_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  select * into inv from invites where token = p_token for update;
  if inv.id is null or inv.revoked_at is not null then raise exception 'Convite inválido'; end if;
  if inv.accepted_at is not null then raise exception 'Convite já usado'; end if;
  if inv.expires_at < now() then raise exception 'Convite expirado'; end if;
  if lower(inv.email) is distinct from lower((select u.email from auth.users u where u.id = auth.uid())) then
    raise exception 'Este convite é para outro e-mail';
  end if;
  insert into workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, auth.uid(), inv.role)
  on conflict (workspace_id, user_id) do nothing;
  update invites set accepted_at = now() where id = inv.id;
  return inv.workspace_id;
end $$;

-- ---------- EXECUTE: por padrão o Postgres libera para todo mundo -----
revoke execute on function
  is_member(uuid), is_owner(uuid), create_workspace(text, text), accept_invite(uuid),
  create_task_from_next_step(uuid), create_tasks_from_meeting(uuid),
  publish_document(uuid, text), get_invite(uuid)
from public, anon, authenticated;
grant execute on function
  is_member(uuid), is_owner(uuid), create_workspace(text, text), accept_invite(uuid),
  create_task_from_next_step(uuid), create_tasks_from_meeting(uuid),
  publish_document(uuid, text), get_invite(uuid)
to authenticated;
grant execute on function get_invite(uuid) to anon;

-- ---------- Referências sempre dentro do mesmo workspace (RN-004) -----
-- O RLS só olha o workspace_id da própria linha. Argumentos do trigger:
-- pares (coluna, tabela referenciada). Só confere o que mudou, para não
-- travar as cascatas de exclusão.
create function same_workspace() returns trigger
language plpgsql set search_path = public as $$
declare
  n jsonb := to_jsonb(new);
  o jsonb := '{}';
  refs text[] := coalesce(tg_argv, '{}');
  ok boolean;
begin
  if tg_op = 'UPDATE' then
    o := to_jsonb(old);
    if n->>'workspace_id' is distinct from o->>'workspace_id' then
      raise exception 'Não é possível mover um item para outro workspace';
    end if;
  elsif tg_table_name = 'tasks' and n->>'origin_id' is not null then
    -- a origem é imutável (RN-013), então basta conferir na criação
    refs := refs || array['origin_id', (n->>'origin_type') || 's'];
  end if;

  -- limites do array: tg_argv começa no índice 0
  for i in coalesce(array_lower(refs, 1), 0) .. coalesce(array_upper(refs, 1), -1) by 2 loop
    continue when n->>refs[i] is null or n->>refs[i] is not distinct from o->>refs[i];
    -- workspace_id null só existe nos modelos do sistema
    execute format('select exists (select 1 from %I where id = $1
                      and (workspace_id = $2 or workspace_id is null))', refs[i + 1])
      into ok using (n->>refs[i])::uuid, (n->>'workspace_id')::uuid;
    if not ok then raise exception 'Referência a um item de outro workspace (%)', refs[i]; end if;
  end loop;

  if n->>'assignee_id' is not null and n->>'assignee_id' is distinct from o->>'assignee_id'
     and not exists (select 1 from workspace_members
                     where workspace_id = (n->>'workspace_id')::uuid
                       and user_id = (n->>'assignee_id')::uuid) then
    raise exception 'O responsável não é membro deste workspace';
  end if;
  return new;
end $$;

create trigger projects_same_workspace before update on projects
  for each row execute function same_workspace();
create trigger meetings_same_workspace before insert or update on meetings
  for each row execute function same_workspace('project_id', 'projects');
create trigger decisions_same_workspace before insert or update on decisions
  for each row execute function same_workspace('meeting_id', 'meetings');
create trigger tasks_same_workspace before insert or update on tasks
  for each row execute function same_workspace('project_id', 'projects');
create trigger next_steps_same_workspace before insert or update on next_steps
  for each row execute function same_workspace('meeting_id', 'meetings', 'decision_id', 'decisions', 'task_id', 'tasks');
create trigger task_events_same_workspace before insert on task_events
  for each row execute function same_workspace('task_id', 'tasks');
create trigger templates_same_workspace before insert or update on templates
  for each row execute function same_workspace('base_template_id', 'templates');
create trigger documents_same_workspace before insert or update on documents
  for each row execute function same_workspace('project_id', 'projects', 'template_id', 'templates');

-- Participante precisa ser membro do workspace da reunião
drop policy mp_rw on meeting_participants;
create policy mp_rw on meeting_participants for all
  using (exists (select 1 from meetings m where m.id = meeting_id and is_member(m.workspace_id)))
  with check (exists (
    select 1 from meetings m
      join workspace_members w on w.workspace_id = m.workspace_id and w.user_id = meeting_participants.user_id
     where m.id = meeting_id and is_member(m.workspace_id)));
