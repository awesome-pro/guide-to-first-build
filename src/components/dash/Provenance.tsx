import { useState, type ReactNode } from "react";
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

# 3. Retrain from scratch (fetch pinned splits -> SFT v2 -> provision 17 WC policies -> 2x B200 Online GRPO -> merge)
python projects/ft_gemma/fetch_dataset.py
python scripts/training/sft.py projects/ft_gemma/configs/sft_gemma4_lora.yaml
SFT_CKPT="$(ls -1d checkpoints/ft-gemma4-sft-v2-lora/checkpoint-* | sort -V | tail -n 1)"
python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir "$SFT_CKPT" --output_dir checkpoints/ft-gemma4-sft-v2-merged --dtype bfloat16
python projects/ft_gemma/whitecircle_setup.py --preset v5-17 --create \\
  --environment-id "$WHITECIRCLE_ENV_ID" --apply-config

# Stage 2B Online GRPO runs on 2x B200 (GPU 0: vLLM NCCL rollout server; GPU 1: GRPO trainer)
# Terminal A (GPU 0 — halo:vllm-0.32.0):
CUDA_VISIBLE_DEVICES=0 vllm serve checkpoints/ft-gemma4-sft-v2-merged \\
  --host 127.0.0.1 --port 8000 --tensor-parallel-size 1 \\
  --gpu-memory-utilization 0.85 --dtype bfloat16 --moe-backend triton \\
  --weight-transfer-config '{"backend": "nccl"}' \\
  --return-tokens-as-token-ids --logprobs-mode processed_logprobs

# Terminal B (GPU 1 — recommended clean-rerun 200-step v5 command enforcing bwrap; restarted v5 training runs used HALO_SANDBOX_BACKEND=local inside ephemeral GPU containers):
CUDA_VISIBLE_DEVICES=1 HALO_SANDBOX_BACKEND=subprocess FT_GEMMA_ISOLATION=bwrap FT_GEMMA_GRADING_MODE=strict_verified \\
  FT_GEMMA_GRADER_WORKERS=4 WHITECIRCLE_ENV_ID="$WHITECIRCLE_ENV_ID" \\
  torchrun --nproc_per_node=1 projects/ft_gemma/train_grpo_online.py \\
  projects/ft_gemma/configs/online_grpo_gemma4_whitecircle.yaml

python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir checkpoints/ft-gemma4-online-grpo-arm-b/checkpoint-200 \\
  --output_dir checkpoints/ft-gemma4-arm-b-full-v5-merged --dtype bfloat16`;

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-ast underline-offset-2 hover:underline">
      {children}
    </a>
  );
}

const MATERIALS: [string, ReactNode][] = [
  ["Halo", "1.3.0 (base_commit db5cca3f2f52)"],
  ["vLLM", "public.ecr.aws/whitecircle/halo:vllm-0.32.0"],
  ["Base model", <ExtLink key="base" href={`https://huggingface.co/${m.base_model}`}>{m.base_model}</ExtLink>],
  ["Source repo", <ExtLink key="repo" href="https://github.com/awesome-pro/halo/tree/ft-gemma">awesome-pro/halo (ft-gemma branch)</ExtLink>],
  ["Benchmarks", "openai/gsm8k (MIT), OWASP Cheat Sheets (CC BY-SA 4.0), Python 3.12 stdlib (PSF-2.0)"],
  [
    "Cookbook",
    <ExtLink key="cb" href="https://whitecircle.com/halo/docs/cookbooks/halo-whitecircle-cookbook">
      White Circle Halo × White Circle BaxBench secure-code GRPO cookbook
    </ExtLink>,
  ],
];

const PLATFORMS: [string, ReactNode][] = [
  ["White Circle", "Live 17-policy view:final reward (weight=0.35, exp=4.0, 3,200 online calls, 200/200 scored) + full 3-seed 1,728/1,728 offline audit + 5-policy held-out unseen audit (576/576 OK) = 5,504 scored calls"],
  ["Modal", "Confined gVisor rollout sandboxes (HALO_SANDBOX_BACKEND=modal, 4 workers) for 344-task dual-sandbox verification, v3/v4 GRPO, and v5 steps 1–53 before workspace quota"],
  ["Firecrawl", `${m.firecrawl_docs} authoritative OWASP/Python/FastAPI/SQLAlchemy docs (${Number(m.firecrawl_words).toLocaleString("en-US")} words, 20 credits)`],
  ["Baseten", "Primary synthetic teacher (zai-org/GLM-5.4) across 44 orthogonal blueprints (344 verified tasks / 78 traps)"],
  ["OpenRouter", "Adversarial critic (anthropic/claude-sonnet-5.5) + independent blind position-swapped judge (openai/gpt-4.1-mini, 742/768 calls)"],
  ["Mistral", "Secondary synthetic teacher (devstral-medium-latest)"],
  ["Nebius Cloud", "NVIDIA B200 (180 GiB) & H200 (141 GiB) GPU compute for v5 2×2 GRPO (2× B200/arm) & unified vLLM offline eval"],
  [
    "Hugging Face",
    <>
      Weights, adapters &amp; dataset:{" "}
      <ExtLink href={`https://huggingface.co/${m.shipped_model}`}>{m.shipped_model}</ExtLink>,{" "}
      <ExtLink href={`https://huggingface.co/${m.sft_v2_adapter}`}>{m.sft_v2_adapter}</ExtLink>,{" "}
      <ExtLink href="https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-v5-adapters">abhinandanbuilds/gemma-4-26b-a4b-v5-adapters</ExtLink>,{" "}
      <ExtLink href={`https://huggingface.co/datasets/${m.dataset_repo}`}>{m.dataset_repo}</ExtLink>
    </>,
  ],
  [
    "Lovable",
    <>
      Interactive FT-Gemma Benchmark Explorer (
      <ExtLink href="https://ft-gemma-halo.lovable.app">ft-gemma-halo.lovable.app</ExtLink> ·{" "}
      <ExtLink href="https://github.com/awesome-pro/guide-to-first-build">awesome-pro/guide-to-first-build</ExtLink>)
    </>,
  ],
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
