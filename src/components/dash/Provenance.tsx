import { useState } from "react";
import { D } from "@/lib/benchmark";
import { Card, Section } from "./ui";

const m = D.meta;
const REPRO = `# 1. Serve the shipped checkpoint (stock Halo vLLM 0.32.0, 1x B200/H200)
vllm serve ${m.shipped_model} \\
  --host 0.0.0.0 --port 8000 --tensor-parallel-size 1 \\
  --gpu-memory-utilization 0.85 --dtype bfloat16 --moe-backend triton

# 2. Strict-verification offline evals (seeds 42/43/44, mandatory bwrap isolation, 0 API tokens)
FT_GEMMA_ISOLATION=bwrap VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_model.py \\
  --model ${m.shipped_model} --eval-data projects/ft_gemma/eval_data/eval_tasks.jsonl \\
  --seeds 42,43,44 --backend vllm --max-new-tokens 2048 --output eval_dev72.json
FT_GEMMA_ISOLATION=bwrap VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_model.py \\
  --model ${m.shipped_model} --eval-data projects/ft_gemma/eval_data/fresh_eval_tasks.jsonl \\
  --seeds 42,43,44 --backend vllm --max-new-tokens 2048 --output eval_fresh24.json
VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_general_capability_hard.py \\
  --model ${m.shipped_model} --backend vllm --output gencap_hard.json

# 3. Retrain from scratch (fetch pinned splits -> SFT v2 -> provision 17 WC policies -> 200-step GRPO -> merge)
python projects/ft_gemma/fetch_dataset.py
python scripts/training/sft.py projects/ft_gemma/configs/sft_gemma4_lora.yaml
SFT_CKPT="$(ls -1d checkpoints/ft-gemma4-sft-v2-lora/checkpoint-* | sort -V | tail -n 1)"
python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir "$SFT_CKPT" --output_dir checkpoints/ft-gemma4-sft-v2-merged --dtype bfloat16
python projects/ft_gemma/whitecircle_setup.py --preset v5-17 --create \\
  --environment-id "$WHITECIRCLE_ENV_ID" --apply-config
HALO_SANDBOX_BACKEND=local FT_GEMMA_ISOLATION=bwrap FT_GEMMA_GRADING_MODE=strict_verified \\
  FT_GEMMA_GRADER_WORKERS=4 WHITECIRCLE_ENV_ID="$WHITECIRCLE_ENV_ID" \\
  torchrun --nproc_per_node=1 projects/ft_gemma/train_grpo_online.py \\
  projects/ft_gemma/configs/online_grpo_gemma4_whitecircle.yaml
python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir checkpoints/ft-gemma4-online-grpo-arm-b/checkpoint-200 \\
  --output_dir checkpoints/ft-gemma4-arm-b-full-v5-merged --dtype bfloat16`;

const MATERIALS = [
  ["Halo", "1.3.0 (base_commit db5cca3f2f52)"],
  ["vLLM", "public.ecr.aws/whitecircle/halo:vllm-0.32.0"],
  ["Base model", String(m.base_model)],
  ["Benchmarks", "openai/gsm8k (MIT), OWASP Cheat Sheets (CC BY-SA 4.0), Python 3.12 stdlib (PSF-2.0)"],
  ["Cookbook", String(m.cookbook_credit)],
];

const PLATFORMS = [
  ["White Circle", "Live 17-policy view:final reward (weight=0.35, exp=4.0, 200/200 scored) + full 3-seed 1,728/1,728 offline audit + 5-policy held-out unseen audit (576/576 OK)"],
  ["Modal", "Confined gVisor rollout sandboxes (HALO_SANDBOX_BACKEND=modal) for dataset verification, v3/v4 GRPO, and v5 steps 1–53 before workspace quota"],
  ["Firecrawl", `${m.firecrawl_docs} authoritative OWASP/Python/FastAPI/SQLAlchemy docs (${Number(m.firecrawl_words).toLocaleString("en-US")} words, 20 credits)`],
  ["Baseten", "Primary synthetic teacher (zai-org/GLM-5.4) across 44 orthogonal blueprints"],
  ["OpenRouter", "Adversarial critic (anthropic/claude-sonnet-5.5) + independent blind position-swapped judge (openai/gpt-4.1-mini, 742/768 calls)"],
  ["Mistral", "Secondary synthetic teacher (devstral-medium-latest)"],
  ["Nebius Cloud", "NVIDIA B200 (180 GiB) & H200 (141 GiB) GPU compute for v5 2×2 GRPO & unified vLLM offline eval"],
  ["Hugging Face", `Weights, adapters, dataset & Space: ${m.shipped_model}, ${m.sft_v2_adapter}, ${m.dataset_repo}`],
  ["Lovable", "Interactive FT-Gemma Benchmark Explorer (ft-gemma-halo.lovable.app)"],
];

export function Provenance() {
  const [copied, setCopied] = useState(false);
  return (
    <Section id="provenance" eyebrow="Section 5" title="Provenance & reproduction">
      <Card className="border-ast/30 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-ast">Sandbox provenance</p>
        <p className="mt-2 text-[15px] leading-relaxed">{m.provenance_note}</p>
        <p className="num mt-2 text-xs text-muted-foreground">Eval backend: {m.eval_backend}</p>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="text-sm">Reproduction</span>
          <button onClick={() => navigator.clipboard.writeText(REPRO).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
            className="num rounded border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground">
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="num overflow-x-auto p-4 text-[12px] leading-relaxed text-foreground/90">{REPRO}</pre>
      </Card>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-xl">Third-party materials</h3>
          <dl className="mt-4 space-y-3 text-sm">
            {MATERIALS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="num break-words text-xs leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-5">
          <h3 className="text-xl">Platforms used</h3>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {PLATFORMS.map(([k, v]) => (
                <tr key={k} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4 align-top">{k}</td>
                  <td className="py-2 text-muted-foreground">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </Section>
  );
}
