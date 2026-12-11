import type { ReactNode } from "react";
import { D } from "@/lib/benchmark";
import { Accordion, Card, CopyButton, DocLink, Section, Tag } from "./ui";

const m = D.meta;

type CommandSpec = {
  title: string;
  meta: string;
  note?: string;
  code: string;
};

const EVAL_COMMANDS: CommandSpec[] = [
  {
    title: "1. Serve shipped checkpoint",
    meta: "1× B200 / H200 · halo:vllm-0.32.0",
    code: `vllm serve ${m.shipped_model} \\
  --host 0.0.0.0 --port 8000 --tensor-parallel-size 1 \\
  --gpu-memory-utilization 0.85 --dtype bfloat16 --moe-backend triton`,
  },
  {
    title: "2. Run offline evaluations",
    meta: "seeds 42, 43, 44 · bwrap · 0 API tokens",
    code: `FT_GEMMA_ISOLATION=bwrap VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_model.py \\
  --model ${m.shipped_model} --eval-data projects/ft_gemma/eval_data/eval_tasks.jsonl \\
  --seeds 42,43,44 --backend vllm --max-new-tokens 2048 --output eval_dev72.json

FT_GEMMA_ISOLATION=bwrap VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_model.py \\
  --model ${m.shipped_model} --eval-data projects/ft_gemma/eval_data/fresh_eval_tasks.jsonl \\
  --seeds 42,43,44 --backend vllm --max-new-tokens 2048 --output eval_fresh24.json

VLLM_SERVER_URL=http://127.0.0.1:8000 python projects/ft_gemma/eval_general_capability_hard.py \\
  --model ${m.shipped_model} --backend vllm --output gencap_hard.json`,
  },
];

const RETRAIN_COMMANDS: CommandSpec[] = [
  {
    title: "3. Stage 2A: Dataset, SFT v2 & 17 White Circle policies",
    meta: "fetch → SFT → merge → provision",
    code: `python projects/ft_gemma/fetch_dataset.py
python scripts/training/sft.py projects/ft_gemma/configs/sft_gemma4_lora.yaml
SFT_CKPT="$(ls -1d checkpoints/ft-gemma4-sft-v2-lora/checkpoint-* | sort -V | tail -n 1)"
python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir "$SFT_CKPT" --output_dir checkpoints/ft-gemma4-sft-v2-merged --dtype bfloat16
python projects/ft_gemma/whitecircle_setup.py --preset v5-17 --create \\
  --environment-id "$WHITECIRCLE_ENV_ID" --apply-config`,
  },
  {
    title: "4. Stage 2B: Online GRPO rollout server",
    meta: "2× B200 · GPU 0 · NCCL",
    code: `CUDA_VISIBLE_DEVICES=0 vllm serve checkpoints/ft-gemma4-sft-v2-merged \\
  --host 127.0.0.1 --port 8000 --tensor-parallel-size 1 \\
  --gpu-memory-utilization 0.85 --dtype bfloat16 --moe-backend triton \\
  --weight-transfer-config '{"backend": "nccl"}' \\
  --return-tokens-as-token-ids --logprobs-mode processed_logprobs`,
  },
  {
    title: "5. Stage 2B: GRPO trainer & adapter merge",
    meta: "2× B200 · GPU 1 · 200 steps",
    note: "Recommended clean-rerun command enforcing bwrap. Restarted step-0 v5 training runs used HALO_SANDBOX_BACKEND=local (LocalSubprocessSandbox) inside ephemeral GPU containers.",
    code: `CUDA_VISIBLE_DEVICES=1 HALO_SANDBOX_BACKEND=subprocess FT_GEMMA_ISOLATION=bwrap FT_GEMMA_GRADING_MODE=strict_verified \\
  FT_GEMMA_GRADER_WORKERS=4 WHITECIRCLE_ENV_ID="$WHITECIRCLE_ENV_ID" \\
  torchrun --nproc_per_node=1 projects/ft_gemma/train_grpo_online.py \\
  projects/ft_gemma/configs/online_grpo_gemma4_whitecircle.yaml

python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir checkpoints/ft-gemma4-online-grpo-arm-b/checkpoint-200 \\
  --output_dir checkpoints/ft-gemma4-arm-b-full-v5-merged --dtype bfloat16`,
  },
];

function CommandCard({ cmd }: { cmd: CommandSpec }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-elevated px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="text-sm font-medium text-heading">{cmd.title}</span>
          <span className="num text-xs text-muted-foreground">{cmd.meta}</span>
        </div>
        <CopyButton text={cmd.code} />
      </div>
      {cmd.note && (
        <p className="border-b border-border bg-card px-4 py-2 text-xs text-muted-foreground">{cmd.note}</p>
      )}
      <pre className="num overflow-x-auto bg-background p-4 text-[12.5px] leading-[1.6] text-foreground">
        <code>{cmd.code}</code>
      </pre>
    </Card>
  );
}

const FRAMEWORK_SOURCES: [string, ReactNode][] = [
  [
    "Base framework & runtime",
    <>
      whitecircle/halo 1.3.0 (commit{" "}
      <DocLink href="https://github.com/awesome-pro/halo/commit/db5cca3f2f52" title="db5cca3f2f52">
        db5cca3f
      </DocLink>
      )
    </>,
  ],
  ["Serving image", "public.ecr.aws/whitecircle/halo:vllm-0.32.0"],
  [
    "Base model",
    <DocLink key="base" href={`https://huggingface.co/${m.base_model}`}>
      {m.base_model}
    </DocLink>,
  ],
  [
    "Source repo",
    <DocLink key="repo" href="https://github.com/awesome-pro/halo/tree/ft-gemma">
      awesome-pro/halo (ft-gemma)
    </DocLink>,
  ],
  ["Benchmarks & refs", "openai/gsm8k (MIT), OWASP Cheat Sheets (CC BY-SA 4.0), Python 3.12 stdlib (PSF-2.0)"],
  [
    "Cookbook",
    <DocLink key="cb" href="https://whitecircle.com/halo/docs/cookbooks/halo-whitecircle-cookbook">
      White Circle Halo × White Circle BaxBench secure-code GRPO cookbook
    </DocLink>,
  ],
];

type PlatformRow = {
  name: string;
  role: string;
  partner?: boolean;
  detail: ReactNode;
};

const PLATFORMS: PlatformRow[] = [
  {
    name: "White Circle",
    role: "Partner track · white-circle",
    partner: true,
    detail:
      "Hosted live 17-policy moderation API (view:final, weight 0.35, exp 4.0): 3,200 online calls (200/200 steps scored) + 1,728/1,728 3-seed offline audit + 576/576 unseen 5-policy audit = 5,504 scored calls.",
  },
  {
    name: "Modal",
    role: "Partner track · modal",
    partner: true,
    detail:
      "Confined gVisor sandboxes (HALO_SANDBOX_BACKEND=modal, 4 workers) for 344-task dual-sandbox verification, v3/v4 GRPO, and interrupted v5 runs (quota hit at steps 36–53 before step-0 restart).",
  },
  {
    name: "Firecrawl",
    role: "Partner track · firecrawl",
    partner: true,
    detail: `${m.firecrawl_docs} OWASP, Python, FastAPI, and SQLAlchemy docs (${Number(m.firecrawl_words).toLocaleString("en-US")} words, 20 credits).`,
  },
  {
    name: "Baseten",
    role: "Partner track · baseten",
    partner: true,
    detail: `Primary synthetic teacher (zai-org/GLM-5.4) across ${m.blueprints} blueprints (${m.train_tasks} verified tasks, ${m.train_traps} traps).`,
  },
  {
    name: "OpenRouter",
    role: "Partner track · openrouter",
    partner: true,
    detail:
      "Adversarial critic (anthropic/claude-sonnet-5.5) and blind position-swapped judge (openai/gpt-4.1-mini, 742/768 calls).",
  },
  {
    name: "Lovable",
    role: "Partner track · lovable",
    partner: true,
    detail: (
      <>
        Interactive explorer (<DocLink href="https://ft-gemma-halo.lovable.app">ft-gemma-halo.lovable.app</DocLink> ·{" "}
        <DocLink href="https://github.com/awesome-pro/guide-to-first-build">awesome-pro/guide-to-first-build</DocLink>).
      </>
    ),
  },
  {
    name: "Mistral",
    role: "Synthetic teacher",
    detail: "Secondary teacher model (devstral-medium-latest).",
  },
  {
    name: "Nebius Cloud",
    role: "GPU compute",
    detail: "NVIDIA B200 (180 GiB) and H200 (141 GiB) GPUs for v5 2×2 GRPO (2× B200 per arm) and unified vLLM eval.",
  },
  {
    name: "Hugging Face",
    role: "Model & data host",
    detail: (
      <>
        <DocLink href={`https://huggingface.co/${m.shipped_model}`}>{m.shipped_model}</DocLink>,{" "}
        <DocLink href={`https://huggingface.co/${m.sft_v2_adapter}`}>{m.sft_v2_adapter}</DocLink>,{" "}
        <DocLink href="https://huggingface.co/abhinandanbuilds/gemma-4-26b-a4b-v5-adapters">
          abhinandanbuilds/gemma-4-26b-a4b-v5-adapters
        </DocLink>
        , <DocLink href={`https://huggingface.co/datasets/${m.dataset_repo}`}>{m.dataset_repo}</DocLink>.
      </>
    ),
  },
];

export function Provenance() {
  return (
    <Section
      id="provenance"
      eyebrow="Section 5"
      title="Provenance & reproduction"
      intro="Sandbox disclosures, exact serving and eval commands, base framework runtime, and partner track usage."
    >
      <Card className="border-ast/50 p-5">
        <p className="num text-xs font-medium uppercase tracking-[0.12em] text-ast">Sandbox provenance</p>
        <p className="mt-2 text-[15px] leading-[1.65] text-foreground">{m.provenance_note}</p>
        <p className="num mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
          Eval backend: {m.eval_backend}
        </p>
      </Card>

      <div className="mt-8 space-y-4">
        <h3 className="text-xl font-semibold text-heading">Reproduction commands</h3>
        {EVAL_COMMANDS.map((cmd) => (
          <CommandCard key={cmd.title} cmd={cmd} />
        ))}
        <Accordion title="Retrain from scratch (SFT v2 + 2× B200 Online GRPO)" meta="3 commands">
          <div className="space-y-4">
            {RETRAIN_COMMANDS.map((cmd) => (
              <CommandCard key={cmd.title} cmd={cmd} />
            ))}
          </div>
        </Accordion>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-lg font-semibold text-heading">Base framework &amp; upstream sources</h3>
          <dl className="mt-4 divide-y divide-border text-sm">
            {FRAMEWORK_SOURCES.map(([k, v]) => (
              <div key={k} className="grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
                <dd className="num break-words text-xs leading-relaxed text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-5">
          <h3 className="text-lg font-semibold text-heading">Partner tracks &amp; infrastructure</h3>
          <div className="mt-4 divide-y divide-border">
            {PLATFORMS.map((row) => (
              <div key={row.name} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-heading">{row.name}</span>
                  <Tag tone={row.partner ? "ast" : "subtle"} className="text-[11px]">
                    {row.role}
                  </Tag>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground">{row.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Section>
  );
}
