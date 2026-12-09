import { cookies } from "next/headers";
import { Suspense } from "react";
import { Shell } from "@/components/shell/shell";
import { getContext } from "@/lib/context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Cache Components: everything below reads the session, so it streams behind this boundary.
  return (
    <Suspense fallback={<div role="status" className="p-8 text-subtle">Carregando…</div>}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}

async function Frame({ children }: { children: React.ReactNode }) {
  const { supabase, userId, email, workspace, workspaces } = await getContext();
  const [profile, projects, store] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url").eq("id", userId).maybeSingle(),
    supabase.from("projects").select("id, name").eq("workspace_id", workspace.id)
      .is("deleted_at", null).is("archived_at", null).order("updated_at", { ascending: false }).limit(8),
    cookies(),
  ]);
  return (
    <Shell
      workspace={{ id: workspace.id, name: workspace.name }}
      workspaces={workspaces}
      user={{ name: profile.data?.full_name ?? email, avatarUrl: profile.data?.avatar_url ?? null }}
      projects={projects.data ?? []}
      startCollapsed={store.get("sidebar")?.value === "collapsed"}
    >
      {children}
    </Shell>
  );
}
