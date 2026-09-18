export class RequestError extends Error {
  constructor(message: string, public readonly status = 0) {
    super(message);
    this.name = "RequestError";
  }
}

/** Read-only requests have a deadline; mutations must opt into their own retry policy. */
export async function fetchJson<T>(
  url: string,
  validate: (value: unknown) => value is T,
  signal?: AbortSignal,
  timeoutMs = 20_000,
): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetch(url, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new RequestError(
        response.status === 429
          ? "درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید."
          : "دریافت اطلاعات انجام نشد. دوباره تلاش کنید.",
        response.status,
      );
    }
    const value: unknown = await response.json();
    if (!validate(value)) throw new RequestError("پاسخ دریافتی معتبر نیست. دوباره تلاش کنید.");
    return value;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (timeout.aborted) throw new RequestError("دریافت اطلاعات طول کشید. دوباره تلاش کنید.");
    if (error instanceof RequestError) throw error;
    throw new RequestError("ارتباط با فروشگاه برقرار نشد. اتصال اینترنت را بررسی کنید.");
  }
}
