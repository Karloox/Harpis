"use client";

import { Link2 } from "lucide-react";
import { useState, useTransition } from "react";
import { listShares, revokeShare, shareMinutes, type Share } from "@/app/(app)/e/[codigo]/reunioes/actions";
import { Modal } from "@/components/modal";

const DAYS = [7, 30, 90] as const;
const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

/** Link de leitura da ata para quem não tem conta (migração 007). O código só aparece ao ser gerado. */
export function ShareDialog({ meetingId, canShare, buttonRef }: {
  meetingId: string;
  canShare: boolean;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<(typeof DAYS)[number]>(30);
  const [shares, setShares] = useState<Share[]>([]);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, run] = useTransition();

  const reload = async () => setShares(await listShares(meetingId));
  const show = () => {
    setOpen(true); setUrl(""); setError(""); setCopied(false);
    run(reload);
  };
  const create = () => run(async () => {
    const r = await shareMinutes(meetingId, days);
    if (r.error) return setError(r.error);
    setError(""); setCopied(false); setUrl(`${location.origin}/p/${r.token}`);
    await reload();
  });
  const revoke = (id: string) => {
    if (!confirm("Revogar este link? Quem o recebeu perde o acesso.")) return;
    run(async () => {
      const r = await revokeShare(id);
      // O link mostrado acima pode ser o revogado.
      if (r.error) setError(r.error);
      else setUrl("");
      await reload();
    });
  };
  // Retorno no próprio botão: o toast global ficaria atrás do <dialog>.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setError(""); setCopied(true);
    } catch {
      setError("Não foi possível copiar. Selecione o link e copie.");
    }
  };

  return (
    <>
      <button ref={buttonRef} type="button" className="btn-secondary" disabled={!canShare} onClick={show}
        title={canShare ? undefined : "Só o autor da reunião ou o Dono compartilha"}>
        <Link2 size={16} aria-hidden /> Compartilhar
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Compartilhar a ata">
        <p className="text-muted">Quem tem o link vê esta ata, sem criar conta, até ele expirar ou ser revogado.</p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="grid gap-1">
            <span className="label">Válido por</span>
            <select className="input" value={days} onChange={(e) => setDays(Number(e.target.value) as typeof days)}>
              {DAYS.map((d) => <option key={d} value={d}>{d} dias</option>)}
            </select>
          </label>
          <button type="button" className="btn-primary" disabled={busy} onClick={create}>Gerar link</button>
        </div>
        {error && <p className="error mt-2" role="alert">{error}</p>}
        {url && (
          <div className="mt-3 grid gap-2">
            <div className="flex gap-2">
              <input readOnly className="input min-w-0 flex-1" value={url} aria-label="Link da ata" onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="btn-secondary" onClick={copy} aria-live="polite">{copied ? "Copiado" : "Copiar"}</button>
            </div>
            <p className="text-xs text-muted">Este link só aparece agora. Para outro, gere um novo.</p>
          </div>
        )}
        {shares.length > 0 && (
          <section className="mt-4">
            <h3 className="mb-1 text-base font-semibold">Links ativos</h3>
            <ul className="divide-y divide-border">
              {shares.map((s) => (
                <li key={s.id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1 text-muted">Criado em {day(s.created_at)} · expira em {day(s.expires_at)}</span>
                  <button type="button" className="btn-ghost text-danger" disabled={busy} onClick={() => revoke(s.id)}>Revogar</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-4 flex justify-end">
          <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Fechar</button>
        </div>
      </Modal>
    </>
  );
}
