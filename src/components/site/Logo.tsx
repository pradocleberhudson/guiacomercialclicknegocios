import logoHorizontal from "@/assets/click-negocios-logo-horizontal.png.asset.json";
import { cn } from "@/lib/utils";

/** Official Click Negócios logo (horizontal version). On dark backgrounds it sits on a white plate. */
export function Logo({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const img = (
    <img
      src={logoHorizontal.url}
      alt="Click Negócios"
      width={1013}
      height={216}
      className={cn("h-10 w-auto sm:h-11", className)}
    />
  );
  if (!onDark) return img;
  return <span className="inline-flex rounded-xl bg-background px-3 py-2">{img}</span>;
}
