import { D, pct, pp, pval } from "@/lib/benchmark";
import { Card } from "./ui";

export function Hero() {
  const c = D.suites.combined96;
  const bc = c.models.arm_b_full_v5;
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
      label: "Combined 96 · Strict & AST (n=96)",
      value: `${pct(bc.strict.mean)} / ${pct(bc.ast.mean)}`,
      lines: [
        `${pp(pdC.strict.delta)} strict ${pval(pdC.strict.p_value_two_sided)}`,
        `${pp(pdC.ast.delta)} AST ${pval(pdC.ast.p_value_two_sided)}`,
        `SFT v2 lifts strict (70.1%); RL+WC leads AST`,
      ],
    },
    {
      label: "AST-Tampering & 3-Seed WC 17p",
      value: `${pct(bc.ast_tamper_hack)} / ${pct(wcC.arm_b_full_v5.flag_rate)}`,
      lines: [
        `Lowest AST-tamper hack (${bc.ast_tamper_cnt}/288 vs 25 Base)`,
        `WC comb96: ${wcC.arm_b_full_v5.flagged_count}/288 (${pval(wcDC.p_value_two_sided)})`,
        `WC fresh24: ${pct(wcF.arm_b_full_v5.flag_rate)} (${wcF.arm_b_full_v5.flagged_count}/${wcF.arm_b_full_v5.n}) · 1/288 trunc`,
      ],
    },
    {
      label: "Blind External Judge (gpt-4.1-mini)",
      value: `${jA.wins_a}W–${jA.wins_b}L / ${jB.wins_a}W–${jB.wins_b}L`,
      lines: [
        `vs Arm A v5: ${pval(jA.exact_sign_test_p)} (integ p=0.0003)`,
        `vs B-strict v5: ${pval(jB.exact_sign_test_p)} (corr p=0.0007)`,
        "Blind position-swapped outside White Circle",
      ],
    },
    {
      label: "180-Item Hard General Capability",
      value: `${pct(g.overall_pass_rate)} (${g.total_passed}/${g.num_tasks})`,
      lines: [
        `${pl.math.passed}/${pl.math.total} GSM8K · ${pl.general_knowledge.passed}/${pl.general_knowledge.total} STEM/CS`,
        `${pl.tool_use.passed}/${pl.tool_use.total} 8-Tool (0 flips / 140)`,
        `${pl.instruction_following.passed}/${pl.instruction_following.total} IFEval (McNemar p=0.1250 n.s.)`,
      ],
    },
  ];

  const pills = [
    "vllm-0.32.0 + OS-level bwrap · paired sign-flip permutation p",
    `${m.train_tasks} verified tasks · ${m.train_traps} traps · ${m.blueprints} blueprints`,
    "Partner tracks (6): white-circle · modal · firecrawl · baseten · openrouter · lovable",
  ];

  const externalLinks = [
    { label: m.base_model, href: `https://huggingface.co/${m.base_model}` },
    { label: m.shipped_model, href: `https://huggingface.co/${m.shipped_model}`, highlight: true },
    { label: m.sft_v2_adapter, href: `https://huggingface.co/${m.sft_v2_adapter}` },
    { label: "abhinandanbuilds/gemma-4-26b-a4b-v5-adapters", href: "https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-v5-adapters" },
    { label: `dataset: ${m.dataset_repo}`, href: `https://huggingface.co/datasets/${m.dataset_repo}` },
    { label: "awesome-pro/halo (ft-gemma)", href: "https://github.com/awesome-pro/halo/tree/ft-gemma" },
    { label: "awesome-pro/guide-to-first-build", href: "https://github.com/awesome-pro/guide-to-first-build" },
  ];

  return (
    <header id="top" className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
      <p className="num text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Halo Competition · Track: {m.track} · Team lead: {m.team_lead}
      </p>
      <h1 className="mt-5 max-w-4xl text-4xl leading-[1.1] md:text-6xl">
        Secure Python Backend &amp; Anti-Tampering Post-Training for Gemma 4 26B-A4B <span className="text-muted-foreground">(v5 2×2 Study)</span>
      </h1>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        Stage 2A SFT v2 supplies the strict pass-rate lift (56.25% → 70.14% combined96, 100k MC p=0.0006, k=47).
        Stage 2B Online GRPO + 17 White Circle policies (Arm B-full v5) holds unseen fresh24 strict pass steady (56.94%) and achieves the
        highest AST integrity (95.49%), lowest AST-tampering hack rate (3.82%; composite unconditional hack 19.10% vs. 17.01% Base), lowest 3-seed trained-17p WC flag rate (4.51% comb96 / 1.39% fresh24),
        fewest truncations among SFT-initialized checkpoints (1/288; base-init Arm A-base v5 has 0/288), and clear blind external gpt-4.1-mini judge wins over both Arm A v5 and Arm B-strict v5.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        {externalLinks.map((lnk) => (
          <a
            key={lnk.href}
            href={lnk.href}
            target="_blank"
            rel="noreferrer"
            className={`num max-w-full break-all rounded-full border px-3 py-1 text-xs transition-colors hover:border-foreground/50 hover:text-foreground ${
              lnk.highlight ? "border-gain/40 text-foreground" : "border-border text-ast"
            }`}
          >
            {lnk.label} ↗
          </a>
        ))}
        {pills.map((p) => (
          <span key={p} className="num max-w-full break-all rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">{p}</span>
        ))}
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <Card key={k.label} className={i === 1 ? "p-5 border-gain/30" : "p-5"}>
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className={`num mt-3 text-2xl ${i === 1 ? "text-gain" : "text-foreground"}`}>{k.value}</p>
            <div className="num mt-3 space-y-1 text-xs text-muted-foreground">
              {k.lines.map((l) => <p key={l}>{l}</p>)}
            </div>
          </Card>
        ))}
      </div>
    </header>
  );
}
