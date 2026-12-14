"use client";

import { useState, useTransition } from "react";
import { rescheduleMeeting } from "@/app/(app)/e/[codigo]/reunioes/actions";
import { useRouter } from "@/components/ws-link";

/** Muda data, hora e duração de uma reunião que ainda não começou. */
export function Reschedule({ meetingId, start, duration }: { meetingId: string; start: string; duration: number }) {
  const router = useRouter();
  const [form, setForm] = useState({ start, duration: String(duration) });
  const [error, setError] = useState("");
  const [busy, run] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const details = event.currentTarget.closest("details")!;
    setError("");
    run(async () => {
      try {
        const result = await rescheduleMeeting(meetingId, form.start, Number(form.duration));
        if (result.error) return setError(result.error);
        details.open = false;
        router.refresh();
      } catch {
        setError("Não foi possível remarcar. Verifique a conexão e tente de novo.");
      }
    });
  }

  return (
    <details data-menu className="relative">
      <summary className="cursor-pointer text-primary">Remarcar</summary>
      <form onSubmit={submit} className="card absolute left-0 z-10 mt-1 w-64 space-y-2 p-3 text-text shadow-float">
        <label className="block">
          <span className="label">Início</span>
          <input type="datetime-local" className="input" required value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">Duração (min)</span>
          <input type="number" className="input" required min={5} max={600} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>Salvar</button>
      </form>
    </details>
  );
}
