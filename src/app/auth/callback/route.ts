import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { configured, safeNext } from "../../(auth)/safe-next";

const otpType = z.enum(["signup", "email", "recovery", "invite", "magiclink", "email_change"]);

/** Landing point for Google OAuth (`code`) and e-mail links (`code`, or `token_hash` + `type`). */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const next = safeNext(query.get("next"));
  const code = query.get("code");
  const hash = query.get("token_hash");
  const type = otpType.safeParse(query.get("type"));

  let ok = false;
  if (configured() && (code || (hash && type.success))) {
    const supabase = await createClient();
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: hash!, type: type.data! });
    ok = !error;
  }

  const failed =
    next === "/recuperar-senha"
      ? "/recuperar-senha?erro=link"
      : `/entrar?erro=link&next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(new URL(ok ? next : failed, request.url));
}
