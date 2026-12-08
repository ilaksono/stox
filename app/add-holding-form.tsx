"use client";

import { useActionState, useRef } from "react";
import { saveHolding, type ActionState } from "./actions";

export function AddHoldingForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await saveHolding(prev, formData);
      if (!result.error) formRef.current?.reset();
      return result;
    },
    {},
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <input
          name="ticker"
          placeholder="Ticker"
          required
          maxLength={10}
          className="input w-24 uppercase"
        />
        <input
          name="amount"
          type="number"
          placeholder="Amount ($)"
          required
          min="0.01"
          step="0.01"
          className="input w-36"
        />
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Add / update"}
        </button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
