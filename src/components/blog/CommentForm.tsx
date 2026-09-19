"use client";
import { useActionState, useState } from "react";
import { submitBlogComment } from "@/app/blog/actions";
export default function CommentForm({ postId }: { postId: string }) {
  const [fields, setFields] = useState({ name: "", email: "", text: "" });
  const [state, action, pending] = useActionState(submitBlogComment, {});
  return (
    <form
      action={action}
      className="blog-form mt-8 rounded-2xl bg-primary/[.035] p-5 sm:p-8"
    >
      <h3 className="text-lg font-bold">دیدگاه شما</h3>
      <p className="my-3 text-xs leading-6 text-muted-foreground">
        دیدگاه‌ها پس از بررسی منتشر می‌شوند. ایمیل شما نمایش داده نمی‌شود.
      </p>
      <input type="hidden" name="postId" value={postId} />
      <div className="hidden" aria-hidden="true">
        <label>
          وب‌سایت
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          نام شما
          <input
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            value={fields.name}
            onChange={(e) => setFields({ ...fields, name: e.target.value })}
            disabled={pending || !!state.success}
          />
        </label>
        <label>
          ایمیل (اختیاری)
          <input
            name="email"
            type="email"
            dir="ltr"
            maxLength={254}
            autoComplete="email"
            value={fields.email}
            onChange={(e) => setFields({ ...fields, email: e.target.value })}
            disabled={pending || !!state.success}
          />
        </label>
      </div>
      <label className="mt-4 block">
        متن دیدگاه
        <textarea
          name="text"
          required
          maxLength={3000}
          rows={5}
          value={fields.text}
          onChange={(e) => setFields({ ...fields, text: e.target.value })}
          disabled={pending || !!state.success}
        />
      </label>
      <button
        className="admin-button mt-4"
        disabled={pending || !!state.success}
      >
        {pending ? "در حال ارسال…" : "ارسال دیدگاه"}
      </button>
      {state.success && (
        <p role="status" className="mt-4 text-sm text-emerald-600">
          {state.success}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
