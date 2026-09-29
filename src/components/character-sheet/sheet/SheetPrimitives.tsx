"use client";

// Peças visuais pequenas repetidas entre as abas da ficha.

import React from "react";

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1 mb-2">
      {children}
    </h2>
  );
}

export function HeaderStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-widest text-inkSoft font-sans">{label}</div>
      <div className="text-base font-bold font-serif text-ink tabular-nums">{value}</div>
    </div>
  );
}
