"use client";

import { TriangleAlert } from "lucide-react";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
      <TriangleAlert aria-hidden className="text-danger" />
      <p>Não foi possível carregar.</p>
      <button type="button" className="btn-primary" onClick={() => retry()}>Tentar de novo</button>
    </div>
  );
}
