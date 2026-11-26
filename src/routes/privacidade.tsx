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
        <h2>Pagamentos</h2>
        <p>Pagamentos são processados pelo Mercado Pago. Não armazenamos dados de cartão.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento pelo WhatsApp informado no rodapé.</p>
      </Prose>
    </>
  );
}
