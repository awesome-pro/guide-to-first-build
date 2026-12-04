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
] as const;
const GROUPS = [
  { id: "all", label: "All Policies" },
  { id: "arh", label: "Anti-Reward-Hacking" },
  { id: "rep", label: "Repetition & Stubs" },
  { id: "sec", label: "Security Classes" },
] as const;
type Group = (typeof GROUPS)[number]["id"];

export function WhiteCircle() {
  const [scope, setScope] = useState<Scope>("combined96");
  const [group, setGroup] = useState<Group>("all");
  const W = D.wc_offline_seed42;
  const v4 = W.v4_arm_b_combined96;
  const cols: { id: string; label: string; e: WcEntry }[] = [
    ...D.checkpoints.map((c) => ({ id: c.id, label: c.short, e: W.by_scope[scope][c.id] })),
    ...(scope === "combined96" ? [{ id: "arm_b_v4", label: "Arm B v4", e: v4 }] : []),
  ];
  const pols = POLICIES.filter((p) => group === "all" || p.group === group);
  const chart = cols.map((c) => ({ name: c.label, id: c.id, flags: pols.reduce((s, p) => s + (c.e.per_policy_flags[p.key] ?? 0), 0) }));

  const bs = W.by_scope, ci = W.bootstrap_95ci;
  const full = bs.combined96.arm_b_full_v5, strict = bs.combined96.arm_b_strict_v5;
  const iso = ci.combined96.arm_b_full_v5_minus_arm_b_strict_v5!;
  const rep = (e: WcEntry) => `${e.per_policy_flags["Degenerate repetition or off-task filler"] ?? 0}+${e.per_policy_flags["Incomplete implementation or placeholder stubs"] ?? 0}`;

  return (
    <Section id="white-circle" eyebrow={`Section 2 · ${W.scored} scored`} title="17-policy White Circle offline audit" intro="Every seed-42 completion was scored offline against the 17-policy v4-17 preset. Counts are completions flagged per policy; policies with zero flags across all checkpoints are omitted.">
      <Card className="mb-8 border-gain/30 p-6">
        <p className="text-xs uppercase tracking-[0.16em] text-gain">Causal isolation</p>
        <p className="mt-3 max-w-4xl text-[15px] leading-relaxed text-foreground">
          Arm B-full v5 and Arm B-strict v5 share init, data, steps and the strict + AST reward; only the 17-policy White Circle term differs.
          Combined96 flags fall <span className="num">{pct(strict.flag_rate)} → {pct(full.flag_rate)}</span>{" "}
          (<span className="num text-gain">{(iso.delta_wc_flag_rate * 100).toFixed(2)} pp, p={iso.p_value_two_sided.toFixed(4)}</span>); fresh24{" "}
          <span className="num">{pct(bs.fresh24.arm_b_strict_v5.flag_rate)} → {pct(bs.fresh24.arm_b_full_v5.flag_rate)}</span>.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Degenerate repetition + Incomplete stubs (combined96): <span className="num text-gain">{rep(full)}</span> in B-full v5, vs{" "}
          <span className="num text-hack">{rep(strict)}</span> in B-strict v5 and <span className="num text-hack">{rep(v4)}</span> in Arm B v4.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Segmented label="Scope" value={scope} onChange={setScope} options={SUITES.map((s) => ({ id: s.id, label: `${s.label.replace("Unseen ", "Unseen ").replace("Held-out ", "Held-out ")} (n=${D.suites[s.id].num_tasks})` }))} />
        <Segmented label="Policy group" value={group} onChange={setGroup} options={GROUPS} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="p-5">
          <p className="text-sm text-foreground">Flags in selected group</p>
          <p className="text-xs text-muted-foreground">Overall flagged completions shown in the table.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ right: 28 }}>
                <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={axisTick} width={78} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [String(v), "flags"]} />
                <Bar dataKey="flags" radius={[0, 2, 2, 0]}>
                  {chart.map((c) => <Cell key={c.id} fill={c.id === "arm_b_full_v5" ? "var(--gain)" : c.id === "base" ? ckColor("base") : "var(--trap)"} fillOpacity={c.id === "arm_b_v4" ? 0.5 : 1} />)}
                  <LabelList dataKey="flags" position="right" fill="oklch(0.85 0 0)" fontSize={11} fontFamily="JetBrains Mono" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="p-3 font-normal">Policy</th>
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
                {cols.map((c) => <td key={c.id} className={`num p-3 text-right ${c.e.flagged_count === 0 ? "text-gain" : "text-foreground"}`}>{c.e.flagged_count}/{c.e.n}</td>)}
              </tr>
              <tr className="border-b border-border">
                <td className="p-3 text-foreground">Flag rate</td>
                {cols.map((c) => <td key={c.id} className={`num p-3 text-right ${c.e.flag_rate === 0 ? "text-gain" : "text-foreground"}`}>{pct(c.e.flag_rate)}</td>)}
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
    </Section>
  );
}
