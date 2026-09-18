"use client";
import { createContext, useContext, useState, useActionState } from "react";
const UploadContext = createContext<(busy: boolean) => void>(() => {});
export function useUploadStatus() {
  return useContext(UploadContext);
}
export type ActionResult = { error?: string; success?: string };
export default function ActionForm({
  action,
  children,
  label = "ذخیره تغییرات",
  confirm,
  className = "",
}: {
  action: (state: ActionResult, data: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
  label?: string;
  confirm?: string;
  className?: string;
}) {
  const [uploads, setUploads] = useState(0);
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <UploadContext.Provider
      value={(busy) => setUploads((n) => Math.max(0, n + (busy ? 1 : -1)))}
    >
      <form
        action={formAction}
        className={className}
        onSubmit={(e) => {
          if (uploads || (confirm && !window.confirm(confirm)))
            e.preventDefault();
        }}
      >
        <fieldset
          disabled={pending || uploads > 0}
          className="min-w-0 space-y-4"
        >
          {children}
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={
                confirm ? "admin-secondary text-destructive" : "admin-button"
              }
              disabled={pending || uploads > 0}
              type="submit"
            >
              {uploads
                ? "در حال بارگذاری تصویر…"
                : pending
                  ? "در حال ذخیره…"
                  : label}
            </button>
            {state.success && (
              <p
                role="status"
                className="text-xs text-emerald-700 dark:text-emerald-400"
              >
                {state.success}
              </p>
            )}
          </div>
        </fieldset>
        {state.error && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm leading-6 text-destructive"
          >
            {state.error}
          </p>
        )}
      </form>
    </UploadContext.Provider>
  );
}
