import type { Metadata } from "next";

export const metadata: Metadata = { title: "Política de Privacidade" };

export default function Page() {
  return (
    <>
      <div>
        <h1 className="page-title">Política de Privacidade</h1>
        <p className="text-muted">Última atualização: 9 de dezembro de 2026</p>
      </div>

      <section>
        <p>
          Esta página explica, em linguagem simples, quais dados o Harpis guarda, para quê, com quem ficam e quais são seus
          direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). O responsável pelos dados
          (controlador) é Carlos Miguel Cunha Carvalho, pessoa física.
        </p>
      </section>

      <section>
        <h2>1. Que dados guardamos</h2>
        <ul>
          <li><strong>Conta:</strong> nome, e-mail e senha. A senha é guardada de forma protegida pelo serviço de autenticação e nós não conseguimos lê-la.</li>
          <li><strong>Perfil (opcional):</strong> foto de perfil.</li>
          <li><strong>Conteúdo do trabalho:</strong> empresas, projetos, reuniões, atas, decisões, tarefas, comentários, documentos e imagens que você ou sua equipe criam.</li>
          <li><strong>Convites:</strong> o e-mail de quem foi convidado para uma empresa.</li>
          <li><strong>Dados técnicos de funcionamento:</strong> cookies de sessão para você continuar conectado e um cookie que lembra a última empresa que você abriu.</li>
        </ul>
        <p>Não usamos cookies de publicidade, não vendemos dados e não usamos ferramentas de rastreamento de terceiros.</p>
      </section>

      <section>
        <h2>2. Para que usamos</h2>
        <ul>
          <li>Criar sua conta e deixar você entrar (execução do serviço que você pediu).</li>
          <li>Mostrar o conteúdo aos membros da sua empresa e permitir o trabalho em equipe.</li>
          <li>Enviar mensagens necessárias, como confirmação de e-mail e recuperação de senha.</li>
          <li>Proteger o serviço contra abuso e corrigir falhas (interesse legítimo).</li>
        </ul>
      </section>

      <section>
        <h2>3. Quem vê seus dados</h2>
        <ul>
          <li><strong>Sua empresa:</strong> os membros veem o conteúdo da empresa conforme o papel de cada um (Dono ou Membro). Outras empresas nunca veem.</li>
          <li><strong>Links públicos de ata:</strong> quem recebe o link vê aquela ata, incluindo os nomes dos participantes, até o link expirar ou ser revogado. Nunca mostramos e-mails.</li>
          <li><strong>Prestadores de serviço:</strong> usamos o Supabase para banco de dados e autenticação, com os dados hospedados no Brasil (região de São Paulo), e um provedor de hospedagem para entregar o site. Eles tratam os dados só para nos prestar o serviço.</li>
        </ul>
      </section>

      <section>
        <h2>4. Por quanto tempo guardamos</h2>
        <ul>
          <li>Enquanto sua conta e sua empresa existirem.</li>
          <li>Itens apagados ficam 30 dias na lixeira e depois são removidos de vez.</li>
          <li>Se o Dono excluir a empresa, o conteúdo dela é removido.</li>
        </ul>
      </section>

      <section>
        <h2>5. Seus direitos</h2>
        <p>
          A LGPD garante a você, entre outros: confirmar que tratamos seus dados, acessá-los, corrigi-los, pedir a exclusão,
          pedir uma cópia, saber com quem compartilhamos e retirar um consentimento. Você já corrige nome e foto no seu perfil,
          e o Dono pode excluir a empresa. Para os demais pedidos, o canal de contato será informado nesta página antes do
          lançamento público.
        </p>
      </section>

      <section>
        <h2>6. Segurança</h2>
        <p>
          Cada empresa é isolada das outras no banco de dados, as senhas são protegidas, as conexões usam HTTPS e os links
          públicos têm código secreto, validade e podem ser revogados. Nenhum sistema é perfeito: se houver um incidente que
          possa afetar você, avisaremos como a lei exige.
        </p>
      </section>

      <section>
        <h2>7. Crianças</h2>
        <p>O Harpis é voltado a uso profissional e não é destinado a menores de 18 anos.</p>
      </section>

      <section>
        <h2>8. Mudanças</h2>
        <p>Se esta política mudar de forma relevante, avisaremos no serviço e atualizaremos a data no topo.</p>
      </section>

      <p className="text-muted">
        Veja também os <a href="/termos" className="text-primary underline">Termos de Uso</a>.
      </p>
    </>
  );
}
