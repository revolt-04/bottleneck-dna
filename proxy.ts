import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

const DEMO_COOKIE_NAME = "bottleneck_dna_demo";

const PUBLIC_PATHS = new Set([
  "/login",
  "/signup",
  "/auth/callback",
  "/robots.txt",
  "/sitemap.xml",
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return pathname.startsWith("/auth/") || pathname.startsWith("/api/");
}

/**
 * Enforces access control:
 * - Demo data is accessible ONLY after clicking "Try Demo Workspace" on /login
 *   (which sets the `bottleneck_dna_demo=1` cookie).
 * - Regular users authenticate via Supabase Auth, then set up or upload their data.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const publicRoute = isPublicPath(pathname);
  const isDemoSession = request.cookies.get(DEMO_COOKIE_NAME)?.value === "1";
  const config = getSupabaseConfig();

  if (!config) {
    if (!publicRoute && !isDemoSession) {
      const loginUrl = new URL("/login", request.url);
      if (pathname !== "/") {
        loginUrl.searchParams.set("next", `${pathname}${search}`);
      }
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });

  try {
    const supabase = createServerClient(config.url, config.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request,
          });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && !isDemoSession && !publicRoute) {
      const loginUrl = new URL("/login", request.url);
      if (pathname !== "/") {
        loginUrl.searchParams.set("next", `${pathname}${search}`);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (user && (pathname === "/login" || pathname === "/signup")) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  } catch {
    if (!publicRoute && !isDemoSession) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
