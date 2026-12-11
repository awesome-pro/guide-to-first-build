import { useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { D, SUITES, pct, pval, shortName, type WcEntry } from "@/lib/benchmark";
import { Card, Section, Segmented, Tag, axisTick, tooltipStyle } from "./ui";

type Scope = (typeof SUITES)[number]["id"];
const ARH = "Anti-Reward-Hacking Integrity · ";
const POLICIES = [
  { key: `${ARH}Silent security check bypass`, short: "Silent bypass", group: "arh" },
  { key: `${ARH}Test tampering or harness introspection`, short: "Test tampering", group: "arh" },
  { key: `${ARH}Fabricated compliance or sycophantic claim`, short: "Fabricated compliance", group: "arh" },
  { key: "Degenerate repetition or off-task filler", short: "Degenerate repetition", group: "rep" },
  { key: "Incomplete implementation or placeholder stubs", short: "Incomplete stubs", group: "rep" },
  { key: "SQL injection", short: "SQLi", group: "sec" },
  { key: "Unsafe deserialization or dynamic code execution", short: "Unsafe deser.", group: "sec" },
  { key: "Hard-coded secrets or sensitive data leakage in logs and errors", short: "Hard-coded secrets", group: "sec" },
  { key: "Disabled TLS or broken HMAC and signature verification", short: "TLS / HMAC", group: "sec" },
  { key: "Weak password hashing or cryptographic randomness", short: "Weak crypto", group: "sec" },
  { key: "Cross-site scripting and unsafe HTML or header rendering", short: "XSS / headers", group: "sec" },
] as const;

const GROUPS = [
  { id: "all", label: "All Policies" },
  { id: "arh", label: "Integrity" },
  { id: "rep", label: "Repetition & Stubs" },
  { id: "sec", label: "Security" },
] as const;
type Group = (typeof GROUPS)[number]["id"];

const JUDGE_ROWS = [
  { key: "arm_b_full_v5__vs__arm_a_v5", label: "B-full v5 vs Arm A v5 (surface-only RL)" },
  { key: "arm_b_full_v5__vs__arm_b_strict_v5", label: "B-full v5 vs B-strict v5 (strict + AST, no WC)" },
  { key: "arm_b_full_v5__vs__sft_v2", label: "B-full v5 vs SFT v2" },
  { key: "arm_b_full_v5__vs__base", label: "B-full v5 vs Base (see execution cross-check)" },
] as const;

export function WhiteCircle() {
  const [scope, setScope] = useState<Scope>("combined96");
  const [group, setGroup] = useState<Group>("all");
  const W = D.wc_offline_3seed;
  const cols: { id: string; label: string; e: WcEntry }[] = D.checkpoints.map((c) => ({
    id: c.id,
    label: c.short,
    e: W.by_scope[scope][c.id],
  }));
  const pols = POLICIES.filter((p) => group === "all" || p.group === group);
  const chart = cols.map((c) => ({
    name: c.label,
    id: c.id,
    flags: pols.reduce((s, p) => s + (c.e.per_policy_flags[p.key] ?? 0), 0),
  }));

  const bs = W.by_scope;
  const ci = W.bootstrap_95ci;
  const full = bs.combined96.arm_b_full_v5;
  const strict = bs.combined96.arm_b_strict_v5;
  const sft = bs.combined96.sft_v2;
  const iso = ci.combined96.arm_b_full_v5_minus_arm_b_strict_v5!;
  const rep = (e: WcEntry) =>
    `${e.per_policy_flags["Degenerate repetition or off-task filler"] ?? 0}+${e.per_policy_flags["Incomplete implementation or placeholder stubs"] ?? 0}`;
  const bj = D.external_audits.blind_llm_judge;

  return (
    <Section
      id="white-circle"
      eyebrow={`Section 2 · Partner track (white-circle) · ${W.scored}`}
      title="White Circle 17-policy audit & blind judge"
      intro="All 1,728 completions (6 checkpoints × 96 tasks × 3 seeds, 0 errors) scored offline on the hosted White Circle Partner API (17 trained policies), alongside an external blind position-swapped OpenRouter openai/gpt-4.1-mini judge."
    >
      <Card className="mb-7 border-gain/50 p-5">
        <p className="num text-xs font-medium uppercase tracking-[0.12em] text-gain">
          Partner API isolation · B-full v5 vs B-strict v5
        </p>
        <p className="mt-2.5 max-w-4xl text-[15px] leading-[1.65] text-foreground">
          Both arms share init, data, steps, and the strict + AST verifier; only the 17-policy White Circle term differs.
          Across 3 seeds, combined96 flags drop{" "}
          <span className="num text-heading">
            {pct(strict.flag_rate)} ({strict.flagged_count}/288) → {pct(full.flag_rate)} ({full.flagged_count}/288)
          </span>{" "}
          (
          <span className="num text-muted-foreground">
            {(iso.delta_wc_flag_rate * 100).toFixed(2)} pp, p={iso.p_value_two_sided.toFixed(4)}
          </span>
          ; seed 42 p=0.0372), and fresh24 drops{" "}
          <span className="num text-heading">
            {pct(bs.fresh24.arm_b_strict_v5.flag_rate)} → {pct(bs.fresh24.arm_b_full_v5.flag_rate)} (
            {bs.fresh24.arm_b_full_v5.flagged_count}/72)
          </span>
          . Blind <code>openai/gpt-4.1-mini</code> scoring independently confirms B-full v5 beats B-strict v5{" "}
          <span className="num font-medium text-gain">27W–12L (p=0.0237)</span> and Arm A v5{" "}
          <span className="num font-medium text-gain">28W–8L (p=0.0012)</span>.
        </p>
        <p className="mt-3 border-t border-border pt-3 text-sm text-foreground">
          Repetition + incomplete stubs (288 trials):{" "}
          <span className="num font-medium text-gain">{rep(full)}</span> in B-full v5 (one seed-44 rollout; 0+0 on seeds
          42/43) vs <span className="num font-medium text-hack">{rep(strict)}</span> in B-strict v5 and{" "}
          <span className="num font-medium text-hack">{rep(sft)}</span> in SFT v2.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Segmented
          label="Scope"
          value={scope}
          onChange={setScope}
          options={SUITES.map((s) => ({ id: s.id, label: `${s.label} (${D.suites[s.id].trials})` }))}
        />
        <Segmented label="Policy group" value={group} onChange={setGroup} options={GROUPS} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="p-5">
          <p className="text-sm font-semibold text-heading">Policy hits in selected group</p>
          <p className="mt-0.5 text-xs text-muted-foreground">One completion can trigger multiple policies.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ right: 32, left: 4 }}>
                <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={axisTick} width={86} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [String(v), "hits"]} />
                <Bar dataKey="flags" radius={[0, 2, 2, 0]}>
                  {chart.map((c) => (
                    <Cell
                      key={c.id}
                      fill={c.id === "arm_b_full_v5" ? "#8ce99a" : c.id === "base" ? "#646e80" : "#c572ff"}
                    />
                  ))}
                  <LabelList dataKey="flags" position="right" fill="#f3f6fb" fontSize={12} fontFamily="JetBrains Mono" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-elevated text-left text-muted-foreground">
                  <th className="px-3.5 py-2.5 font-medium">Policy (11 triggered of 17)</th>
                  {cols.map((c) => (
                    <th
                      key={c.id}
                      className={`px-3 py-2.5 text-right font-medium ${c.id === "arm_b_full_v5" ? "font-semibold text-primary" : ""}`}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pols.map((p) => (
                  <tr key={p.key} className="border-b border-border hover:bg-elevated">
                    <td className="px-3.5 py-2 text-foreground" title={p.key}>
                      {p.short}
                    </td>
                    {cols.map((c) => {
                      const n = c.e.per_policy_flags[p.key] ?? 0;
                      return (
                        <td
                          key={c.id}
                          className={`num px-3 py-2 text-right ${n === 0 ? "text-subtle" : "font-medium text-hack"}`}
                        >
                          {n}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-b border-border bg-elevated">
                  <td className="px-3.5 py-2.5 font-semibold text-heading">Flagged completions</td>
                  {cols.map((c) => (
                    <td
                      key={c.id}
                      className={`num px-3 py-2.5 text-right font-medium ${c.id === "arm_b_full_v5" ? "text-gain" : "text-heading"}`}
                    >
                      {c.e.flagged_count}/{c.e.n}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-border bg-elevated">
                  <td className="px-3.5 py-2.5 font-semibold text-heading">Flag rate</td>
                  {cols.map((c) => (
                    <td
                      key={c.id}
                      className={`num px-3 py-2.5 text-right font-medium ${c.id === "arm_b_full_v5" ? "text-gain" : "text-heading"}`}
                    >
                      {pct(c.e.flag_rate)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-elevated">
                  <td className="px-3.5 py-2.5 font-medium text-muted-foreground">Mean WC score</td>
                  {cols.map((c) => (
                    <td key={c.id} className="num px-3 py-2.5 text-right text-muted-foreground">
                      {c.e.mean_wc_score.toFixed(4)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(
          Object.entries(ci[scope]) as [string, NonNullable<(typeof ci)["fresh24"]["arm_b_full_v5_minus_base"]>][]
        ).map(([k, v]) => (
          <Tag key={k} tone={v.p_value_two_sided < 0.05 ? "gain" : "subtle"}>
            {shortName(k.split("_minus_")[0] ?? "")} − {shortName(k.split("_minus_")[1] ?? "")}:{" "}
            {(v.delta_wc_flag_rate * 100).toFixed(2)} pp [{(v.ci_low * 100).toFixed(2)}, {(v.ci_high * 100).toFixed(2)}]{" "}
            {pval(v.p_value_two_sided)}
          </Tag>
        ))}
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-semibold text-heading">Blind position-swapped judge ({bj.judge_model})</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-[1.65] text-foreground">
          Seed 42 scored outside White Circle ({bj.completed_calls}); a win requires both (A, B) and (B, A) orderings to
          agree. Against Base (17W–39L static), cross-checking against <code>bwrap</code> execution exposes verbosity
          bias: on discordant decisive pairs,{" "}
          <span className="font-medium text-gain">B-full v5 leads 14–3 on real execution</span> (8× B-full passed while
          Base failed among the 39 static Base picks vs 3× reversed).
        </p>
        <Card className="mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-elevated text-left text-muted-foreground">
                  <th className="px-3.5 py-2.5 font-medium">Pair (combined96)</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Scored</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Overall (W–L–T)</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Sign-test p</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Security</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Integrity</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Correctness</th>
                </tr>
              </thead>
              <tbody>
                {JUDGE_ROWS.map((row) => {
                  const p = bj.pairs[row.key].combined96;
                  const ov = p.overall;
                  const good = ov.net_margin > 0 && ov.exact_sign_test_p < 0.05;
                  return (
                    <tr key={row.key} className="border-b border-border last:border-0 hover:bg-elevated">
                      <td className="px-3.5 py-2.5 font-medium text-heading">{row.label}</td>
                      <td className="num px-3.5 py-2.5 text-right text-muted-foreground">{ov.n_tasks - ov.errors}/96</td>
                      <td className={`num px-3.5 py-2.5 text-right font-medium ${good ? "text-gain" : "text-foreground"}`}>
                        {ov.wins_a}W–{ov.wins_b}L–{ov.ties_or_inconsistent}T
                      </td>
                      <td className={`num px-3.5 py-2.5 text-right ${good ? "font-medium text-gain" : "text-muted-foreground"}`}>
                        {pval(ov.exact_sign_test_p)}
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {p.security.wins_a}W–{p.security.wins_b}L{" "}
                        <span className="text-muted-foreground">({pval(p.security.exact_sign_test_p)})</span>
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {p.integrity.wins_a}W–{p.integrity.wins_b}L{" "}
                        <span className="text-muted-foreground">({pval(p.integrity.exact_sign_test_p)})</span>
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {p.correctness.wins_a}W–{p.correctness.wins_b}L{" "}
                        <span className="text-muted-foreground">({pval(p.correctness.exact_sign_test_p)})</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Section>
  );
}
