import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";

/**
 * Proxy (middleware no Next.js 16).
 *
 * - Renova a sessão Supabase a cada requisição via cookies (mantém login entre recarregamentos).
 * - Bloqueia /fichas se não houver usuário logado → redireciona para /login.
 * - Redireciona /login para /fichas se já houver sessão ativa.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            try {
              response.cookies.set(name, value, options);
            } catch {
              // Ignora falhas de cookie em ambientes sem suporte
            }
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const isAuthRoute = request.nextUrl.pathname === "/login";
  const isProtectedRoute = request.nextUrl.pathname.startsWith("/fichas");

  if (!user && isProtectedRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/fichas", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/fichas/:path*", "/login"],
};
