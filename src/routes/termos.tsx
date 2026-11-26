import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/site/Section";
import { Prose } from "@/components/site/Prose";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/termos")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Termos de uso — Click Negócios" },
      { name: "description", content: "Regras de uso do guia comercial Click Negócios para visitantes e anunciantes." },
      { property: "og:title", content: "Termos de uso — Click Negócios" },
      { property: "og:description", content: "Condições para usar o guia e anunciar sua empresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ogUrl("/termos"),
    ],
    links: [canonicalLink("/termos")],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Institucional" title="Termos de uso" />
      <Prose>
        <h2>Cadastro de empresas</h2>
        <ul>
          <li>Qualquer empresa pode solicitar cadastro gratuito; a publicação depende de aprovação da equipe.</li>
          <li>O anunciante é responsável pela veracidade das informações e pode editar apenas os dados da própria empresa.</li>
          <li>Podemos suspender anúncios com informações falsas, conteúdo ofensivo ou que violem a lei.</li>
        </ul>
        <h2>Planos pagos</h2>
        <ul>
          <li>Os planos Destaque e Premium têm validade definida e precisam ser renovados.</li>
          <li>Um pagamento só é considerado aprovado após confirmação do Mercado Pago.</li>
        </ul>
        <h2>Avaliações</h2>
        <p>O Click Negócios não cria nem exibe avaliações inventadas. Avaliações de clientes devem ser consultadas diretamente no Google.</p>
      </Prose>
    </>
  );
}
