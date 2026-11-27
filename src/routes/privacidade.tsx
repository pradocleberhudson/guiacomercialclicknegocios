import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/site/Section";
import { Prose } from "@/components/site/Prose";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/privacidade")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Política de privacidade — Click Negócios" },
      { name: "description", content: "Como o Click Negócios coleta, usa e protege dados pessoais, em conformidade com a LGPD." },
      { property: "og:title", content: "Política de privacidade — Click Negócios" },
      { property: "og:description", content: "Saiba como tratamos seus dados conforme a LGPD." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ogUrl("/privacidade"),
    ],
    links: [canonicalLink("/privacidade")],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="LGPD" title="Política de privacidade" />
      <Prose>
        <p>Esta política explica como o Click Negócios trata dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
        <h2>Dados que coletamos</h2>
        <ul>
          <li>Dados de conta: nome, e-mail e telefone de quem cadastra uma empresa.</li>
          <li>Dados comerciais da empresa: endereço, contatos, fotos e descrição, publicados após aprovação.</li>
          <li>Métricas agregadas de uso, como visualizações de páginas e cliques em botões de contato, sem identificar o visitante.</li>
        </ul>
        <h2>Para que usamos</h2>
        <ul>
          <li>Publicar e manter o anúncio da empresa no guia.</li>
          <li>Permitir o acesso ao painel do anunciante.</li>
          <li>Enviar comunicações comerciais apenas para quem autorizou.</li>
        </ul>
        <h2>Estatísticas de visitas</h2>
        <p>
          Usamos a ferramenta de estatísticas da Lovable, a plataforma onde o site está hospedado. Ela não usa cookies, não guarda nada no
          seu aparelho, não armazena endereços IP e não identifica visitantes. A Lovable coleta esses dados para nós. A{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">política de privacidade da Lovable</a> explica como
          ela trata essas informações.
        </p>
        <p>
          São registrados: as páginas visitadas, de onde o visitante veio, país, navegador, sistema operacional e tipo de aparelho, o tempo
          de permanência, a velocidade de carregamento das páginas, erros e os cliques em botões e links. Os dados detalhados ficam
          guardados por 90 dias e os resumos diários por um ano.
        </p>
        <p>
          Registramos os cliques somente depois que você aceita no aviso de cookies. Se o seu navegador envia o sinal Global Privacy
          Control, nunca registramos cliques. Sua escolha fica salva no navegador por 6 meses quando você rejeita e por 12 meses quando
          aceita, e pode ser alterada a qualquer momento em “Configurações de cookies”, no rodapé.
        </p>
        <p>
          Contamos estatísticas básicas de visita para todos os visitantes, qualquer que seja a escolha no aviso de cookies: páginas
          visitadas, tempo na página, velocidade e erros. Isso não usa cookies e não identifica você.
        </p>
        <h2>Cookies e armazenamento no navegador</h2>
        <ul>
          <li>
            Nosso provedor de hospedagem define um cookie estritamente necessário. Ele garante que todas as páginas que você abre venham da
            mesma versão do site. Não contém informações sobre você e expira em até 7 dias.
          </li>
          <li>Quando você entra na sua conta, o navegador guarda os dados da sessão para manter você conectado.</li>
          <li>Sua resposta ao aviso de cookies fica salva no próprio navegador.</li>
        </ul>
        <h2>Serviços de terceiros</h2>
        <ul>
          <li>Google Fonts: as fontes do site são carregadas dos servidores do Google, que recebem o endereço IP do seu navegador.</li>
          <li>Google Maps: as páginas das empresas exibem um mapa do Google, que pode definir cookies próprios e recebe seu endereço IP.</li>
          <li>Entrar com Google: se você escolher essa opção, o Google nos informa seu nome e e-mail.</li>
        </ul>
        <h2>Pagamentos</h2>
        <p>Pagamentos são processados pelo Mercado Pago. Não armazenamos dados de cartão.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento pelo WhatsApp informado no rodapé.</p>
      </Prose>
    </>
  );
}
