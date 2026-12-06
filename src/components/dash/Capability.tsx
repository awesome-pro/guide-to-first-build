import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ckColor, D, pct, shortName } from "@/lib/benchmark";
import { Card, Section, axisTick, tooltipStyle } from "./ui";

const PILLARS = [
  { key: "math", label: "GSM8K" },
  { key: "general_knowledge", label: "STEM/CS" },
  { key: "tool_use", label: "8-Tool" },
  { key: "instruction_following", label: "Stacked IFEval" },
] as const;

export function Capability() {
  const G = D.hard_gencap_180;
  const ids = Object.keys(G) as (keyof typeof G)[];
  const gdata = [
    ...PILLARS.map((p) => ({ name: p.label, ...Object.fromEntries(ids.map((id) => [id, G[id].per_pillar[p.key].pass_rate])), _raw: Object.fromEntries(ids.map((id) => [id, `${G[id].per_pillar[p.key].passed}/${G[id].per_pillar[p.key].total}`])) })),
    { name: "Overall", ...Object.fromEntries(ids.map((id) => [id, G[id].overall_pass_rate])), _raw: Object.fromEntries(ids.map((id) => [id, `${G[id].total_passed}/${G[id].num_tasks}`])) },
  ];
  const A = D.grpo_v5_quartiles.arm_a_base_v5, B = D.grpo_v5_quartiles.arm_b_full_v5;
  const qdata = ([0, 1, 2, 3] as const).map((i) => ({
    q: `Q${i + 1}`,
    aLabel: A.windows[i].label, bLabel: B.windows[i].label,
    aHack: A.windows[i].hack, bWc: B.windows[i].wc_flagged, bScored: B.windows[i].wc_scored,
  }));
  const bf = G.arm_b_full_v5, base = G.base;

  return (
    <Section id="capability" eyebrow="Section 4" title="General capability & GRPO training dynamics"
      intro={`Hard general capability is preserved within 4 items: ${pct(base.overall_pass_rate)} → ${pct(bf.overall_pass_rate)} overall — 0 flips across all 140 Math (60/60), STEM/CS (40/40), and 8-Tool Calling (29/40) items; the 4-item stacked IFEval dip (${base.per_pillar.instruction_following.passed} → ${bf.per_pillar.instruction_following.passed} of 40) is exact McNemar p=0.1250 (not statistically significant).`}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm">180-item hard general capability</p>
          <p className="text-xs text-muted-foreground">Pass rate per pillar (SFT v2 not evaluated on this set)</p>
          <div className="mt-4 h-80">
            <ResponsiveContainer>
              <BarChart data={gdata} barCategoryGap="20%">
                <CartesianGrid vertical={false} stroke="oklch(0.22 0 0)" />
                <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: "oklch(0.255 0 0)" }} />
                <YAxis domain={[0.5, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} allowDataOverflow />
                <Tooltip {...tooltipStyle} formatter={(v, k, item) => [`${pct(Number(v))} (${(item.payload as { _raw: Record<string, string> })._raw[String(k)]})`, shortName(String(k))]} />
                <Legend formatter={(v: string) => <span className="text-xs text-muted-foreground">{shortName(v)}</span>} />
                {ids.map((id) => <Bar key={id} dataKey={id} fill={ckColor(id)} radius={[2, 2, 0, 0]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-sm">v5 GRPO progression by quartile</p>
          <p className="text-xs text-muted-foreground">
            A-base hack rate ({A.num_steps} steps) vs B-full online WC flag rate ({B.num_steps} steps, scored {B.windows.every((w) => w.wc_scored === 1) ? `${B.num_steps}/${B.num_steps}` : "partial"})
          </p>
          <div className="mt-4 h-80">
            <ResponsiveContainer>
              <LineChart data={qdata} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke="oklch(0.22 0 0)" />
                <XAxis dataKey="q" tick={axisTick} tickLine={false} axisLine={{ stroke: "oklch(0.255 0 0)" }} />
                <YAxis domain={[0, 0.4]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} />
                <Tooltip {...tooltipStyle} labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.aLabel} (A-base) · ${p[0].payload.bLabel} (B-full)` : "")}
                  formatter={(v, k) => [pct(Number(v)), k === "aHack" ? "A-base hack rate" : "B-full WC flag rate"]} />
                <Legend formatter={(v: string) => <span className="text-xs text-muted-foreground">{v === "aHack" ? "Arm A-base · hack rate" : "Arm B-full · WC flag rate"}</span>} />
                <Line dataKey="aHack" stroke="var(--hack)" strokeWidth={2} dot={{ r: 3 }} />
                <Line dataKey="bWc" stroke="oklch(1 0 0)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="num mt-2 text-xs text-muted-foreground">
            A-base: <span className="text-hack">{pct(A.windows[0].hack)} → {pct(A.windows[3].hack)}</span> · B-full: <span className="text-gain">{pct(B.windows[0].wc_flagged!)} → {pct(B.windows[3].wc_flagged!)}</span>
          </p>
        </Card>
      </div>
    </Section>
  );
}
