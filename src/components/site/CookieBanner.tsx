import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices, type Purpose } from "@/lib/consent";

const PURPOSES: Purpose[] = ["analytics"];
const OPEN_EVENT = "open-cookie-settings";

/** Opens the cookie settings dialog from anywhere (e.g. the footer link). */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function CookieBanner() {
  const [show, setShow] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [gpc, setGpc] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void needsAnswer(PURPOSES).then((needed) => {
        if (alive) setShow(needed);
      });
    };
    refresh();
    setGpc((navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
    const openSettings = () => {
      setAnalytics(readChoice("analytics") === "granted");
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_EVENT, openSettings);
    const off = onConsentChange(refresh);
    return () => {
      alive = false;
      window.removeEventListener(OPEN_EVENT, openSettings);
      off();
    };
  }, []);

  useEffect(() => {
    if (show && !settingsOpen) panelRef.current?.focus();
  }, [show, settingsOpen]);

  const answerAll = (choice: "granted" | "denied") => {
    saveChoices({ analytics: choice });
    setShow(false);
    setSettingsOpen(false);
  };

  return (
    <>
      {show && !settingsOpen && (
        <div
          ref={panelRef}
          tabIndex={-1}
          role="region"
          aria-label="Aviso de cookies"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-lift outline-none sm:inset-x-6 sm:bottom-6"
        >
          <p className="text-sm leading-relaxed">
            Contamos as visitas sem identificar você. Se você aceitar, também medimos os cliques para melhorar o guia. Saiba mais na{" "}
            <Link to="/privacidade" className="font-semibold underline">
              política de privacidade
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button className="sm:min-w-36" onClick={() => answerAll("granted")}>
              Aceitar todos
            </Button>
            <Button className="sm:min-w-36" onClick={() => answerAll("denied")}>
              Rejeitar todos
            </Button>
            <Button variant="ghost" className="sm:ml-auto" onClick={openCookieSettings}>
              Configurações de cookies
            </Button>
          </div>
        </div>
      )}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configurações de cookies</DialogTitle>
            <DialogDescription>Escolha o que o Click Negócios pode medir durante a sua visita.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
              <div>
                <p className="font-semibold">Necessários</p>
                <p className="text-sm text-muted-foreground">Mantêm o site funcionando e o seu acesso à conta. Sempre ativos.</p>
              </div>
              <span className="shrink-0 text-xs font-semibold text-muted-foreground">Sempre ativos</span>
            </div>
            <div className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
              <div>
                <label htmlFor="consent-analytics" className="font-semibold">
                  Estatísticas, fornecidas pela Lovable
                </label>
                <p className="text-sm text-muted-foreground">Medem em quais botões e links as pessoas clicam, sem identificar ninguém.</p>
              </div>
              <Switch
                id="consent-analytics"
                checked={!gpc && analytics}
                disabled={gpc}
                onCheckedChange={setAnalytics}
                aria-label="Permitir estatísticas"
              />
            </div>
            {gpc && (
              <p className="text-sm text-muted-foreground">
                Seu navegador envia um sinal de privacidade (Global Privacy Control), que vale como recusa.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                saveChoices({ analytics: analytics && !gpc ? "granted" : "denied" });
                setShow(false);
                setSettingsOpen(false);
              }}
            >
              Salvar escolhas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
