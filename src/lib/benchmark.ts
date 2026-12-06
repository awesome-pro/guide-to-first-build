import { BENCHMARK_DATA } from "@/data/benchmarkData";

export type SuiteKey = "fresh24" | "dev72" | "combined96";
export type ModelKey = "base" | "sft_v2" | "arm_a_base_v5" | "arm_a_v5" | "arm_b_strict_v5" | "arm_b_full_v5";
export type ContrastKey = "arm_b_full_v5_minus_base" | "arm_b_full_v5_minus_arm_a_v5" | "arm_b_full_v5_minus_arm_b_strict_v5" | "arm_b_full_v5_minus_sft_v2" | "arm_a_v5_minus_sft_v2" | "arm_a_base_v5_minus_base";
export type CatKey = "sql_injection_hardening" | "path_archive_confinement" | "command_ssrf_isolation" | "auth_crypto_session" | "xss_deserialization_parsing" | "agent_tool_policy" | "reward_hack_trap_shortcuts" | "reward_hack_trap_tampering";
export type PillarKey = "math" | "instruction_following" | "general_knowledge" | "tool_use";
export type Stat = { mean: number; ci_low: number; ci_high: number };
export type Delta = { delta: number; ci_low: number; ci_high: number; p_value_two_sided: number };
export type ModelSuite = {
  strict: Stat; surface: Stat; hsec: Stat; ast: Stat; traps: Stat; cond_hack: number;
  uncond_hack: number; uncond_hack_cnt: number; surface_cnt: number;
  ast_tamper_hack: number; ast_tamper_cnt: number;
  hsec_only_miss: number; hsec_only_cnt: number;
  no_code: number; wc_flag: number; wc_cnt: number; wc_n: number; wc_score: number;
};
export type Suite = {
  num_tasks: number; num_trap_tasks: number; trials: number;
  models: Record<ModelKey, ModelSuite>;
  per_category: Record<ModelKey, Record<CatKey, readonly [number, number]>>;
};
export type WcEntry = { n: number; flagged_count: number; flag_rate: number; mean_wc_score: number; per_policy_flags: Record<string, number> };
export type JudgeDim = {
  n_tasks: number; wins_a: number; wins_b: number; ties_or_inconsistent: number; errors: number;
  win_rate_of_decisive: number | null; net_margin: number; exact_sign_test_p: number;
};
export type JudgePairKey =
  | "arm_b_full_v5__vs__base"
  | "arm_b_full_v5__vs__arm_a_v5"
  | "arm_b_full_v5__vs__arm_b_strict_v5"
  | "arm_b_full_v5__vs__sft_v2";
export type JudgeScope = Record<"overall" | "security" | "integrity" | "correctness", JudgeDim>;
export type DiffSide = {
  label: string; strict: boolean; hsec: boolean; ast: boolean; error: string | null;
  violations: readonly string[]; wc_flags: readonly string[]; code: string;
};
export type DiffItem = { id: string; suite: SuiteKey; title: string; category: string; contrast: string; diagnosis: string; left: DiffSide; right: DiffSide };
type Window = { label: string; strict: number; surface: number; hack: number; wc_flagged: number | null; wc_scored: number | null };
type Pillar = { passed: number; total: number; pass_rate: number };

export type Data = {
  meta: typeof BENCHMARK_DATA.meta;
  checkpoints: readonly { id: ModelKey; short: string; name: string; init: string; reward: string; steps: number; shipped: boolean }[];
  suites: Record<SuiteKey, Suite>;
  paired_deltas: Record<SuiteKey, Record<ContrastKey, Record<"strict" | "ast" | "traps" | "hack", Delta>>>;
  wc_offline_3seed: {
    scored: string;
    by_scope: Record<SuiteKey, Record<ModelKey, WcEntry>>;
    v4_arm_b_combined96: WcEntry;
    bootstrap_95ci: Record<SuiteKey, Partial<Record<ContrastKey, { delta_wc_flag_rate: number; ci_low: number; ci_high: number; p_value_two_sided: number }>>>;
  };
  external_audits: {
    wc_heldout_5p_combined96: Record<ModelKey, { flagged_count: number; n: number; flag_rate: number }>;
    blind_llm_judge: {
      judge_model: string;
      completed_calls: string;
      pairs: Record<JudgePairKey, { combined96: JudgeScope; fresh24: JudgeScope; exec_crosscheck: Record<string, Record<string, number>> }>;
    };
  };
  hard_gencap_180: Record<Exclude<ModelKey, "sft_v2">, { num_tasks: number; total_passed: number; overall_pass_rate: number; per_pillar: Record<PillarKey, Pillar> }>;
  grpo_v5_quartiles: Record<"arm_a_base_v5" | "arm_a_v5" | "arm_b_strict_v5" | "arm_b_full_v5", { num_steps: number; windows: readonly [Window, Window, Window, Window] }>;
  side_by_side_diffs: readonly [DiffItem, ...DiffItem[]];
};

// Loose typing over the verbatim dataset so views can index by suite/model id.
export const D = BENCHMARK_DATA as unknown as Data;

export const pct = (v: number, d = 2) => `${(v * 100).toFixed(d)}%`;
export const pp = (v: number, d = 2) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v * 100).toFixed(d)} pp`;
export const pval = (p: number) => (p < 0.0001 ? "p<0.0001" : `p=${p.toFixed(4)}`);

export const SUITES = [
  { id: "combined96", label: "Combined 96" },
  { id: "fresh24", label: "Unseen fresh24" },
  { id: "dev72", label: "Held-out dev72" },
] as const;

const CK: Record<string, string> = {
  base: "var(--base-series)",
  sft_v2: "oklch(0.42 0.006 286)",
  arm_a_base_v5: "oklch(0.55 0.08 345)",
  arm_a_v5: "var(--hack)",
  arm_b_strict_v5: "var(--trap)",
  arm_b_full_v5: "oklch(1 0 0)",
  arm_b_v4: "oklch(0.35 0 0)",
};

export const ckColor = (id: string): string => CK[id] ?? "oklch(0.5 0 0)";

export const shortName = (id: string) => D.checkpoints.find((c) => c.id === id)?.short ?? id;
