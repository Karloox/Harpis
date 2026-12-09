// Migrações + RLS num Postgres em memória (PGlite), com o mínimo do Supabase simulado.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const dir = new URL("../supabase/migrations/", import.meta.url);
const db = new PGlite();

// Os "default privileges" liberam tudo, como nos projetos antigos do Supabase:
// assim os testes provam que a migração revoga, e não só que concede.
const stub = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text,
                           raw_user_meta_data jsonb not null default '{}',
                           email_confirmed_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
  create publication supabase_realtime;
`;

/** Roda um comando como o usuário (uid) ou como anon (uid = null). */
async function as(uid, sql, params) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  await db.exec(`set role ${uid ? "authenticated" : "anon"}`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}
const one = async (uid, sql, params) => (await as(uid, sql, params))[0];
const denied = (promise, re = /row-level security|permission denied|outro workspace|não é membro/) =>
  assert.rejects(promise, re);

async function user(email, name = email?.split("@")[0] ?? "Sem e-mail") {
  const { rows } = await db.query(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, { full_name: name }],
  );
  return rows[0].id;
}

/** Workspace com um item de cada tipo. */
async function world(uid, name) {
  const w = { uid };
  w.ws = (await one(uid, "select create_workspace($1) id", [name])).id;
  const ins = async (table, cols) => {
    const keys = Object.keys(cols);
    return (await one(uid,
      `insert into ${table} (${keys}) values (${keys.map((_, i) => "$" + (i + 1))}) returning id`,
      Object.values(cols))).id;
  };
  w.project = await ins("projects", { workspace_id: w.ws, name: "Projeto", created_by: uid });
  w.meeting = await ins("meetings", {
    workspace_id: w.ws, project_id: w.project, title: "Reunião", starts_at: "2026-12-07T12:00:00Z", created_by: uid,
  });
  w.decision = await ins("decisions", { workspace_id: w.ws, meeting_id: w.meeting, text: "Decidido" });
  w.step = await ins("next_steps", { workspace_id: w.ws, meeting_id: w.meeting, text: "Fazer algo" });
  w.task = await ins("tasks", { workspace_id: w.ws, project_id: w.project, title: "Tarefa" });
  w.document = await ins("documents", { workspace_id: w.ws, project_id: w.project, title: "Documento" });
  w.template = (await one(uid, "select id from templates where workspace_id = $1 limit 1", [w.ws])).id;
  return w;
}

const sha = (token) => createHash("sha256").update(token).digest("hex");
const invite = async (w, email, extra = "", by = w.uid) => {
  const token = randomBytes(32).toString("base64url");
  const row = await one(w.uid, `insert into invites (workspace_id, email, invited_by, token_hash${extra && ", " + extra.split("=")[0]})
              values ($1, $2, $3, $4${extra && ", " + extra.split("=")[1]}) returning id`, [w.ws, email, by, sha(token)]);
  return { ...row, token };
};

let ana, bia, A, B;
before(async () => {
  await db.exec(stub);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(new URL(f, dir), "utf8"));
  }
  ana = await user("ana@a.com", "Ana");
  bia = await user("bia@b.com", "Bia");
  A = await world(ana, "Alfa");
  B = await world(bia, "Beta");
});

test("create_workspace: autor vira Dono e recebe os 3 modelos", async () => {
  assert.equal((await one(ana, "select role from workspace_members where workspace_id = $1", [A.ws])).role, "owner");
  assert.equal((await as(ana, "select 1 from templates where workspace_id = $1", [A.ws])).length, 3);
});

test("RN-004: não lê nem escreve no workspace alheio", async () => {
  for (const t of ["workspaces", "projects", "meetings", "decisions", "next_steps", "tasks", "documents", "task_events"]) {
    const col = t === "workspaces" ? "id" : "workspace_id";
    assert.deepEqual(await as(ana, `select 1 from ${t} where ${col} = $1`, [B.ws]), [], t);
  }
  assert.deepEqual(await as(ana, "select 1 from profiles where id = $1", [bia]), []);
  assert.deepEqual(await as(ana, "update tasks set title = 'invadida' where id = $1 returning id", [B.task]), []);
  assert.deepEqual(await as(ana, "delete from projects where id = $1 returning id", [B.project]), []);
  await denied(as(ana, "insert into projects (workspace_id, name, created_by) values ($1, 'Intruso', $2)", [B.ws, ana]));
});

test("anon não acessa tabelas nem funções, só get_invite", async () => {
  await denied(as(null, "select 1 from workspaces"), /permission denied/);
  await denied(as(null, "select 1 from templates"), /permission denied/);
  for (const call of [
    "create_workspace('Xis')", "accept_invite('x')", "publish_document(gen_random_uuid())",
    "create_task_from_next_step(gen_random_uuid())", "create_tasks_from_meeting(gen_random_uuid())",
    "is_member(gen_random_uuid())", "is_owner(gen_random_uuid())",
  ]) await denied(as(null, `select ${call}`), /permission denied for function/);
});

test("privilégios mínimos: histórico imutável e só o papel do membro muda", async () => {
  await denied(as(ana, "update task_events set payload = '{}'"), /permission denied/);
  await denied(as(ana, "delete from task_events"), /permission denied/);
  await denied(as(ana, "delete from document_versions"), /permission denied/);
  // sem isto, um Dono trocaria o user_id e colocaria um estranho sem convite
  await denied(as(ana, "update workspace_members set user_id = $1 where workspace_id = $2", [bia, A.ws]), /permission denied/);
  await as(ana, "update workspace_members set role = 'owner' where workspace_id = $1", [A.ws]);
});

test("referências a outro workspace são recusadas", async () => {
  const attacks = [
    ["meetings.project_id", `insert into meetings (workspace_id, project_id, title, starts_at, created_by)
        values ('${A.ws}', '${B.project}', 'Xis', now(), '${ana}')`],
    ["tasks.project_id", `insert into tasks (workspace_id, project_id, title) values ('${A.ws}', '${B.project}', 'Xis')`],
    ["tasks.project_id update", `update tasks set project_id = '${B.project}' where id = '${A.task}'`],
    ["tasks.origin_id", `insert into tasks (workspace_id, project_id, title, origin_type, origin_id)
        values ('${A.ws}', '${A.project}', 'Xis', 'meeting', '${B.meeting}')`],
    ["documents.project_id", `insert into documents (workspace_id, project_id, title) values ('${A.ws}', '${B.project}', 'Xis')`],
    ["documents.template_id", `update documents set template_id = '${B.template}' where id = '${A.document}'`],
    ["templates.base_template_id", `update templates set base_template_id = '${B.template}' where id = '${A.template}'`],
    ["decisions.meeting_id", `insert into decisions (workspace_id, meeting_id, text) values ('${A.ws}', '${B.meeting}', 'Xis')`],
    ["next_steps.meeting_id", `insert into next_steps (workspace_id, meeting_id, text) values ('${A.ws}', '${B.meeting}', 'Xis')`],
    ["next_steps.decision_id", `update next_steps set decision_id = '${B.decision}' where id = '${A.step}'`],
    ["next_steps.task_id", `update next_steps set task_id = '${B.task}' where id = '${A.step}'`],
    ["task_events.task_id", `insert into task_events (workspace_id, task_id, kind) values ('${A.ws}', '${B.task}', 'comment')`],
    ["tasks.assignee_id", `update tasks set assignee_id = '${bia}' where id = '${A.task}'`],
    ["next_steps.assignee_id", `update next_steps set assignee_id = '${bia}' where id = '${A.step}'`],
    ["meeting_participants.user_id", `insert into meeting_participants values ('${A.meeting}', '${bia}')`],
  ];
  const passed = [];
  for (const [name, sql] of attacks) {
    try { await denied(as(ana, sql)); } catch { passed.push(name); }
  }
  assert.deepEqual(passed, []);
  await as(ana, "insert into meeting_participants values ($1, $2)", [A.meeting, ana]);
});

test("quem é Dono dos dois não move itens entre workspaces", async () => {
  const eva = await user("eva@e.com");
  const x = await world(eva, "Xis um");
  const y = await world(eva, "Xis dois");
  await denied(as(eva, "update projects set workspace_id = $1, name = 'Movido' where id = $2", [y.ws, x.project]));
});

test("exclusão definitiva em cascata continua funcionando", async () => {
  const w = await world(await user("caio@c.com"), "Cascata");
  await as(w.uid, "update next_steps set decision_id = $1, task_id = $2 where id = $3", [w.decision, w.task, w.step]);
  for (const [table, id] of [["meetings", w.meeting], ["projects", w.project]]) {
    await as(w.uid, `update ${table} set deleted_at = now() where id = $1`, [id]);
    assert.equal((await as(w.uid, `delete from ${table} where id = $1 returning id`, [id])).length, 1, table);
  }
  await as(w.uid, "delete from workspaces where id = $1", [w.ws]);
});

test("accept_invite: válido, usado, expirado, revogado, e-mail errado ou ausente", async () => {
  const davi = await user("Davi@d.com");
  const ok = await invite(A, "davi@d.com");
  const accept = (uid, token) => as(uid, "select accept_invite($1)", [token]);

  await assert.rejects(accept(bia, ok.token), /outro e-mail/);
  await assert.rejects(accept(await user(null), ok.token), /outro e-mail/); // login anônimo ou por telefone
  await accept(davi, ok.token);
  assert.equal((await one(davi, "select role from workspace_members where user_id = $1", [davi])).role, "member");
  await assert.rejects(accept(davi, ok.token), /já usado/);

  const old = await invite(A, "davi@d.com", "expires_at=now() - interval '1 minute'");
  await assert.rejects(accept(davi, old.token), /expirado/);
  const gone = await invite(A, "davi@d.com", "revoked_at=now()");
  await assert.rejects(accept(davi, gone.token), /inválido/);
  await assert.rejects(accept(davi, "00000000-0000-0000-0000-000000000000"), /inválido/);
});

test("get_invite: só o necessário para T-05, também para anon", async () => {
  const get = (token, uid = null) => as(uid, "select * from get_invite($1)", [token]);
  const row = { workspace_name: "Alfa", workspace_logo_url: null, inviter_name: "Ana", email: "z@z.com" };

  const fresh = await invite(A, "z@z.com");
  assert.deepEqual(await get(fresh.token), [{ ...row, status: "valid" }]);
  assert.deepEqual(await get(fresh.token, bia), [{ ...row, status: "valid" }]);
  for (const [status, extra] of [
    ["used", "accepted_at=now()"], ["revoked", "revoked_at=now()"], ["expired", "expires_at=now() - interval '1 day'"],
  ]) assert.equal((await get((await invite(A, "z@z.com", extra)).token))[0].status, status);
  assert.deepEqual(await get("00000000-0000-0000-0000-000000000000"), []);

  // invited_by forjado não revela o nome de quem não é do workspace
  const forged = await invite(A, "z@z.com", "", bia);
  assert.equal((await get(forged.token))[0].inviter_name, null);
});

test("create_task_from_next_step e origem imutável (RN-010, RN-013)", async () => {
  const convert = (uid = ana) => one(uid, "select create_task_from_next_step($1) id", [A.step]);
  await assert.rejects(convert(), /responsável/);
  await as(ana, "update next_steps set assignee_id = $1 where id = $2", [ana, A.step]);
  await assert.rejects(convert(), /prazo/);
  await as(ana, "update next_steps set due_date = '2026-12-10' where id = $1", [A.step]);
  await assert.rejects(convert(bia), /não encontrado/);

  const { id } = await convert();
  assert.equal((await convert()).id, id); // não duplica
  const task = await one(ana, "select origin_type, origin_id, project_id, status from tasks where id = $1", [id]);
  assert.deepEqual(task, { origin_type: "meeting", origin_id: A.meeting, project_id: A.project, status: "todo" });

  await assert.rejects(as(ana, "update tasks set origin_type = 'manual', origin_id = null where id = $1", [id]), /origem/);
  await assert.rejects(as(ana, "update tasks set origin_id = $1 where id = $2", [A.decision, id]), /origem/);

  await as(ana, "update next_steps set task_id = null, decision_id = $1 where id = $2", [A.decision, A.step]);
  assert.equal((await one(ana, "select create_tasks_from_meeting($1) n", [A.meeting])).n, 1);
  assert.equal((await one(ana, "select count(*)::int n from tasks where origin_id = $1", [A.decision])).n, 1);
});

test("publish_document e volta para rascunho (RN-020)", async () => {
  const publish = (uid = ana) => one(uid, "select publish_document($1, 'nota') v", [A.document]);
  const state = () => one(ana, "select status, version_major, version_minor from documents where id = $1", [A.document]);
  await assert.rejects(publish(bia), /não encontrado/);
  assert.equal((await publish()).v, "1.0");
  assert.deepEqual(await state(), { status: "published", version_major: 1, version_minor: 0 });
  await as(ana, "update documents set title = 'Novo título' where id = $1", [A.document]);
  assert.deepEqual(await state(), { status: "draft", version_major: 1, version_minor: 1 });
  assert.equal((await publish()).v, "2.0");
  assert.deepEqual(await as(bia, "select 1 from document_versions where document_id = $1", [A.document]), []);
});

test("T-23: e-mails só para membros; quem sai deixa de ser responsável", async () => {
  const dona = await user("dona@c.com");
  const caio = await user("caio@c.com");
  const C = await world(dona, "Gama");
  const { token } = await invite(C, "caio@c.com");
  await as(caio, "select accept_invite($1)", [token]);

  const emails = await as(caio, "select email from member_emails($1) order by email", [C.ws]);
  assert.deepEqual(emails.map((r) => r.email), ["caio@c.com", "dona@c.com"]);
  assert.equal((await as(bia, "select * from member_emails($1)", [C.ws])).length, 0);
  await denied(as(null, "select * from member_emails($1)", [C.ws]));

  await as(dona, "update tasks set assignee_id = $1 where id = $2", [caio, C.task]);
  await as(dona, "update next_steps set assignee_id = $1 where id = $2", [caio, C.step]);
  await as(dona, "delete from workspace_members where workspace_id = $1 and user_id = $2", [C.ws, caio]);
  for (const [table, id] of [["tasks", C.task], ["next_steps", C.step]]) {
    assert.equal((await one(dona, `select assignee_id from ${table} where id = $1`, [id])).assignee_id, null);
  }

  // excluir o workspace com tarefa atribuída não pode esbarrar no gatilho
  await as(dona, "update tasks set assignee_id = $1 where id = $2", [dona, C.task]);
  await as(dona, "delete from workspaces where id = $1", [C.ws]);
});

test("convite exige e-mail confirmado", async () => {
  const eva = await user("eva@x.com");
  await db.query("update auth.users set email_confirmed_at = null where id = $1", [eva]);
  const { token } = await invite(A, "eva@x.com");
  await assert.rejects(as(eva, "select accept_invite($1)", [token]), /Confirme seu e-mail/);
});

test("histórico não aceita autor em nome de outra pessoa", async () => {
  await denied(as(ana, "insert into task_events (workspace_id, task_id, actor_id, kind) values ($1, $2, $3, 'comment')", [A.ws, A.task, bia]));
  await denied(as(ana, "insert into decision_history (decision_id, old_text, changed_by) values ($1, 'x', $2)", [A.decision, bia]));
  await denied(as(ana, "insert into document_versions (document_id, version, title, content, published_by) values ($1, '9.0', 'x', '{}', $2)", [A.document, bia]));
  await as(ana, "insert into task_events (workspace_id, task_id, kind) values ($1, $2, 'comment')", [A.ws, A.task]);
});

test("logo do workspace só aceita PNG embutido", async () => {
  await assert.rejects(as(ana, "update workspaces set logo_url = 'https://evil.example/x.png' where id = $1", [A.ws]), /logo_url_png/);
  await as(ana, "update workspaces set logo_url = 'data:image/png;base64,AAAA' where id = $1", [A.ws]);
});

test("convite: o banco guarda só o hash", async () => {
  const { id, token } = await invite(A, "h@h.com");
  const row = await one(ana, "select * from invites where id = $1", [id]);
  assert.equal(row.token, undefined);
  assert.equal(row.token_hash, sha(token));
  assert.deepEqual(await as(null, "select * from get_invite($1)", [row.token_hash]), []); // o hash não serve como link
});

test("código da empresa: aleatório, único e imutável", async () => {
  const code = async (uid, ws) => (await one(uid, "select code from workspaces where id = $1", [ws])).code;
  const [a, b] = [await code(ana, A.ws), await code(bia, B.ws)];
  assert.match(a, /^[0-9a-f]{20}$/);
  assert.notEqual(a, b);
  await assert.rejects(as(ana, "update workspaces set code = 'meu-codigo' where id = $1", [A.ws]), /não pode ser alterado/);
});

/** Workspace com uma Dona (w.uid) e um Membro. */
async function team(name) {
  const dona = await user(`dona.${name}@t.com`), membro = await user(`membro.${name}@t.com`);
  const w = await world(dona, name);
  const { token } = await invite(w, `membro.${name}@t.com`);
  await as(membro, "select accept_invite($1)", [token]);
  return { ...w, membro };
}
const changed = async (uid, sql, params) => (await as(uid, sql + " returning 1", params)).length;
const trash = (uid, table, id) => changed(uid, `update ${table} set deleted_at = now() where id = $1`, [id]);
const restore = (uid, table, id) => changed(uid, `update ${table} set deleted_at = null, deleted_by = null where id = $1`, [id]);

test("RN-002: só o Dono arquiva, exclui ou restaura projeto", async () => {
  const w = await team("papeis");
  const only = /Só o Dono/;
  await assert.rejects(as(w.membro, "update projects set archived_at = now() where id = $1", [w.project]), only);
  await assert.rejects(trash(w.membro, "projects", w.project), only);
  assert.equal(await changed(w.membro, "update projects set name = 'Renomeado' where id = $1", [w.project]), 1);
  assert.equal(await trash(w.uid, "projects", w.project), 1);
  await assert.rejects(restore(w.membro, "projects", w.project), only);
  assert.equal(await restore(w.uid, "projects", w.project), 1);
});

test("lixeira: restaura quem excluiu ou o Dono; autor da exclusão não é forjável", async () => {
  const w = await team("lixeira");
  for (const [table, id] of [["tasks", w.task], ["meetings", w.meeting], ["documents", w.document]]) {
    assert.equal(await trash(w.uid, table, id), 1, table);
    await assert.rejects(restore(w.membro, table, id), /quem excluiu ou o Dono/);
    await assert.rejects(as(w.membro, `update ${table} set deleted_by = $1 where id = $2`, [w.membro, id]), /quem excluiu ou o Dono/);
    assert.equal(await restore(w.uid, table, id), 1);
    await as(w.membro, `update ${table} set deleted_at = now(), deleted_by = $1 where id = $2`, [w.uid, id]);
    assert.equal((await one(w.uid, `select deleted_by from ${table} where id = $1`, [id])).deleted_by, w.membro, table);
    assert.equal(await restore(w.membro, table, id), 1);
  }
});

test("exclusão definitiva: só o Dono, e só o que está na lixeira", async () => {
  const w = await team("definitiva");
  for (const [table, id] of [["tasks", w.task], ["documents", w.document], ["meetings", w.meeting], ["projects", w.project]]) {
    const wipe = (uid) => changed(uid, `delete from ${table} where id = $1`, [id]);
    assert.equal(await wipe(w.uid), 0, table + " fora da lixeira");
    await trash(w.uid, table, id);
    assert.equal(await wipe(w.membro), 0, table + " por Membro");
    assert.equal(await wipe(w.uid), 1, table);
  }
});

test("RN-006: projeto arquivado é somente leitura no banco", async () => {
  const w = await team("arquivo");
  await as(w.uid, "update next_steps set assignee_id = $1 where id = $2", [w.membro, w.step]);
  await as(w.uid, "update tasks set assignee_id = $1 where id = $2", [w.membro, w.task]);
  await as(w.uid, "update projects set archived_at = now() where id = $1", [w.project]);

  for (const uid of [w.membro, w.uid]) {
    for (const [table, id, set] of [
      ["tasks", w.task, "title = 'Mudou'"], ["meetings", w.meeting, "title = 'Mudou'"],
      ["documents", w.document, "title = 'Mudou'"], ["decisions", w.decision, "text = 'Mudou'"],
      ["next_steps", w.step, "text = 'Mudou'"],
    ]) assert.equal(await changed(uid, `update ${table} set ${set} where id = $1`, [id]), 0, table);
    assert.equal(await changed(uid, "delete from decisions where id = $1", [w.decision]), 0);
  }
  for (const sql of [
    `insert into tasks (workspace_id, project_id, title) values ('${w.ws}', '${w.project}', 'Nova')`,
    `insert into documents (workspace_id, project_id, title) values ('${w.ws}', '${w.project}', 'Novo')`,
    `insert into meetings (workspace_id, project_id, title, starts_at, created_by) values ('${w.ws}', '${w.project}', 'Nova', now(), '${w.uid}')`,
    `insert into decisions (workspace_id, meeting_id, text) values ('${w.ws}', '${w.meeting}', 'Nova')`,
    `insert into next_steps (workspace_id, meeting_id, text) values ('${w.ws}', '${w.meeting}', 'Novo passo')`,
    `insert into meeting_participants values ('${w.meeting}', '${w.uid}')`,
    `insert into task_checklist_items (task_id, text) values ('${w.task}', 'Item')`,
    `insert into task_events (workspace_id, task_id, kind) values ('${w.ws}', '${w.task}', 'comment')`,
  ]) await denied(as(w.uid, sql));
  await assert.rejects(as(w.membro, "update projects set name = 'Mudou' where id = $1", [w.project]), /arquivado/);

  // Remover a pessoa continua funcionando, e o Dono ainda pode excluir e reativar.
  assert.equal(await changed(w.uid, "delete from workspace_members where user_id = $1", [w.membro]), 1);
  assert.equal((await one(w.uid, "select assignee_id from tasks where id = $1", [w.task])).assignee_id, null);
  assert.equal(await changed(w.uid, "update projects set archived_at = null where id = $1", [w.project]), 1);
  assert.equal(await changed(w.uid, "update tasks set title = 'Voltou' where id = $1", [w.task]), 1);
});

test("RN-009: só o autor ou o Dono reabre a reunião", async () => {
  const w = await team("reabrir");
  const set = (uid, status) => changed(uid, "update meetings set status = $1 where id = $2", [status, w.meeting]);
  assert.equal(await set(w.membro, "done"), 1);
  await assert.rejects(set(w.membro, "in_progress"), /autor ou o Dono/);
  await assert.rejects(as(w.membro, "update meetings set created_by = $1 where id = $2", [w.membro, w.meeting]), /autor/);
  assert.equal(await set(w.uid, "in_progress"), 1);
});

test("reunião nova (Dono e Membro) aparece na lista depois de criada com participantes", async () => {
  const w = await team("lista");
  for (const uid of [w.uid, w.membro]) {
    const [m] = await as(uid, `insert into meetings (workspace_id, project_id, title, starts_at, status, agenda, created_by)
      values ($1, $2, 'Nova', now() + interval '1 day', 'scheduled', '[]', $3) returning id`, [w.ws, w.project, uid]);
    await as(uid, "insert into meeting_participants (meeting_id, user_id) values ($1, $2), ($1, $3)", [m.id, w.uid, w.membro]);
    const rows = await as(uid, `select m.id, p.name, (select count(*) from meeting_participants x where x.meeting_id = m.id)::int as n
      from meetings m join projects p on p.id = m.project_id
      where m.workspace_id = $1 and m.deleted_at is null and p.deleted_at is null and m.id = $2`, [w.ws, m.id]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].n, 2);
  }
});

// ---------- link de leitura da ata ----------
const done = (w) => as(w.uid, "update meetings set status = 'done' where id = $1", [w.meeting]);
const share = (uid, w, token, expires = "now() + interval '30 days'") =>
  one(uid, `insert into meeting_shares (workspace_id, meeting_id, token_hash, expires_at)
            values ($1, $2, $3, ${expires}) returning id`, [w.ws, w.meeting, sha(token)]);
const minutes = async (token) => (await one(null, "select shared_minutes($1) m", [token])).m;

test("link da ata: válido devolve só campos de exibição", async () => {
  const w = await team("link1");
  await as(w.uid, "insert into meeting_participants (meeting_id, user_id) values ($1, $2)", [w.meeting, w.membro]);
  await done(w);
  await share(w.uid, w, "abc");
  const m = await minutes("abc");
  assert.equal(m.title, "Reunião");
  assert.deepEqual(m.decisions, ["Decidido"]);
  assert.equal(m.steps[0].text, "Fazer algo");
  assert.deepEqual(m.participants, ["membro.link1"]);
  const raw = JSON.stringify(m);
  assert.ok(!raw.includes("@t.com") && !raw.includes(w.uid) && !raw.includes(w.membro));
});

test("link da ata: expirado, revogado, reaberto, excluído, projeto fora do ar e código errado devolvem null", async () => {
  const w = await team("link2");
  await done(w);
  await share(w.uid, w, "velho");
  await db.query("update meeting_shares set expires_at = now() - interval '1 minute' where token_hash = $1", [sha("velho")]);
  assert.equal(await minutes("velho"), null);
  const { id } = await share(w.uid, w, "bom");
  assert.ok(await minutes("bom"));
  assert.equal(await minutes("errado"), null);
  assert.equal(await minutes(""), null);
  await as(w.uid, "update meetings set status = 'in_progress' where id = $1", [w.meeting]);
  assert.equal(await minutes("bom"), null);
  await done(w);
  assert.ok(await minutes("bom"));
  await trash(w.uid, "meetings", w.meeting);
  assert.equal(await minutes("bom"), null);
  await restore(w.uid, "meetings", w.meeting);
  await trash(w.uid, "projects", w.project);
  assert.equal(await minutes("bom"), null);
  await restore(w.uid, "projects", w.project);
  await as(w.uid, "update projects set archived_at = now() where id = $1", [w.project]);
  assert.equal(await minutes("bom"), null);
  await as(w.uid, "update projects set archived_at = null where id = $1", [w.project]);
  await as(w.uid, "update meeting_shares set revoked_at = now() where id = $1", [id]);
  assert.equal(await minutes("bom"), null);
});

test("link da ata: só autor ou Dono cria e revoga; só revoked_at muda; só reunião concluída", async () => {
  const w = await team("link3");
  await denied(share(w.uid, w, "cedo"), /row-level security/);
  await done(w);
  await denied(share(w.membro, w, "intruso"), /row-level security/);
  const { id } = await share(w.uid, w, "ok");
  assert.equal(await changed(w.membro, "update meeting_shares set revoked_at = now() where id = $1", [id]), 0);
  assert.equal(await changed(w.uid, "update meeting_shares set revoked_at = now() where id = $1", [id]), 1);
  assert.equal(await changed(w.uid, "update meeting_shares set revoked_at = null where id = $1", [id]), 0);
  assert.equal(await minutes("ok"), null);
  await denied(share(w.uid, w, "longo", "now() + interval '1 year'"), /row-level security/);
  await denied(share(w.uid, w, "passado", "now() - interval '1 minute'"), /row-level security/);
  await denied(as(w.uid, "insert into meeting_shares (workspace_id, meeting_id, token_hash) values ($1, $2, 'curto')", [w.ws, w.meeting]), /check constraint|violates/);
  await assert.rejects(as(w.uid, "update meeting_shares set expires_at = now() + interval '1 year' where id = $1", [id]), /permission denied/);
  await denied(as(w.uid, "delete from meeting_shares where id = $1", [id]), /permission denied/);
});

test("link da ata: anon e outra empresa não leem meeting_shares", async () => {
  const w = await team("link4"), outro = await team("link5");
  await done(w);
  await share(w.uid, w, "x1");
  await denied(as(null, "select 1 from meeting_shares"), /permission denied/);
  assert.deepEqual(await as(outro.uid, "select id from meeting_shares"), []);
  assert.equal((await as(w.uid, "select id from meeting_shares")).length, 1);
  assert.deepEqual(await as(w.membro, "select id from meeting_shares"), []);
});

test("link da ata: ex-membro autor da reunião não cria nem revoga links", async () => {
  const w = await team("link6");
  const m = (await one(w.membro, `insert into meetings (workspace_id, project_id, title, starts_at, created_by)
    values ($1, $2, 'Do membro', now(), $3) returning id`, [w.ws, w.project, w.membro])).id;
  await as(w.uid, "update meetings set status = 'done' where id = $1", [m]);
  const mine = { ...w, meeting: m };
  const { id } = await share(w.membro, mine, "membro1");
  await as(w.uid, "delete from workspace_members where user_id = $1 and workspace_id = $2", [w.membro, w.ws]);
  // sem "returning": o INSERT em si precisa ser recusado, não só a leitura do resultado
  await denied(as(w.membro, "insert into meeting_shares (workspace_id, meeting_id, token_hash) values ($1, $2, $3)",
    [w.ws, m, sha("membro2")]), /row-level security/);
  assert.equal(await changed(w.membro, "update meeting_shares set revoked_at = now() where id = $1", [id]), 0);
});
