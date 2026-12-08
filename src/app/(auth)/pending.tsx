import Link from "next/link";

export function Pending({ title }: { title: string }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">{title}</h1>
      <p className="badge bg-warning-soft text-warning">Texto pendente</p>
      <p className="mt-3 text-muted">O conteúdo desta página ainda não foi escrito.</p>
      <p className="mt-4">
        <Link href="/entrar" className="text-primary underline">
          Voltar
        </Link>
      </p>
    </>
  );
}
