import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({ id, eyebrow, title, intro, children }: { id: string; eyebrow: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="border-t border-border py-20">
      <div className="mx-auto max-w-6xl px-6">
        <p className="num text-xs uppercase tracking-[0.18em] text-muted-foreground">{eyebrow}</p>
        <h2 className="mt-3 text-3xl md:text-4xl">{title}</h2>
        {intro && <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-md border border-border bg-card", className)}>{children}</div>;
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly { id: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-md border border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded px-3 py-1.5 text-sm transition-colors",
            value === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tag({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "gain" | "hack" | "trap" | "ast" }) {
  const tones = {
    muted: "border-border text-muted-foreground",
    gain: "border-gain/40 text-gain",
    hack: "border-hack/40 text-hack",
    trap: "border-trap/40 text-trap",
    ast: "border-ast/40 text-ast",
  };
  return <span className={cn("num inline-flex items-center rounded border px-2 py-0.5 text-xs", tones[tone])}>{children}</span>;
}

export const tooltipStyle = {
  contentStyle: { background: "oklch(0.145 0 0)", border: "1px solid oklch(0.255 0 0)", borderRadius: 6, fontFamily: "JetBrains Mono, monospace", fontSize: 12 },
  labelStyle: { color: "oklch(0.96 0 0)" },
  itemStyle: { color: "oklch(0.85 0 0)" },
  cursor: { fill: "oklch(1 0 0 / 4%)" },
};
export const axisTick = { fill: "oklch(0.6 0.006 286)", fontSize: 11, fontFamily: "JetBrains Mono, monospace" };
