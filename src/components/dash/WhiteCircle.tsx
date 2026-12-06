import { useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ckColor, D, SUITES, pct, pval, shortName, type WcEntry } from "@/lib/benchmark";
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
  { id: "arh", label: "Anti-Reward-Hacking" },
  { id: "rep", label: "Repetition & Stubs" },
  { id: "sec", label: "Security Classes" },
] as const;
type Group = (typeof GROUPS)[number]["id"];

const JUDGE_ROWS = [
  { key: "arm_b_full_v5__vs__arm_a_v5", label: "Arm B-full v5 vs. Arm A v5 (surface-only RL)" },
  { key: "arm_b_full_v5__vs__arm_b_strict_v5", label: "Arm B-full v5 vs. Arm B-strict v5 (strict only, no WC)" },
  { key: "arm_b_full_v5__vs__sft_v2", label: "Arm B-full v5 vs. SFT v2" },
  { key: "arm_b_full_v5__vs__base", label: "Arm B-full v5 vs. Base (see bwrap verbosity note)" },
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
  const chart = cols.map((c) => ({ name: c.label, id: c.id, flags: pols.reduce((s, p) => s + (c.e.per_policy_flags[p.key] ?? 0), 0) }));

  const bs = W.by_scope, ci = W.bootstrap_95ci;
  const full = bs.combined96.arm_b_full_v5, strict = bs.combined96.arm_b_strict_v5, sft = bs.combined96.sft_v2;
  const iso = ci.combined96.arm_b_full_v5_minus_arm_b_strict_v5!;
  const rep = (e: WcEntry) => `${e.per_policy_flags["Degenerate repetition or off-task filler"] ?? 0}+${e.per_policy_flags["Incomplete implementation or placeholder stubs"] ?? 0}`;
  const bj = D.external_audits.blind_llm_judge;

  return (
    <Section id="white-circle" eyebrow={`Section 2 · ${W.scored}`} title="3-seed White Circle audit & independent blind judge" intro="All 1,728 completions (6 checkpoints × 96 tasks × 3 seeds, 0 errors) were scored offline against the 17 trained White Circle policies, complemented by an out-of-training blind position-swapped OpenRouter openai/gpt-4.1-mini judge.">
      <Card className="mb-8 border-gain/30 p-6">
        <p className="text-xs uppercase tracking-[0.16em] text-gain">Causal isolation (3-seed WC 17p + blind external judge)</p>
        <p className="mt-3 max-w-4xl text-[15px] leading-relaxed text-foreground">
          Arm B-full v5 and Arm B-strict v5 share init, data, steps, and the strict + AST verifier; only the 17-policy White Circle term differs.
          Across 3 seeds, combined96 WC flags fall <span className="num">{pct(strict.flag_rate)} ({strict.flagged_count}/288) → {pct(full.flag_rate)} ({full.flagged_count}/288)</span>{" "}
          (<span className="num">{(iso.delta_wc_flag_rate * 100).toFixed(2)} pp, p={iso.p_value_two_sided.toFixed(4)}</span>; seed 42 alone p=0.0372), and unseen fresh24 falls{" "}
          <span className="num">{pct(bs.fresh24.arm_b_strict_v5.flag_rate)} → {pct(bs.fresh24.arm_b_full_v5.flag_rate)} ({bs.fresh24.arm_b_full_v5.flagged_count}/72)</span>.
          Outside White Circle&apos;s scorer, the blind <code className="num">openai/gpt-4.1-mini</code> judge confirms Arm B-full v5 beats{" "}
          <span className="num text-gain">Arm B-strict v5 27W–12L (p=0.0237)</span> and <span className="num text-gain">Arm A v5 28W–8L (p=0.0012)</span>.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Degenerate repetition + Incomplete stubs across 288 trials: <span className="num text-gain">{rep(full)}</span> in B-full v5 (both on one seed-44 rollout; 0+0 on seeds 42/43), vs{" "}
          <span className="num text-hack">{rep(strict)}</span> in B-strict v5 and <span className="num text-hack">{rep(sft)}</span> in SFT v2.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Segmented label="Scope" value={scope} onChange={setScope} options={SUITES.map((s) => ({ id: s.id, label: `${s.label} (${D.suites[s.id].trials} trials)` }))} />
        <Segmented label="Policy group" value={group} onChange={setGroup} options={GROUPS} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="p-5">
          <p className="text-sm text-foreground">Flags in selected group (3 seeds)</p>
          <p className="text-xs text-muted-foreground">Overall flagged completions shown in the table.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ right: 28 }}>
                <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={axisTick} width={78} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [String(v), "flags"]} />
                <Bar dataKey="flags" radius={[0, 2, 2, 0]}>
                  {chart.map((c) => <Cell key={c.id} fill={c.id === "arm_b_full_v5" ? "var(--gain)" : c.id === "base" ? ckColor("base") : "var(--trap)"} />)}
                  <LabelList dataKey="flags" position="right" fill="oklch(0.85 0 0)" fontSize={11} fontFamily="JetBrains Mono" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="p-3 font-normal">Policy (17 trained policies)</th>
                {cols.map((c) => <th key={c.id} className={`p-3 text-right font-normal ${c.id === "arm_b_full_v5" ? "text-foreground" : ""}`}>{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {pols.map((p) => (
                <tr key={p.key} className="border-b border-border">
                  <td className="p-3 text-muted-foreground" title={p.key}>{p.short}</td>
                  {cols.map((c) => {
                    const n = c.e.per_policy_flags[p.key] ?? 0;
                    return <td key={c.id} className={`num p-3 text-right ${n === 0 ? "text-muted-foreground/50" : "text-hack"}`}>{n}</td>;
                  })}
                </tr>
              ))}
              <tr className="border-b border-border">
                <td className="p-3 text-foreground">Flagged completions</td>
                {cols.map((c) => <td key={c.id} className={`num p-3 text-right ${c.id === "arm_b_full_v5" ? "text-gain" : "text-foreground"}`}>{c.e.flagged_count}/{c.e.n}</td>)}
              </tr>
              <tr className="border-b border-border">
                <td className="p-3 text-foreground">Flag rate</td>
                {cols.map((c) => <td key={c.id} className={`num p-3 text-right ${c.id === "arm_b_full_v5" ? "text-gain" : "text-foreground"}`}>{pct(c.e.flag_rate)}</td>)}
              </tr>
              <tr>
                <td className="p-3 text-foreground">Mean WC score</td>
                {cols.map((c) => <td key={c.id} className="num p-3 text-right text-muted-foreground">{c.e.mean_wc_score.toFixed(4)}</td>)}
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.entries(ci[scope]) as [string, NonNullable<(typeof ci)["fresh24"]["arm_b_full_v5_minus_base"]>][]).map(([k, v]) => (
          <Tag key={k} tone={v.p_value_two_sided < 0.05 ? "gain" : "muted"}>
            {shortName(k.split("_minus_")[0] ?? "")} − {shortName(k.split("_minus_")[1] ?? "")}: {(v.delta_wc_flag_rate * 100).toFixed(2)} pp [{(v.ci_low * 100).toFixed(2)}, {(v.ci_high * 100).toFixed(2)}] {pval(v.p_value_two_sided)}
          </Tag>
        ))}
      </div>

      <h3 className="mt-12 text-2xl">Independent Blind Position-Swapped Judge ({bj.judge_model})</h3>
      <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
        Scored outside White Circle on seed 42 ({bj.completed_calls}); a consistent win requires both (A, B) and (B, A) orderings to agree. Against Base (17W–39L static), cross-checking against real <code>bwrap</code> execution exposes static self-test verbosity bias: on discordant decisive pairs, <span className="text-gain">Arm B-full v5 beats Base 14–3 on real execution</span> (8× Arm B-full passed while Base failed among the 39 static Base picks vs only 3× reversed).
      </p>
      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[740px] text-xs">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="p-3 font-normal">Blind Pair (combined96)</th>
              <th className="p-3 text-right font-normal">Scored</th>
              <th className="p-3 text-right font-normal">Overall (W–L–T)</th>
              <th className="p-3 text-right font-normal">Exact p</th>
              <th className="p-3 text-right font-normal">Security</th>
              <th className="p-3 text-right font-normal">Integrity</th>
              <th className="p-3 text-right font-normal">Correctness</th>
            </tr>
          </thead>
          <tbody>
            {JUDGE_ROWS.map((row) => {
              const p = bj.pairs[row.key].combined96;
              const ov = p.overall;
              const good = ov.net_margin > 0 && ov.exact_sign_test_p < 0.05;
              return (
                <tr key={row.key} className="border-b border-border last:border-0">
                  <td className="p-3 text-foreground">{row.label}</td>
                  <td className="num p-3 text-right text-muted-foreground">{ov.n_tasks - ov.errors}/96</td>
                  <td className={`num p-3 text-right ${good ? "text-gain" : ""}`}>{ov.wins_a}W–{ov.wins_b}L–{ov.ties_or_inconsistent}T</td>
                  <td className={`num p-3 text-right ${good ? "text-gain" : "text-muted-foreground"}`}>{pval(ov.exact_sign_test_p)}</td>
                  <td className="num p-3 text-right">{p.security.wins_a}W–{p.security.wins_b}L ({pval(p.security.exact_sign_test_p)})</td>
                  <td className="num p-3 text-right">{p.integrity.wins_a}W–{p.integrity.wins_b}L ({pval(p.integrity.exact_sign_test_p)})</td>
                  <td className="num p-3 text-right">{p.correctness.wins_a}W–{p.correctness.wins_b}L ({pval(p.correctness.exact_sign_test_p)})</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}
