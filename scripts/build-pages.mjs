import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CALC_DIR = path.join(ROOT, "calculators");
const BASE_URL = "https://alexgootvn4-0605.github.io/ai-cloud-cost-calculator";

fs.mkdirSync(CALC_DIR, { recursive: true });

const CORE_CALCULATORS = [
  {
    slug: "llm-api-cost.html",
    calcType: "llm",
    category: "llm",
    badge: "AI API TCO",
    title: "LLM Token & API Cost Calculator (GPT-4o, Claude 3.7, Gemini 2.5, DeepSeek)",
    shortTitle: "LLM Token & API Cost",
    description:
      "Compare monthly and annual API spend across GPT-4o, GPT-4o-mini, Claude 3.7 Sonnet, Gemini 2.5 Pro/Flash, and DeepSeek V3/R1 with prompt caching and 50% Batch API discounts.",
    preset: { requestsPerDay: 20000, avgInputTokens: 2000, avgOutputTokens: 500, cacheHitPercent: 40, useBatchApi: false },
    takeaways: [
      "Prompt caching cuts repeated system prompt and RAG context input costs by 50% to 90% depending on provider.",
      "Asynchronous workloads (data enrichment, classification, evals) qualify for 50% Batch API pricing on OpenAI, Anthropic, and Google.",
      "Routing simple extraction to GPT-4o-mini or Gemini 2.5 Flash lowers per-1k request costs by over 15x compared to frontier models."
    ]
  },
  {
    slug: "n8n-self-host-vs-cloud.html",
    calcType: "n8n",
    category: "n8n",
    badge: "Automation TCO",
    title: "n8n Self-Host VPS vs n8n Cloud & Make Cost Calculator",
    shortTitle: "n8n Self-Host vs Cloud",
    description:
      "Calculate true monthly TCO for self-hosting n8n on DigitalOcean, Vultr, Hetzner, or Railway versus execution-billed n8n Cloud and operation-billed Make.com.",
    preset: { monthlyExecutions: 120000, stepsPerExecution: 6, activeWorkflows: 20, opsHoursPerMonth: 0.5, hourlyEngRate: 40, includeBackups: true },
    takeaways: [
      "n8n Cloud bills per workflow execution regardless of node count, whereas Make bills per individual module operation.",
      "Self-hosting n8n via Docker Compose + Postgres on a $12-$24/mo DigitalOcean or Vultr VPS removes execution caps entirely.",
      "Factoring 0.5 hr/mo of engineering maintenance keeps the TCO comparison honest for lean teams."
    ]
  },
  {
    slug: "web-scraping-cost.html",
    calcType: "scraping",
    category: "scraping",
    badge: "Data Extraction TCO",
    title: "Web Scraping Cost Calculator (Apify PPE vs BrightData vs DIY Proxy VM)",
    shortTitle: "Web Scraping Cost",
    description:
      "Estimate monthly web scraping spend and effective CPM across Apify Pay-Per-Event Actors, BrightData Web Unlocker, and DIY headless VPS + residential/datacenter proxies.",
    preset: { pagesPerMonth: 300000, antiBotLevel: "medium", jsRenderPercent: 45, avgPageKb: 380, retryRatePercent: 12 },
    takeaways: [
      "Bandwidth-heavy HTML payloads (300-800 KB) quickly multiply residential proxy bills ($2.50-$7.00/GB) when retries are not controlled.",
      "Blocking images, fonts, and third-party analytics in Playwright/Puppeteer cuts proxy GB usage by 60% to 80%.",
      "Managed Pay-Per-Event Actors eliminate proxy rotation engineering and idle VM overhead at variable crawl volumes."
    ]
  },
  {
    slug: "serverless-edge-vs-lambda.html",
    calcType: "serverless",
    category: "serverless",
    badge: "Edge & Compute TCO",
    title: "Serverless Edge vs AWS Lambda Monthly Cost Calculator",
    shortTitle: "Edge vs AWS Lambda",
    description:
      "Model monthly bills for Cloudflare Workers vs AWS Lambda (x86 & ARM64) + API Gateway + egress bandwidth vs DigitalOcean App Platform containers.",
    preset: { monthlyRequests: 50000000, avgWallMs: 45, avgCpuMs: 8, lambdaMemoryMb: 512, payloadKb: 12, useRestApiGateway: false, arm64: true },
    takeaways: [
      "I/O-bound APIs spend 80%+ of wall time waiting on upstream databases or LLMs; Cloudflare Workers bills only CPU-ms while Lambda bills full wall GB-seconds.",
      "AWS API Gateway ($1.00/M HTTP API or $3.50/M REST API) frequently costs more than the Lambda compute itself.",
      "Zero egress fees on standard Cloudflare Workers responses create huge savings for JSON/payload-heavy APIs."
    ]
  }
];

const SEO_PAGES = [
  // 4 LLM programmatic pages
  {
    slug: "gpt-4o-vs-claude-sonnet-cost.html",
    calcType: "llm",
    category: "llm",
    badge: "LLM Comparison",
    title: "GPT-4o vs Claude 3.7 Sonnet API Cost Comparison & Calculator",
    shortTitle: "GPT-4o vs Claude 3.7 Sonnet",
    description: "Side-by-side API cost calculator comparing OpenAI GPT-4o and Anthropic Claude 3.7 Sonnet with 90% Anthropic prompt cache discounts and Batch API pricing.",
    preset: { requestsPerDay: 15000, avgInputTokens: 3200, avgOutputTokens: 600, cacheHitPercent: 60, useBatchApi: false },
    takeaways: [
      "Claude 3.7 Sonnet has higher base output pricing ($15/1M vs $10/1M for GPT-4o) but offers a steeper 90% discount on cached input reads ($0.30/1M vs $1.25/1M).",
      "For long-context RAG or coding agents with >65% cache hit rates, Claude 3.7 Sonnet input costs drop below GPT-4o."
    ]
  },
  {
    slug: "deepseek-v3-vs-gpt-4o-cost.html",
    calcType: "llm",
    category: "llm",
    badge: "LLM Cost Benchmark",
    title: "DeepSeek V3 vs GPT-4o Monthly API Cost Calculator",
    shortTitle: "DeepSeek V3 vs GPT-4o",
    description: "Calculate how much switching high-volume classification, summarization, and chat traffic from GPT-4o to DeepSeek V3 saves per month.",
    preset: { requestsPerDay: 50000, avgInputTokens: 1500, avgOutputTokens: 400, cacheHitPercent: 35, useBatchApi: false },
    takeaways: [
      "DeepSeek V3 ($0.27/1M input, $1.10/1M output) runs ~9x cheaper than standard GPT-4o on uncached workloads.",
      "Combining DeepSeek V3 for tier-1 routing and GPT-4o only for escalation preserves accuracy at a fraction of the bill."
    ]
  },
  {
    slug: "gemini-flash-vs-gpt-4o-mini-cost.html",
    calcType: "llm",
    category: "llm",
    badge: "High-Volume LLM",
    title: "Gemini 2.5 Flash vs GPT-4o-mini High-Volume Cost Calculator",
    shortTitle: "Gemini Flash vs GPT-4o-mini",
    description: "Compare sub-dollar LLM API pricing between Google Gemini 2.5 Flash and OpenAI GPT-4o-mini across millions of daily extraction and agent calls.",
    preset: { requestsPerDay: 100000, avgInputTokens: 1200, avgOutputTokens: 250, cacheHitPercent: 50, useBatchApi: true },
    takeaways: [
      "Both models share $0.15/1M input and $0.60/1M output base rates, making prompt cache efficiency ($0.0375/1M vs $0.075/1M) the tie-breaker.",
      "With Batch API enabled, 3M monthly extraction calls cost under $18/mo on either tier."
    ]
  },
  {
    slug: "llm-prompt-caching-batch-savings.html",
    calcType: "llm",
    category: "llm",
    badge: "LLM Optimization",
    title: "LLM Prompt Caching & Batch API Savings Calculator",
    shortTitle: "Prompt Caching & Batch Savings",
    description: "Quantify monthly savings from enabling prompt caching (30%-90%) and 50% asynchronous Batch API across OpenAI, Anthropic, and Google Gemini.",
    preset: { requestsPerDay: 25000, avgInputTokens: 6000, avgOutputTokens: 350, cacheHitPercent: 75, useBatchApi: true },
    takeaways: [
      "System prompts, few-shot examples, and shared knowledge bases above 1,024 tokens should always be prefix-aligned for cache hits.",
      "Nightly analytics, catalog tagging, and evaluation suites rarely need <2s latency and capture an instant 50% discount via Batch endpoints."
    ]
  },

  // 4 n8n & Automation programmatic pages
  {
    slug: "n8n-vs-make-pricing-calculator.html",
    calcType: "n8n",
    category: "n8n",
    badge: "Automation Comparison",
    title: "n8n vs Make.com Pricing Calculator (Executions vs Operations)",
    shortTitle: "n8n vs Make Pricing",
    description: "Compare operation-based Make.com billing against execution-based n8n Cloud and flat-rate self-hosted n8n VPS deployments.",
    preset: { monthlyExecutions: 80000, stepsPerExecution: 10, activeWorkflows: 25, opsHoursPerMonth: 0.5, hourlyEngRate: 40, includeBackups: true },
    takeaways: [
      "A 10-step workflow running 80,000 times generates 800,000 Make operations (~$1,280/mo) versus a flat ~$24/mo DigitalOcean Droplet running n8n.",
      "Make remains attractive below 10,000 monthly operations when zero server maintenance is the top priority."
    ]
  },
  {
    slug: "n8n-digitalocean-vs-n8n-cloud.html",
    calcType: "n8n",
    category: "n8n",
    badge: "Self-Host Break-Even",
    title: "n8n on DigitalOcean Droplet vs n8n Cloud Cost Calculator",
    shortTitle: "n8n DigitalOcean vs Cloud",
    description: "Find the exact execution break-even point where moving n8n from n8n Cloud to a DigitalOcean Droplet saves $1,500+ per year.",
    preset: { monthlyExecutions: 150000, stepsPerExecution: 7, activeWorkflows: 30, opsHoursPerMonth: 0.5, hourlyEngRate: 40, includeBackups: true },
    takeaways: [
      "Above 10,000 monthly executions, a $12-$24/mo DigitalOcean Droplet with automated snapshots undercuts managed SaaS tiers immediately.",
      "Using n8n queue mode with Redis and PostgreSQL handles hundreds of thousands of webhook triggers on a single 4GB node."
    ]
  },
  {
    slug: "n8n-hetzner-vs-vultr-vps-cost.html",
    calcType: "n8n",
    category: "n8n",
    badge: "VPS Benchmark",
    title: "n8n Hosting: Hetzner vs Vultr vs DigitalOcean VPS Cost Calculator",
    shortTitle: "Hetzner vs Vultr vs DO",
    description: "Compare raw VPS pricing, backup add-ons, and engineering overhead for running production n8n stacks across Hetzner, Vultr, and DigitalOcean.",
    preset: { monthlyExecutions: 400000, stepsPerExecution: 8, activeWorkflows: 40, opsHoursPerMonth: 1.0, hourlyEngRate: 45, includeBackups: true },
    takeaways: [
      "Hetzner offers the lowest raw price per vCPU/RAM in EU/US-East, while Vultr High-Frequency NVMe gives strong single-thread performance across 30+ global locations.",
      "DigitalOcean provides predictable flat billing, simple Spaces backups, and $200 starter credits for new teams."
    ]
  },
  {
    slug: "self-hosted-automation-railway-vs-vps.html",
    calcType: "n8n",
    category: "n8n",
    badge: "PaaS vs VPS",
    title: "Self-Hosted n8n: Railway vs Raw VPS Cost Calculator",
    shortTitle: "Railway vs Raw VPS",
    description: "Model Railway container usage pricing against raw DigitalOcean/Vultr VPS hosting when factoring reduced DevOps maintenance time.",
    preset: { monthlyExecutions: 60000, stepsPerExecution: 6, activeWorkflows: 15, opsHoursPerMonth: 0.75, hourlyEngRate: 50, includeBackups: true },
    takeaways: [
      "Railway cuts server patching and TLS setup to near zero, making its higher compute rate cheaper in total TCO when engineering hours cost $50+/hr.",
      "At >500k monthly executions or memory-heavy worker queues, dedicated VPS nodes become decisively cheaper."
    ]
  },

  // 4 Scraping programmatic pages
  {
    slug: "apify-vs-brightdata-scraping-cost.html",
    calcType: "scraping",
    category: "scraping",
    badge: "Scraping Comparison",
    title: "Apify PPE vs BrightData Web Unlocker Monthly Cost Calculator",
    shortTitle: "Apify vs BrightData",
    description: "Compare Pay-Per-Event Apify Actors against BrightData Web Unlocker and DIY residential proxy fleets across low, medium, and high anti-bot targets.",
    preset: { pagesPerMonth: 500000, antiBotLevel: "medium", jsRenderPercent: 50, avgPageKb: 400, retryRatePercent: 10 },
    takeaways: [
      "Apify Pay-Per-Event pricing aligns spend strictly with successful extracted records rather than failed retry bandwidth.",
      "BrightData Web Unlocker shines on aggressive anti-bot targets (DataDome/Akamai) where DIY browser maintenance stalls."
    ]
  },
  {
    slug: "residential-proxy-vs-datacenter-scraping-cost.html",
    calcType: "scraping",
    category: "scraping",
    badge: "Proxy Economics",
    title: "Residential Proxy vs Datacenter IP Scraping Cost Calculator",
    shortTitle: "Residential vs Datacenter Proxy",
    description: "Calculate true per-1k-page cost when paying per-GB for residential proxies versus flat-rate datacenter subnets on Vultr or DigitalOcean.",
    preset: { pagesPerMonth: 1000000, antiBotLevel: "low", jsRenderPercent: 20, avgPageKb: 320, retryRatePercent: 8 },
    takeaways: [
      "At 1M pages/month with 320 KB responses, transferring 300+ GB over $4.50/GB residential proxies costs over $1,350/mo—whereas stripping assets or using API endpoints slashes GB by 85%.",
      "Always inspect XHR/JSON endpoints before launching full headless browsers over metered residential bandwidth."
    ]
  },
  {
    slug: "puppeteer-vps-vs-managed-scraper-cost.html",
    calcType: "scraping",
    category: "scraping",
    badge: "Browser Fleet TCO",
    title: "DIY Puppeteer / Playwright VPS vs Managed Cloud Scraper Calculator",
    shortTitle: "Puppeteer VPS vs Managed",
    description: "Size compute nodes, memory concurrency, and proxy bandwidth for self-hosted Playwright/Puppeteer vs managed serverless Actor infrastructure.",
    preset: { pagesPerMonth: 200000, antiBotLevel: "medium", jsRenderPercent: 100, avgPageKb: 550, retryRatePercent: 15 },
    takeaways: [
      "100% JS-rendered Chromium scraping needs ~350-500 MB RAM per concurrent tab, forcing horizontal VM scaling above 500k pages/mo.",
      "Managed Actor platforms auto-scale browser pools without paying for idle night-time VM capacity."
    ]
  },
  {
    slug: "ecommerce-price-monitoring-scraping-cost.html",
    calcType: "scraping",
    category: "scraping",
    badge: "E-Commerce Use Case",
    title: "E-Commerce Price Monitoring Scraping Cost Calculator",
    shortTitle: "E-Commerce Price Scraping",
    description: "Budget monthly scraping costs for daily SKU price, stock, and review monitoring across marketplaces with medium-to-high anti-bot protection.",
    preset: { pagesPerMonth: 450000, antiBotLevel: "high", jsRenderPercent: 35, avgPageKb: 420, retryRatePercent: 18 },
    takeaways: [
      "Daily tracking of 15,000 SKUs equals 450,000 page fetches/mo—optimizing retry rates from 25% down to 10% directly cuts proxy spend.",
      "Combining lightweight HTTP/TLS fingerprinting with selective headless fallbacks keeps effective CPM predictable."
    ]
  },

  // 4 Serverless programmatic pages
  {
    slug: "cloudflare-workers-vs-aws-lambda-cost.html",
    calcType: "serverless",
    category: "serverless",
    badge: "Serverless Comparison",
    title: "Cloudflare Workers vs AWS Lambda Monthly Cost Calculator",
    shortTitle: "CF Workers vs AWS Lambda",
    description: "Calculate exact monthly bills for Cloudflare Workers Paid ($5/mo base) vs AWS Lambda ARM64 + HTTP API Gateway + data egress.",
    preset: { monthlyRequests: 100000000, avgWallMs: 60, avgCpuMs: 6, lambdaMemoryMb: 512, payloadKb: 16, useRestApiGateway: false, arm64: true },
    takeaways: [
      "At 100M monthly requests (60ms wall / 6ms CPU / 16 KB response), Cloudflare Workers avoids $100+ in API Gateway fees and ~$128 in AWS egress charges.",
      "CPU-heavy workloads with tiny wall wait times narrow the gap, making the interactive sliders essential."
    ]
  },
  {
    slug: "aws-lambda-vs-digitalocean-app-platform.html",
    calcType: "serverless",
    category: "serverless",
    badge: "Serverless vs Containers",
    title: "AWS Lambda vs DigitalOcean App Platform Container Cost Calculator",
    shortTitle: "AWS Lambda vs DO Containers",
    description: "Compare pay-per-request AWS Lambda + API Gateway against predictable container instances on DigitalOcean App Platform or Railway.",
    preset: { monthlyRequests: 80000000, avgWallMs: 120, avgCpuMs: 15, lambdaMemoryMb: 1024, payloadKb: 20, useRestApiGateway: false, arm64: true },
    takeaways: [
      "Predictable steady-state traffic often runs 2x-4x cheaper on fixed $12-$24/mo containers than pay-per-request Lambda + API Gateway.",
      "Spiky bursty workloads (100x peak-to-idle ratio) still favor serverless functions with zero idle cost."
    ]
  },
  {
    slug: "api-gateway-vs-cloudflare-edge-pricing.html",
    calcType: "serverless",
    category: "serverless",
    badge: "API Gateway Tax",
    title: "AWS API Gateway (REST vs HTTP) vs Edge Worker Pricing Calculator",
    shortTitle: "API Gateway vs Edge Pricing",
    description: "See how AWS REST API Gateway ($3.50/M) and HTTP API ($1.00/M) dominate serverless bills at scale compared to edge Workers.",
    preset: { monthlyRequests: 150000000, avgWallMs: 35, avgCpuMs: 5, lambdaMemoryMb: 256, payloadKb: 8, useRestApiGateway: true, arm64: true },
    takeaways: [
      "At 150M requests/month, AWS REST API Gateway alone bills $525/mo before Lambda compute or bandwidth even begins.",
      "Switching REST API to HTTP API or Lambda Function URLs cuts gateway charges by 71% to 100%."
    ]
  },
  {
    slug: "high-throughput-webhook-serverless-cost.html",
    calcType: "serverless",
    category: "serverless",
    badge: "Webhook Architecture",
    title: "High-Throughput Webhook Ingestion Cost Calculator (Edge vs Lambda)",
    shortTitle: "Webhook Ingestion Cost",
    description: "Estimate monthly cloud costs for ingesting, verifying HMAC signatures, and queueing 50M-500M webhook events per month.",
    preset: { monthlyRequests: 250000000, avgWallMs: 25, avgCpuMs: 3, lambdaMemoryMb: 256, payloadKb: 4, useRestApiGateway: false, arm64: true },
    takeaways: [
      "HMAC signature verification and JSON validation consume only 2-4ms of CPU time, making Cloudflare Workers exceptionally cheap for webhook front-doors.",
      "Pairing edge ingestion with a queue worker decouples downstream database spikes from ingress pricing."
    ]
  }
];

const ALL_CALC_PAGES = [...CORE_CALCULATORS, ...SEO_PAGES];

function buildHeader(prefix, activeSlug = "") {
  return `
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${prefix}index.html">
        <span class="brand-mark">$C</span>
        <span>CloudCostBench</span>
      </a>
      <nav class="nav-links" aria-label="Primary">
        <a href="${prefix}calculators/llm-api-cost.html" class="${activeSlug === "llm-api-cost.html" ? "active" : ""}">LLM APIs</a>
        <a href="${prefix}calculators/n8n-self-host-vs-cloud.html" class="${activeSlug === "n8n-self-host-vs-cloud.html" ? "active" : ""}">n8n Self-Host</a>
        <a href="${prefix}calculators/web-scraping-cost.html" class="${activeSlug === "web-scraping-cost.html" ? "active" : ""}">Web Scraping</a>
        <a href="${prefix}calculators/serverless-edge-vs-lambda.html" class="${activeSlug === "serverless-edge-vs-lambda.html" ? "active" : ""}">Edge vs Lambda</a>
        <button id="theme-toggle" class="theme-btn" type="button">Light Mode</button>
      </nav>
    </div>
  </header>`;
}

function buildFooter() {
  return `
  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <strong>CloudCostBench</strong> &mdash; Transparent TCO calculators for AI, automation, scraping, and serverless infrastructure.
      </div>
      <div>
        Tools &amp; Kits:
        <a href="https://apify.com/thoughtful_jujube_nf1" target="_blank" rel="noopener noreferrer">Apify Scrapers</a> &middot;
        <a href="https://payhip.com/DevIntelStore" target="_blank" rel="noopener noreferrer">DevIntel Store (Payhip)</a>
      </div>
    </div>
  </footer>`;
}

function buildJsonLd(page, canonicalUrl) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: page.title,
    url: canonicalUrl,
    description: page.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD"
    }
  };
  return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
}

function renderCalculatorPage(page) {
  const canonical = `${BASE_URL}/calculators/${page.slug}`;
  const related = ALL_CALC_PAGES.filter((p) => p.slug !== page.slug && p.category === page.category).slice(0, 4);
  const crossCat = CORE_CALCULATORS.filter((p) => p.category !== page.category);
  const presetJson = JSON.stringify(page.preset).replace(/'/g, "&#39;");

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.title} | CloudCostBench</title>
  <meta name="description" content="${page.description}">
  <link rel="canonical" href="${canonical}">
  <link rel="stylesheet" href="../assets/styles.css">
  ${buildJsonLd(page, canonical)}
</head>
<body>
  ${buildHeader("../", page.slug)}

  <main class="container">
    <section class="hero">
      <div class="breadcrumb"><a href="../index.html">Home</a> &rsaquo; <a href="./${CORE_CALCULATORS.find((c) => c.category === page.category).slug}">${page.category.toUpperCase()} Calculator</a> &rsaquo; ${page.shortTitle}</div>
      <span class="badge-pill">${page.badge}</span>
      <h1>${page.title}</h1>
      <p class="lead">${page.description}</p>
    </section>

    <section id="calculator-root" data-calc="${page.calcType}" data-preset='${presetJson}'></section>

    <section class="section-block card seo-prose">
      <h2>Architecture &amp; Pricing Notes</h2>
      <ul>
        ${page.takeaways.map((t) => `<li>${t}</li>`).join("\n        ")}
      </ul>
    </section>

    <section class="cta-section">
      <h2>Recommended Infrastructure &amp; Automation Stack</h2>
      <div id="cta-container" class="cta-grid" data-category="${page.category}"></div>
    </section>

    <section class="section-block">
      <h2>Related ${page.category.toUpperCase()} Cost Comparisons</h2>
      <div class="link-list">
        ${related
          .map(
            (r) => `<a class="link-tile" href="./${r.slug}">
          <strong>${r.shortTitle}</strong>
          <span>${r.badge}</span>
        </a>`
          )
          .join("\n        ")}
      </div>
    </section>

    <section class="section-block">
      <h2>Other Cost Calculators</h2>
      <div class="link-list">
        ${crossCat
          .map(
            (r) => `<a class="link-tile" href="./${r.slug}">
          <strong>${r.shortTitle}</strong>
          <span>${r.badge}</span>
        </a>`
          )
          .join("\n        ")}
      </div>
    </section>
  </main>

  ${buildFooter()}
  <script type="module" src="../assets/app.js"></script>
</body>
</html>
`;
}

function renderIndexPage() {
  const canonical = `${BASE_URL}/`;
  const indexMeta = {
    title: "CloudCostBench — AI, LLM, n8n, Web Scraping & Serverless Cost Calculators",
    description:
      "Free interactive cloud & AI TCO calculators: compare LLM API tokens, self-hosted n8n VPS vs Cloud, web scraping stacks, and Cloudflare Workers vs AWS Lambda."
  };

  const categories = [
    { key: "llm", heading: "LLM Token & AI API Guides" },
    { key: "n8n", heading: "n8n Self-Host & Automation Guides" },
    { key: "scraping", heading: "Web Scraping & Proxy Guides" },
    { key: "serverless", heading: "Serverless Edge vs AWS Lambda Guides" }
  ];

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${indexMeta.title}</title>
  <meta name="description" content="${indexMeta.description}">
  <link rel="canonical" href="${canonical}">
  <link rel="stylesheet" href="./assets/styles.css">
  ${buildJsonLd(indexMeta, canonical)}
</head>
<body>
  ${buildHeader("./")}

  <main class="container">
    <section class="hero">
      <span class="badge-pill">4 Interactive Calculators &middot; 16 Benchmark Scenarios</span>
      <h1>Real Cloud, AI &amp; Automation Cost Calculators</h1>
      <p class="lead">Model exact monthly spend before you commit to API providers, managed SaaS tiers, proxy bandwidth, or serverless architectures. Every scenario is shareable via URL and calibrated to current unit pricing.</p>
    </section>

    <section class="grid-2" style="margin-bottom:36px;">
      ${CORE_CALCULATORS.map(
        (c) => `<div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
        <div>
          <span class="badge-pill">${c.badge}</span>
          <h2 style="font-size:1.25rem; margin-bottom:8px;">${c.shortTitle}</h2>
          <p style="color:var(--text-muted); margin:0; font-size:0.93rem;">${c.description}</p>
        </div>
        <a class="btn-primary" href="./calculators/${c.slug}">Open Interactive Calculator &rarr;</a>
      </div>`
      ).join("\n      ")}
    </section>

    <section class="cta-section">
      <h2>Deploy &amp; Monetize Your Stack</h2>
      <div id="cta-container" class="cta-grid" data-category="n8n"></div>
    </section>

    ${categories
      .map((cat) => {
        const pages = SEO_PAGES.filter((p) => p.category === cat.key);
        return `<section class="section-block">
      <h2>${cat.heading}</h2>
      <div class="link-list">
        ${pages
          .map(
            (p) => `<a class="link-tile" href="./calculators/${p.slug}">
          <strong>${p.shortTitle}</strong>
          <span>${p.badge}</span>
        </a>`
          )
          .join("\n        ")}
      </div>
    </section>`;
      })
      .join("\n\n    ")}
  </main>

  ${buildFooter()}
  <script type="module" src="./assets/app.js"></script>
</body>
</html>
`;
}

// Write index.html + all 20 calculator/comparison pages = 21 HTML pages
fs.writeFileSync(path.join(ROOT, "index.html"), renderIndexPage(), "utf8");
for (const page of ALL_CALC_PAGES) {
  fs.writeFileSync(path.join(CALC_DIR, page.slug), renderCalculatorPage(page), "utf8");
}

// Generate sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const urls = [
  `${BASE_URL}/`,
  ...ALL_CALC_PAGES.map((p) => `${BASE_URL}/calculators/${p.slug}`)
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u, i) => `  <url>
    <loc>${u}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${i === 0 ? "1.0" : i <= 4 ? "0.9" : "0.8"}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemapXml, "utf8");

// Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(ROOT, "robots.txt"), robotsTxt, "utf8");

console.log(`Generated ${urls.length} HTML pages, sitemap.xml, and robots.txt.`);
