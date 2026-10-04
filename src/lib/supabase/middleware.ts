import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { registrarFalha } from "../log";

// "/forja/" com barra: a vitrine /forja é pública; criar, editar e "Minha
// Forja" (tudo abaixo dela) exigem login.
const PROTECTED_PREFIXES = ["/mesas", "/conta", "/forja/"];

// O middleware roda em TODA requisição (ver matcher em middleware.ts). Se a
// leitura da sessão explodir — projeto Supabase pausado/fora do ar, variável
// de ambiente faltando no host, rede caída — o throw sobe e o Next devolve
// 500 em cada rota, inclusive nas páginas públicas (home, /regras, /login),
// que nem dependem de sessão. O site inteiro sai do ar por causa da checagem
// de login. O RootLayout já degrada graciosamente nesse caso (nav deslogada);
// aqui não degradava.
//
// Política: falha ABERTA no público (segue a requisição sem sessão — nenhuma
// dessas páginas mostra dado de usuário) e FECHADA no privado (manda para o
// login, como faria com visitante). Nada de dado protegido passa a aparecer:
// as próprias páginas e as policies do banco continuam sendo o gate real.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const isProtected = PROTECTED_PREFIXES.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );

  const toLogin = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Sem credenciais, createServerClient lança na hora ("Your project's URL and
  // Key are required"). Checar antes evita transformar deploy mal configurado
  // em erro 500 global.
  if (!url || !anonKey) return isProtected ? toLogin() : response;

  try {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const { data: { user } } = await supabase.auth.getUser();

    if (!user && isProtected) return toLogin();

    return response;
  } catch (e) {
    registrarFalha("middleware: sessão", e);
    // Supabase indisponível: público continua servindo, privado vai pro login.
    return isProtected ? toLogin() : response;
  }
}
