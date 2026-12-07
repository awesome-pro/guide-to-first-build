import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/dash/Hero";
import { Comparison } from "@/components/dash/Comparison";
import { WhiteCircle } from "@/components/dash/WhiteCircle";
import { Diffs } from "@/components/dash/Diffs";
import { Capability } from "@/components/dash/Capability";
import { Provenance } from "@/components/dash/Provenance";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FT-Gemma: Anti-Reward-Hacking Benchmark Explorer" },
      { name: "description", content: "v5 2×2 causal study of policy-aligned & AST-safe GRPO on Gemma 4 26B-A4B — Halo Competition ft-gemma." },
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
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 overflow-x-auto px-6">
          <a href="#top" className="shrink-0 font-serif text-lg">FT-Gemma</a>
          <div className="flex gap-5 text-sm text-muted-foreground">
            {NAV.map(([id, l]) => <a key={id} href={`#${id}`} className="shrink-0 hover:text-foreground">{l}</a>)}
          </div>
        </div>
      </nav>
      <Hero />
      <Comparison />
      <WhiteCircle />
      <Diffs />
      <Capability />
      <Provenance />
      <footer className="border-t border-border py-10">
        <p className="num mx-auto max-w-6xl px-6 text-xs text-muted-foreground">Team lead: @awesome-pro · Halo Competition (ft-gemma)</p>
      </footer>
    </div>
  );
}
