// Nome do livro core, isolado num módulo sem dependência de servidor.
//
// Ele morava em lib/entitlements.ts, que importa next/headers pelo client do
// Supabase — e a partir do momento em que a tela de configurações da mesa (um
// client component) precisou da constante pra montar o catálogo da campanha,
// importar de lá arrastaria next/headers pro bundle do navegador. A constante
// é só uma string; quem depende de sessão é o resto de entitlements.
export const CORE_BOOK = "Livro Básico";
