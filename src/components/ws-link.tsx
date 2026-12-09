"use client";

import NextLink from "next/link";
import { useParams, useRouter as useNextRouter } from "next/navigation";
import { useMemo, type ComponentProps } from "react";
import { wsPath } from "@/lib/links";

const useCode = () => useParams<{ codigo?: string }>()?.codigo;

/** next/link that keeps the visitor inside the current company (/e/<code>/…). */
export default function Link({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const code = useCode();
  return <NextLink {...props} href={wsPath(code, href)} />;
}

export function useRouter() {
  const router = useNextRouter();
  const code = useCode();
  return useMemo(() => ({
    ...router,
    push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(wsPath(code, href), options),
    replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(wsPath(code, href), options),
  }), [router, code]);
}
