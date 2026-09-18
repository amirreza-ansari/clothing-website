import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { getChatConfig } from "../src/lib/chat/config";
import { answerChat } from "../src/lib/chat/service";
import type { ChatMessage } from "../src/types/chat";

async function main() {
  loadEnvConfig(process.cwd(), true);
  if (process.env.CHAT_EVAL_ALLOW_PAID !== "true") {
    throw new Error("Paid evaluation is disabled. Read docs/shopping-assistant.md before setting CHAT_EVAL_ALLOW_PAID=true.");
  }
  // Enable only this evaluator process, never the running storefront.
  process.env.CHAT_ENABLED = "true";
  const config = getChatConfig();
  if (!config) throw new Error("Configure GapGPT key, session secret, database and Nerkh API (or manual billing conversion) first.");
  const cases = JSON.parse(await readFile(new URL("../tests/fixtures/chat-evaluation.json", import.meta.url), "utf8")) as {
    id: string; messages: string[]; maxPrice?: number; review: string;
  }[];
  const selectedIds = process.env.CHAT_EVAL_CASES?.split(",").map(id => id.trim()).filter(Boolean);
  if (selectedIds?.some(id => !cases.some(scenario => scenario.id === id))) throw new Error("Unknown evaluation case ID.");
  const selectedCases = selectedIds ? cases.filter(scenario => selectedIds.includes(scenario.id)) : cases;
  const results: unknown[] = [];
  const outputPath = process.env.CHAT_EVAL_OUTPUT || "/tmp/lamerd-chat-evaluation.json";
  try {
    for (const scenario of selectedCases) {
      const history: ChatMessage[] = [];
      const turns = [];
      let productIds: string[] = [];
      for (const message of scenario.messages) {
        const response = await answerChat({ requestId: randomUUID(), message, history: history.slice(-12), productIds }, config);
        if (response.products.length) productIds = response.products.map(p => p.id);
        history.push({ role: "user", content: message }, { role: "assistant", content: `${response.answer}\nگزینه‌ها: ${response.products.map(p => p.name).join("؛ ")}`.slice(0, 1600) });
        turns.push({ message, response });
      }
      const final = turns.at(-1)!.response;
      results.push({ ...scenario, turns,
        budgetPassed: scenario.maxPrice === undefined || final.products.every(p => p.price <= scenario.maxPrice!),
        humanVerdict: "pending", humanNotes: "" });
      await writeFile(outputPath, JSON.stringify({ model: config.model, createdAt: new Date().toISOString(), results }, null, 2));
      console.log(`Evaluated ${scenario.id}; Persian quality and factual accuracy require human review.`);
    }
    console.log(`Report: ${outputPath}. Require zero fabricated facts and >=90% acceptable cases before enabling the storefront.`);
  } finally { await mongoose.disconnect(); }
}
main().catch(() => { console.error("Evaluation stopped. Check configuration, budget, provider access and the runbook. No automatic retry was made."); process.exitCode = 1; });
