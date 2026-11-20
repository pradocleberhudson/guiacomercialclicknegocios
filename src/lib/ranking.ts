/** Commercial ranking rules for listing businesses. */
export type RankablePlan = { slug: string; name: string; priority: number } | null;

export interface Rankable {
  plan: RankablePlan;
  plan_expires_at: string | null;
  view_count: number;
  name: string;
  approved_at?: string | null;
  created_at?: string;
}

/** A plan only counts while it has not expired. Free plans have priority 0. */
export function sponsorTier(b: Pick<Rankable, "plan" | "plan_expires_at">, now: Date = new Date()): number {
  if (!b.plan || b.plan.priority <= 0) return 0;
  if (b.plan_expires_at && new Date(b.plan_expires_at).getTime() < now.getTime()) return 0;
  return b.plan.priority;
}

export function isSponsored(b: Pick<Rankable, "plan" | "plan_expires_at">, now: Date = new Date()): boolean {
  return sponsorTier(b, now) > 0;
}

export type SortMode = "relevancia" | "popularidade" | "recentes";

/**
 * Relevance: text-match score first (so sponsorship never hides a much better match),
 * then active sponsorship tier, then popularity.
 */
export function rankBusinesses<T extends Rankable>(
  list: T[],
  mode: SortMode,
  query = "",
  now: Date = new Date(),
): T[] {
  const q = query.trim().toLowerCase();
  const score = (b: T) => {
    if (!q) return 0;
    const n = b.name.toLowerCase();
    if (n === q) return 3;
    if (n.startsWith(q)) return 2;
    if (n.includes(q)) return 1;
    return 0;
  };
  return [...list].sort((a, b) => {
    if (mode === "popularidade") return b.view_count - a.view_count || sponsorTier(b, now) - sponsorTier(a, now);
    if (mode === "recentes") {
      const da = new Date(a.approved_at ?? a.created_at ?? 0).getTime();
      const db = new Date(b.approved_at ?? b.created_at ?? 0).getTime();
      return db - da;
    }
    return (
      score(b) - score(a) ||
      sponsorTier(b, now) - sponsorTier(a, now) ||
      b.view_count - a.view_count ||
      a.name.localeCompare(b.name, "pt-BR")
    );
  });
}
