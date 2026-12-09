# Link de leitura da ata (design curto)

## Por quê
O primeiro cliente do Harpis é uma agência pequena. O cliente da agência não entra no sistema
(decisão de 09/12/2026). A agência precisa mostrar o que foi decidido numa reunião sem criar conta
para ninguém.

## Escopo
- O visitante vê só a ata de UMA reunião: título, data/hora, projeto, participantes (só nomes),
  pauta, decisões e próximos passos (texto, responsável, prazo).
- Não-objetivos: documentos, tarefas, quadro, comentários, aprovação, convidado com login,
  versão congelada (snapshot), PDF no servidor.
- Anti-objetivo: o link nunca pode abrir mais do que aquela ata (outras reuniões, e-mails de membros,
  ids internos de usuários).

## Abordagens consideradas
- A. Link secreto que lê a ata ao vivo (escolhida pelo usuário).
- B. Cópia congelada da ata: prova imutável, mas mais código e fluxo de "atualizar link". Pode vir depois sobre o A.
- C. PDF gerado no servidor + Storage: o mais pesado, Storage ainda não existe.

## Desenho
**Banco** (migração 007)
- Tabela `meeting_shares`: `id`, `workspace_id`, `meeting_id`, `token_hash` (único, SHA-256 do código),
  `expires_at` (padrão agora + 30 dias), `revoked_at`, `created_by`, `created_at`.
  RLS: só membros da empresa leem; criar e revogar só o autor da reunião ou o dono (mesma regra de
  edição da ata); sem DELETE nem UPDATE além de `revoked_at`.
- Função `shared_minutes(token_hash text) returns jsonb`, `SECURITY DEFINER`, `search_path` fixo,
  execute liberado para `anon` e `authenticated`. Devolve a ata só se o link existe, não expirou,
  não foi revogado, e a reunião está `done` e não excluída. Devolve apenas campos de exibição
  (nomes, não ids nem e-mails). Qualquer falha devolve null (sem distinguir motivo).
- Revogar links e bloquear criação com projeto arquivado ou reunião não concluída seguem as regras
  existentes (RN-002, RN-009, `project_open`).

**App**
- `src/lib/invite-token.ts` já tem `newInviteToken` e `inviteHash`: reutilizar para o link.
- Server action em `reunioes/actions.ts`: `shareMinutes(meetingId, days)` gera o código, grava o hash
  e devolve a URL completa uma única vez; `revokeShare(shareId)`.
- Na ata concluída: botão "Compartilhar" abre um diálogo com a URL (copiar), validade (7/30/90 dias)
  e a lista de links ativos com "Revogar". O código não pode ser mostrado de novo; para outro link, gera-se outro.
- Rota pública `src/app/p/[codigo]/page.tsx` fora do `/e/...` (não está em `PRIVATE` no `proxy.ts`).
  Server component, chama a função com o hash, `notFound()` se null. `robots: noindex, nofollow`,
  `referrer: no-referrer`, `Cache-Control: no-store`. Layout leve com logo Harpis, estilos de impressão
  (o cliente usa Ctrl+P para PDF). `loading.tsx` ao lado (teste existente exige).
- Sem login, sem cookies de sessão do Supabase nessa rota além do que o proxy já faz.

## Testes
- DB (PGlite): link válido devolve a ata; expirado, revogado, reunião reaberta, reunião excluída e
  código errado devolvem null; resposta não contém e-mail nem ids de usuário; membro de outra empresa
  não cria link; Membro que não é autor não cria link; `anon` não lê `meeting_shares`.
- App: teste do `loading.tsx`; typecheck, lint e build.

## Decisões minhas (marcadas para revisão)
- Validade padrão 30 dias, opções 7/30/90 (sem "nunca expira").
- Link só funciona com a reunião concluída; reabrir suspende, concluir de novo reativa o mesmo link.
- Mostrar só nomes dos participantes (sem avatar/e-mail).

## Fica para o construtor
Texto exato do diálogo, ordem das seções na página pública, estilo de impressão.
