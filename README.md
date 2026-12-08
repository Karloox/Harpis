# Harpis

Da reunião à entrega, sem perder de onde cada coisa veio. Especificação em `docs/`.

## Rodar

1. Crie um projeto no [Supabase](https://supabase.com) (região São Paulo).
2. No SQL Editor, rode os arquivos de `supabase/migrations/` na ordem do nome (001 a 004).
3. Em Authentication, mantenha "Confirm email" ligado, ligue "Secure password change", ative e-mail e Google e adicione `http://localhost:3000/auth/callback**` às URLs de redirecionamento.
4. Copie `.env.example` para `.env.local` e preencha a URL e a chave pública. Nunca use a chave `service_role` aqui. Preencha também `RECOVERY_SECRET` (sem ele a redefinição de senha não funciona), com o valor gerado por `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. `npm install` e depois `npm run dev`.

## Verificar

`npm test` (regras de negócio e banco em PGlite), `npm run typecheck`, `npx eslint src tests`, `npm run build`.

## Pendências conhecidas

- RN-002, RN-006, RN-009 e as regras da lixeira são conferidas só pelo app. Uma chamada direta à API do Supabase, por um membro do workspace, passa por cima.
- Nada apaga a lixeira depois de 30 dias (RN-026); falta um job agendado.
- Convites não são enviados por e-mail: o Dono copia o link.
- Logos, fotos e imagens de documentos ficam no próprio banco; falta usar o Storage.
- Termos, privacidade e ajuda estão com texto pendente.
