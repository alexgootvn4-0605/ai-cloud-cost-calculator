# CloudCostBench — AI & Cloud Cost Calculator Suite

Static Programmatic SEO + Interactive TCO Calculator suite hosted on GitHub Pages (`$0` infra).

## Calculators Included
1. **LLM Token & API Cost Calculator** — GPT-4o, GPT-4o-mini, Claude 3.7 Sonnet, Claude 3.5 Haiku, Gemini 2.5 Pro/Flash, DeepSeek V3/R1 with Prompt Caching & Batch API modeling.
2. **n8n Self-Host VPS vs Cloud Cost Calculator** — DigitalOcean, Vultr, Hetzner, Railway vs n8n Cloud & Make.com.
3. **Web Scraping Cost Calculator** — Apify PPE vs BrightData Web Unlocker vs DIY VPS + Residential/Datacenter Proxies.
4. **Serverless Edge vs AWS Lambda Cost Calculator** — Cloudflare Workers vs AWS Lambda (x86/ARM64) + API Gateway + Egress vs DigitalOcean App Platform.

## Structure
- `index.html` + 20 pages under `calculators/*.html` (4 core calculators + 16 comparison landing pages)
- `assets/calc-engine.js` — pure calculation logic
- `assets/affiliate-config.js` — centralized partner CTA & product links
- `assets/app.js` — interactive UI + dark/light theme toggle + URL scenario sharing
- `test/verify.mjs` — structural, link, schema, sitemap, and math test suite

## Run Locally & Test
```bash
node scripts/build-pages.mjs
node test/verify.mjs
```
