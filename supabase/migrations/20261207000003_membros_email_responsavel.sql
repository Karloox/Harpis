-- =====================================================================
-- HARPIS · T-23: e-mail dos membros e tarefas de quem sai do workspace.
-- Rode depois da 000002.
-- =====================================================================

-- profiles não guarda e-mail e auth.users não é legível pelo app.
-- Quem não é do workspace recebe zero linhas.
create function member_emails(p_workspace uuid)
returns table (user_id uuid, email text)
language sql stable security definer set search_path = public as $$
  select m.user_id, u.email::text
    from workspace_members m join auth.users u on u.id = m.user_id
   where m.workspace_id = p_workspace and is_member(p_workspace);
$$;
revoke execute on function member_emails(uuid) from public, anon, authenticated;
grant execute on function member_emails(uuid) to authenticated;

-- Quem sai deixa de ser responsável, na mesma transação da remoção.
create function unassign_removed_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from workspaces where id = old.workspace_id) then
    return null; -- o workspace inteiro está sendo excluído
  end if;
  update tasks set assignee_id = null
   where workspace_id = old.workspace_id and assignee_id = old.user_id;
  update next_steps set assignee_id = null
   where workspace_id = old.workspace_id and assignee_id = old.user_id;
  return null;
end $$;
create trigger workspace_members_unassign after delete on workspace_members
  for each row execute function unassign_removed_member();
