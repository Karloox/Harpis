-- Link de leitura da ata: o cliente de fora abre /p/<código> sem conta.
-- O banco guarda só o hash do código (como nos convites). A única porta para o visitante
-- (anon) é shared_minutes(), que devolve campos de exibição e nada mais.

create table meeting_shares (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  meeting_id   uuid not null references meetings(id) on delete cascade,
  token_hash   text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at   timestamptz not null default now() + interval '30 days',
  revoked_at   timestamptz,
  created_by   uuid not null default auth.uid() references auth.users(id),
  created_at   timestamptz not null default now()
);
create index on meeting_shares (meeting_id);

alter table meeting_shares enable row level security;

-- Só o autor da reunião ou o Dono gera ou revoga (mesma regra de reabrir a ata).
create function can_share_meeting(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from meetings x
                  where x.id = m and is_member(x.workspace_id)
                    and (x.created_by = auth.uid() or is_owner(x.workspace_id)));
$$;
revoke execute on function can_share_meeting(uuid) from public, anon;
grant execute on function can_share_meeting(uuid) to authenticated;

-- Quem gerencia o link vê os links; os demais membros não precisam saber que eles existem.
create policy shares_select on meeting_shares for select using (is_member(workspace_id) and can_share_meeting(meeting_id));
create policy shares_insert on meeting_shares for insert with check (
  created_by = auth.uid()
  and expires_at > now() and expires_at <= now() + interval '91 days'
  and can_share_meeting(meeting_id)
  and exists (select 1 from meetings x
               where x.id = meeting_id and x.workspace_id = meeting_shares.workspace_id
                 and x.status = 'done' and x.deleted_at is null)
);
create policy shares_open_insert on meeting_shares as restrictive for insert with check (meeting_open(meeting_id));
create policy shares_update on meeting_shares for update
  using (can_share_meeting(meeting_id)) with check (can_share_meeting(meeting_id));
-- Revogar é de mão única: um link revogado não volta.
create policy shares_revoke_only on meeting_shares as restrictive for update
  using (revoked_at is null) with check (revoked_at is not null);

-- Sem DELETE (revoga-se) e só revoked_at muda.
revoke all on meeting_shares from anon, authenticated;
grant select, insert on meeting_shares to authenticated;
grant update (revoked_at) on meeting_shares to authenticated;

create function shared_minutes(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', m.title,
    'starts_at', m.starts_at,
    'duration_min', m.duration_min,
    'concluded_at', m.concluded_at,
    'expires_at', s.expires_at,
    'timezone', w.timezone,
    'workspace_name', w.name,
    'project_name', p.name,
    'participants', coalesce((select jsonb_agg(pr.full_name order by pr.full_name)
                                from meeting_participants mp join profiles pr on pr.id = mp.user_id
                               where mp.meeting_id = m.id), '[]'::jsonb),
    'agenda', m.agenda,
    'decisions', coalesce((select jsonb_agg(d.text order by d.position, d.created_at)
                             from decisions d where d.meeting_id = m.id), '[]'::jsonb),
    'steps', coalesce((select jsonb_agg(jsonb_build_object(
                         'text', n.text, 'assignee', pr.full_name, 'due_date', n.due_date)
                         order by n.position, n.created_at)
                         from next_steps n left join profiles pr on pr.id = n.assignee_id
                        where n.meeting_id = m.id), '[]'::jsonb)
  )
    from meeting_shares s
    join meetings m on m.id = s.meeting_id
    join projects p on p.id = m.project_id
    join workspaces w on w.id = m.workspace_id
   where s.token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex')
     and s.revoked_at is null
     and s.expires_at > now()
     and m.status = 'done' and m.deleted_at is null
     and p.deleted_at is null and p.archived_at is null;
$$;
revoke execute on function shared_minutes(text) from public, anon, authenticated;
grant execute on function shared_minutes(text) to anon, authenticated;
