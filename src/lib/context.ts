import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { wsPath } from "@/lib/links";
import { createClient } from "@/lib/supabase/server";

export type Workspace = {
  id: string;
  code: string;
  name: string;
  logo_url: string | null;
  brand_color: string;
  timezone: string;
};

/** App path inside the company of the current address, for server redirects and forms. */
export const wsHref = async (href: string) => wsPath((await headers()).get("x-ws"), href);

/** Signed-in user and current workspace. Redirects when either is missing. */
export const getContext = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/entrar");
  const userId = auth.claims.sub;

  const { data: list, error } = await supabase
    .from("workspace_members")
    .select("role, workspaces(id, code, name, logo_url, brand_color, timezone)")
    .eq("user_id", userId)
    .order("joined_at");
  if (error) throw new Error(error.message);
  const of = (m: (typeof list)[number]) => m.workspaces as unknown as Workspace;
  // proxy.ts sets x-ws from /e/<code>. Someone else's code looks exactly like one that does not exist.
  const code = (await headers()).get("x-ws");
  const preferred = code ?? (await cookies()).get("ws")?.value;
  const data = list.find((m) => of(m).code === preferred) ?? (code ? null : list[0]);
  if (!list.length) redirect("/onboarding");
  if (!data) notFound();

  return {
    supabase,
    userId,
    email: auth.claims.email as string,
    role: data.role as "owner" | "member",
    workspace: of(data),
    workspaces: list.map((m) => ({ code: of(m).code, name: of(m).name })),
  };
});

/** Members of a workspace with their names. */
export async function getMembers(workspaceId: string) {
  const supabase = await createClient();
  const { data: members, error } = await supabase
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url")
    .in("id", members.map((m) => m.user_id));
  if (profileError) throw new Error(profileError.message);
  return members.map((m) => {
    const p = profiles.find((x) => x.id === m.user_id);
    return {
      id: m.user_id as string,
      role: m.role as "owner" | "member",
      name: (p?.full_name ?? "Sem nome") as string,
      avatarUrl: (p?.avatar_url ?? null) as string | null,
    };
  });
}
