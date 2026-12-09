import { wsHref } from "@/lib/context";
import { redirect } from "next/navigation";

export default async function Page() {
  redirect(await wsHref("/configuracoes/workspace"));
}
