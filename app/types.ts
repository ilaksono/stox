export type Analysis = {
  recommendation: "buy" | "hold" | "sell";
  confidence: "low" | "medium" | "high";
  summary: string;
  bull_case: string[];
  bear_case: string[];
  report: string;
  created_at: string;
};

export type Holding = {
  id: string;
  ticker: string;
  amount_usd: number;
  analyses: Analysis[];
};
