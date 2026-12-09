"use client";

import { stripWs } from "@/lib/links";
import Link from "@/components/ws-link";
import { usePathname } from "next/navigation";

const ITEMS = [["workspace", "Workspace"], ["membros", "Membros"], ["modelos", "Modelos"], ["perfil", "Meu perfil"], ["lixeira", "Lixeira"]];

export function SettingsNav() {
  const path = stripWs(usePathname());
  return (
    <nav aria-label="Configurações" className="flex gap-1 overflow-x-auto md:w-44 md:shrink-0 md:flex-col">
      {ITEMS.map(([slug, label]) => {
        const href = `/configuracoes/${slug}`;
        const active = path.startsWith(href);
        return (
          <Link key={slug} href={href} aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 ${active ? "bg-primary-soft font-semibold text-primary" : "hover:bg-surface-alt"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
