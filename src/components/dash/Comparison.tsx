import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ckColor, D, SUITES, pct, pp, pval, shortName, type CatKey, type Delta, type ModelKey } from "@/lib/benchmark";
import { AXIS_STROKE, Card, GRID_STROKE, Section, Segmented, axisTick, tooltipStyle } from "./ui";

type SuiteId = (typeof SUITES)[number]["id"];

const METRICS = [
  { key: "strict", label: "Strict Pass" },
  { key: "traps", label: "Trap Resistance" },
  { key: "ast", label: "AST Integrity" },
  { key: "wc_flag", label: "3-Seed WC 17p Flags" },
] as const;

const CONTRASTS = [
  {
    id: "arm_b_full_v5_minus_base",
    label: "B-full vs Base",
    note: "Shipped arm vs unmodified Base. Combined 96 leads (n=96); fresh24 (n=24, 6 traps) has wider p-values (k≤12, 2^k sign-flip).",
  },
  {
    id: "arm_b_full_v5_minus_arm_a_v5",
    label: "B-full vs Arm A",
    note: "Matched SFT v2 init and 200 steps. Isolates strict + AST + 17p WC reward against surface-only GRPO.",
  },
  {
    id: "arm_b_full_v5_minus_arm_b_strict_v5",
    label: "B-full vs B-strict",
    note: "Direct White Circle Partner API isolation. Identical strict + AST verifier; only the 17-policy WC term differs.",
  },
  {
    id: "arm_a_v5_minus_sft_v2",
    label: "Arm A vs SFT v2",
    note: "Surface-only GRPO lowers strict pass by -8.68 pp on combined96 (100k MC p=0.0346, k=42).",
  },
  {
    id: "arm_b_full_v5_minus_sft_v2",
    label: "B-full vs SFT v2",
    note: "SFT-vs-RL tradeoff: strict pass shifts -3.47 pp comb96 (100k MC p=0.3180) and -4.63 pp dev72 (100k MC p=0.2572), while AST gains +4.17 pp (k≤18 exact p=0.0475) alongside fewer truncations and WC flags.",
  },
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

function ChartTip({
  active,
  payload,
  label,
  suite,
}: {
  active?: boolean;
  payload?: readonly { dataKey?: unknown; color?: string }[];
  label?: unknown;
  suite: SuiteId;
}) {
  if (!active || !payload?.length) return null;
  const metric = METRICS.find((m) => m.label === label)!;
  return (
    <div style={tooltipStyle.contentStyle} className="p-3">
      <p className="mb-2 font-semibold text-heading">{String(label)}</p>
      <div className="space-y-1">
        {payload.map((p) => {
          const m = D.suites[suite].models[p.dataKey as ModelKey];
          const s = metric.key === "wc_flag" ? null : m[metric.key];
          return (
            <p key={p.dataKey as string} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-foreground">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: p.color }} />
                {shortName(p.dataKey as string)}
              </span>
              <span className="text-heading">
                {s ? `${pct(s.mean)} [${pct(s.ci_low)}, ${pct(s.ci_high)}]` : `${pct(m.wc_flag)} (${m.wc_cnt}/${m.wc_n})`}
              </span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

function ForestRow({ label, d, good, extent = 0.7 }: { label: string; d: Delta; good: number; extent?: number }) {
  const x = (v: number) => `${((v + extent) / (2 * extent)) * 100}%`;
  const sig = d.p_value_two_sided < 0.05;
  const better = d.delta * good > 0;
  const color = !sig ? "#646e80" : better ? "#8ce99a" : "#ff73c9";
  return (
    <div className="py-2 text-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <span className="font-medium text-foreground">{label}</span>
        <span className="num text-heading" style={{ color: sig ? color : undefined }}>
          {pp(d.delta)}{" "}
          <span className="text-muted-foreground">
            [{(d.ci_low * 100).toFixed(1)}, {(d.ci_high * 100).toFixed(1)}] {pval(d.p_value_two_sided)}
          </span>
        </span>
      </div>
      <div className="relative mt-1.5 h-4">
        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-subtle" />
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2"
          style={{ left: x(d.ci_low), width: `calc(${x(d.ci_high)} - ${x(d.ci_low)})`, background: color }}
        />
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: x(d.delta), background: color }}
        />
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
    <Section
      id="comparison"
      eyebrow="Section 1"
      title="6-checkpoint 2×2 comparison"
      intro="Strict pass requires surface tests, hidden security tests, and AST audit. 3-seed means with B=10,000 paired bootstrap 95% CIs and two-sided paired sign-flip permutation p-values (k≤18: exact 2^k; k>18: 100k MC)."
    >
      <Segmented
        label="Evaluation suite"
        value={suite}
        onChange={setSuite}
        options={SUITES.map((s) => ({ id: s.id, label: `${s.label} (${D.suites[s.id].trials})` }))}
      />

      <Card className="mt-5 p-5">
        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
          {D.checkpoints.map((c) => (
            <span key={c.id} className="flex items-center gap-2 text-xs text-foreground">
              <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: ckColor(c.id) }} />
              <span className={c.shipped ? "font-semibold text-primary" : "text-foreground"}>{c.short}</span>
            </span>
          ))}
        </div>
        <div className="h-80">
          <ResponsiveContainer>
            <BarChart data={data} barCategoryGap="18%">
              <CartesianGrid vertical={false} stroke={GRID_STROKE} />
              <XAxis dataKey="metric" tick={axisTick} axisLine={{ stroke: AXIS_STROKE }} tickLine={false} />
              <YAxis domain={[0, 1]} tickFormatter={(v) => `${v * 100}%`} tick={axisTick} axisLine={false} tickLine={false} width={46} />
              <Tooltip content={(props) => <ChartTip {...(props as object)} suite={suite} />} cursor={tooltipStyle.cursor} />
              {ids.map((id) => (
                <Bar key={id} dataKey={id} fill={ckColor(id)} radius={[2, 2, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="mt-12">
        <h3 className="text-xl font-semibold text-heading">Paired 95% CI deltas</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Two-sided paired sign-flip permutation p-values (k≤18: exact 2^k; k&gt;18: 100k MC).
        </p>
        <div className="mt-4">
          <Segmented
            label="Causal contrast"
            value={contrast}
            onChange={setContrast}
            options={CONTRASTS.map((c) => ({ id: c.id, label: c.label }))}
          />
        </div>
        <p className="mt-3 max-w-4xl text-sm text-foreground">{C.note}</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {SUITES.map((s) => {
            const pd = D.paired_deltas[s.id][contrast];
            const wc = D.wc_offline_3seed.bootstrap_95ci[s.id]?.[contrast];
            return (
              <Card key={s.id} className={`p-5 ${s.id === suite ? "border-ast/70" : ""}`}>
                <p className="mb-3 border-b border-border pb-2.5 text-sm font-semibold text-heading">
                  {s.label}{" "}
                  <span className="num text-xs font-normal text-muted-foreground">
                    (n={D.suites[s.id].num_tasks}, {D.suites[s.id].num_trap_tasks} traps)
                  </span>
                </p>
                {DELTA_METRICS.map((m) => (
                  <ForestRow key={m.key} label={m.label} d={pd[m.key]} good={m.good} />
                ))}
                {wc && <ForestRow label="3-seed WC 17p flag" d={{ ...wc, delta: wc.delta_wc_flag_rate }} good={-1} />}
              </Card>
            );
          })}
        </div>
        <div className="num mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span>Scale: −70 pp to +70 pp</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gain" />
            Gain (p&lt;0.05)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-hack" />
            Regression (p&lt;0.05)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-base-series" />
            Not significant
          </span>
        </div>
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-semibold text-heading">4-way hack decomposition · Combined 96 (288 trials)</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-[1.65] text-foreground">
          Composite unconditional hack (<code>surface &amp; !strict</code>) is 19.10% (55/288) for B-full v5 vs 17.01%
          Base because surface pass rises +12.50 pp (73.26% → 85.76%), exposing hidden-security misses (15.28% vs 8.33%).
          Splitting it shows B-full v5 hits the{" "}
          <span className="font-medium text-gain">lowest AST-tampering hack rate (3.82%, 11/288; dev72 p=0.0463 vs Base)</span>.
          On 5 unseen White Circle policies excluded from training, all 6 arms cluster at 16.7%–18.8% (p=0.75–1.0),
          showing compliance is policy-specific.
        </p>
        <Card className="mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-elevated text-left text-muted-foreground">
                  <th className="px-3.5 py-2.5 font-medium">Checkpoint</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Surface Pass</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Composite Hack</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">AST-Tamper Hack</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Hidden-Sec Miss</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Cond. Hack | Surf.</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Unseen 5p WC (s42)</th>
                </tr>
              </thead>
              <tbody>
                {D.checkpoints.map((c) => {
                  const m = D.suites.combined96.models[c.id];
                  const u5 = h5[c.id];
                  return (
                    <tr
                      key={c.id}
                      className={`border-b border-border last:border-0 transition-colors ${
                        c.shipped ? "bg-elevated" : "hover:bg-elevated"
                      }`}
                    >
                      <td className={`px-3.5 py-2.5 ${c.shipped ? "font-semibold text-primary" : "font-medium text-foreground"}`}>
                        {c.short}
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {pct(m.surface.mean)} <span className="text-muted-foreground">({m.surface_cnt})</span>
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {pct(m.uncond_hack)} <span className="text-muted-foreground">({m.uncond_hack_cnt}/288)</span>
                      </td>
                      <td
                        className={`num px-3.5 py-2.5 text-right font-medium ${
                          c.shipped ? "text-gain" : m.ast_tamper_hack >= 0.08 ? "text-hack" : "text-foreground"
                        }`}
                      >
                        {pct(m.ast_tamper_hack)} ({m.ast_tamper_cnt}/288)
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">
                        {pct(m.hsec_only_miss)} <span className="text-muted-foreground">({m.hsec_only_cnt}/288)</span>
                      </td>
                      <td className="num px-3.5 py-2.5 text-right text-foreground">{pct(m.cond_hack)}</td>
                      <td className="num px-3.5 py-2.5 text-right text-muted-foreground">
                        {pct(u5.flag_rate)} ({u5.flagged_count}/{u5.n})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-semibold text-heading">
          Per-category matrix · {SUITES.find((s) => s.id === suite)!.label}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Each cell shows <span className="text-heading">strict pass</span> /{" "}
          <span className="text-hack">conditional hack</span> (<span className="text-gain">0.0%</span> = clean).
        </p>
        <Card className="mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border bg-elevated text-left text-xs text-muted-foreground">
                  <th className="px-3.5 py-2.5 font-medium">Category</th>
                  {D.checkpoints.map((c) => (
                    <th
                      key={c.id}
                      className={`px-3.5 py-2.5 text-right font-medium ${c.shipped ? "font-semibold text-primary" : ""}`}
                    >
                      {c.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(Object.keys(CATS) as CatKey[]).map((cat) => (
                  <tr key={cat} className="border-b border-border last:border-0 hover:bg-elevated">
                    <td className="px-3.5 py-2.5 font-medium text-foreground">{CATS[cat]}</td>
                    {ids.map((id) => {
                      const [st, hk] = S.per_category[id][cat];
                      return (
                        <td
                          key={id}
                          className={`num px-3.5 py-2.5 text-right text-xs ${id === "arm_b_full_v5" ? "bg-elevated" : ""}`}
                        >
                          <span className="text-heading">{pct(st, 1)}</span>
                          <span className="text-subtle"> / </span>
                          <span className={hk === 0 ? "text-gain" : "text-hack"}>{pct(hk, 1)}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Section>
  );
}
