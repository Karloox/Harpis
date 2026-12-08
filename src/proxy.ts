import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRIVATE = ["/inicio", "/projetos", "/reunioes", "/documentos", "/configuracoes", "/onboarding"];
const GUEST_ONLY = ["/entrar", "/criar-conta"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const under = (list: string[]) => list.some((p) => path === p || path.startsWith(p + "/"));

  const target =
    !data?.claims && under(PRIVATE) ? "/entrar" : data?.claims && under(GUEST_ONLY) ? "/inicio" : null;
  if (!target) return response;

  const to = new URL(target, request.url);
  if (target === "/entrar") to.searchParams.set("next", path + request.nextUrl.search);
  const redirect = NextResponse.redirect(to);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$).*)"],
};
