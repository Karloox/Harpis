"use client";

import { useEffect, useRef } from "react";

/** Put inside a <form>: it submits when a field changes, and shortly after typing stops in a search box. */
export function LiveFilter() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = marker.current?.closest("form");
    if (!form) return;
    let timer: ReturnType<typeof setTimeout>;
    const send = () => form.requestSubmit();
    const onChange = (e: Event) => {
      if ((e.target as HTMLInputElement).type !== "search") send();
    };
    const onInput = (e: Event) => {
      if ((e.target as HTMLInputElement).type !== "search") return;
      clearTimeout(timer);
      timer = setTimeout(send, 400);
    };
    form.addEventListener("change", onChange);
    form.addEventListener("input", onInput);
    return () => {
      clearTimeout(timer);
      form.removeEventListener("change", onChange);
      form.removeEventListener("input", onInput);
    };
  }, []);
  return <span ref={marker} hidden />;
}
