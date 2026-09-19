"use client";
import {
  createContext,
  useContext,
  useState,
  useActionState,
  useEffect,
  useRef,
} from "react";
const BusyContext = createContext(false);
export function useActionFormBusy() {
  return useContext(BusyContext);
}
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
  blocked = false,
  blockedMessage,
  focusErrors = false,
  additionalActions,
}: {
  action: (state: ActionResult, data: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
  label?: string;
  confirm?: string;
  className?: string;
  blocked?: boolean;
  blockedMessage?: string;
  focusErrors?: boolean;
  additionalActions?: React.ReactNode;
}) {
  const [uploads, setUploads] = useState(0);
  const [state, formAction, pending] = useActionState(action, {});
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (focusErrors && state.error && !pending) errorRef.current?.focus();
  }, [state, pending, focusErrors]);
  return (
    <BusyContext.Provider value={pending || uploads > 0}>
      <UploadContext.Provider
        value={(busy) => setUploads((n) => Math.max(0, n + (busy ? 1 : -1)))}
      >
        <form
          action={formAction}
          className={className}
          onSubmit={(e) => {
            if (blocked || uploads || (confirm && !window.confirm(confirm)))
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
                disabled={blocked || pending || uploads > 0}
                type="submit"
              >
                {uploads
                  ? "در حال بارگذاری تصویر…"
                  : pending
                    ? "در حال ذخیره…"
                    : label}
              </button>
              {additionalActions}
              {blocked && blockedMessage && (
                <p role="status" className="text-xs text-muted-foreground">
                  {blockedMessage}
                </p>
              )}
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
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm leading-6 text-destructive"
            >
              {state.error}
            </p>
          )}
        </form>
      </UploadContext.Provider>
    </BusyContext.Provider>
  );
}
