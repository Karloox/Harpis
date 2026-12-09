-- =====================================================================
-- HARPIS · Endereço próprio por empresa e convite guardado como hash.
-- Rode depois da 000004.
-- =====================================================================

-- Código do endereço /e/<code>. Identifica a empresa, não dá acesso (isso é o RLS).
alter table workspaces add column code text not null unique
  default substr(replace(gen_random_uuid()::text, '-', ''), 1, 20);

create function keep_workspace_code() returns trigger language plpgsql as $$
begin
  if new.code is distinct from old.code then
    raise exception 'O código da empresa não pode ser alterado';
  end if;
  return new;
end $$;
create trigger workspaces_keep_code before update on workspaces
  for each row execute function keep_workspace_code();

-- O banco guarda só o SHA-256 do código do convite. Links já enviados continuam valendo.
alter table invites add column token_hash text;
update invites set token_hash = encode(sha256(convert_to(token::text, 'utf8')), 'hex');
alter table invites
  alter column token_hash set not null,
  add constraint invites_token_hash_key unique (token_hash),
  add constraint invites_token_hash_hex check (token_hash ~ '^[0-9a-f]{64}$'),
  drop column token;

drop function get_invite(uuid);
create function get_invite(p_token text)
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
   where i.token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex');
$$;

drop function accept_invite(uuid);
create function accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites; usr record;
begin
  select * into inv from invites
   where token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex') for update;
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

revoke execute on function get_invite(text), accept_invite(text) from public, anon, authenticated;
grant execute on function get_invite(text) to anon, authenticated;
grant execute on function accept_invite(text) to authenticated;
