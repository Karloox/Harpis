# Empresas por link e convite pessoal

## Por quê
Separar as empresas, cada uma com seu endereço, e permitir criar uma empresa ou entrar em uma, com a maior segurança possível.

## O que muda para quem usa

**Primeira tela após criar a conta**, com duas opções:
- **Criar empresa:** os dois passos que já existem.
- **Entrar em uma empresa:** a pessoa cola o link de convite que recebeu e vai para a tela de aceite.

**Endereço por empresa:** `/e/<código>/inicio`, `/e/<código>/projetos` e assim por diante.

**Quem participa de duas ou mais empresas** troca por uma lista no menu.

**Convites:** o link completo aparece só no momento em que é criado. Depois disso, quem é dono pode cancelar o convite ou gerar um link novo, que invalida o anterior.

## Regras de segurança
- Só entra quem recebeu convite pessoal: e-mail igual ao convidado e já confirmado, uso único, validade de 7 dias.
- O código do convite tem 256 bits aleatórios. O banco guarda apenas o hash SHA-256 dele.
- O código da empresa é aleatório, não muda e **não dá acesso**. O acesso vem do login e das permissões no banco (RLS).
- Abrir o endereço de uma empresa da qual a pessoa não participa mostra "página não encontrada", igual a um endereço que não existe.
- A página de convite não envia o endereço a outros sites (`Referrer-Policy: no-referrer`).

## Caminhos considerados

| Caminho | Vantagem | Custo |
|---|---|---|
| **Rotas reais em `/e/[codigo]` (escolhido)** | A empresa vem sempre do endereço; duas abas com empresas diferentes não se misturam | Mover as telas e ajustar cerca de 70 links |
| Reescrever o endereço no `proxy.ts` | Mudança pequena | Um link interno pode levar a aba para a empresa errada |
| Subdomínio por empresa | Separação visível | Exige domínio próprio e configuração que ainda não existem |

## Implementação
- Migração `000005`: coluna de código em `workspaces` (preenchida nas empresas existentes e protegida contra alteração); `invites.token` substituído por `token_hash`; `get_invite` e `accept_invite` passam a receber o texto do código e calcular o hash. Convites pendentes continuam válidos.
- `getContext()` passa a identificar a empresa pelo endereço. O cookie `ws` serve só para escolher o destino de `/inicio` e dos endereços antigos.
- Testes em `tests/db.test.mjs`: convite com hash, e-mail diferente recusado, código da empresa imutável.
- A migração precisa rodar no Supabase junto com a troca do código.

## Fora do escopo
- Envio do convite por e-mail.
- Link único da empresa com aprovação.
- Criar uma segunda empresa por quem já tem uma.
