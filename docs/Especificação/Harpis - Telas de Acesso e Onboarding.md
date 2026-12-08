---
up: "[[Harpis - Telas Principais]]"
tipo: documento
status: rascunho
tags:
  - empresa/group-horebe
  - projeto/harpis
criado: 2026-12-07
---
# Telas de acesso e onboarding (T-01 a T-05)

**Layout comum:** página centralizada, sem barra lateral. Card branco de 400 px de largura sobre o fundo `background`, logo do Harpis acima do card e link de ajuda no rodapé.

---

## T-01 — Entrar (`/entrar`)
**Objetivo:** entrar em menos de 10 segundos.
```
            [logo] Harpis
   ┌──────────────────────────────┐
   │  Entrar                      │
   │  [ G  Continuar com Google ] │
   │  ───────── ou ─────────      │
   │  E-mail  [               ]   │
   │  Senha   [           ] 👁    │
   │              Esqueci a senha │
   │  [        Entrar         ]   │
   │  Não tem conta? Criar conta  │
   └──────────────────────────────┘
```
**Campos:** e-mail (validação de formato) e senha (com botão de mostrar e ocultar).
**Ações:**
- **Entrar:** com sucesso, vai para `/inicio`. Se o usuário ainda não tem workspace, vai para `/onboarding`.
- **Continuar com Google:** OAuth do Supabase. Na primeira vez, cria a conta e vai para `/onboarding`.
- **Esqueci a senha** → T-03. **Criar conta** → T-02.

**Estados e erros:**
- Credenciais erradas: "E-mail ou senha incorretos." (mensagem genérica, sem dizer qual dos dois).
- Muitas tentativas: "Muitas tentativas. Espere alguns minutos e tente de novo."
- Botão em estado de carregando enquanto envia.

**Critérios de aceite:**
- [ ] Enter no campo de senha envia o formulário.
- [ ] Usuário já logado que abre `/entrar` vai direto para `/inicio`.

---

## T-02 — Criar conta (`/criar-conta`)
**Campos:** nome (2 a 60 caracteres), e-mail e senha (mínimo de 8 caracteres, com barra de força).
**Ações:** **Criar conta** envia um e-mail de confirmação e mostra "Enviamos um link para seu@email.com". Também há o botão Google.
**Regras:** RN-001. Depois de confirmar o e-mail, o usuário vai para T-04.
**Critérios de aceite:**
- [ ] E-mail já cadastrado: "Esse e-mail já tem conta. Entrar?" (com link).
- [ ] Texto "Ao criar a conta você concorda com os Termos e a Política de Privacidade", com links.

---

## T-03 — Recuperar e redefinir senha (`/recuperar-senha`)
**Passo 1:** campo de e-mail e botão **Enviar link**. A resposta é sempre "Se esse e-mail tiver conta, enviamos um link", para não revelar quem tem conta.
**Passo 2** (link do e-mail): nova senha + confirmar senha → **Salvar senha** → entra direto e vai para `/inicio`.

---

## T-04 — Criar workspace (`/onboarding`)
**Objetivo:** chegar a algo útil em menos de 1 minuto, sem questionário.
```
 Passo 1 de 2  ●○
 Como se chama sua empresa ou equipe?
 [ Lummenus                       ]
 Seu papel  ( ) Gestão  ( ) Desenvolvimento  ( ) Design  ( ) Outro
                                   [Continuar]

 Passo 2 de 2  ●●
 Qual é o primeiro projeto?
 [ Samaúma                        ]
 [x] Criar uma reunião de exemplo para eu ver como funciona
 Convidar pessoas (opcional)
 [ email@exemplo.com          ] [+]
                     [Pular]  [Começar]
```
**Regras:** RN-001 (o usuário vira Dono) e RN-023 (os três modelos padrão são copiados para o workspace).
**Resultado de "Começar":**
- Cria o workspace, o projeto e, se marcado, uma reunião de exemplo já preenchida, com dois próximos passos não convertidos para o usuário testar o botão **Criar tarefa**.
- Envia os convites digitados.
- Vai para `/inicio` com um tour de 3 balões: "Aqui fica seu dia", "+ Novo cria qualquer coisa" e "Abra a reunião de exemplo".

**Critérios de aceite:**
- [ ] O papel escolhido no passo 1 é só informativo (para métricas) e não muda permissões.
- [ ] "Pular" no passo 2 cria só o workspace, com estado vazio em Meu dia.

---

## T-05 — Aceitar convite (`/convite/[token]`)
```
 [logo do workspace]
 Carlos convidou você para o workspace Lummenus
 [ Entrar e aceitar ]     ou     [ Criar conta e aceitar ]
```
**Regras:** RN-002 (entra como Membro) e RN-003 (validade).
**Estados:**
- Convite expirado: "Este convite expirou. Peça um novo a Carlos."
- Convite já usado: "Este convite já foi usado." + botão Entrar.
- Logado com outro e-mail: "Você está como ana@x.com, mas o convite é para ana@y.com." + Trocar de conta.

**Critério de aceite:**
- [ ] Depois de aceitar, vai para `/inicio` do workspace que convidou, sem passar pelo onboarding.
