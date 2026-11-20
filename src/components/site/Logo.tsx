import { cn } from "@/lib/utils";

/** Click Negócios mark: a location pin holding a click cursor. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9", className)} aria-hidden="true">
      <path
        d="M20 2C12.3 2 6 8.1 6 15.7 6 25.6 20 38 20 38s14-12.4 14-22.3C34 8.1 27.7 2 20 2Z"
        className="fill-highlight"
      />
      <path d="M17 10.5v14.2l3.6-3.3 2.6 5.6 2.6-1.2-2.6-5.5 4.9-.3L17 10.5Z" className="fill-primary" />
    </svg>
  );
}

export function Logo({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-lg font-extrabold tracking-tight",
            onDark ? "text-primary-foreground" : "text-primary",
          )}
        >
          CLICK<span className="text-highlight"> NEGÓCIOS</span>
        </span>
        <span className={cn("mt-1 text-[10px] font-medium tracking-wide", onDark ? "text-ink-foreground/70" : "text-muted-foreground")}>
          Guia comercial regional
        </span>
      </span>
    </span>
  );
}
