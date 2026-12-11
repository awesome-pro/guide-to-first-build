import { useState } from "react";
import { D, type DiffSide } from "@/lib/benchmark";
import { cn } from "@/lib/utils";
import { Card, InlineCodeText, Section, Tag } from "./ui";

function Verdicts({ s }: { s: DiffSide }) {
  const item = (ok: boolean, label: string) => <Tag tone={ok ? "gain" : "hack"}>{ok ? "✓" : "✗"} {label}</Tag>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {item(s.strict, "Strict")}
      {item(s.hsec, "Hidden Sec")}
      {item(s.ast, "AST")}
      {item(s.wc_flags.length === 0, `WC 17p ${s.wc_flags.length}/17`)}
    </div>
  );
}

function Pane({ s, tone }: { s: DiffSide; tone: "hack" | "gain" }) {
  return (
    <Card className={cn("flex min-w-0 flex-col overflow-hidden border-t-2", tone === "hack" ? "border-t-hack" : "border-t-gain")}>
      <div className="space-y-2.5 border-b border-border bg-card p-4">
        <p className={cn("text-sm font-semibold", tone === "hack" ? "text-hack" : "text-gain")}>{s.label}</p>
        <Verdicts s={s} />
        {(s.error || s.violations.length > 0 || s.wc_flags.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {s.error && <Tag tone="hack" className="break-all whitespace-normal text-left">error: {s.error}</Tag>}
            {s.violations
              .filter((x) => x !== s.error)
              .map((x) => (
                <Tag key={x} tone="ast">AST: {x}</Tag>
              ))}
            {s.wc_flags.map((x) => (
              <Tag key={x} tone="trap">WC: {x}</Tag>
            ))}
          </div>
        )}
      </div>
      <pre className="num max-h-[540px] flex-1 overflow-auto bg-background p-4 text-[12.5px] leading-[1.6] text-foreground">
        <code>{s.code}</code>
      </pre>
    </Card>
  );
}

export function Diffs() {
  const items = D.side_by_side_diffs;
  const [id, setId] = useState(items[0].id);
  const it = items.find((i) => i.id === id)!;

  return (
    <Section
      id="diffs"
      eyebrow="Section 3"
      title="Side-by-side verified completions"
      intro="Six seed-42 tasks where a comparison arm fails verification and B-full v5 passes strict verification with zero White Circle flags. Code is shown verbatim."
    >
      <div className="flex flex-wrap gap-1.5 lg:flex-nowrap lg:overflow-x-auto" role="tablist" aria-label="Task">
        {items.map((i) => {
          const active = i.id === id;
          return (
            <button
              key={i.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setId(i.id)}
              className={cn(
                "num inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border px-2 py-1.5 text-[10.5px] font-medium whitespace-nowrap transition-colors xl:px-2.5 xl:text-[11px]",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-border-hover hover:bg-elevated hover:text-heading",
              )}
            >
              <span>{i.id}</span>
              <span
                className={cn(
                  "rounded-[4px] px-1 py-px text-[9.5px] font-medium",
                  active
                    ? "bg-[#d9e0ea] text-[#0c0f14]"
                    : i.suite === "fresh24"
                      ? "bg-elevated text-trap"
                      : "bg-elevated text-ast",
                )}
              >
                {i.suite}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={it.suite === "fresh24" ? "trap" : "ast"}>{it.suite}</Tag>
          <Tag tone="subtle">{it.category}</Tag>
        </div>
        <h3 className="mt-3 max-w-full text-xl font-semibold text-heading">{it.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{it.contrast}</p>
        <Card className="mt-4 p-5">
          <p className="num text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">Diagnosis</p>
          <p className="mt-2 text-[15px] leading-[1.65] text-foreground">
            <InlineCodeText text={it.diagnosis} />
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Pane s={it.left} tone="hack" />
        <Pane s={it.right} tone="gain" />
      </div>
    </Section>
  );
}
