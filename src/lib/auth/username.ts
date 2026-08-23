// Supabase Auth só tem email/telefone como identidade — sem email real
// (por enquanto, ver docs/herois-arton-problems.md), cada username vira um
// email sintético e determinístico. Duas contas com o mesmo username colidem
// no unique constraint de auth.users.email, então o username fica único de
// graça, sem tabela nova.
const USERNAME_DOMAIN = "users.t20tracker.local";
const USERNAME_RE = /^[a-z0-9_-]{3,24}$/;

export function isValidUsername(username: string): boolean {
  return USERNAME_RE.test(username);
}

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${USERNAME_DOMAIN}`;
}
