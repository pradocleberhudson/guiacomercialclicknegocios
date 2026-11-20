import { Car, Hammer, HeartPulse, Mountain, Scissors, Store, UtensilsCrossed, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { UtensilsCrossed, HeartPulse, Hammer, Car, Scissors, Mountain, Store };

export const CATEGORY_ICON_NAMES = Object.keys(ICONS);

export function CategoryIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  const Icon = (name && ICONS[name]) || Store;
  return <Icon className={className} aria-hidden="true" />;
}
