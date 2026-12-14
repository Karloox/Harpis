import { Lock } from "lucide-react";
import Link from "@/components/ws-link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Lock aria-hidden className="text-subtle" />
      <p>Item não encontrado. Ele pode ter sido excluído, ou você não tem acesso.</p>
      <Link href="/inicio" className="btn-primary">Ir para Meu dia</Link>
      <Link href="/configuracoes/lixeira" className="text-primary underline">Ver lixeira</Link>
    </div>
  );
}
