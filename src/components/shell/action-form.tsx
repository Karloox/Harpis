"use client";

import { startTransition, useActionState, useState } from "react";

export type ActionState = { error?: string; ok?: string; links?: { email: string; token: string }[] } | null;

/** Form bound to a Server Action: shows its message, blocks double submit, keeps what was typed. */
export function ActionForm({ action, confirm, className, children }: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}
    >
      {/* layout classes go here: the fields are the fieldset's children, not the form's */}
      <fieldset disabled={pending} className={className ?? "contents"}>{children}</fieldset>
      {state?.error && <p role="alert" className="error w-full">⚠ {state.error}</p>}
      {state?.ok && <p role="status" className="w-full text-xs text-success">✓ {state.ok}</p>}
      {state?.links?.map((link) => <InviteLink key={link.token} {...link} />)}
    </form>
  );
}

/** An invite link exists only in the answer that created it: the database keeps its hash. */
export function InviteLink({ email, token }: { email: string; token: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/convite/${token}`;
  return (
    <div className="mt-2 flex w-full items-center gap-2">
      <label className="min-w-0 flex-1 text-xs">
        <span className="block truncate text-muted">{email}</span>
        <input className="input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </label>
      <button type="button" className="btn-secondary self-end"
        onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => window.prompt("Copie o link do convite", url))}>
        {copied ? "✓ Copiado" : "Copiar"}
      </button>
    </div>
  );
}
