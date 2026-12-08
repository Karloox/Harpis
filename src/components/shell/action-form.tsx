"use client";

import { startTransition, useActionState } from "react";

export type ActionState = { error?: string; ok?: string } | null;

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
    </form>
  );
}
