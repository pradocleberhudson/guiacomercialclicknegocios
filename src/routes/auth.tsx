import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Click Negócios" },
      { name: "description", content: "Acesse o painel do anunciante do Click Negócios." },
      { property: "og:title", content: "Entrar — Click Negócios" },
      { property: "og:description", content: "Acesse sua conta de anunciante." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"entrar" | "criar" | "recuperar">("entrar");

  useEffect(() => {
    if (user) navigate({ to: "/painel" });
  }, [user, navigate]);

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setBusy(false);
    if (error) toast.error("E-mail ou senha incorretos.");
  };

  const signUp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: String(f.get("email")),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/painel`,
        data: { full_name: String(f.get("name")), marketing_consent: f.get("marketing") === "on" },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message.includes("registered") ? "Este e-mail já tem conta." : "Não foi possível criar a conta.");
      return;
    }
    toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail.");
  };

  const recover = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    await supabase.auth.resetPasswordForEmail(String(f.get("email")), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    toast.success("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.");
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) toast.error("Não foi possível entrar com Google.");
  };

  return (
    <section className="container-page flex justify-center py-14">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-7 shadow-card sm:p-9">
        <Logo />
        <h1 className="mt-6 text-2xl font-bold">
          {mode === "recuperar" ? "Recuperar senha" : "Acesse sua conta"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Gerencie sua empresa no painel do anunciante.</p>

        {mode === "recuperar" ? (
          <form onSubmit={recover} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="r-email">E-mail</Label>
              <Input id="r-email" name="email" type="email" required autoComplete="email" />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={busy}>Enviar link</Button>
            <button type="button" onClick={() => setMode("entrar")} className="w-full text-sm text-primary hover:underline">
              Voltar para entrar
            </button>
          </form>
        ) : (
          <>
            <Button type="button" variant="outline" size="lg" className="mt-6 w-full bg-background" onClick={google}>
              <GoogleLogo /> Continuar com Google
            </Button>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
            </div>
            <Tabs value={mode} onValueChange={(v) => setMode(v as "entrar" | "criar")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="entrar">Entrar</TabsTrigger>
                <TabsTrigger value="criar">Criar conta</TabsTrigger>
              </TabsList>
              <TabsContent value="entrar">
                <form onSubmit={signIn} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">E-mail</Label>
                    <Input id="email" name="email" type="email" required autoComplete="email" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Senha</Label>
                    <Input id="password" name="password" type="password" required autoComplete="current-password" />
                  </div>
                  <Button type="submit" className="w-full" size="lg" disabled={busy}>Entrar</Button>
                  <button type="button" onClick={() => setMode("recuperar")} className="w-full text-sm text-primary hover:underline">
                    Esqueci minha senha
                  </button>
                </form>
              </TabsContent>
              <TabsContent value="criar">
                <form onSubmit={signUp} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Nome completo</Label>
                    <Input id="name" name="name" required maxLength={120} autoComplete="name" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="s-email">E-mail</Label>
                    <Input id="s-email" name="email" type="email" required autoComplete="email" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="s-password">Senha (mínimo 8 caracteres)</Label>
                    <Input id="s-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" name="marketing" className="mt-0.5" /> Aceito receber novidades e ofertas do Click Negócios.
                  </label>
                  <Button type="submit" variant="cta" className="w-full" size="lg" disabled={busy}>Criar conta</Button>
                  <p className="text-xs text-muted-foreground">
                    Ao criar a conta você concorda com os <Link to="/termos" className="underline">termos de uso</Link> e a{" "}
                    <Link to="/privacidade" className="underline">política de privacidade</Link>.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </section>
  );
}
