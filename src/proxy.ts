import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { codeOf, wsPath } from "@/lib/links";

const PRIVATE = ["/e", "/inicio", "/projetos", "/reunioes", "/documentos", "/configuracoes", "/onboarding"];
// "/" is the public presentation page; someone already signed in goes straight to the app.
const GUEST_ONLY = ["/", "/entrar", "/criar-conta"];

export async function proxy(request: NextRequest) {
  // The company always comes from the address; a header sent by the browser is discarded.
  const code = codeOf(request.nextUrl.pathname);
  request.headers.delete("x-ws");
  if (code) request.headers.set("x-ws", code);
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
  let to: URL;
  if (target) {
    to = new URL(target, request.url);
    if (target === "/entrar") to.searchParams.set("next", path + request.nextUrl.search);
  } else if (data?.claims && wsPath("x", path) !== path) {
    // Address without a company (/inicio, old bookmarks): go to the last one used, or the first.
    const list = await supabase.from("workspace_members").select("workspaces(code)")
      .eq("user_id", data.claims.sub).order("joined_at");
    const codes = (list.data ?? []).map((m) => (m.workspaces as unknown as { code: string }).code);
    const last = request.cookies.get("ws")?.value;
    const chosen = codes.find((c) => c === last) ?? codes[0];
    if (list.error) return response;
    to = new URL(chosen ? wsPath(chosen, path) + request.nextUrl.search : "/onboarding", request.url);
  } else {
    if (code) response.cookies.set("ws", code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 31_536_000 });
    return response;
  }
  const redirect = NextResponse.redirect(to);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$).*)"],
};
