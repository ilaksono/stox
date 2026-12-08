"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { analyzeStock, AnalysisRefusedError } from "@/lib/analyze";

export type ActionState = { error?: string };

export async function saveHolding(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ticker = String(formData.get("ticker") ?? "").trim().toUpperCase();
  const amount = Number(formData.get("amount"));

  if (!/^[A-Z][A-Z0-9.\-]{0,9}$/.test(ticker)) {
    return { error: "Enter a valid ticker symbol, like AAPL or BRK.B." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Amount must be a positive dollar value." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are signed out." };

  // Saving a ticker you already hold updates its amount.
  const { error } = await supabase
    .from("holdings")
    .upsert(
      { user_id: user.id, ticker, amount_usd: Math.round(amount * 100) / 100 },
      { onConflict: "user_id,ticker" },
    );
  if (error) return { error: error.message };

  refresh();
  return {};
}

export async function deleteHolding(holdingId: string) {
  const supabase = await createClient();
  await supabase.from("holdings").delete().eq("id", holdingId);
  refresh();
}

export async function analyzeHolding(holdingId: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: holding, error } = await supabase
    .from("holdings")
    .select("id, ticker, amount_usd")
    .eq("id", holdingId)
    .single();
  if (error || !holding) return { error: "Holding not found." };

  try {
    const { verdict, report } = await analyzeStock(
      holding.ticker,
      Number(holding.amount_usd),
    );

    const { error: insertError } = await supabase.from("analyses").insert({
      holding_id: holding.id,
      recommendation: verdict.recommendation,
      confidence: verdict.confidence,
      summary: verdict.summary,
      bull_case: verdict.bullCase,
      bear_case: verdict.bearCase,
      report,
    });
    if (insertError) return { error: insertError.message };
  } catch (err) {
    if (err instanceof AnalysisRefusedError) return { error: err.message };
    console.error("Analysis failed", err);
    return { error: "The analysis failed. Please try again." };
  }

  refresh();
  return {};
}
