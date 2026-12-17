import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AFFILIATE_CONFIG } from "../assets/affiliate-config.js";
import {
  calculateLlmCosts,
  calculateN8nCosts,
  calculateScrapingCosts,
  calculateServerlessCosts
} from "../assets/calc-engine.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE_URL = "https://alexgootvn4-0605.github.io/ai-cloud-cost-calculator";

// 1. Verify required static files and >= 20 HTML pages
const requiredAssets = [
  "index.html",
  "sitemap.xml",
  "robots.txt",
  "assets/styles.css",
  "assets/app.js",
  "assets/affiliate-config.js",
  "assets/calc-engine.js"
];

for (const rel of requiredAssets) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
}

const calcFiles = fs
  .readdirSync(path.join(ROOT, "calculators"))
  .filter((f) => f.endsWith(".html"))
  .map((f) => `calculators/${f}`);

const allHtmlFiles = ["index.html", ...calcFiles];
assert.ok(
  allHtmlFiles.length >= 21,
  `Expected at least 21 HTML pages (1 index + 4 core + 16 SEO), found ${allHtmlFiles.length}`
);

// 2. Verify zero broken internal links & valid WebApplication JSON-LD in every HTML file
const attrRe = /(?:href|src)="([^"]+)"/g;
const jsonLdRe = /<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/;

let checkedLinks = 0;
for (const htmlRel of allHtmlFiles) {
  const htmlPath = path.join(ROOT, htmlRel);
  const htmlDir = path.dirname(htmlPath);
  const content = fs.readFileSync(htmlPath, "utf8");

  // JSON-LD check
  const ldMatch = content.match(jsonLdRe);
  assert.ok(ldMatch, `Missing JSON-LD schema in ${htmlRel}`);
  const parsedLd = JSON.parse(ldMatch[1]);
  assert.equal(parsedLd["@type"], "WebApplication", `Invalid @type in ${htmlRel}`);

  // Internal link/asset resolution check
  for (const match of content.matchAll(attrRe)) {
    const target = match[1];
    if (
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("mailto:") ||
      target.startsWith("#")
    ) {
      continue;
    }
    const cleanTarget = target.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;
    const resolved = path.resolve(htmlDir, cleanTarget);
    assert.ok(
      fs.existsSync(resolved),
      `Broken internal reference "${target}" in ${htmlRel} (resolved to ${resolved})`
    );
    checkedLinks++;
  }
}

// 3. Verify sitemap.xml matches all HTML pages cleanly
const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
assert.ok(sitemap.includes("<urlset"), "sitemap.xml missing <urlset>");
const locMatches = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
assert.equal(locMatches.length, allHtmlFiles.length, "sitemap.xml URL count mismatch");

for (const loc of locMatches) {
  assert.ok(loc.startsWith(BASE_URL), `Unexpected sitemap base URL: ${loc}`);
  const rel = loc.slice(BASE_URL.length).replace(/^\//, "") || "index.html";
  assert.ok(fs.existsSync(path.join(ROOT, rel)), `Sitemap URL points to missing file: ${rel}`);
}

// 4. Verify affiliate-config.js integrity
for (const key of ["digitalocean", "vultr", "cloudways", "make", "apify", "railway"]) {
  assert.ok(AFFILIATE_CONFIG.partners[key]?.url.startsWith("https://"), `Missing partner URL for ${key}`);
}
assert.equal(AFFILIATE_CONFIG.ownProducts.apifyProfile.url, "https://apify.com/thoughtful_jujube_nf1");
assert.equal(AFFILIATE_CONFIG.ownProducts.payhipStore.url, "https://payhip.com/DevIntelStore");

// 5. Verify calculator math accuracy
// 5a. LLM calculation: 10,000 req/day * 30 days = 300,000 reqs.
// 1,000 input tokens = 300M input tokens; 1,000 output tokens = 300M output tokens.
// GPT-4o (0% cache, no batch): 300 * $2.50 + 300 * $10.00 = $750 + $3000 = $3,750.00
const llmNoOpt = calculateLlmCosts({
  requestsPerDay: 10000,
  avgInputTokens: 1000,
  avgOutputTokens: 1000,
  cacheHitPercent: 0,
  useBatchApi: false,
  daysPerMonth: 30
});
const gpt4o = llmNoOpt.rows.find((r) => r.id === "gpt-4o");
assert.ok(Math.abs(gpt4o.monthlyCost - 3750) < 1e-6, `GPT-4o expected 3750, got ${gpt4o.monthlyCost}`);

// With 50% Batch API: exactly half ($1,875)
const llmBatch = calculateLlmCosts({
  requestsPerDay: 10000,
  avgInputTokens: 1000,
  avgOutputTokens: 1000,
  cacheHitPercent: 0,
  useBatchApi: true,
  daysPerMonth: 30
});
const gpt4oBatch = llmBatch.rows.find((r) => r.id === "gpt-4o");
assert.ok(Math.abs(gpt4oBatch.monthlyCost - 1875) < 1e-6, `GPT-4o batch expected 1875, got ${gpt4oBatch.monthlyCost}`);

// 5b. n8n Self-Host vs Cloud calculation
const n8nRes = calculateN8nCosts({
  monthlyExecutions: 120000,
  stepsPerExecution: 6,
  activeWorkflows: 15,
  opsHoursPerMonth: 0.5,
  hourlyEngRate: 40,
  includeBackups: true
});
assert.equal(n8nRes.monthlyOperations, 720000);
assert.ok(n8nRes.n8nCloudMonthly > 200, "n8n Cloud at 120k execs should exceed $200/mo");
assert.ok(n8nRes.savingsVsCloud > 0, "Self-hosted VPS should save money vs n8n Cloud at 120k execs");

// 5c. Web Scraping calculation
const scrapeRes = calculateScrapingCosts({
  pagesPerMonth: 500000,
  antiBotLevel: "medium",
  jsRenderPercent: 0,
  avgPageKb: 512,
  retryRatePercent: 0
});
// 500,000 * 512 KB / (1024*1024) = 244.140625 GB
assert.ok(Math.abs(scrapeRes.gbTransferred - 244.140625) < 1e-4);
const apifyOpt = scrapeRes.options.find((o) => o.id === "apify-ppe");
assert.ok(Math.abs(apifyOpt.monthlyCost - 600) < 1e-6, `Apify PPE expected 600, got ${apifyOpt.monthlyCost}`);

// 5d. Serverless Edge vs AWS Lambda calculation
// 10,000,000 requests/mo, 10ms CPU -> within Cloudflare $5 base (10M req, 30M CPU-ms -> wait 10M * 10ms = 100M CPU-ms)
const srvBase = calculateServerlessCosts({
  monthlyRequests: 10000000,
  avgWallMs: 50,
  avgCpuMs: 2,
  lambdaMemoryMb: 512,
  payloadKb: 10,
  useRestApiGateway: false,
  arm64: true
});
// CF: 10M reqs & 20M CPU-ms -> strictly inside $5 base plan
assert.equal(srvBase.cloudflare.totalMonthly, 5);
// AWS: 10M * $0.20/M ($2.00) + 10M * 0.5GB * 0.05s * 0.0000133334 ($3.33335) + 10M * $1/M ($10.00) + 0 egress (<100GB) = $15.33335
assert.ok(Math.abs(srvBase.awsLambda.totalMonthly - 15.33335) < 1e-4);

console.log(
  `PASS: ${allHtmlFiles.length} HTML pages verified, ${checkedLinks} internal links resolved, valid sitemap.xml (${locMatches.length} URLs), WebApplication JSON-LD present on all pages, affiliate config & all 4 JS calculator engines verified.`
);
