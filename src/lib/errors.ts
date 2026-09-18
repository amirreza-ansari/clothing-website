/** Only explicitly classified errors may expose their message to a client. */
export class AppError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "AppError";
  }
}

export function publicError(error: unknown): { error: string; status: number } {
  if (error instanceof AppError) return { error: error.message, status: error.status };
  return { error: "مشکلی در پردازش درخواست پیش آمد. لطفاً دوباره تلاش کنید.", status: 500 };
}
