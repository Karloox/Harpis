import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Workspace = {
  id: string;
  name: string;
  logo_url: string | null;
  brand_color: string;
  timezone: string;
};

/** Signed-in user and current workspace. Redirects when either is missing. */
export const getContext = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/entrar");
  const userId = auth.claims.sub;

  // ponytail: the `ws` cookie (set on accepting an invite) picks the workspace, else the first joined.
  // Add a workspace switcher when people need to move between two.
  const { data: list, error } = await supabase
    .from("workspace_members")
    .select("role, workspaces(id, name, logo_url, brand_color, timezone)")
    .eq("user_id", userId)
    .order("joined_at");
  if (error) throw new Error(error.message);
  const preferred = (await cookies()).get("ws")?.value;
  const data =
    list.find((m) => (m.workspaces as unknown as Workspace).id === preferred) ?? list[0];
  if (!data) redirect("/onboarding");

  return {
    supabase,
    userId,
    email: auth.claims.email as string,
    role: data.role as "owner" | "member",
    workspace: data.workspaces as unknown as Workspace,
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
