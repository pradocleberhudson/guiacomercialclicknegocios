import { useNavigate } from "@tanstack/react-router";
import { MapPin, Search, Tag } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Option = { slug: string; name: string };

export const fieldClass =
  "h-12 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-highlight focus:ring-2 focus:ring-ring/40";

export function SearchBar({
  cities,
  categories,
  initial,
  className,
  compact = false,
}: {
  cities: Option[];
  categories: Option[];
  initial?: { q?: string; cidade?: string; categoria?: string };
  className?: string;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState(initial?.q ?? "");
  const [cidade, setCidade] = useState(initial?.cidade ?? "");
  const [categoria, setCategoria] = useState(initial?.categoria ?? "");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/busca",
      search: {
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(cidade ? { cidade } : {}),
        ...(categoria ? { categoria } : {}),
      },
    });
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className={cn(
        "grid gap-2 rounded-2xl bg-card p-2.5 shadow-lift md:grid-cols-[1.6fr_1fr_1fr_auto]",
        compact && "shadow-card",
        className,
      )}
    >
      <label className="relative">
        <span className="sr-only">Nome da empresa ou serviço</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Empresa, produto ou serviço"
          className={cn(fieldClass, "pl-9")}
          maxLength={80}
        />
      </label>
      <label className="relative">
        <span className="sr-only">Cidade</span>
        <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <select value={cidade} onChange={(e) => setCidade(e.target.value)} className={cn(fieldClass, "appearance-none pl-9")}>
          <option value="">Todas as cidades</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="relative">
        <span className="sr-only">Categoria</span>
        <Tag className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={cn(fieldClass, "appearance-none pl-9")}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" variant="cta" className="h-12 px-7 text-base">
        <Search /> Pesquisar
      </Button>
    </form>
  );
}
