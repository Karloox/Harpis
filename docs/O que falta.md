# Harpis: o que falta

Situação em 07/12/2026, commit `55dd95f`.

## Onde estamos

- As telas T-01 a T-27 estão escritas, com o visual novo.
- O código do servidor (Server Actions) e as 6 migrações do banco já existem.
- Lint, tipos, 34 testes e build passam. O banco foi testado só em memória (PGlite).
- **Nada rodou contra um Supabase real.** As telas internas só foram vistas com dados falsos.

Por isso, o backend de amanhã é menos "escrever do zero" e mais **ligar, testar e fechar buracos**.

## 1. Ligar o Supabase (primeiro)

Você faz, no painel do Supabase:

- [ ] Criar o projeto na região São Paulo.
- [ ] No SQL Editor, rodar os 6 arquivos de `supabase/migrations/`, na ordem do nome.
- [ ] Em Authentication, manter **Confirm email** ligado e ligar **Secure password change**.
- [ ] Adicionar `http://localhost:3000/auth/callback**` às URLs de redirecionamento.
- [ ] Ativar o login com Google (precisa de credenciais no Google Cloud). Pode ficar para depois.
- [ ] Copiar `.env.example` para `.env.local` e preencher a URL, a chave pública e `RECOVERY_SECRET`.

Nunca cole chaves ou senhas no chat, e não use a chave `service_role` no app.

## 2. Testar o fluxo de verdade

- [ ] Criar conta, confirmar o e-mail e passar pelo onboarding.
- [ ] Convidar uma segunda pessoa e aceitar o convite.
- [ ] Criar uma reunião, registrar decisões e transformar próximos passos em tarefas.
- [ ] Arrastar tarefas no quadro e abrir o detalhe de uma.
- [ ] Criar um documento, publicar a versão 1.0 e exportar em PDF.
- [ ] Duas pessoas editando a mesma ata ao mesmo tempo (tempo real).
- [ ] Redefinir e trocar a senha.
- [ ] Um segundo workspace **não** enxerga nada do primeiro.
- [ ] Rodar os avisos de segurança do Supabase (Advisors).

## 3. Backend que ainda falta

### Segurança

As permissões por papel, o projeto arquivado, a reabertura de reunião e a lixeira são impostas pelo banco desde a migração 000006.

- [ ] Excluir uma decisão de reunião concluída apaga também o histórico dela (RN-009 e RN-012).
- [ ] Rodar os avisos de segurança do Supabase (Advisors).

### Funções

- [ ] Apagar de vez a lixeira depois de 30 dias (RN-026), com uma tarefa agendada no banco.
- [ ] Aplicar a migração 007 (link de leitura da ata) no Supabase e testar o link em aba anônima.
- [ ] Informar o canal de contato (e-mail) nos Termos e na Privacidade antes do lançamento; a LGPD exige um canal para o titular dos dados. Pedir revisão de um advogado nos dois textos.
- [ ] Enviar o convite por e-mail. Hoje o Dono copia o link.
- [ ] Configurar um serviço de e-mail próprio no Supabase. O padrão tem limite baixo de envios.
- [ ] Guardar logos, fotos e imagens de documentos no Storage. Hoje ficam dentro do banco, e cada documento aceita cerca de 850 KB de imagens.

### Limitações conhecidas

- [ ] Na pauta, duas pessoas editando tópicos diferentes se sobrescrevem (vale a última gravação).
- [ ] Correções em próximos passos de reunião concluída não ficam no histórico (RN-009); só as de decisões.
- [ ] O cadastro inicial não é uma operação única: se um passo falhar, o workspace pode ficar pela metade.
- [ ] A reordenação do quadro grava um cartão por vez.

## 4. Interface

- [ ] Conferir no navegador: configurações, editor de documento, visão geral do projeto e janelas modais.
- [ ] Conferir no celular: quadro, ata, projetos e documentos.
- [ ] Escrever os Termos, a Política de Privacidade e a Ajuda (hoje estão marcados como pendentes).

## 5. Publicar

- [ ] Criar o projeto na Vercel ligado ao repositório.
- [ ] Cadastrar as 3 variáveis do `.env.local`.
- [ ] Adicionar o endereço publicado às URLs de redirecionamento do Supabase.

## 6. Produto (decisões suas)

- [ ] Suas notas colocam a fase atual como **validação**, e a tabela de entrevistas estava vazia.
- [ ] "Meu dia" já está feito, embora o escopo do MVP o deixasse para depois.
- [ ] O Harpis substitui o Trello e o Notion ou se conecta a eles no início?
- [ ] O recorte do Kanban na entrega é foto congelada, link vivo ou os dois?
- [ ] Quem aprova uma entrega, e o cliente externo entra no sistema?

## Ordem sugerida para amanhã

1. Ligar o Supabase (seção 1).
2. Testar o fluxo e corrigir o que quebrar (seção 2).
3. Levar as regras de segurança para o banco (seção 3).
