import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const isLoginPage = request.nextUrl.pathname === "/login";
  const hasSessionCookie = request.cookies.getAll().some(
    (c) => c.name.includes("sb-") && c.name.includes("auth-token")
  );

  if (!hasSessionCookie && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasSessionCookie && isLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Refresh session in background, don't block response
  if (hasSessionCookie) {
    supabase.auth.getUser().catch(() => {});
  }

  return supabaseResponse;
}
