import "server-only";
import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import { generateText, Output } from "ai";
import { z } from "zod";

const model = anthropic("claude-opus-5-5");

export const verdictSchema = z.object({
  recommendation: z
    .enum(["buy", "hold", "sell"])
    .describe("buy = add to the position, hold = keep it as is, sell = trim or exit"),
  confidence: z.enum(["low", "medium", "high"]),
  summary: z.string().describe("Two or three sentences explaining the call."),
  bullCase: z.array(z.string()).describe("Short bullet points for the upside."),
  bearCase: z.array(z.string()).describe("Short bullet points for the risks."),
});

export type Verdict = z.infer<typeof verdictSchema>;

export class AnalysisRefusedError extends Error {}

export async function analyzeStock(ticker: string, amountUsd: number) {
  const today = new Date().toISOString().slice(0, 10);

  // Step 1: research with live web search so the analysis reflects current
  // prices and news rather than the model's training data.
  const research = await generateText({
    model,
    maxOutputTokens: 16000,
    tools: {
      web_search: anthropic.tools.webSearch_20260209({ maxUses: 6 }),
    },
    providerOptions: {
      anthropic: {
        effort: "medium",
        // If a safety classifier declines, retry on a recommended fallback model.
        fallbacks: "default",
      } satisfies AnthropicLanguageModelOptions,
    },
    system:
      "You are an equity research analyst helping an individual investor review a position they already own. " +
      "Use web search to ground every claim in current data: today's price and recent range, latest earnings and guidance, " +
      "valuation versus peers and the stock's own history, and material news from the last few months. " +
      "Weigh the bull and bear cases honestly and end with a clear call: buy more, hold, or sell. " +
      "Write in concise markdown and cite the date of any figure you quote.",
    prompt: `Today is ${today}. I hold $${amountUsd.toLocaleString("en-US")} of ${ticker}. Is it a good buy, a hold, or a sell right now?`,
  });

  if (research.finishReason === "content-filter") {
    throw new AnalysisRefusedError("The model declined to analyze this stock.");
  }

  // Step 2: turn the free-form report into a structured verdict for the UI.
  const { output: verdict } = await generateText({
    model,
    output: Output.object({ schema: verdictSchema }),
    providerOptions: {
      anthropic: { effort: "low" } satisfies AnthropicLanguageModelOptions,
    },
    prompt:
      `Extract the final verdict from this research report on ${ticker}. ` +
      `Use only what the report says.\n\n<report>\n${research.text}\n</report>`,
  });

  return { verdict, report: research.text };
}
