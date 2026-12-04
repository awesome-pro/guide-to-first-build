import { useState } from "react";
import { D } from "@/lib/benchmark";
import { Card, Section } from "./ui";

const m = D.meta;
const REPRO = `# 1. Serve the shipped checkpoint
vllm serve ${m.shipped_model} --max-model-len 16384

# 2. Strict-verification evals (seeds 42/43/44, bwrap sandbox)
python eval_model.py --suite dev72 --model ${m.shipped_model} --seeds 42 43 44
python eval_model.py --suite fresh24 --model ${m.shipped_model} --seeds 42 43 44

# 3. 180-item hard general capability
python eval_general_capability_hard.py --model ${m.shipped_model}

# 4. White Circle 17-policy preset
python whitecircle_setup.py --preset v4-17 --create

# 5. Online GRPO (Arm B-full: strict + AST + 17p WC)
python train_grpo_online.py --init ${m.sft_v2_adapter} --reward strict_ast_wc17 --steps 200`;

const MATERIALS = [
  ["Halo", "1.3.0 (db5cca3f2f52)"],
  ["vLLM", "vllm-0.32.0"],
  ["Base model", String(m.base_model)],
  ["Dataset", "openai/gsm8k"],
  ["Cookbook", String(m.cookbook_credit)],
];

const PLATFORMS = [
  ["White Circle", "17-policy online reward term and offline audit"],
  ["Modal", "Initial gVisor sandboxes for v5 GRPO rollouts"],
  ["Firecrawl", `${m.firecrawl_docs} docs · ${Number(m.firecrawl_words).toLocaleString("en-US")} words of security reference material`],
  ["Baseten", "Model serving"],
  ["OpenRouter", "Model access"],
  ["Mistral", "Model access"],
  ["Nebius Cloud", "GPU compute"],
  ["Hugging Face", `Weights and data: ${m.shipped_model}, ${m.dataset_repo}`],
  ["Lovable", "This results dashboard"],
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
