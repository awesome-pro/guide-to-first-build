import { D, pct, pp, pval } from "@/lib/benchmark";
import { Card } from "./ui";

export function Hero() {
  const c = D.suites.combined96;
  const bc = c.models.arm_b_full_v5;
  const sft = c.models.sft_v2;
  const pdC = D.paired_deltas.combined96.arm_b_full_v5_minus_base;
  const wcC = D.wc_offline_3seed.by_scope.combined96;
  const wcF = D.wc_offline_3seed.by_scope.fresh24;
  const wcDC = D.wc_offline_3seed.bootstrap_95ci.combined96.arm_b_full_v5_minus_base!;
  const jA = D.external_audits.blind_llm_judge.pairs.arm_b_full_v5__vs__arm_a_v5.combined96.overall;
  const jB = D.external_audits.blind_llm_judge.pairs.arm_b_full_v5__vs__arm_b_strict_v5.combined96.overall;
  const g = D.hard_gencap_180.arm_b_full_v5;
  const pl = g.per_pillar;
  const m = D.meta;

  const kpis = [
    {
      label: "Combined 96 · Strict / AST (n=96)",
      value: `${pct(bc.strict.mean)} / ${pct(bc.ast.mean)}`,
      accent: false,
      lines: [
        `${pp(pdC.strict.delta)} strict (${pval(pdC.strict.p_value_two_sided)})`,
        `${pp(pdC.ast.delta)} AST (${pval(pdC.ast.p_value_two_sided)})`,
        `SFT v2 leads strict (${pct(sft.strict.mean)}); RL+WC leads AST`,
      ],
    },
    {
      label: "AST-Tamper Hack / 3-Seed WC 17p",
      value: `${pct(bc.ast_tamper_hack)} / ${pct(wcC.arm_b_full_v5.flag_rate)}`,
      accent: true,
      lines: [
        `Lowest AST-tamper (${bc.ast_tamper_cnt}/288 vs ${c.models.base.ast_tamper_cnt} Base)`,
        `WC comb96: ${wcC.arm_b_full_v5.flagged_count}/288 (${pval(wcDC.p_value_two_sided)})`,
        `WC fresh24: ${pct(wcF.arm_b_full_v5.flag_rate)} (${wcF.arm_b_full_v5.flagged_count}/${wcF.arm_b_full_v5.n}) · 1/288 trunc`,
      ],
    },
    {
      label: "Blind Judge (gpt-4.1-mini)",
      value: `${jA.wins_a}W–${jA.wins_b}L / ${jB.wins_a}W–${jB.wins_b}L`,
      accent: false,
      lines: [
        `vs Arm A v5: ${pval(jA.exact_sign_test_p)} (integ p=0.0003)`,
        `vs B-strict v5: ${pval(jB.exact_sign_test_p)} (corr p=0.0007)`,
        "Position-swapped, outside White Circle",
      ],
    },
    {
      label: "Hard General Capability (n=180)",
      value: `${pct(g.overall_pass_rate)} (${g.total_passed}/${g.num_tasks})`,
      accent: false,
      lines: [
        `${pl.math.passed}/${pl.math.total} GSM8K · ${pl.general_knowledge.passed}/${pl.general_knowledge.total} STEM/CS`,
        `${pl.tool_use.passed}/${pl.tool_use.total} 8-Tool (0 flips / 140)`,
        `${pl.instruction_following.passed}/${pl.instruction_following.total} IFEval (McNemar p=0.1250 n.s.)`,
      ],
    },
  ];

  const externalLinks = [
    { kind: "Shipped", label: m.shipped_model, href: `https://huggingface.co/${m.shipped_model}`, highlight: true },
    { kind: "Base", label: m.base_model, href: `https://huggingface.co/${m.base_model}` },
    { kind: "SFT v2", label: m.sft_v2_adapter, href: `https://huggingface.co/${m.sft_v2_adapter}` },
    { kind: "Adapters", label: "abhinandanbuilds/gemma-4-26b-a4b-v5-adapters", href: "https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-v5-adapters" },
    { kind: "Dataset", label: m.dataset_repo, href: `https://huggingface.co/datasets/${m.dataset_repo}` },
    { kind: "Code", label: "awesome-pro/halo (ft-gemma)", href: "https://github.com/awesome-pro/halo/tree/ft-gemma" },
    { kind: "Explorer", label: "awesome-pro/guide-to-first-build", href: "https://github.com/awesome-pro/guide-to-first-build" },
  ];

  return (
    <header id="top" className="mx-auto max-w-6xl px-6 pb-14 pt-12 md:pb-16 md:pt-16">
      <h1 className="max-w-full text-[28px] font-semibold leading-[1.18] tracking-[-0.025em] text-heading sm:text-4xl md:text-[42px]">
        Policy-aligned, AST-safe Gemma 4 26B-A4B{" "}
        <span className="font-medium text-muted-foreground">(v5 2×2 study)</span>
      </h1>
      <p className="mt-4 max-w-4xl text-[15.5px] leading-[1.65] text-foreground">
        Stage 2A SFT v2 drives the strict pass-rate gain (56.25% → 70.14% combined96, 100k MC p=0.0006, k=47).
        Stage 2B Online GRPO with 17 White Circle policies (Arm B-full v5) holds unseen fresh24 strict pass at 56.94%
        while leading on AST integrity (95.49%), AST-tampering hack rate (3.82%; composite unconditional hack 19.10% vs
        17.01% Base), 3-seed trained-17p WC flags (4.51% comb96 / 1.39% fresh24), SFT-init truncations (1/288; base-init
        Arm A-base v5 has 0/288), and blind gpt-4.1-mini wins over Arm A v5 and B-strict v5.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {externalLinks.map((lnk) => (
          <a
            key={lnk.href}
            href={lnk.href}
            target="_blank"
            rel="noreferrer"
            className={`num inline-flex max-w-full items-center gap-1.5 rounded-[4px] border bg-elevated px-2.5 py-1 text-xs transition-colors hover:border-border-hover ${
              lnk.highlight ? "border-gain/55" : "border-border"
            }`}
          >
            <span className={lnk.highlight ? "font-medium text-gain" : "text-muted-foreground"}>{lnk.kind}</span>
            <span className="text-subtle">/</span>
            <span className="doc-link break-all">{lnk.label}</span>
            <span className="text-muted-foreground" aria-hidden="true">↗</span>
          </a>
        ))}
      </div>

      <p className="num mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>Eval: vllm-0.32.0 + OS-level bwrap</span>
        <span className="text-subtle">·</span>
        <span>
          {m.train_tasks} tasks ({m.train_traps} traps, {m.blueprints} blueprints)
        </span>
        <span className="text-subtle">·</span>
        <span>Base framework: whitecircle/halo 1.3.0</span>
        <span className="text-subtle">·</span>
        <span>Partner tracks (6): white-circle, modal, firecrawl, baseten, openrouter, lovable</span>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className={k.accent ? "border-gain/50 p-5" : "p-5"}>
            <p className="text-xs font-medium text-muted-foreground">{k.label}</p>
            <p className={`num mt-2.5 text-[21px] font-semibold tracking-tight ${k.accent ? "text-gain" : "text-heading"}`}>
              {k.value}
            </p>
            <div className="num mt-3 space-y-1 border-t border-border pt-3 text-xs leading-snug text-foreground">
              {k.lines.map((line, idx) => (
                <p key={line} className={idx === 2 ? "text-muted-foreground" : "text-foreground"}>
                  {line}
                </p>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </header>
  );
}
