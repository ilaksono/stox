"use client";

import { useState, useTransition } from "react";
import Markdown from "react-markdown";
import { analyzeHolding, deleteHolding } from "./actions";
import type { Holding } from "./types";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const badge = {
  buy: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  hold: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  sell: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function HoldingCard({ holding, share }: { holding: Holding; share: number }) {
  const [analyzing, startAnalyze] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [error, setError] = useState<string>();
  const analysis = holding.analyses[0];

  function analyze() {
    setError(undefined);
    startAnalyze(async () => {
      const result = await analyzeHolding(holding.id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <article className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-mono text-xl font-semibold">{holding.ticker}</h2>
          <span className="tabular-nums">{usd.format(Number(holding.amount_usd))}</span>
          <span className="text-sm text-zinc-500">{(share * 100).toFixed(1)}%</span>
        </div>
        <div className="flex gap-2">
          <button onClick={analyze} disabled={analyzing} className="btn-primary">
            {analyzing ? "Researching…" : analysis ? "Re-analyze" : "Analyze"}
          </button>
          <button
            onClick={() => startDelete(() => deleteHolding(holding.id))}
            disabled={deleting || analyzing}
            className="btn-ghost"
          >
            Remove
          </button>
        </div>
      </div>

      {analyzing && (
        <p className="text-sm text-zinc-500">
          Claude is searching the web for current prices and news. This can take a minute or two.
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {analysis && (
        <div className="flex flex-col gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${badge[analysis.recommendation]}`}
            >
              {analysis.recommendation}
            </span>
            <span className="text-zinc-500">
              {analysis.confidence} confidence · {new Date(analysis.created_at).toLocaleString()}
            </span>
          </div>
          <p className="text-sm">{analysis.summary}</p>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <CaseList title="Bull case" items={analysis.bull_case} />
            <CaseList title="Bear case" items={analysis.bear_case} />
          </div>

          <details className="text-sm">
            <summary className="cursor-pointer text-zinc-500">Full research report</summary>
            <div className="report mt-2">
              <Markdown>{analysis.report}</Markdown>
            </div>
          </details>
        </div>
      )}
    </article>
  );
}

function CaseList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="mb-1 font-medium">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-zinc-600 dark:text-zinc-400">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
