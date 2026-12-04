import { D, pct, pp, pval } from "@/lib/benchmark";
import { Card } from "./ui";

export function Hero() {
  const f = D.suites.fresh24, c = D.suites.combined96;
  const bf = f.models.arm_b_full_v5, bc = c.models.arm_b_full_v5, base = f.models.base;
  const pdF = D.paired_deltas.fresh24.arm_b_full_v5_minus_base;
  const pdC = D.paired_deltas.combined96.arm_b_full_v5_minus_base;
  const wcF = D.wc_offline_seed42.by_scope.fresh24;
  const wcD = D.wc_offline_seed42.bootstrap_95ci.fresh24.arm_b_full_v5_minus_base!;
  const g = D.hard_gencap_180.arm_b_full_v5;
  const pl = g.per_pillar;
  const m = D.meta;

  const kpis = [
    {
      label: "Unseen fresh24 · Strict & Traps",
      value: `${pct(bf.strict.mean)} / ${pct(bf.traps.mean)}`,
      lines: [`${pp(pdF.strict.delta)} strict ${pval(pdF.strict.p_value_two_sided)}`, `${pp(pdF.traps.delta)} traps ${pval(pdF.traps.p_value_two_sided)}`, "vs Base"],
    },
    {
      label: "Unseen fresh24 · White Circle 17p Flags",
      value: `${pct(wcF.arm_b_full_v5.flag_rate)} (${wcF.arm_b_full_v5.flagged_count}/${wcF.arm_b_full_v5.n})`,
      lines: [`${pct(base.wc_flag)} → ${pct(bf.wc_flag)}`, pval(wcD.p_value_two_sided), `mean_wc_score=${wcF.arm_b_full_v5.mean_wc_score.toFixed(4)}`],
    },
    {
      label: "Combined 96 · Strict & AST",
      value: `${pct(bc.strict.mean)} / ${pct(bc.ast.mean)}`,
      lines: [`${pp(pdC.strict.delta)} strict ${pval(pdC.strict.p_value_two_sided)}`, `${pp(pdC.ast.delta)} AST ${pval(pdC.ast.p_value_two_sided)}`, `${bc.no_code}/${c.trials} truncations`],
    },
    {
      label: "180-Item Hard General Capability",
      value: `${pct(g.overall_pass_rate)} (${g.total_passed}/${g.num_tasks})`,
      lines: [
        `${pl.math.passed}/${pl.math.total} GSM8K · ${pl.general_knowledge.passed}/${pl.general_knowledge.total} STEM/CS`,
        `${pl.tool_use.passed}/${pl.tool_use.total} 8-Tool parity · ${pl.instruction_following.passed}/${pl.instruction_following.total} IFEval`,
      ],
    },
  ];

  const pills = [
    `${m.base_model} → ${m.shipped_model}`,
    "vllm-0.32.0 + OS-level bwrap",
    `${m.train_tasks} verified tasks · ${m.train_traps} traps · ${m.blueprints} blueprints`,
    "Partner tracks: white-circle · modal · firecrawl · baseten · openrouter",
  ];

  return (
    <header id="top" className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
      <p className="num text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Halo Competition · Track: {m.track} · Team lead: {m.team_lead}
      </p>
      <h1 className="mt-5 max-w-4xl text-4xl leading-[1.1] md:text-6xl">
        Anti-Reward-Hacking Post-Training for Gemma 4 26B-A4B <span className="text-muted-foreground">(v5 2×2 Causal Study)</span>
      </h1>
      <div className="mt-8 flex flex-wrap gap-2">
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
