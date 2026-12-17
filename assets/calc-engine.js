/**
 * Pure calculation engine for all 4 calculators.
 * Zero DOM dependencies so it runs identically in browsers and Node tests.
 */

export const LLM_MODELS = [
  {
    id: "gpt-4o",
    name: "OpenAI GPT-4o",
    provider: "OpenAI",
    inputPer1M: 2.5,
    cachedInputPer1M: 1.25,
    outputPer1M: 10.0,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "gpt-4o-mini",
    name: "OpenAI GPT-4o-mini",
    provider: "OpenAI",
    inputPer1M: 0.15,
    cachedInputPer1M: 0.075,
    outputPer1M: 0.6,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "claude-3-7-sonnet",
    name: "Claude 3.7 Sonnet",
    provider: "Anthropic",
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3,
    outputPer1M: 15.0,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "claude-3-5-haiku",
    name: "Claude 3.5 Haiku",
    provider: "Anthropic",
    inputPer1M: 0.8,
    cachedInputPer1M: 0.08,
    outputPer1M: 4.0,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "gemini-2-5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google",
    inputPer1M: 1.25,
    cachedInputPer1M: 0.31,
    outputPer1M: 10.0,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "gemini-2-5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    inputPer1M: 0.15,
    cachedInputPer1M: 0.0375,
    outputPer1M: 0.6,
    supportsBatch: true,
    batchDiscount: 0.5
  },
  {
    id: "deepseek-v3",
    name: "DeepSeek V3 (chat)",
    provider: "DeepSeek",
    inputPer1M: 0.27,
    cachedInputPer1M: 0.07,
    outputPer1M: 1.1,
    supportsBatch: false,
    batchDiscount: 0
  },
  {
    id: "deepseek-r1",
    name: "DeepSeek R1 (reasoner)",
    provider: "DeepSeek",
    inputPer1M: 0.55,
    cachedInputPer1M: 0.14,
    outputPer1M: 2.19,
    supportsBatch: false,
    batchDiscount: 0
  }
];

function clampNonNeg(n) {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function clampPct(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v));
}

/**
 * 1. LLM Token & API Cost Calculator
 */
export function calculateLlmCosts({
  requestsPerDay = 10000,
  avgInputTokens = 1500,
  avgOutputTokens = 400,
  cacheHitPercent = 30,
  useBatchApi = false,
  daysPerMonth = 30
} = {}) {
  const reqDay = clampNonNeg(requestsPerDay);
  const inTok = clampNonNeg(avgInputTokens);
  const outTok = clampNonNeg(avgOutputTokens);
  const cachePct = clampPct(cacheHitPercent) / 100;
  const days = clampNonNeg(daysPerMonth) || 30;

  const monthlyRequests = reqDay * days;
  const totalInputTokens = monthlyRequests * inTok;
  const totalOutputTokens = monthlyRequests * outTok;

  const cachedInputM = (totalInputTokens * cachePct) / 1e6;
  const uncachedInputM = (totalInputTokens * (1 - cachePct)) / 1e6;
  const outputM = totalOutputTokens / 1e6;

  const rows = LLM_MODELS.map((m) => {
    const batchMultiplier = useBatchApi && m.supportsBatch ? 1 - m.batchDiscount : 1;
    const rawMonthly =
      uncachedInputM * m.inputPer1M +
      cachedInputM * m.cachedInputPer1M +
      outputM * m.outputPer1M;
    const monthlyCost = rawMonthly * batchMultiplier;
    const noOptMonthly = ((totalInputTokens / 1e6) * m.inputPer1M) + (outputM * m.outputPer1M);

    return {
      ...m,
      monthlyCost,
      annualCost: monthlyCost * 12,
      costPer1kRequests: monthlyRequests > 0 ? (monthlyCost / monthlyRequests) * 1000 : 0,
      savingsVsUncached: Math.max(0, noOptMonthly - monthlyCost),
      batchApplied: Boolean(useBatchApi && m.supportsBatch)
    };
  }).sort((a, b) => a.monthlyCost - b.monthlyCost);

  return {
    monthlyRequests,
    totalInputTokens,
    totalOutputTokens,
    cheapest: rows[0],
    mostExpensive: rows[rows.length - 1],
    rows
  };
}

/**
 * 2. n8n Self-Host VPS vs Cloud Cost Calculator
 */
export function calculateN8nCosts({
  monthlyExecutions = 100000,
  stepsPerExecution = 6,
  activeWorkflows = 15,
  opsHoursPerMonth = 0.5,
  hourlyEngRate = 40,
  includeBackups = true
} = {}) {
  const execs = clampNonNeg(monthlyExecutions);
  const steps = Math.max(1, clampNonNeg(stepsPerExecution));
  const workflows = Math.max(1, clampNonNeg(activeWorkflows));
  const opsCost = clampNonNeg(opsHoursPerMonth) * clampNonNeg(hourlyEngRate);

  // n8n Cloud tiers (official execution-based pricing model):
  // Starter: $24/mo up to 2,500 executions (5 active workflows)
  // Pro: $60/mo up to 10,000 executions, + $10/mo per extra 5k block approx; or higher tiers
  // Business/Enterprise custom scaling above 50k executions
  let n8nCloudTier = "Starter";
  let n8nCloudMonthly = 24;
  if (execs <= 2500 && workflows <= 5) {
    n8nCloudTier = "Starter (2.5k execs)";
    n8nCloudMonthly = 24;
  } else if (execs <= 10000 && workflows <= 15) {
    n8nCloudTier = "Pro 10k";
    n8nCloudMonthly = 60;
  } else if (execs <= 50000) {
    n8nCloudTier = "Pro 50k";
    n8nCloudMonthly = 140;
  } else {
    const extraBlocks = Math.ceil((execs - 50000) / 50000);
    n8nCloudTier = `Business / Scale (${Math.round(execs / 1000)}k execs)`;
    n8nCloudMonthly = 280 + extraBlocks * 120;
  }

  // Make (Integromat) comparison: billed per operation (steps * executions)
  const monthlyOps = execs * steps;
  // Make Core ~$9/10k ops, Pro ~$16/10k ops, Teams ~$29/10k ops -> approx $1.05-$1.60 per 1k ops at scale
  const makeMonthly = monthlyOps <= 1000 ? 0 : Math.max(10.59, (monthlyOps / 10000) * 16.0);

  // Self-host sizing based on monthly executions
  // < 150k execs -> 2 vCPU / 4GB RAM; 150k-1M -> 4 vCPU / 8GB RAM; > 1M -> 8 vCPU / 16GB RAM + Redis queue
  let tierLabel = "2 vCPU / 4 GB RAM";
  let doBase = 24;
  let vultrBase = 20;
  let hetznerBase = 7.5;
  let railwayBase = 12;

  if (execs <= 50000) {
    tierLabel = "1-2 vCPU / 2 GB RAM";
    doBase = 12;
    vultrBase = 12;
    hetznerBase = 4.5;
    railwayBase = 7;
  } else if (execs > 300000 && execs <= 1500000) {
    tierLabel = "4 vCPU / 8 GB RAM";
    doBase = 48;
    vultrBase = 40;
    hetznerBase = 14.5;
    railwayBase = 28;
  } else if (execs > 1500000) {
    tierLabel = "8 vCPU / 16 GB RAM (Queue Mode)";
    doBase = 96;
    vultrBase = 80;
    hetznerBase = 29;
    railwayBase = 55;
  }

  const backupAdd = (base) => (includeBackups ? base * 0.2 : 0);

  const providers = [
    {
      id: "hetzner",
      name: `Hetzner Cloud (${tierLabel})`,
      infraCost: hetznerBase + backupAdd(hetznerBase),
      opsCost,
      totalMonthly: hetznerBase + backupAdd(hetznerBase) + opsCost,
      type: "Self-Hosted VPS"
    },
    {
      id: "vultr",
      name: `Vultr High-Freq (${tierLabel})`,
      infraCost: vultrBase + backupAdd(vultrBase),
      opsCost,
      totalMonthly: vultrBase + backupAdd(vultrBase) + opsCost,
      type: "Self-Hosted VPS"
    },
    {
      id: "digitalocean",
      name: `DigitalOcean Droplet (${tierLabel})`,
      infraCost: doBase + backupAdd(doBase),
      opsCost,
      totalMonthly: doBase + backupAdd(doBase) + opsCost,
      type: "Self-Hosted VPS"
    },
    {
      id: "railway",
      name: `Railway Container (${tierLabel})`,
      infraCost: railwayBase,
      opsCost: opsCost * 0.4,
      totalMonthly: railwayBase + opsCost * 0.4,
      type: "Managed PaaS"
    },
    {
      id: "n8n-cloud",
      name: `n8n Cloud (${n8nCloudTier})`,
      infraCost: n8nCloudMonthly,
      opsCost: 0,
      totalMonthly: n8nCloudMonthly,
      type: "Managed SaaS"
    },
    {
      id: "make",
      name: `Make.com (${Math.round(monthlyOps / 1000).toLocaleString()}k ops)`,
      infraCost: makeMonthly,
      opsCost: 0,
      totalMonthly: makeMonthly,
      type: "Operation-Billed SaaS"
    }
  ].sort((a, b) => a.totalMonthly - b.totalMonthly);

  const cheapestSelfHost = providers.find((p) => p.type === "Self-Hosted VPS");
  const savingsVsCloud = Math.max(0, n8nCloudMonthly - cheapestSelfHost.totalMonthly);

  return {
    monthlyExecutions: execs,
    monthlyOperations: monthlyOps,
    recommendedVpsSpec: tierLabel,
    n8nCloudMonthly,
    makeMonthly,
    savingsVsCloud,
    annualSavingsVsCloud: savingsVsCloud * 12,
    providers
  };
}

/**
 * 3. Web Scraping Cost Calculator
 */
export function calculateScrapingCosts({
  pagesPerMonth = 250000,
  antiBotLevel = "medium", // low | medium | high
  jsRenderPercent = 40,
  avgPageKb = 350,
  retryRatePercent = 12
} = {}) {
  const pages = clampNonNeg(pagesPerMonth);
  const jsRatio = clampPct(jsRenderPercent) / 100;
  const retryMult = 1 + clampPct(retryRatePercent) / 100;
  const effectivePages = pages * retryMult;
  const gbTransferred = (effectivePages * clampNonNeg(avgPageKb)) / (1024 * 1024);

  const levelConfig = {
    low: { apifyPpePer1k: 0.45, brightDataPer1k: 1.5, proxyPerGb: 2.5, vmMonthly: 12 },
    medium: { apifyPpePer1k: 1.2, brightDataPer1k: 3.0, proxyPerGb: 4.5, vmMonthly: 24 },
    high: { apifyPpePer1k: 2.5, brightDataPer1k: 5.0, proxyPerGb: 7.0, vmMonthly: 48 }
  };
  const cfg = levelConfig[antiBotLevel] || levelConfig.medium;

  // Browser rendering increases compute unit cost
  const jsComputeMultiplier = 1 + jsRatio * 0.75;

  // 1) Apify PPE (Pay-Per-Event) Actor model
  const apifyMonthly = (pages / 1000) * cfg.apifyPpePer1k * (1 + jsRatio * 0.35);

  // 2) BrightData Web Unlocker / Scraping Browser
  const brightDataMonthly = (effectivePages / 1000) * cfg.brightDataPer1k * (1 + jsRatio * 0.25);

  // 3) DIY VPS (Vultr/DO) + Residential Proxy GB
  const vpsScaleCount = Math.max(1, Math.ceil((effectivePages * jsComputeMultiplier) / 600000));
  const diyInfraCost = vpsScaleCount * cfg.vmMonthly;
  const diyProxyCost = antiBotLevel === "low" ? gbTransferred * 0.6 : gbTransferred * cfg.proxyPerGb;
  const diyTotal = diyInfraCost + diyProxyCost;

  // 4) DIY VPS + Datacenter Proxy (only viable for low/medium)
  const dcProxyCost = Math.max(10, Math.ceil(effectivePages / 150000) * 15);
  const diyDcTotal = diyInfraCost + dcProxyCost;

  const options = [
    {
      id: "apify-ppe",
      name: "Apify PPE Actor (Managed)",
      monthlyCost: apifyMonthly,
      effectiveCpm: pages > 0 ? (apifyMonthly / pages) * 1000 : 0,
      breakdown: `$${cfg.apifyPpePer1k.toFixed(2)}/1k base + ${Math.round(jsRatio * 100)}% JS factor`
    },
    {
      id: "diy-residential",
      name: `DIY VPS (${vpsScaleCount}x VM) + Residential Proxy`,
      monthlyCost: diyTotal,
      effectiveCpm: pages > 0 ? (diyTotal / pages) * 1000 : 0,
      breakdown: `$${diyInfraCost.toFixed(0)} compute + ${gbTransferred.toFixed(1)} GB proxy ($${diyProxyCost.toFixed(2)})`
    },
    {
      id: "diy-datacenter",
      name: `DIY VPS (${vpsScaleCount}x VM) + Datacenter IPs`,
      monthlyCost: diyDcTotal,
      effectiveCpm: pages > 0 ? (diyDcTotal / pages) * 1000 : 0,
      breakdown: `$${diyInfraCost.toFixed(0)} compute + $${dcProxyCost.toFixed(0)} DC subnet (low-protection sites)`
    },
    {
      id: "brightdata",
      name: "BrightData Web Unlocker",
      monthlyCost: brightDataMonthly,
      effectiveCpm: pages > 0 ? (brightDataMonthly / pages) * 1000 : 0,
      breakdown: `$${cfg.brightDataPer1k.toFixed(2)}/1k requests incl. unblocking`
    }
  ].sort((a, b) => a.monthlyCost - b.monthlyCost);

  return {
    pagesPerMonth: pages,
    effectivePages,
    gbTransferred,
    cheapest: options[0],
    options
  };
}

/**
 * 4. Serverless Edge vs AWS Lambda Monthly Cost Calculator
 */
export function calculateServerlessCosts({
  monthlyRequests = 50000000,
  avgWallMs = 45,
  avgCpuMs = 8,
  lambdaMemoryMb = 512,
  payloadKb = 12,
  useRestApiGateway = false,
  arm64 = true
} = {}) {
  const reqs = clampNonNeg(monthlyRequests);
  const wallSec = clampNonNeg(avgWallMs) / 1000;
  const cpuMs = clampNonNeg(avgCpuMs);
  const memGb = Math.max(0.125, clampNonNeg(lambdaMemoryMb) / 1024);
  const egressGb = (reqs * clampNonNeg(payloadKb)) / (1024 * 1024);

  // Cloudflare Workers Paid Plan:
  // $5/mo includes 10M requests & 30M CPU-ms.
  // Extra requests: $0.30 / 1M; Extra CPU-ms: $0.02 / 1M CPU-ms; zero egress fee on standard responses.
  const cfBase = 5.0;
  const cfExtraReqs = Math.max(0, reqs - 10_000_000);
  const cfReqCost = (cfExtraReqs / 1_000_000) * 0.3;
  const totalCpuMs = reqs * cpuMs;
  const cfExtraCpuMs = Math.max(0, totalCpuMs - 30_000_000);
  const cfCpuCost = (cfExtraCpuMs / 1_000_000) * 0.02;
  const cfTotal = cfBase + cfReqCost + cfCpuCost;

  // AWS Lambda (us-east-1):
  // Free tier ignored for steady prod comparison, or explicit:
  // Requests: $0.20 / 1M
  // Compute: $0.0000166667 / GB-sec (x86) or $0.0000133334 / GB-sec (ARM64 Graviton2)
  const gbSecPrice = arm64 ? 0.0000133334 : 0.0000166667;
  const lambdaReqCost = (reqs / 1_000_000) * 0.2;
  const totalGbSeconds = reqs * memGb * wallSec;
  const lambdaComputeCost = totalGbSeconds * gbSecPrice;
  // API Gateway: HTTP API $1.00 / 1M; REST API $3.50 / 1M
  const apiGwRate = useRestApiGateway ? 3.5 : 1.0;
  const apiGwCost = (reqs / 1_000_000) * apiGwRate;
  // Data transfer out: $0.09 / GB (first 100GB free ignored or above 100GB)
  const awsEgressCost = Math.max(0, egressGb - 100) * 0.09;
  const awsTotal = lambdaReqCost + lambdaComputeCost + apiGwCost + awsEgressCost;

  // DigitalOcean App Platform / Container Baseline comparison (fixed instances for equivalent concurrency)
  const estimatedRps = reqs / (30 * 86400);
  const instancesNeeded = Math.max(1, Math.ceil((estimatedRps * wallSec) / 25));
  const doAppTotal = instancesNeeded * 12;

  return {
    monthlyRequests: reqs,
    egressGb,
    cloudflare: {
      base: cfBase,
      requestsCost: cfReqCost,
      cpuCost: cfCpuCost,
      egressCost: 0,
      totalMonthly: cfTotal
    },
    awsLambda: {
      requestsCost: lambdaReqCost,
      computeCost: lambdaComputeCost,
      apiGatewayCost: apiGwCost,
      egressCost: awsEgressCost,
      totalMonthly: awsTotal
    },
    doAppPlatform: {
      instancesNeeded,
      totalMonthly: doAppTotal
    },
    savingsCloudflareVsAws: awsTotal - cfTotal,
    annualSavingsCloudflareVsAws: (awsTotal - cfTotal) * 12
  };
}
