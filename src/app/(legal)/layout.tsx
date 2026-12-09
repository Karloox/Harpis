import Link from "next/link";
import { Logo } from "@/components/logo";

/** Termos e Privacidade: texto longo, então sem o cartão estreito das telas de acesso. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between border-b border-border pb-4">
        <Link href="/" className="flex items-center gap-2 font-title text-xl font-semibold text-primary">
          <Logo size={28} /> Harpis
        </Link>
        <nav aria-label="Documentos" className="flex gap-4 text-muted">
          <Link href="/termos" className="underline underline-offset-4">Termos</Link>
          <Link href="/privacidade" className="underline underline-offset-4">Privacidade</Link>
        </nav>
      </header>
      <main className="space-y-6 leading-relaxed [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1">{children}</main>
      <footer className="mt-10 border-t border-border pt-4 text-xs text-subtle">
        <Link href="/" className="underline underline-offset-4">Voltar ao início</Link>
      </footer>
    </div>
  );
}
