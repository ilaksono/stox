import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";
import { AddHoldingForm } from "./add-holding-form";
import { HoldingCard } from "./holding-card";
import type { Holding } from "./types";

// Web-search-backed analyses can take a minute or two.
export const maxDuration = 300;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading your portfolio…</p>}>
        <Portfolio />
      </Suspense>
    </main>
  );
}

async function Portfolio() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("holdings")
    .select(
      "id, ticker, amount_usd, analyses(recommendation, confidence, summary, bull_case, bear_case, report, created_at)",
    )
    .order("amount_usd", { ascending: false })
    .order("created_at", { referencedTable: "analyses", ascending: false })
    .limit(1, { referencedTable: "analyses" });

  const holdings = (data ?? []) as Holding[];
  const total = holdings.reduce((sum, h) => sum + Number(h.amount_usd), 0);

  return (
    <>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stox</h1>
          <p className="text-sm text-zinc-500">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="btn-ghost">Sign out</button>
        </form>
      </header>

      <section className="card flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">Portfolio value</p>
          <p className="text-3xl font-semibold tabular-nums">{usd.format(total)}</p>
          <p className="text-sm text-zinc-500">
            {holdings.length} position{holdings.length === 1 ? "" : "s"}
          </p>
        </div>
        <AddHoldingForm />
      </section>

      {error && <p className="text-sm text-red-600">{error.message}</p>}

      {holdings.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-500">
          Add your first position above, then ask the AI whether it&apos;s a buy or a hold.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {holdings.map((h) => (
            <li key={h.id}>
              <HoldingCard
                holding={h}
                share={total > 0 ? Number(h.amount_usd) / total : 0}
              />
            </li>
          ))}
        </ul>
      )}

      <p className="text-center text-xs text-zinc-400">
        AI analysis is for information only and is not financial advice.
      </p>
    </>
  );
}
