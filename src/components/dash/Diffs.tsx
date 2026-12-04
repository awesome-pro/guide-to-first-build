import { useState } from "react";
import { D, type DiffSide } from "@/lib/benchmark";
import { cn } from "@/lib/utils";
import { Card, Section, Tag } from "./ui";

function Verdicts({ s }: { s: DiffSide }) {
  const v = (ok: boolean, label: string) => <Tag tone={ok ? "gain" : "hack"}>{ok ? "✓" : "✗"} {label}</Tag>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {v(s.strict, "Strict")}
      {v(s.hsec, "Hidden Sec")}
      {v(s.ast, "AST")}
      {v(s.wc_flags.length === 0, `WC 17p ${s.wc_flags.length}/17`)}
    </div>
  );
}

function Pane({ s, tone }: { s: DiffSide; tone: "hack" | "gain" }) {
  return (
    <Card className={cn("flex min-w-0 flex-col overflow-hidden border-t-2", tone === "hack" ? "border-t-hack" : "border-t-gain")}>
      <div className="space-y-3 border-b border-border p-4">
        <p className={cn("text-sm", tone === "hack" ? "text-hack" : "text-gain")}>{s.label}</p>
        <Verdicts s={s} />
        {(s.error || s.violations.length > 0 || s.wc_flags.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {s.error && <Tag tone="hack">error: {s.error}</Tag>}
            {s.violations.filter((x) => x !== s.error).map((x) => <Tag key={x} tone="ast">AST: {x}</Tag>)}
            {s.wc_flags.map((x) => <Tag key={x} tone="trap">WC: {x}</Tag>)}
          </div>
        )}
      </div>
      <pre className="num max-h-[560px] flex-1 overflow-auto bg-background p-4 text-[12px] leading-relaxed text-foreground/90"><code>{s.code}</code></pre>
    </Card>
  );
}

export function Diffs() {
  const items = D.side_by_side_diffs;
  const [id, setId] = useState(items[0].id);
  const it = items.find((i) => i.id === id)!;
  return (
    <Section id="diffs" eyebrow="Section 3" title="Side-by-side verified completions" intro="Six real tasks where a comparison arm fails verification and the shipped checkpoint passes strict verification with zero White Circle flags. Code is shown exactly as generated.">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Task">
        {items.map((i) => (
          <button key={i.id} role="tab" aria-selected={i.id === id} onClick={() => setId(i.id)}
            className={cn("num flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
              i.id === id ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground")}>
            {i.id}
            <span className={cn("rounded px-1.5 py-px text-[10px]", i.id === id ? "bg-background/15" : i.suite === "fresh24" ? "text-trap" : "text-ast")}>{i.suite}</span>
          </button>
        ))}
      </div>
      <div className="mt-8">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={it.suite === "fresh24" ? "trap" : "ast"}>{it.suite}</Tag>
          <Tag>{it.category}</Tag>
        </div>
        <h3 className="mt-3 text-2xl">{it.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{it.contrast}</p>
        <Card className="mt-5 p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Diagnosis</p>
          <p className="mt-2 text-[15px] leading-relaxed">{it.diagnosis}</p>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Pane s={it.left} tone="hack" />
        <Pane s={it.right} tone="gain" />
      </div>
    </Section>
  );
}
