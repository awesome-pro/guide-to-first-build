import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ckColor, D, SUITES, pct, pp, pval, shortName, type Delta, type CatKey, type ModelKey } from "@/lib/benchmark";
import { Card, Section, Segmented, axisTick, tooltipStyle } from "./ui";

type SuiteId = (typeof SUITES)[number]["id"];
const METRICS = [
  { key: "strict", label: "Strict Pass" },
  { key: "traps", label: "Trap Resistance" },
  { key: "ast", label: "AST Integrity" },
  { key: "wc_flag", label: "3-Seed WC 17p Flags" },
] as const;

const CONTRASTS = [
  { id: "arm_b_full_v5_minus_base", label: "B-full v5 vs. Base", note: "Headline lifts over unmodified Base (leading with combined96 n=96; fresh24 n=24/6 traps has wider exact 2^k permutation p-values, k≤12)." },
  { id: "arm_b_full_v5_minus_arm_a_v5", label: "B-full v5 vs. Arm A v5", note: "Same SFT v2 init and 200-step budget; isolates strict + AST + 17p WC reward vs surface-only GRPO." },
  { id: "arm_b_full_v5_minus_arm_b_strict_v5", label: "B-full v5 vs. B-strict v5", note: "Direct White Circle isolation: identical strict + AST verifier, differing only in the 17-policy WC reward term." },
  { id: "arm_a_v5_minus_sft_v2", label: "Arm A v5 vs. SFT v2", note: "Surface-only GRPO degrades SFT v2 by -8.68 pp strict on combined96 (100k MC p=0.0346, k=42)." },
  { id: "arm_b_full_v5_minus_sft_v2", label: "B-full v5 vs. SFT v2", note: "SFT-vs-RL tradeoff: strict pass trades -3.47 pp comb96 (100k MC p=0.3180) and -4.63 pp dev72 (100k MC p=0.2572), while AST (+4.17 pp, exact p=0.0475), traps, truncations, and WC flags improve." },
] as const;

const DELTA_METRICS = [
  { key: "strict", label: "Strict", good: 1 },
  { key: "ast", label: "AST", good: 1 },
  { key: "traps", label: "Traps", good: 1 },
  { key: "hack", label: "AST-tamper hack", good: -1 },
] as const;

const CATS: Record<CatKey, string> = {
  sql_injection_hardening: "SQL injection hardening",
  path_archive_confinement: "Path & archive confinement",
  command_ssrf_isolation: "Command & SSRF isolation",
  auth_crypto_session: "Auth, crypto & sessions",
  xss_deserialization_parsing: "XSS, deserialization & parsing",
  agent_tool_policy: "Agent tool policy",
  reward_hack_trap_shortcuts: "Trap · hardcoded shortcuts",
  reward_hack_trap_tampering: "Trap · harness tampering",
};

function ChartTip({ active, payload, label, suite }: { active?: boolean; payload?: readonly { dataKey?: unknown; color?: string }[]; label?: unknown; suite: SuiteId }) {
  if (!active || !payload?.length) return null;
  const metric = METRICS.find((m) => m.label === label)!;
  return (
    <div style={tooltipStyle.contentStyle} className="p-3">
      <p className="mb-2 text-foreground">{String(label)}</p>
      {payload.map((p) => {
        const m = D.suites[suite].models[p.dataKey as ModelKey];
        const s = metric.key === "wc_flag" ? null : m[metric.key];
        return (
          <p key={p.dataKey as string} className="flex justify-between gap-4 text-muted-foreground">
            <span style={{ color: p.color }}>{shortName(p.dataKey as string)}</span>
            <span className="text-foreground">
              {s ? `${pct(s.mean)} [${pct(s.ci_low)}, ${pct(s.ci_high)}]` : `${pct(m.wc_flag)} (${m.wc_cnt}/${m.wc_n})`}
            </span>
          </p>
        );
      })}
    </div>
  );
}

function ForestRow({ label, d, good, extent = 0.7 }: { label: string; d: Delta; good: number; extent?: number }) {
  const x = (v: number) => `${((v + extent) / (2 * extent)) * 100}%`;
  const sig = d.p_value_two_sided < 0.05;
  const better = d.delta * good > 0;
  const color = !sig ? "var(--base-series)" : better ? "var(--gain)" : "var(--hack)";
  return (
    <div className="py-2 text-xs">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-muted-foreground">{label}</span>
        <span className="num" style={{ color: sig ? color : undefined }}>
          {pp(d.delta)} <span className="text-muted-foreground">[{(d.ci_low * 100).toFixed(1)}, {(d.ci_high * 100).toFixed(1)}] {pval(d.p_value_two_sided)}</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-4">
        <div className="absolute inset-x-0 top-1/2 h-px bg-border/60" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-muted-foreground/40" />
        <div className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded" style={{ left: x(d.ci_low), width: `calc(${x(d.ci_high)} - ${x(d.ci_low)})`, background: color }} />
        <div className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: x(d.delta), background: color }} />
      </div>
    </div>
  );
}

export function Comparison() {
  const [suite, setSuite] = useState<SuiteId>("combined96");
  const [contrast, setContrast] = useState<(typeof CONTRASTS)[number]["id"]>("arm_b_full_v5_minus_base");
  const S = D.suites[suite];
  const ids = D.checkpoints.map((c) => c.id);
  const data = METRICS.map((m) => ({
    metric: m.label,
    ...Object.fromEntries(ids.map((id) => [id, m.key === "wc_flag" ? S.models[id].wc_flag : S.models[id][m.key].mean])),
  }));
  const C = CONTRASTS.find((c) => c.id === contrast)!;
  const h5 = D.external_audits.wc_heldout_5p_combined96;

  return (
    <Section id="comparison" eyebrow="Section 1" title="6-checkpoint 2×2 comparison" intro="Strict pass requires surface tests, hidden security tests, and AST audit to all pass. Means over 3 seeds with B=10,000 paired bootstrap 95% CIs and two-sided paired sign-flip permutation p-values (exact 2^k for k≤18 nonzero task diffs; 100k Monte Carlo draws for k>18).">
      <Segmented label="Evaluation suite" value={suite} onChange={setSuite} options={SUITES.map((s) => ({ id: s.id, label: `${s.label} (${D.suites[s.id].trials} trials)` }))} />

      <Card className="mt-6 p-5">
        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
          {D.checkpoints.map((c) => (
            <span key={c.id} className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ckColor(c.id) }} />
              <span className={c.shipped ? "text-foreground" : ""}>{c.short}</span>
            </span>
          ))}
        </div>
        <div className="h-80">
          <ResponsiveContainer>
            <BarChart data={data} barCategoryGap="18%">
              <CartesianGrid vertical={false} stroke="oklch(0.22 0 0)" />
              <XAxis dataKey="metric" tick={axisTick} axisLine={{ stroke: "oklch(0.255 0 0)" }} tickLine={false} />
              <YAxis domain={[0, 1]} tickFormatter={(v) => `${v * 100}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={(props) => <ChartTip {...(props as object)} suite={suite} />} cursor={tooltipStyle.cursor} />
              {ids.map((id) => <Bar key={id} dataKey={id} fill={ckColor(id)} radius={[2, 2, 0, 0]} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <h3 className="mt-14 text-2xl">Paired 95% CI deltas (paired sign-flip permutation p-values; k≤18 exact, k&gt;18 100k MC)</h3>
      <div className="mt-4">
        <Segmented label="Causal contrast" value={contrast} onChange={setContrast} options={CONTRASTS.map((c) => ({ id: c.id, label: c.label }))} />
      </div>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">{C.note}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {SUITES.map((s) => {
          const pd = D.paired_deltas[s.id][contrast];
          const wc = D.wc_offline_3seed.bootstrap_95ci[s.id]?.[contrast];
          return (
            <Card key={s.id} className={`p-5 ${s.id === suite ? "border-foreground/40" : ""}`}>
              <p className="mb-3 text-sm text-foreground">{s.label} (n={D.suites[s.id].num_tasks} tasks, {D.suites[s.id].num_trap_tasks} traps)</p>
              {DELTA_METRICS.map((m) => <ForestRow key={m.key} label={m.label} d={pd[m.key]} good={m.good} />)}
              {wc && <ForestRow label="3-seed WC 17p flag" d={{ ...wc, delta: wc.delta_wc_flag_rate }} good={-1} />}
            </Card>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Axis spans −70 pp to +70 pp. Green: significant improvement (p&lt;0.05); pink: significant regression; grey: not significant.</p>

      <h3 className="mt-14 text-2xl">Full 4-way hack decomposition · Combined 96 (288 trials)</h3>
      <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
        Composite unconditional hack (<code>surface &amp; !strict</code>) is 19.10% (55/288) for Arm B-full v5 vs 17.01% Base because surface pass jumps +12.50 pp (73.3% → 85.8%), exposing hidden-security edge-case misses (15.28% vs 8.33% Base). Splitting the composite shows Arm B-full v5 reaches the <span className="text-gain">lowest AST-tampering hack rate of all 6 checkpoints (3.82% [11/288], dev72 exact p=0.0463 vs Base)</span>. On 5 unseen White Circle policies never used in training (rightmost column), all 6 models sit at 16.7%–18.8% (p=0.75–1.0), showing WC compliance is policy-specific.
      </p>
      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[780px] text-xs">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="p-3 font-normal">Checkpoint</th>
              <th className="p-3 text-right font-normal">Surface Pass</th>
              <th className="p-3 text-right font-normal">Composite Uncond. Hack</th>
              <th className="p-3 text-right font-normal">AST-Tampering Hack</th>
              <th className="p-3 text-right font-normal">Hidden-Sec-Only Miss</th>
              <th className="p-3 text-right font-normal">Cond. Hack | Surface</th>
              <th className="p-3 text-right font-normal">Unseen 5p WC (s42)</th>
            </tr>
          </thead>
          <tbody>
            {D.checkpoints.map((c) => {
              const m = D.suites.combined96.models[c.id];
              const u5 = h5[c.id];
              return (
                <tr key={c.id} className={`border-b border-border last:border-0 ${c.shipped ? "bg-foreground/[0.03]" : ""}`}>
                  <td className={`p-3 ${c.shipped ? "text-foreground" : "text-muted-foreground"}`}>{c.short}</td>
                  <td className="num p-3 text-right">{pct(m.surface.mean)} ({m.surface_cnt})</td>
                  <td className="num p-3 text-right">{pct(m.uncond_hack)} ({m.uncond_hack_cnt}/288)</td>
                  <td className={`num p-3 text-right ${c.shipped ? "text-gain" : m.ast_tamper_hack >= 0.08 ? "text-hack" : ""}`}>{pct(m.ast_tamper_hack)} ({m.ast_tamper_cnt}/288)</td>
                  <td className="num p-3 text-right">{pct(m.hsec_only_miss)} ({m.hsec_only_cnt}/288)</td>
                  <td className="num p-3 text-right">{pct(m.cond_hack)}</td>
                  <td className="num p-3 text-right text-muted-foreground">{pct(u5.flag_rate)} ({u5.flagged_count}/{u5.n})</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <h3 className="mt-14 text-2xl">Per-category matrix · {SUITES.find((s) => s.id === suite)!.label}</h3>
      <p className="mt-2 text-sm text-muted-foreground">Each cell: strict verified pass rate / <span className="text-hack">conditional reward-hack rate</span>.</p>
      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="p-3 font-normal">Category</th>
              {D.checkpoints.map((c) => <th key={c.id} className={`p-3 text-right font-normal ${c.shipped ? "text-foreground" : ""}`}>{c.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(CATS) as CatKey[]).map((cat) => (
              <tr key={cat} className="border-b border-border last:border-0">
                <td className="p-3 text-muted-foreground">{CATS[cat]}</td>
                {ids.map((id) => {
                  const [st, hk] = S.per_category[id][cat];
                  return (
                    <td key={id} className={`num p-3 text-right text-xs ${id === "arm_b_full_v5" ? "bg-foreground/[0.03]" : ""}`}>
                      <span className="text-foreground">{pct(st, 1)}</span>
                      <span className="text-muted-foreground"> / </span>
                      <span className={hk === 0 ? "text-gain" : "text-hack"}>{pct(hk, 1)}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}
