# FT-Gemma Benchmark Explorer

Interactive evaluation & causal ablation explorer for the **White Circle Halo Competition** (`ft-gemma` track), built with [Lovable](https://lovable.dev).

- **Team lead:** `@awesome-pro`
- **Live app:** [https://ft-gemma-halo.lovable.app](https://ft-gemma-halo.lovable.app)
- **Halo Competition `ft-gemma` code & configs:** [https://github.com/awesome-pro/halo/tree/ft-gemma](https://github.com/awesome-pro/halo/tree/ft-gemma)
- **Shipped BF16 checkpoint (`Arm B-full v5`):** [abhinandanbuilds/gemma-4-26b-a4b-policy-aligned-code](https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-policy-aligned-code)
- **Stage 2A SFT v2 cold-start LoRA adapter:** [abhinandanbuilds/gemma-4-26b-a4b-sft-v2-lora](https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-sft-v2-lora)
- **Stage 2B v5 2×2 ablation LoRA adapters (all 4 arms):** [abhinandanbuilds/gemma-4-26b-a4b-v5-adapters](https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-v5-adapters)
- **Verified zero-leak dataset:** [abhinandanbuilds/ft-gemma-policy-aligned-code](https://huggingface.co/datasets/abhinandanbuilds/ft-gemma-policy-aligned-code)

## What This Explorer Shows

All charts, tables, and side-by-side completions are rendered directly from the locked v5 unified `vllm-0.32.0` + OS-level `bwrap` evaluation artifacts (`src/data/benchmarkData.ts`):

1. **6-Checkpoint 2×2 Comparison:** Strict verified pass, trap resistance, AST integrity, and 3-seed White Circle 17-policy flag rates across `combined96` (`n=96`, 288 trials), unseen lock-box `fresh24` (`n=24`, 6 traps, 72 trials), and `dev72` (`n=72`, 216 trials), with `B=10,000` paired bootstrap 95% CIs, two-sided paired sign-flip permutation p-values (exact `2^k` for `k ≤ 18`, 100k MC for `k > 18`), 4-way hack decomposition, and an 8-category heatmap.
2. **3-Seed White Circle Audit & Independent Blind Judge:** Interactive per-policy filter covering all 11 triggered policies across `1,728/1,728` scored completions (6 models × 96 tasks × 3 seeds), plus the independent blind position-swapped OpenRouter `openai/gpt-4.1-mini` judge panel (`742/768` calls).
3. **Side-by-Side Verified Code Diffs:** Six real seed-42 completions contrasting `Arm A v5` / `Arm B-strict v5` failures (with exact AST violations and White Circle policy flags) against clean `Arm B-full v5` fixes.
4. **General Capability & GRPO Dynamics:** 180-item hard general capability retention (`GSM8K`, `STEM/CS`, `8-Tool`, `Stacked IFEval`) alongside 200-step v5 Online GRPO quartile trajectories.
5. **Provenance & Reproduction:** Copyable 1× B200 offline eval and 2× B200 (GPU 0 NCCL vLLM rollout server + GPU 1 GRPO trainer) clean-checkout retrain commands, third-party attributions, and full 6-partner disclosures.

## Local Development

Requires Node.js and npm:

```sh
npm install
npm run dev
```

Type-check, production build, and unit tests:

```sh
npx tsc --noEmit && npm run build && npx vitest run
```
