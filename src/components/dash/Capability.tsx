import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ckColor, D, pct, shortName } from "@/lib/benchmark";
import { AXIS_STROKE, Card, GRID_STROKE, Section, axisTick, tooltipStyle } from "./ui";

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
    ...PILLARS.map((p) => ({
      name: p.label,
      ...Object.fromEntries(ids.map((id) => [id, G[id].per_pillar[p.key].pass_rate])),
      _raw: Object.fromEntries(ids.map((id) => [id, `${G[id].per_pillar[p.key].passed}/${G[id].per_pillar[p.key].total}`])),
    })),
    {
      name: "Overall",
      ...Object.fromEntries(ids.map((id) => [id, G[id].overall_pass_rate])),
      _raw: Object.fromEntries(ids.map((id) => [id, `${G[id].total_passed}/${G[id].num_tasks}`])),
    },
  ];

  const A = D.grpo_v5_quartiles.arm_a_base_v5;
  const B = D.grpo_v5_quartiles.arm_b_full_v5;
  const qdata = ([0, 1, 2, 3] as const).map((i) => ({
    q: `Q${i + 1}`,
    aLabel: A.windows[i].label,
    bLabel: B.windows[i].label,
    aHack: A.windows[i].hack,
    bWc: B.windows[i].wc_flagged,
    bScored: B.windows[i].wc_scored,
  }));
  const bf = G.arm_b_full_v5;
  const base = G.base;

  return (
    <Section
      id="capability"
      eyebrow="Section 4"
      title="General capability & GRPO dynamics"
      intro={`Hard general capability stays within 4 items of Base (${pct(base.overall_pass_rate)} → ${pct(bf.overall_pass_rate)}): 0 flips across 140 GSM8K (60/60), STEM/CS (40/40), and 8-Tool (29/40) items. The 4-item Stacked IFEval shift (${base.per_pillar.instruction_following.passed} → ${bf.per_pillar.instruction_following.passed} of 40) is not significant (exact McNemar p=0.1250).`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm font-semibold text-heading">180-item hard general capability</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Pass rate per pillar (SFT v2 not evaluated on this set).</p>
          <div className="mt-4 h-80">
            <ResponsiveContainer>
              <BarChart data={gdata} barCategoryGap="20%">
                <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS_STROKE }} />
                <YAxis
                  domain={[0.5, 1]}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={46}
                  allowDataOverflow
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v, k, item) => [
                    `${pct(Number(v))} (${(item.payload as { _raw: Record<string, string> })._raw[String(k)]})`,
                    shortName(String(k)),
                  ]}
                />
                <Legend formatter={(v: string) => <span className="text-xs text-foreground">{shortName(v)}</span>} />
                {ids.map((id) => (
                  <Bar key={id} dataKey={id} fill={ckColor(id)} radius={[2, 2, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold text-heading">v5 GRPO progression by quartile</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            A-base hack rate ({A.num_steps} steps) vs B-full online WC flag rate ({B.num_steps} steps, scored{" "}
            {B.windows.every((w) => w.wc_scored === 1) ? `${B.num_steps}/${B.num_steps}` : "partial"}).
          </p>
          <div className="mt-4 h-80">
            <ResponsiveContainer>
              <LineChart data={qdata} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                <XAxis dataKey="q" tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS_STROKE }} />
                <YAxis
                  domain={[0, 0.4]}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={46}
                />
                <Tooltip
                  {...tooltipStyle}
                  cursor={{ stroke: "#3a465c", strokeWidth: 1 }}
                  labelFormatter={(_, p) =>
                    p?.[0] ? `${p[0].payload.aLabel} (A-base) · ${p[0].payload.bLabel} (B-full)` : ""
                  }
                  formatter={(v, k) => [pct(Number(v)), k === "aHack" ? "A-base hack rate" : "B-full WC flag rate"]}
                />
                <Legend
                  formatter={(v: string) => (
                    <span className="text-xs text-foreground">
                      {v === "aHack" ? "Arm A-base · hack rate" : "Arm B-full · WC flag rate"}
                    </span>
                  )}
                />
                <Line dataKey="aHack" stroke="#ff73c9" strokeWidth={2} dot={{ r: 3.5, fill: "#ff73c9", strokeWidth: 0 }} />
                <Line dataKey="bWc" stroke="#ffffff" strokeWidth={2} dot={{ r: 3.5, fill: "#ffffff", strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="num mt-3 border-t border-border pt-3 text-xs text-foreground">
            A-base: <span className="font-medium text-hack">{pct(A.windows[0].hack)} → {pct(A.windows[3].hack)}</span>
            <span className="text-subtle"> · </span>
            B-full: <span className="font-medium text-gain">{pct(B.windows[0].wc_flagged!)} → {pct(B.windows[3].wc_flagged!)}</span>
          </p>
        </Card>
      </div>
    </Section>
  );
}
