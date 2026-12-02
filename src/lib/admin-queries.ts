import { queryOptions } from "@tanstack/react-query";
import { getAdminContent, getAdminOptions } from "./admin.functions";
import type { AdminResource } from "./admin-schema";
export const adminContentQuery = (resource: AdminResource, page: number, search: string) => queryOptions({ queryKey:["admin-content",resource,page,search], queryFn: () => getAdminContent({ data:{resource,page,search} }) });
export const adminOptionsQuery = queryOptions({ queryKey:["admin-options"], queryFn: () => getAdminOptions() });
