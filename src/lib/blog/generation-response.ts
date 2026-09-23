import "server-only";
import { readBoundedJson } from "@/lib/chat/provider";
import { record } from "./generation-contract";

/** Bound the entire SSE response, including reasoning/usage, and require a completed choice. */
export async function readArticleResponse(response: Response): Promise<unknown> {
  if (!response.headers.get("content-type")?.includes("text/event-stream"))
    return readBoundedJson(response.body, 1_500_000);
  if (!response.body) throw new Error("Missing body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", data: string[] = [], content = "", finish: unknown = null, usage: unknown;
  let bytes = 0, done = false;
  function event() {
    if (!data.length) return;
    const value = data.join("\n");
    data = [];
    if (value === "[DONE]") { done = true; return; }
    const chunk: unknown = JSON.parse(value);
    if (!record(chunk) || chunk.error) throw new Error("Invalid provider event");
    if (chunk.usage) usage = chunk.usage;
    const choice = Array.isArray(chunk.choices) ? chunk.choices[0] : null;
    if (record(choice)) {
      if (record(choice.delta) && typeof choice.delta.content === "string") content += choice.delta.content;
      if (choice.finish_reason != null) finish = choice.finish_reason;
    }
  }
  function line(value: string) {
    if (!value) event();
    else if (value.startsWith("data:")) data.push(value.slice(5).replace(/^ /, ""));
  }
  try {
    while (!done) {
      const part = await reader.read();
      if (part.done) {
        buffer += decoder.decode();
        if (buffer) line(buffer.replace(/\r$/, ""));
        event();
        break;
      }
      bytes += part.value.byteLength;
      // SSE repeats a JSON envelope per token, unlike a single JSON response.
      if (bytes > 4_000_000) throw new Error("Body too large");
      buffer += decoder.decode(part.value, { stream: true });
      let newline: number;
      while (!done && (newline = buffer.indexOf("\n")) !== -1) {
        line(buffer.slice(0, newline).replace(/\r$/, ""));
        buffer = buffer.slice(newline + 1);
      }
    }
    // A disconnected stream without a finish reason must never become a draft.
    return { choices: [{ finish_reason: finish, message: { content } }], usage };
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
