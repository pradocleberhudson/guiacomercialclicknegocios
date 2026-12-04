import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, LoaderCircle, MapPin, SearchX, Sparkles, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BusinessCard } from "@/components/site/BusinessCard";
import { fieldClass } from "@/components/site/SearchBar";
import { recommendBusinesses } from "@/lib/recommendations.functions";
import { recommendationRequestSchema, type Recommendation } from "@/lib/recommendations";

const examples = ["Quero divulgar meu negócio", "Procuro uma pousada na montanha", "Preciso de uma oficina"];

type SearchStatus = "idle" | "loading" | "done" | "error";

export function SmartSearch({ cities }: { cities: Array<{ slug: string; name: string }> }) {
  const recommend = useServerFn(recommendBusinesses);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [results, setResults] = useState<Recommendation[]>([]);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = recommendationRequestSchema.safeParse({ query, ...(city ? { cidade: city } : {}) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise sua descrição.");
      setStatus("error");
      return;
    }

    setStatus("loading");
    setError("");
    setResults([]);
    try {
      const response = await recommend({ data: parsed.data });
      if (response.status === "error") {
        setError(response.message);
        setStatus("error");
        return;
      }
      setResults(response.recommendations);
      setStatus("done");
    } catch {
      setError("Não foi possível concluir a busca inteligente agora. Tente novamente ou use a busca comum.");
      setStatus("error");
    }
  };

  return (
    <section aria-labelledby="smart-search-title" className="bg-highlight-soft/60 py-14 sm:py-16">
      <div className="container-page">
        <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div>
            <p className="eyebrow">Busca inteligente com IA</p>
            <h2 id="smart-search-title" className="mt-3 max-w-xl text-3xl font-extrabold leading-tight text-primary sm:text-4xl">
              Conte o que você precisa. A gente encontra quem pode ajudar.
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
              Não precisa saber o nome da empresa. Descreva o produto ou serviço e compare opções aprovadas nas cidades do guia.
            </p>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Exemplos de pedido">
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={status === "loading"}
                  onClick={() => setQuery(example)}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-highlight hover:text-primary disabled:opacity-50"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={submit} noValidate className="rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-7">
            <label htmlFor="smart-query" className="mb-2 block text-sm font-semibold text-primary">
              O que você procura?
            </label>
            <Textarea
              id="smart-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={500}
              disabled={status === "loading"}
              placeholder="Ex.: Preciso de ajuda para divulgar minha empresa nas redes sociais"
              className="min-h-28 resize-none bg-background text-base"
              aria-describedby="smart-query-help"
            />
            <div className="mt-2 flex justify-between gap-4 text-xs text-muted-foreground" id="smart-query-help">
              <span>Evite informar dados pessoais.</span>
              <span>{query.length}/500</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="relative">
                <span className="sr-only">Filtrar recomendação por cidade</span>
                <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  disabled={status === "loading"}
                  className={`${fieldClass} appearance-none pl-9`}
                >
                  <option value="">Todas as cidades</option>
                  {cities.map((option) => (
                    <option key={option.slug} value={option.slug}>{option.name}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" variant="cta" size="lg" disabled={status === "loading"} className="h-12 px-6">
                {status === "loading" ? <LoaderCircle className="animate-spin" /> : <WandSparkles />}
                {status === "loading" ? "Comparando..." : "Encontrar empresas"}
              </Button>
            </div>
          </form>
        </div>

        <div aria-live="polite" aria-busy={status === "loading"}>
          {status === "loading" && (
            <p className="mt-8 flex items-center justify-center gap-2 text-sm font-medium text-primary">
              <LoaderCircle className="size-4 animate-spin" /> A IA está comparando seu pedido com os cadastros aprovados do guia.
            </p>
          )}

          {status === "error" && (
            <div role="alert" className="mt-8 rounded-2xl border border-destructive/30 bg-card p-5 text-center">
              <p className="text-sm font-medium text-foreground">{error}</p>
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link to="/busca" search={{ ...(query.trim() ? { q: query.trim().slice(0, 80) } : {}), ...(city ? { cidade: city } : {}) }}>
                  Usar busca comum <ArrowRight />
                </Link>
              </Button>
            </div>
          )}

          {status === "done" && results.length > 0 && (
            <div className="mt-10">
              <div className="mb-5 flex items-center gap-2">
                <Sparkles className="size-5 text-highlight" />
                <h3 className="text-xl font-bold text-primary">
                  {results.length === 1 ? "1 sugestão para você" : `${results.length} sugestões para você`}
                </h3>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {results.map((result) => (
                  <BusinessCard key={result.business.id} business={result.business} recommendationReason={result.reason} />
                ))}
              </div>
            </div>
          )}

          {status === "done" && results.length === 0 && (
            <div className="mt-8 rounded-2xl border border-border bg-card p-7 text-center">
              <SearchX className="mx-auto size-8 text-muted-foreground" />
              <h3 className="mt-3 text-lg font-bold text-primary">Nenhuma combinação clara encontrada</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
                Tente detalhar melhor o que precisa, escolher outra cidade ou explorar todos os cadastros na busca comum.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/busca" search={{ ...(query.trim() ? { q: query.trim().slice(0, 80) } : {}), ...(city ? { cidade: city } : {}) }}>
                  Explorar o guia <ArrowRight />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
