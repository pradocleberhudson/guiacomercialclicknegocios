import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, CheckCircle2, MapPinned, Store, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHomeData } from "@/lib/public.functions";
import { SearchBar } from "@/components/site/SearchBar";
import { BannerSlot, CategoryCard, CityCard, PromotionCard } from "@/components/site/Cards";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { EmptyState, SectionHeader } from "@/components/site/Section";
import { SITE_URL, absoluteUrl, canonicalLink, ogUrl } from "@/lib/seo";
import { facebookUrl, instagramUrl } from "@/lib/format";
import logoAsset from "@/assets/click-negocios-logo-horizontal.png.asset.json";

type PortalContact = { contact_whatsapp: string | null; contact_email: string | null; instagram: string | null; facebook: string | null };

/** Organization + WebSite structured data; sameAs lists only the profiles saved in the portal settings. */
function siteJsonLd(portal: PortalContact | null) {
  const sameAs = [instagramUrl(portal?.instagram ?? null), facebookUrl(portal?.facebook ?? null)].filter(Boolean);
  const phone = (portal?.contact_whatsapp ?? "").replace(/\D/g, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Click Negócios",
        url: absoluteUrl("/"),
        logo: absoluteUrl(logoAsset.url),
        slogan: "Sua cidade. Seus negócios. Suas oportunidades.",
        description: "Guia comercial de Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra (SP).",
        areaServed: ["Pinhalzinho", "Tuiuti", "Pedra Bela", "Monte Alegre do Sul", "Bragança Paulista", "Socorro", "Amparo", "Serra Negra"].map((name) => ({ "@type": "City", name })),
        ...(phone || portal?.contact_email
          ? {
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer service",
                availableLanguage: "Portuguese",
                ...(phone ? { telephone: `+55${phone}` } : {}),
                ...(portal?.contact_email ? { email: portal.contact_email } : {}),
              },
            }
          : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Click Negócios",
        url: absoluteUrl("/"),
        inLanguage: "pt-BR",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: ({ loaderData }) => ({
    meta: [
      { title: "Click Negócios — Empresas e serviços perto de você" },
      {
        name: "description",
        content:
          "Guia comercial de Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra (SP). Encontre restaurantes, pousadas, serviços, saúde e comércio local.",
      },
      { property: "og:title", content: "Click Negócios — Sua cidade. Seus negócios. Suas oportunidades." },
      {
        property: "og:description",
        content: "O guia comercial que conecta você aos melhores negócios da nossa região.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/"),
      { property: "og:image", content: absoluteUrl("/images/previa-click-negocios.jpg") },
      { name: "twitter:image", content: absoluteUrl("/images/previa-click-negocios.jpg") },
    ],
    links: [canonicalLink("/")],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(siteJsonLd(loaderData?.portal ?? null)) }],
  }),
  loader: () => getHomeData(),
  component: HomePage,
  errorComponent: ({ error }) => (
    <div className="container-page py-20 text-center" role="alert">
      Não foi possível carregar a página. {error instanceof Error ? error.message : ""}
    </div>
  ),
  notFoundComponent: () => <div className="container-page py-20 text-center">Conteúdo não encontrado.</div>,
});

function HomePage() {
  const { cities, categories, featured, popular, newest, promotions, banners, total } = Route.useLoaderData();

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-primary">
        <img
          src="/images/hero-cidade.webp"
          width={1536}
          height={1024}
          alt="Rua comercial de uma cidade do interior paulista com lojas e montanhas ao fundo"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="container-page pb-16 pt-16 sm:pb-24 sm:pt-24">
          <p className="eyebrow mb-4">Sua cidade. Seus negócios. Suas oportunidades.</p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.08] text-primary-foreground sm:text-5xl lg:text-6xl">
            Encontre empresas, produtos e serviços <span className="text-highlight">perto de você!</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-primary-foreground/85">
            O guia comercial que conecta você aos melhores negócios da nossa região.
          </p>
          <SearchBar cities={cities} categories={categories} className="mt-9 max-w-5xl" />
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-primary-foreground/80">
            <span className="inline-flex items-center gap-2"><MapPinned className="size-4 text-highlight" /> {cities.length} cidades atendidas</span>
            <span className="inline-flex items-center gap-2"><Store className="size-4 text-highlight" /> {total} empresas no guia</span>
            <span className="inline-flex items-center gap-2"><BadgeCheck className="size-4 text-highlight" /> Cadastros revisados pela equipe</span>
          </div>
        </div>
      </section>

      {/* Cities */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeader
          eyebrow="Cidades"
          title="Escolha sua cidade"
          description="Comércio, serviços e turismo de cada município em um só lugar."
          action={
            <Button asChild variant="ghost">
              <Link to="/cidades">Ver todas <ArrowRight /></Link>
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cities.map((c) => (
            <CityCard key={c.id} city={c} />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-secondary py-16 sm:py-20">
        <div className="container-page">
          <SectionHeader
            eyebrow="Categorias"
            title="O que você está procurando?"
            action={
              <Button asChild variant="ghost">
                <Link to="/categorias">Todas as categorias <ArrowRight /></Link>
              </Button>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeader
          eyebrow="Vitrine patrocinada"
          title="Empresas em destaque"
          description="Anunciantes dos planos Destaque e Premium. Anúncios patrocinados são sempre identificados."
          action={
            <Button asChild variant="ghost">
              <Link to="/destaques">Ver vitrine completa <ArrowRight /></Link>
            </Button>
          }
        />
        {featured.length ? (
          <BusinessGrid items={featured} />
        ) : (
          <EmptyState title="Ainda não há empresas em destaque" description="Seja o primeiro anunciante da sua cidade.">
            <Button asChild variant="cta"><Link to="/planos">Ver planos</Link></Button>
          </EmptyState>
        )}
      </section>

      <div className="container-page">
        <BannerSlot banners={banners} />
      </div>

      {/* Popular + new */}
      <section className="container-page grid gap-14 py-16 sm:py-20">
        <div>
          <SectionHeader eyebrow="Mais procuradas" title="Empresas mais visitadas" />
          {popular.length ? <BusinessGrid items={popular} /> : <EmptyState title="Sem dados ainda" />}
        </div>
        <div>
          <SectionHeader eyebrow="Novidades" title="Novas empresas no guia" />
          {newest.length ? <BusinessGrid items={newest} /> : <EmptyState title="Nenhuma empresa nova" />}
        </div>
      </section>

      {/* Promotions */}
      {promotions.length > 0 && (
        <section className="bg-secondary py-16 sm:py-20">
          <div className="container-page">
            <SectionHeader eyebrow="Ofertas" title="Ofertas e promoções da região" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {promotions.map((p) => (
                <PromotionCard key={p.id} promo={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="pin-pattern grid gap-8 overflow-hidden rounded-3xl bg-primary p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow">Para empresas</p>
            <h2 className="mt-2 text-3xl font-extrabold text-primary-foreground sm:text-4xl">
              Cadastre sua empresa gratuitamente
            </h2>
            <p className="mt-3 max-w-lg text-primary-foreground/80">
              Apareça para moradores e turistas que procuram o que você oferece. Comece grátis e evolua quando quiser.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="cta" size="lg"><Link to="/anuncie">Cadastrar minha empresa</Link></Button>
              <Button asChild variant="onDark" size="lg"><Link to="/planos">Comparar planos</Link></Button>
            </div>
          </div>
          <ul className="grid gap-3 text-primary-foreground/90">
            {[
              "Página própria com endereço, horários e mapa",
              "Botão direto para o seu WhatsApp",
              "Apareça nas buscas da sua cidade e categoria",
              "Painel para editar seus dados quando quiser",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3 rounded-xl bg-primary-foreground/5 p-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-highlight" /> {t}
              </li>
            ))}
            <li className="flex items-center gap-3 p-3 text-sm text-primary-foreground/70">
              <Users className="size-4" /> Todo cadastro é revisado antes de ser publicado.
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
