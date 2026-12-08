import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { configured } from "../safe-next";
import { Wizard } from "./wizard";

export const metadata: Metadata = { title: "Criar workspace" };

export default function Page() {
  return (
    <Suspense fallback={<p>Carregando…</p>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  if (configured()) {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getClaims();
    if (!auth?.claims) redirect("/entrar?next=/onboarding");
    const { data, error } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", auth.claims.sub)
      .limit(1);
    if (error) throw new Error(error.message);
    if (data.length) redirect("/inicio");
  }
  return <Wizard />;
}
