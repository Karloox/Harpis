import { Lock } from "lucide-react";
import Link from "@/components/ws-link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Lock aria-hidden className="text-subtle" />
      <p>Você não tem acesso a este item.</p>
      <Link href="/inicio" className="btn-primary">Ir para Meu dia</Link>
    </div>
  );
}
