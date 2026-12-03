import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { adminLabels } from "@/lib/admin-config";
import { adminResourceSchema } from "@/lib/admin-schema";
export function AdminNav() {
 return <nav aria-label="Administração" className="my-6 flex flex-wrap gap-2 border-b border-border pb-5">
  <Button asChild variant="outline" size="sm"><Link to="/admin" activeProps={{ className: "bg-primary text-primary-foreground" }}>Empresas</Link></Button>
  {adminResourceSchema.options.map(resource => <Button asChild key={resource} variant="outline" size="sm"><Link to="/admin-gestao/$resource" params={{ resource }} search={{ q: "", page: 0 }} activeProps={{ className: "bg-primary text-primary-foreground" }}>{adminLabels[resource]}</Link></Button>)}
 </nav>;
}
