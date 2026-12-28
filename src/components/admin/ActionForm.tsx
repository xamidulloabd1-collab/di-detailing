"use client";
import { startTransition, useActionState } from "react";
import type { State } from "@/server/admin/actions";

export function ActionForm({ action, children, className, confirm, submit, submitClass = "btn btn-red btn-sm" }: {
  action: (s: State, f: FormData) => Promise<State>; children?: React.ReactNode; className?: string;
  confirm?: string; submit: string; submitClass?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form className={className}
      // Submitting by hand keeps what was typed when the server returns a validation error.
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={submitClass} disabled={pending}>{pending ? "Kuting…" : submit}</button>
        {state.error && <p role="alert" className="error !mt-0">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-silver">{state.ok}</p>}
      </div>
    </form>
  );
}
