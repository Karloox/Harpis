/** Accepts only same-site paths for the `next` parameter, so it cannot be used as an open redirect. */
export function safeNext(value: unknown, fallback = "/inicio") {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const base = "http://harpis.invalid";
  const url = new URL(value, base);
  // "/..//host" normalises to "//host", which is protocol-relative.
  if (url.origin !== base || url.pathname.startsWith("//")) return fallback;
  return url.pathname + url.search + url.hash;
}

export const configured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
