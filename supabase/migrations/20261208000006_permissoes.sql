-- =====================================================================
-- HARPIS · Permissões que antes só o app conferia (RN-002, RN-006,
-- RN-009 e a lixeira da RN-026). Rode depois da 000005.
-- Sem usuário logado (SQL Editor) os gatilhos não bloqueiam nada.
-- =====================================================================

-- ---------- Lixeira e projetos ----------------------------------------
create function guard_trash() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;

  if tg_table_name = 'projects' then
    if (to_jsonb(new)->>'archived_at', new.deleted_at, new.deleted_by)
         is distinct from (to_jsonb(old)->>'archived_at', old.deleted_at, old.deleted_by)
       and not is_owner(old.workspace_id) then
      raise exception 'Só o Dono pode arquivar, excluir ou restaurar projetos';
    end if;
    if to_jsonb(old)->>'archived_at' is not null and to_jsonb(new)->>'archived_at' is not null
       and (to_jsonb(new)->>'name', to_jsonb(new)->>'description')
             is distinct from (to_jsonb(old)->>'name', to_jsonb(old)->>'description') then
      raise exception 'Projeto arquivado é somente leitura';
    end if;
  elsif old.deleted_at is not null
        and (new.deleted_at, new.deleted_by) is distinct from (old.deleted_at, old.deleted_by)
        and old.deleted_by is distinct from auth.uid()
        and not is_owner(old.workspace_id) then
    raise exception 'Só quem excluiu ou o Dono pode restaurar';
  end if;

  -- quem excluiu é sempre quem está logado
  if old.deleted_at is null and new.deleted_at is not null then
    new.deleted_by := auth.uid();
  end if;
  return new;
end $$;

create trigger projects_guard_trash before update on projects
  for each row execute function guard_trash();
create trigger meetings_guard_trash before update on meetings
  for each row execute function guard_trash();
create trigger tasks_guard_trash before update on tasks
  for each row execute function guard_trash();
create trigger documents_guard_trash before update on documents
  for each row execute function guard_trash();

-- Apagar de vez: só o Dono, e só o que já está na lixeira.
-- (Cascatas, como excluir o workspace, não passam pelo RLS.)
create policy projects_purge on projects as restrictive for delete
  using (is_owner(workspace_id) and deleted_at is not null);
create policy meetings_purge on meetings as restrictive for delete
  using (is_owner(workspace_id) and deleted_at is not null);
create policy tasks_purge on tasks as restrictive for delete
  using (is_owner(workspace_id) and deleted_at is not null);
create policy documents_purge on documents as restrictive for delete
  using (is_owner(workspace_id) and deleted_at is not null);

-- ---------- RN-009: reabrir reunião -----------------------------------
create function guard_meeting() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.created_by is distinct from old.created_by then
    raise exception 'O autor da reunião não muda';
  end if;
  if old.status = 'done' and new.status <> 'done'
     and old.created_by <> auth.uid() and not is_owner(old.workspace_id) then
    raise exception 'Só o autor ou o Dono pode reabrir a reunião';
  end if;
  return new;
end $$;
create trigger meetings_guard before update on meetings
  for each row execute function guard_meeting();

-- ---------- RN-006: projeto arquivado é somente leitura ----------------
create function project_open(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projects where id = p and archived_at is null);
$$;
create function meeting_open(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from meetings x join projects p on p.id = x.project_id
                  where x.id = m and p.archived_at is null);
$$;
create function task_open(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tasks x join projects p on p.id = x.project_id
                  where x.id = t and p.archived_at is null);
$$;
revoke execute on function project_open(uuid), meeting_open(uuid), task_open(uuid) from public, anon;
grant execute on function project_open(uuid), meeting_open(uuid), task_open(uuid) to authenticated;

do $$
declare r record;
begin
  for r in select * from (values
    ('meetings',             'project_open(project_id)'),
    ('tasks',                'project_open(project_id)'),
    ('documents',            'project_open(project_id)'),
    ('decisions',            'meeting_open(meeting_id)'),
    ('next_steps',           'meeting_open(meeting_id)'),
    ('meeting_participants', 'meeting_open(meeting_id)'),
    ('task_checklist_items', 'task_open(task_id)'),
    ('task_events',          'task_open(task_id)')
  ) as v(tbl, open) loop
    execute format('create policy %I on %I as restrictive for insert with check (%s)',
                   r.tbl || '_open_insert', r.tbl, r.open);
    -- Item na lixeira passa pelo "using" para a restauração dar erro claro, e não ser ignorada.
    execute format('create policy %I on %I as restrictive for update using (%s) with check (%s)',
                   r.tbl || '_open_update', r.tbl,
                   r.open || case when r.tbl in ('meetings', 'tasks', 'documents')
                                  then ' or deleted_at is not null' else '' end,
                   r.open);
  end loop;
  -- Apagar linhas de dentro de uma reunião ou tarefa também é editar.
  for r in select * from (values
    ('decisions',            'meeting_open(meeting_id)'),
    ('next_steps',           'meeting_open(meeting_id)'),
    ('meeting_participants', 'meeting_open(meeting_id)'),
    ('task_checklist_items', 'task_open(task_id)')
  ) as v(tbl, open) loop
    execute format('create policy %I on %I as restrictive for delete using (%s)',
                   r.tbl || '_open_delete', r.tbl, r.open);
  end loop;
end $$;
