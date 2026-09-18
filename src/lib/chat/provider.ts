import "server-only";
import { costMilli, type ChatConfig } from "./config";
import { reserveBudget, settleBudget, ChatFailure } from "./budget";
import { resolveChatBillingConfig } from "./exchange-rate";
import { isRecord, parseModelJson } from "./contracts";

interface ProviderMessage { role: "system" | "user"; content: string }

/** Bounded streaming read also used on incoming requests, regardless of Content-Length. */
export async function readBoundedJson(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<unknown> {
  if (!body) throw new Error("Missing body");
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      size += result.value.byteLength;
      if (size > maxBytes) throw new Error("Body too large");
      chunks.push(result.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function callChatModel<T>(
  config: ChatConfig,
  messages: ProviderMessage[],
  outputLimit: 400 | 500,
  validate: (value: unknown) => T,
): Promise<T> {
  const messageBytes = Buffer.byteLength(JSON.stringify(messages), "utf8");
  if (messageBytes > 24_000) throw new ChatFailure("unavailable");
  // GPT-4o mini uses byte-level tokens. UTF-8 bytes plus framing overhead
  // conservatively bound input tokens without relying on provider cache pricing.
  const inputBound = messageBytes + 1024;
  // Freeze one rate for reservation and settlement; do not revalue a billed call
  // if the shared FX cache refreshes while the model is responding.
  const billingConfig = await resolveChatBillingConfig(config);
  const reservation = await reserveBudget(costMilli(inputBound, outputLimit, billingConfig), config);
  let usage: { input: number; output: number } | null = null;
  let failed = true;
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model, messages, max_tokens: outputLimit, temperature: 0.2, stream: false }),
    });
    if (!response.ok) { await response.body?.cancel(); throw new ChatFailure("unavailable"); }
    const data = await readBoundedJson(response.body, 64_000);
    if (!isRecord(data)) throw new ChatFailure("unavailable");
    if (isRecord(data.usage)) {
      const input = data.usage.prompt_tokens;
      const output = data.usage.completion_tokens;
      if (typeof input === "number" && Number.isSafeInteger(input) && input > 0
        && typeof output === "number" && Number.isSafeInteger(output) && output >= 0) {
        usage = { input, output };
      }
    }
    if (usage && (usage.input > inputBound || usage.output > outputLimit)) throw new ChatFailure("unavailable");
    const choice = Array.isArray(data.choices) ? data.choices[0] : null;
    if (!isRecord(choice) || choice.finish_reason !== "stop" || !isRecord(choice.message) || typeof choice.message.content !== "string") {
      throw new ChatFailure("unavailable");
    }
    const parsed = validate(parseModelJson(choice.message.content));
    failed = false;
    return parsed;
  } finally {
    await settleBudget(reservation, usage ? costMilli(usage.input, usage.output, billingConfig) : null, usage, failed);
  }
}
