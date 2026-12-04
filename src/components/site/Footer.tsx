import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Facebook, Instagram, Mail, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFilters, getPortalSettings } from "@/lib/public.functions";
import { Logo } from "./Logo";
import { openCookieSettings } from "./CookieBanner";

export const DEFAULT_WHATSAPP = "11920108262";

export function usePortalSettings() {
  return useQuery({ queryKey: ["portal-settings"], queryFn: () => getPortalSettings(), staleTime: 5 * 60_000 });
}

export function Footer() {
  const { data: settings } = usePortalSettings();
  const { data: filters } = useQuery({ queryKey: ["filters"], queryFn: () => getFilters(), staleTime: 5 * 60_000 });

  return (
    <footer className="mt-24 bg-ink text-ink-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo onDark />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-foreground/75">
            O guia comercial que conecta moradores, visitantes e empresas de Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra.
          </p>
          <p className="mt-4 font-display text-sm font-semibold text-highlight">
            {settings?.slogan ?? "Sua cidade. Seus negócios. Suas oportunidades."}
          </p>
          <div className="mt-6 space-y-2 text-sm">
            <nav aria-label="Redes sociais" className="flex flex-wrap gap-3">
              <Button asChild variant="onDark" size="icon">
                <a href={settings?.facebook || "https://www.facebook.com/clicknegociosmidia/"} target="_blank" rel="noopener noreferrer" aria-label="Facebook do Click Negócios" title="Facebook">
                  <Facebook aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="onDark" size="icon">
                <a href={settings?.instagram || "https://www.instagram.com/clicknegociosmidia/"} target="_blank" rel="noopener noreferrer" aria-label="Instagram do Click Negócios" title="Instagram">
                  <Instagram aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="onDark" size="icon">
                <a href={settings?.youtube || "https://www.youtube.com/@clicknegociosmidia-oficial"} target="_blank" rel="noopener noreferrer" aria-label="YouTube do Click Negócios" title="YouTube">
                  <Youtube aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="onDark" size="icon">
                <a href={settings?.tiktok || "https://www.tiktok.com/@clicknegociosmidia"} target="_blank" rel="noopener noreferrer" aria-label="TikTok do Click Negócios" title="TikTok">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.6 2h-3.4v13.4a3.2 3.2 0 1 1-2.7-3.2V8.8a6.6 6.6 0 1 0 6.1 6.6V8.6a8.4 8.4 0 0 0 5 1.6V6.8A5 5 0 0 1 16.6 2Z" />
                  </svg>
                </a>
              </Button>
            </nav>
            {settings?.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="flex items-center gap-2 hover:text-highlight">
                <Mail className="size-4" /> {settings.contact_email}
              </a>
            )}
          </div>
        </div>

        <FooterCol title="Cidades">
          {(filters?.cities ?? []).map((c) => (
            <Link key={c.id} to="/cidade/$slug" params={{ slug: c.slug }} className="hover:text-highlight">
              Empresas em {c.name}
            </Link>
          ))}
        </FooterCol>

        <FooterCol title="Categorias">
          {(filters?.categories ?? []).map((c) => (
            <Link key={c.id} to="/categoria/$slug" params={{ slug: c.slug }} className="hover:text-highlight">
              {c.name}
            </Link>
          ))}
        </FooterCol>

        <FooterCol title="Institucional">
          <Link to="/sobre" className="hover:text-highlight">Sobre o Click Negócios</Link>
          <Link to="/anuncie" className="hover:text-highlight">Cadastre sua empresa</Link>
          <Link to="/planos" className="hover:text-highlight">Planos e preços</Link>
          <Link to="/busca" search={{}} className="hover:text-highlight">Buscar empresas</Link>
          <Link to="/privacidade" className="hover:text-highlight">Política de privacidade</Link>
          <Link to="/termos" className="hover:text-highlight">Termos de uso</Link>
          <button type="button" onClick={openCookieSettings} className="text-left hover:text-highlight">
            Configurações de cookies
          </button>
        </FooterCol>
      </div>
      <div className="border-t border-ink-foreground/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ink-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Click Negócios. Todos os direitos reservados.</p>
          <p>Anúncios patrocinados são sempre identificados. Não publicamos avaliações inventadas.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-primary-foreground">{title}</h3>
      <div className="mt-4 flex flex-col gap-2.5 text-sm text-ink-foreground/75">{children}</div>
    </div>
  );
}
