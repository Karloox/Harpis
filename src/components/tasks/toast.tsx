"use client";

import { useEffect, useState } from "react";

type Toast = { message: string; undo?: () => void };
const EVENT = "harpis:toast";

export const toast = (message: string, undo?: () => void) =>
  window.dispatchEvent(new CustomEvent<Toast>(EVENT, { detail: { message, undo } }));

export function Toaster() {
  const [current, setCurrent] = useState<Toast | null>(null);
  useEffect(() => {
    const show = (e: Event) => setCurrent((e as CustomEvent<Toast>).detail);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), 5000);
    return () => clearTimeout(timer);
  }, [current]);

  return (
    <div role="status" className="fixed right-4 bottom-4 z-50 max-w-[calc(100vw-32px)]">
      {current && (
        <div className="card flex items-center gap-3 px-4 py-2 shadow-float">
          {current.message}
          {current.undo && (
            <button
              type="button"
              className="btn-ghost text-primary"
              onClick={() => {
                current.undo!();
                setCurrent(null);
              }}
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
