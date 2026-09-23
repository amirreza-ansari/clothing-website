import test from "node:test";
import assert from "node:assert/strict";
import { readArticleResponse } from "../src/lib/blog/generation-response";

function streamResponse(input: string, chunkSize = 7) {
  const bytes = new TextEncoder().encode(input);
  let offset = 0;
  return new Response(new ReadableStream({ pull(controller) {
    if (offset >= bytes.length) { controller.close(); return; }
    controller.enqueue(bytes.slice(offset, offset + chunkSize));
    offset += chunkSize;
  } }), { headers: { "Content-Type": "text/event-stream; charset=utf-8" } });
}
const event = (value: unknown) => `data: ${JSON.stringify(value)}\r\n\r\n`;

test("article stream handles split UTF-8, keepalives, reasoning and trailing usage", async () => {
  const response = streamResponse(": keepalive\r\n\r\n" +
    event({ choices: [{ delta: { reasoning_content: "private reasoning" } }] }) +
    event({ choices: [{ delta: { content: "لپ " } }] }) +
    event({ choices: [{ delta: { content: "ایران" }, finish_reason: "stop" }] }) +
    event({ choices: [], usage: { prompt_tokens: 50, completion_tokens: 120 } }) + "data: [DONE]\r\n\r\n", 1);
  assert.deepEqual(await readArticleResponse(response), {
    choices: [{ finish_reason: "stop", message: { content: "لپ ایران" } }],
    usage: { prompt_tokens: 50, completion_tokens: 120 },
  });
});

test("stream preserves truncation and does not treat disconnection as completion", async () => {
  for (const finish of [null, "length"]) {
    const raw = await readArticleResponse(streamResponse(event({ choices: [{ delta: { content: "{}" }, finish_reason: finish }] }))) as { choices: { finish_reason: unknown }[] };
    assert.equal(raw.choices[0].finish_reason, finish);
  }
});

test("stream rejects provider errors, malformed events and oversized responses", async () => {
  await assert.rejects(readArticleResponse(streamResponse(event({ error: { message: "failure" } }))));
  await assert.rejects(readArticleResponse(streamResponse("data: {broken}\n\n")));
  await assert.rejects(readArticleResponse(streamResponse(":" + "x".repeat(4_000_001), 65536)), /Body too large/);
  const raw = { choices: [{ finish_reason: "stop", message: { content: "{}" } }] };
  assert.deepEqual(await readArticleResponse(Response.json(raw)), raw);
});
