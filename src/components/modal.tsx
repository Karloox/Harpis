"use client";

import { useEffect, useRef } from "react";

/** Native <dialog>: focus trap and Esc come from the browser. */
export function Modal({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
    // cacheComponents keeps left pages mounted but hidden: do not leave a modal blocking the next one.
    return () => dialog?.close();
  }, [open]);

  return (
    <dialog ref={ref} className="modal" // A queued close event can arrive after the dialog was reopened; ignore it.
    onClose={() => !ref.current?.open && onClose()} aria-label={title}>
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {open && children}
    </dialog>
  );
}
