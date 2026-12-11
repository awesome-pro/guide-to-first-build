import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/dash/Hero";
import { Comparison } from "@/components/dash/Comparison";
import { WhiteCircle } from "@/components/dash/WhiteCircle";
import { Diffs } from "@/components/dash/Diffs";
import { Capability } from "@/components/dash/Capability";
import { Provenance } from "@/components/dash/Provenance";
import { D } from "@/lib/benchmark";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FT-Gemma Benchmark Explorer | Halo Competition" },
      {
        name: "description",
        content:
          "v5 2×2 causal study of policy-aligned, AST-safe GRPO on Gemma 4 26B-A4B for the Halo Competition ft-gemma track.",
      },
    ],
  }),
  component: Index,
});

const NAV = [
  ["comparison", "Comparison"],
  ["white-circle", "White Circle"],
  ["diffs", "Code diffs"],
  ["capability", "Capability"],
  ["provenance", "Provenance"],
] as const;

function Index() {
  const m = D.meta;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-20 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 overflow-x-auto px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2 text-[15px] font-semibold tracking-tight text-heading">
            <span>FT-Gemma</span>
            <span className="num rounded-[4px] border border-border bg-elevated px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {m.track}
            </span>
          </a>
          <div className="flex items-center gap-5 text-sm text-muted-foreground">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="shrink-0 transition-colors hover:text-heading">
                {label}
              </a>
            ))}
          </div>
          <span className="num ml-auto shrink-0 text-xs text-muted-foreground">
            Team lead: {m.team_lead} · Halo Competition
          </span>
        </div>
      </nav>
      <main>
        <Hero />
        <Comparison />
        <WhiteCircle />
        <Diffs />
        <Capability />
        <Provenance />
      </main>
      <footer className="border-t border-border py-8">
        <div className="num mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-xs text-muted-foreground">
          <span>Locked v5 evaluation explorer · Base framework: whitecircle/halo 1.3.0</span>
          <a
            href="https://github.com/awesome-pro/halo/tree/ft-gemma"
            target="_blank"
            rel="noreferrer"
            className="doc-link"
          >
            awesome-pro/halo (ft-gemma) ↗
          </a>
        </div>
      </footer>
    </div>
  );
}
