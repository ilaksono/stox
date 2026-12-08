# Stox

Track a stock portfolio in dollars and ask Claude whether each position is a buy, hold, or sell.

- **Next.js 16** (App Router, server actions, `proxy.ts` for session refresh)
- **Supabase** for auth (email + password) and Postgres with row-level security
- **Vercel AI SDK** (`ai` + `@ai-sdk/anthropic`) calling Claude Opus 5.5 with live web search

## Setup

1. Create a Supabase project, then run `supabase/migrations/0001_portfolio.sql`
   in the SQL editor (or `supabase db push` with the Supabase CLI).
2. In Supabase → Authentication → URL Configuration, add
   `http://localhost:3000/auth/callback` to the redirect URLs. (To skip email
   confirmation while developing, turn off "Confirm email" under Auth → Providers → Email.)
3. Copy `.env.example` to `.env.local` and fill in your Supabase URL, publishable
   (anon) key, and Anthropic API key.
4. `npm install && npm run dev`, then open http://localhost:3000.

## How the analysis works

`lib/analyze.ts` makes two calls:

1. **Research**: Claude uses the web search tool to pull current price, earnings,
   valuation and news, then writes a markdown report ending in a call.
2. **Verdict**: a second, low-effort call extracts a structured result
   (`buy | hold | sell`, confidence, summary, bull/bear points) with a Zod schema.

Every run is saved to the `analyses` table, and the dashboard shows the latest one per holding.
