import { useState, type ReactNode } from "react";
import { Check, ChevronRight, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="border-t border-border py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <p className="num text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{eyebrow}</p>
        <h2 className="mt-2 max-w-full text-2xl font-semibold tracking-[-0.02em] text-heading md:text-[28px]">{title}</h2>
        {intro && <p className="mt-3 max-w-4xl text-[15px] leading-[1.65] text-foreground">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[6px] border border-border bg-card", className)}>{children}</div>;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly { id: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-[6px] border border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "cursor-pointer rounded-[4px] px-3 py-1.5 text-[13px] font-medium transition-colors",
            value === o.id
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-elevated hover:text-heading",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type TagTone = "muted" | "subtle" | "gain" | "hack" | "trap" | "ast" | "indigo";

export function Tag({ children, tone = "muted", className }: { children: ReactNode; tone?: TagTone; className?: string }) {
  const tones: Record<TagTone, string> = {
    muted: "border-border bg-elevated text-foreground",
    subtle: "border-border bg-elevated text-muted-foreground",
    gain: "border-gain/50 bg-elevated text-gain",
    hack: "border-hack/50 bg-elevated text-hack",
    trap: "border-trap/50 bg-elevated text-trap",
    ast: "border-ast/50 bg-elevated text-ast",
    indigo: "border-indigo/50 bg-elevated text-indigo",
  };
  return (
    <span className={cn("num inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function DocLink({
  href,
  title,
  className,
  children,
}: {
  href: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" title={title} className={cn("doc-link", className)}>
      {children}
    </a>
  );
}

function fallbackCopyText(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  area.style.top = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    document.body.removeChild(area);
  }
  return ok;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        ok = fallbackCopyText(text);
      }
    } catch {
      ok = fallbackCopyText(text);
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "num inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors",
        copied
          ? "border-gain/60 bg-background text-gain"
          : "border-border bg-background text-foreground hover:border-border-hover hover:text-heading",
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

export function Accordion({
  title,
  meta,
  defaultOpen = false,
  className,
  children,
}: {
  title: string;
  meta?: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("overflow-hidden rounded-[6px] border border-border bg-card", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 bg-card px-4 py-3.5 text-left transition-colors hover:bg-elevated"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <ChevronRight
            className={cn("h-4 w-4 shrink-0 text-heading transition-transform duration-150", open && "rotate-90")}
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-heading">{title}</span>
          {meta && <span className="num hidden text-xs text-muted-foreground sm:inline">{meta}</span>}
        </span>
        <span className="num shrink-0 text-xs font-medium text-muted-foreground">{open ? "Collapse" : "Expand"}</span>
      </button>
      {open && <div className="border-t border-border bg-background p-4">{children}</div>}
    </div>
  );
}

export function InlineCodeText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
          <code key={idx}>{part.slice(1, -1)}</code>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

export const GRID_STROKE = "#1c2330";
export const AXIS_STROKE = "#273041";

export const tooltipStyle = {
  contentStyle: {
    background: "#1b2230",
    border: "1px solid #3a465c",
    borderRadius: 6,
    boxShadow: "none",
    fontFamily: "JetBrains Mono, monospace",
    fontSize: 12,
    color: "#d9e0ea",
  },
  labelStyle: { color: "#f3f6fb", fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: "#d9e0ea" },
  cursor: { fill: "#1b2230" },
};

export const axisTick = {
  fill: "#9da8b8",
  fontSize: 12,
  fontFamily: "JetBrains Mono, monospace",
};
