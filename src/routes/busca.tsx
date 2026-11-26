import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getFilters, searchBusinesses, type SearchInput } from "@/lib/public.functions";
import type { SortMode } from "@/lib/ranking";
import { SearchBar, fieldClass } from "@/components/site/SearchBar";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { EmptyState } from "@/components/site/Section";
import { cn } from "@/lib/utils";
import { canonicalLink, ogUrl } from "@/lib/seo";

const SORTS: Array<{ value: SortMode; label: string }> = [
  { value: "relevancia", label: "Relevância" },
  { value: "popularidade", label: "Mais procuradas" },
  { value: "recentes", label: "Mais recentes" },
];

function str(v: unknown, max = 80): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
}

export const Route = createFileRoute("/busca")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): SearchInput => {
    const out: SearchInput = {};
    const q = str(s["q"]);
    const cidade = str(s["cidade"]);
    const categoria = str(s["categoria"]);
    const sub = str(s["sub"]);
    const ordem = SORTS.find((o) => o.value === s["ordem"])?.value;
    if (q) out.q = q;
    if (cidade) out.cidade = cidade;
    if (categoria) out.categoria = categoria;
    if (sub) out.sub = sub;
    if (ordem && ordem !== "relevancia") out.ordem = ordem;
    if (s["patrocinados"] === true || s["patrocinados"] === "true") out.patrocinados = true;
    return out;
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [results, filters] = await Promise.all([searchBusinesses({ data: deps }), getFilters()]);
    return { results, ...filters };
  },
  head: ({ loaderData, match }) => {
    const s = match.search;
    const city = loaderData?.cities.find((c) => c.slug === s.cidade);
    const cat = loaderData?.categories.find((c) => c.slug === s.categoria);
    const parts = [s.q ? `"${s.q}"` : cat ? cat.name : "Empresas", city ? `em ${city.name} SP` : "na região"];
    const title = `${parts.join(" ")} — Busca | Click Negócios`;
    const description = `Resultados de busca no guia comercial Click Negócios${city ? ` para ${city.name}` : ""}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ogUrl("/busca"),
        // Filtered result lists are not standalone pages: keep them out of the index.
        { name: "robots", content: "noindex, follow" },
      ],
      links: [canonicalLink("/busca")],
    };
  },
  component: SearchPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível fazer a busca. Tente novamente.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Nada encontrado.</div>,
});

function SearchPage() {
  const { results, cities, categories } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/busca" });
  const category = categories.find((c) => c.slug === search.categoria);
  const city = cities.find((c) => c.slug === search.cidade);

  const update = (patch: { [K in keyof SearchInput]?: SearchInput[K] | undefined }) =>
    navigate({
      search: (prev) => {
        const next: Record<string, unknown> = { ...prev, ...patch };
        for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "" || next[k] === false) delete next[k];
        return next as SearchInput;
      },
    });

  const heading = [
    search.q ? `Resultados para "${search.q}"` : category ? category.name : "Todas as empresas",
    city ? `em ${city.name}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <section className="pin-pattern bg-primary">
        <div className="container-page py-10">
          <h1 className="text-2xl font-extrabold text-primary-foreground sm:text-3xl">Buscar empresas</h1>
          <SearchBar
            key={`${search.q ?? ""}|${search.cidade ?? ""}|${search.categoria ?? ""}`}
            cities={cities}
            categories={categories}
            initial={{
              ...(search.q ? { q: search.q } : {}),
              ...(search.cidade ? { cidade: search.cidade } : {}),
              ...(search.categoria ? { categoria: search.categoria } : {}),
            }}
            className="mt-5"
          />
        </div>
      </section>

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Filtros">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Ordenar por</h2>
            <select
              value={search.ordem ?? "relevancia"}
              onChange={(e) => update({ ordem: e.target.value === "relevancia" ? undefined : (e.target.value as SortMode) })}
              className={cn(fieldClass, "mt-2 h-11")}
              aria-label="Ordenar por"
            >
              {SORTS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-sm font-medium">
            Somente patrocinados
            <Switch checked={Boolean(search.patrocinados)} onCheckedChange={(v) => update({ patrocinados: v || undefined })} />
          </label>
          {category && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Subcategoria</h2>
              <div className="mt-2 flex flex-wrap gap-2 lg:flex-col">
                <button
                  onClick={() => update({ sub: undefined })}
                  className={cn("rounded-lg px-3 py-2 text-left text-sm", !search.sub ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent")}
                >
                  Todas
                </button>
                {category.subcategories.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => update({ sub: s.slug })}
                    className={cn(
                      "rounded-lg px-3 py-2 text-left text-sm",
                      search.sub === s.slug ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent",
                    )}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Cidade</h2>
            <div className="mt-2 flex flex-wrap gap-2 lg:flex-col">
              <button
                onClick={() => update({ cidade: undefined })}
                className={cn("rounded-lg px-3 py-2 text-left text-sm", !search.cidade ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent")}
              >
                Todas
              </button>
              {cities.map((c) => (
                <button
                  key={c.id}
                  onClick={() => update({ cidade: c.slug })}
                  className={cn(
                    "rounded-lg px-3 py-2 text-left text-sm",
                    search.cidade === c.slug ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent",
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold sm:text-2xl">{heading}</h2>
            <p className="text-sm text-muted-foreground">
              {results.length} {results.length === 1 ? "empresa encontrada" : "empresas encontradas"}
            </p>
          </div>
          {results.length ? (
            <div className="[&>div]:xl:grid-cols-3">
              <BusinessGrid items={results} />
            </div>
          ) : (
            <EmptyState
              title="Nenhuma empresa encontrada"
              description="Tente outras palavras, remova algum filtro ou procure em todas as cidades."
            >
              <Button asChild variant="outline"><Link to="/busca">Limpar filtros</Link></Button>
              <Button asChild variant="cta"><Link to="/anuncie">Cadastrar uma empresa</Link></Button>
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
