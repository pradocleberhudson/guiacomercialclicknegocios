import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/Section";
import { Prose } from "@/components/site/Prose";
import { canonicalLink, ogUrl } from "@/lib/seo";
import { getPortalSettings } from "@/lib/public.functions";

export const Route = createFileRoute("/sobre")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Sobre o Click Negócios — Guia comercial regional" },
      { name: "description", content: "Conheça o Click Negócios, o guia que conecta consumidores e empresas do interior de São Paulo." },
      { property: "og:title", content: "Sobre o Click Negócios" },
      { property: "og:description", content: "O guia comercial que conecta você aos melhores negócios da nossa região." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/sobre"),
    ],
    links: [canonicalLink("/sobre")],
  }),
  loader: () => getPortalSettings(),
  component: AboutPage,
});

function AboutPage() {
  const settings = Route.useLoaderData();
  return (
    <>
      <PageHero eyebrow="Institucional" title="Sobre o Click Negócios" description="Sua cidade. Seus negócios. Suas oportunidades." />
      <Prose>
        {settings?.about ? <p className="whitespace-pre-line">{settings.about}</p> : <p>
          O Click Negócios é um guia comercial regional criado para aproximar moradores, visitantes e empresas de Pinhalzinho, Tuiuti,
          Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra, no interior de São Paulo.
        </p>}
        <h2>Como funciona</h2>
        <ul>
          <li>Qualquer empresa pode solicitar o cadastro gratuito.</li>
          <li>Todo cadastro é revisado pela nossa equipe antes de ser publicado.</li>
          <li>Anunciantes dos planos pagos ganham mais visibilidade, sempre com o selo “Patrocinado”.</li>
          <li>Não publicamos avaliações ou depoimentos inventados — as avaliações ficam no Google.</li>
        </ul>
        <h2>Para quem procura</h2>
        <p>Busque por nome, serviço, cidade ou categoria e fale direto com a empresa pelo WhatsApp ou telefone.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="cta"><Link to="/anuncie">Cadastrar minha empresa</Link></Button>
          <Button asChild variant="outline"><Link to="/busca">Buscar empresas</Link></Button>
        </div>
      </Prose>
    </>
  );
}
