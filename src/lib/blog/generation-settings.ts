/** Shared by runtime and deployment preflight; validates without making a request. */
export function generationSettings(env: Record<string, string | undefined> = process.env) {
  const apiKey = env.GAPGPT_API_KEY?.trim();
  const baseUrl = (env.GAPGPT_BASE_URL || "https://api.gapgpt.app/v1").replace(/\/$/, "");
  const model = env.BLOG_AI_MODEL?.trim() || "gpt-5.6-sol";
  if (!apiKey) throw new Error("GAPGPT_API_KEY: required when blog AI is enabled");
  if (!["https://api.gapgpt.app/v1", "https://api.gapapi.com/v1"].includes(baseUrl))
    throw new Error("GAPGPT_BASE_URL: unsupported blog AI provider origin");
  if (!/^[a-zA-Z0-9._-]{1,100}$/.test(model))
    throw new Error("BLOG_AI_MODEL: invalid model identifier");
  return { apiKey, baseUrl, model };
}
