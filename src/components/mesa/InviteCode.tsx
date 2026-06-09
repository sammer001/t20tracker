"use client";

export function InviteCode({ code }: { code: string }) {
  return (
    <div className="rounded border border-surface p-3">
      <span className="text-sm text-surface">Código de convite</span>
      <p className="font-mono text-lg tracking-widest">{code}</p>
    </div>
  );
}
