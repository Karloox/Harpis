import type { Metadata } from "next";

export const metadata: Metadata = { title: "Termos de Uso" };

export default function Page() {
  return (
    <>
      <div>
        <h1 className="page-title">Termos de Uso</h1>
        <p className="text-muted">Última atualização: 9 de dezembro de 2026</p>
      </div>

      <section>
        <h2>1. O que é o Harpis</h2>
        <p>
          O Harpis é um espaço de trabalho para equipes pequenas ligarem reunião, decisão, tarefa e entrega. É mantido por
          Carlos Miguel Cunha Carvalho (pessoa física), que aqui chamamos de “Harpis”. Ao criar uma conta ou usar o serviço,
          você concorda com estes termos.
        </p>
      </section>

      <section>
        <h2>2. Sua conta</h2>
        <ul>
          <li>Você precisa informar dados verdadeiros e manter sua senha em segredo. O que for feito com sua conta é de sua responsabilidade.</li>
          <li>Quem cria uma empresa no Harpis vira o Dono dela e decide quem entra, com que papel, e o que é compartilhado.</li>
          <li>Você pode sair de uma empresa ou parar de usar o serviço quando quiser.</li>
        </ul>
      </section>

      <section>
        <h2>3. Seu conteúdo</h2>
        <p>
          Reuniões, decisões, tarefas, documentos e arquivos que você coloca no Harpis continuam sendo seus (ou da sua empresa).
          Você nos autoriza apenas a guardar e exibir esse conteúdo para prestar o serviço, inclusive para os outros membros da
          sua empresa. Você é responsável por ter o direito de usar o que publica.
        </p>
      </section>

      <section>
        <h2>4. Links públicos de ata</h2>
        <p>
          O autor da reunião ou o Dono pode gerar um link que mostra a ata a quem não tem conta. Quem tem o link vê a ata até
          ele expirar ou ser revogado. Trate o link como uma senha: não o publique onde não deve. O link mostra apenas aquela
          ata, nunca outras reuniões ou dados da empresa.
        </p>
      </section>

      <section>
        <h2>5. Uso aceitável</h2>
        <p>Não use o Harpis para:</p>
        <ul>
          <li>violar a lei ou direitos de outras pessoas;</li>
          <li>enviar vírus, tentar invadir o serviço ou acessar dados que não são seus;</li>
          <li>sobrecarregar o serviço de propósito ou burlar limites e permissões.</li>
        </ul>
        <p>Podemos suspender contas que façam isso.</p>
      </section>

      <section>
        <h2>6. Lixeira e exclusão</h2>
        <p>
          Reuniões, tarefas, documentos e projetos apagados vão para a lixeira e podem ser restaurados por 30 dias; depois
          disso são removidos de vez. O Dono pode excluir a empresa inteira, e isso é definitivo.
        </p>
      </section>

      <section>
        <h2>7. Serviço em fase inicial</h2>
        <p>
          O Harpis está em desenvolvimento. Ele pode mudar, ficar fora do ar por períodos ou perder funções. Não há garantia de
          disponibilidade contínua. Faça cópia do que for crítico (por exemplo, exporte atas e documentos em PDF).
        </p>
      </section>

      <section>
        <h2>8. Responsabilidade</h2>
        <p>
          Fazemos o possível para proteger seus dados e manter o serviço funcionando, mas ele é oferecido “como está”. Na medida
          permitida pela lei, o Harpis não responde por lucros cessantes, perda de oportunidades ou danos indiretos decorrentes
          do uso ou da indisponibilidade do serviço. Nada aqui limita direitos que a lei garante a você.
        </p>
      </section>

      <section>
        <h2>9. Mudanças nestes termos</h2>
        <p>
          Podemos atualizar estes termos. Quando a mudança for relevante, avisaremos no próprio serviço. Continuar usando o
          Harpis depois do aviso significa que você aceita a nova versão.
        </p>
      </section>

      <section>
        <h2>10. Lei aplicável e contato</h2>
        <p>
          Estes termos seguem as leis do Brasil. O canal de contato do Harpis será informado nesta página antes do lançamento
          público. Como tratamos dados pessoais está na{" "}
          <a href="/privacidade" className="text-primary underline">Política de Privacidade</a>.
        </p>
      </section>
    </>
  );
}
