-- Correções da revisão de segurança.

-- Convite: só vale para quem provou ser dono do e-mail.
create or replace function accept_invite(p_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites; usr record;
begin
  select * into inv from invites where token = p_token for update;
  if inv.id is null or inv.revoked_at is not null then raise exception 'Convite inválido'; end if;
  if inv.accepted_at is not null then raise exception 'Convite já usado'; end if;
  if inv.expires_at < now() then raise exception 'Convite expirado'; end if;
  select u.email, u.email_confirmed_at into usr from auth.users u where u.id = auth.uid();
  if lower(inv.email) is distinct from lower(usr.email) then
    raise exception 'Este convite é para outro e-mail';
  end if;
  if usr.email_confirmed_at is null then
    raise exception 'Confirme seu e-mail antes de aceitar o convite';
  end if;
  insert into workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, auth.uid(), inv.role)
  on conflict (workspace_id, user_id) do nothing;
  update invites set accepted_at = now() where id = inv.id;
  return inv.workspace_id;
end $$;

-- Histórico (RN-017, RN-012, RN-020): ninguém registra em nome de outra pessoa.
alter table task_events alter column actor_id set default auth.uid();
alter table decision_history alter column changed_by set default auth.uid();
alter table document_versions alter column published_by set default auth.uid();

drop policy te_insert on task_events;
create policy te_insert on task_events for insert
  with check (is_member(workspace_id) and actor_id = auth.uid());

drop policy dh_insert on decision_history;
create policy dh_insert on decision_history for insert
  with check (changed_by = auth.uid()
    and exists (select 1 from decisions d where d.id = decision_id and is_member(d.workspace_id)));

drop policy dv_insert on document_versions;
create policy dv_insert on document_versions for insert
  with check (published_by = auth.uid()
    and exists (select 1 from documents d where d.id = document_id and is_member(d.workspace_id)));

-- O logo aparece na página pública do convite: nada de endereço externo.
alter table workspaces add constraint logo_url_png
  check (logo_url is null or logo_url like 'data:image/png;base64,%');
