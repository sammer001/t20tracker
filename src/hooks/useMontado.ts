// ============================================================
// useMontado — "já estou no navegador?" sem setState em efeito
// ============================================================
// O padrão antigo era `const [mounted, setMounted] = useState(false)` +
// `useEffect(() => setMounted(true), [])`: um render extra só para descobrir
// que o componente hidratou. useSyncExternalStore responde isso direto —
// `false` no servidor e durante a hidratação (o snapshot do servidor), `true`
// depois — e sem o passe de render a mais.

import { useSyncExternalStore } from "react";

const semAssinatura = () => () => {};

export function useMontado(): boolean {
  return useSyncExternalStore(semAssinatura, () => true, () => false);
}
