import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/client";

const LOGIN_PATH = "/admin/login";

function redirectToLogin(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = LOGIN_PATH;
  url.search = "";
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const isLogin = pathname === LOGIN_PATH;

  const upstreamHeaders = new Headers(request.headers);
  upstreamHeaders.set("x-admin-route", isLogin ? "login" : "protected");

  const response = NextResponse.next({
    request: { headers: upstreamHeaders },
  });

  if (isLogin) return response;

  try {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return redirectToLogin(request);
  } catch {
    return redirectToLogin(request);
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
