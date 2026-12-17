import { AFFILIATE_CONFIG, getPartnersForCategory } from "./affiliate-config.js";
import {
  calculateLlmCosts,
  calculateN8nCosts,
  calculateScrapingCosts,
  calculateServerlessCosts
} from "./calc-engine.js";

const fmtUsd = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: v >= 100 ? 0 : 2
  }).format(v);

const fmtInt = (v) => new Intl.NumberFormat("en-US").format(Math.round(v));

function initThemeToggle() {
  const saved = localStorage.getItem("ccb_theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const syncLabel = () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    btn.textContent = cur === "dark" ? "Light Mode" : "Dark Mode";
  };
  syncLabel();
  btn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("ccb_theme", next);
    syncLabel();
  });
}

function renderAffiliateCtas(container, category) {
  if (!container) return;
  const partners = getPartnersForCategory(category);
  const own = Object.values(AFFILIATE_CONFIG.ownProducts);
  const allCards = [...partners, ...own];

  container.innerHTML = allCards
    .map(
      (item) => `
      <div class="cta-card">
        <div>
          <div class="cta-top">
            <strong>${item.name}</strong>
            <span class="cta-badge">${item.badge}</span>
          </div>
          <p style="margin:10px 0 0; font-size:0.86rem; color:var(--text-muted);">${item.description}</p>
        </div>
        <a class="btn-primary" href="${item.url}" target="_blank" rel="noopener noreferrer sponsored">${item.cta} &rarr;</a>
      </div>`
    )
    .join("");
}

function parseInitialParams(el) {
  let preset = {};
  try {
    if (el.dataset.preset) preset = JSON.parse(el.dataset.preset);
  } catch {
    preset = {};
  }
  const qs = new URLSearchParams(window.location.search);
  for (const [k, v] of qs.entries()) {
    if (v === "true") preset[k] = true;
    else if (v === "false") preset[k] = false;
    else if (!Number.isNaN(Number(v)) && v.trim() !== "") preset[k] = Number(v);
    else preset[k] = v;
  }
  return preset;
}

function bindShareButton(getStateFn) {
  const btn = document.getElementById("copy-share-url");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const state = getStateFn();
    const url = new URL(window.location.href);
    Object.entries(state).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    try {
      await navigator.clipboard.writeText(url.toString());
      const prev = btn.textContent;
      btn.textContent = "Copied Scenario URL";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1800);
    } catch {
      window.history.replaceState({}, "", url.toString());
    }
  });
}

function mountLlmCalculator(root, initial) {
  const state = {
    requestsPerDay: initial.requestsPerDay ?? 15000,
    avgInputTokens: initial.avgInputTokens ?? 1800,
    avgOutputTokens: initial.avgOutputTokens ?? 450,
    cacheHitPercent: initial.cacheHitPercent ?? 40,
    useBatchApi: initial.useBatchApi ?? false
  };

  root.innerHTML = `
    <div class="calc-layout">
      <div class="card">
        <h3>Workload Parameters</h3>
        <div class="field">
          <label>API Requests / Day <span class="hint" id="lbl-req"></span></label>
          <input type="number" id="in-req" min="100" max="50000000" step="500" value="${state.requestsPerDay}">
        </div>
        <div class="field">
          <label>Avg Input Tokens / Request <span class="hint" id="lbl-in"></span></label>
          <input type="number" id="in-tok" min="50" max="200000" step="100" value="${state.avgInputTokens}">
        </div>
        <div class="field">
          <label>Avg Output Tokens / Request <span class="hint" id="lbl-out"></span></label>
          <input type="number" id="out-tok" min="10" max="32000" step="50" value="${state.avgOutputTokens}">
        </div>
        <div class="field">
          <label>Prompt Cache Hit Rate <span class="hint" id="lbl-cache">${state.cacheHitPercent}%</span></label>
          <input type="range" id="in-cache" min="0" max="95" step="5" value="${state.cacheHitPercent}">
        </div>
        <div class="field">
          <label class="checkbox-row">
            <input type="checkbox" id="in-batch" ${state.useBatchApi ? "checked" : ""}>
            Enable Batch API (50% off supported models)
          </label>
        </div>
        <button id="copy-share-url" class="btn-secondary" style="width:100%;">Copy Shareable Scenario URL</button>
      </div>
      <div class="card">
        <div class="kpi-strip" id="llm-kpis"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th class="num">Input / 1M</th>
                <th class="num">Output / 1M</th>
                <th class="num">Monthly Cost</th>
                <th class="num">Annual Cost</th>
                <th>Relative</th>
              </tr>
            </thead>
            <tbody id="llm-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const render = () => {
    const res = calculateLlmCosts(state);
    root.querySelector("#lbl-req").textContent = fmtInt(state.requestsPerDay);
    root.querySelector("#lbl-in").textContent = fmtInt(state.avgInputTokens);
    root.querySelector("#lbl-out").textContent = fmtInt(state.avgOutputTokens);
    root.querySelector("#lbl-cache").textContent = `${state.cacheHitPercent}%`;

    root.querySelector("#llm-kpis").innerHTML = `
      <div class="kpi-box winner">
        <div class="kpi-label">Lowest Monthly Cost</div>
        <div class="kpi-value">${fmtUsd(res.cheapest.monthlyCost)}</div>
        <div class="kpi-sub">${res.cheapest.name}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Monthly Volume</div>
        <div class="kpi-value">${fmtInt(res.monthlyRequests)}</div>
        <div class="kpi-sub">${(res.totalInputTokens / 1e6).toFixed(1)}M in / ${(res.totalOutputTokens / 1e6).toFixed(1)}M out</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Max Monthly Spread</div>
        <div class="kpi-value">${fmtUsd(res.mostExpensive.monthlyCost - res.cheapest.monthlyCost)}</div>
        <div class="kpi-sub">Cheapest vs ${res.mostExpensive.name}</div>
      </div>
    `;

    const maxCost = Math.max(0.01, res.mostExpensive.monthlyCost);
    root.querySelector("#llm-tbody").innerHTML = res.rows
      .map((r, idx) => {
        const pct = Math.max(4, Math.round((r.monthlyCost / maxCost) * 100));
        return `
          <tr class="${idx === 0 ? "best-row" : ""}">
            <td><strong>${r.name}</strong>${r.batchApplied ? ' <span class="cta-badge">Batch -50%</span>' : ""}</td>
            <td class="num">$${r.inputPer1M.toFixed(2)}</td>
            <td class="num">$${r.outputPer1M.toFixed(2)}</td>
            <td class="num">${fmtUsd(r.monthlyCost)}</td>
            <td class="num">${fmtUsd(r.annualCost)}</td>
            <td><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></td>
          </tr>`;
      })
      .join("");
  };

  root.querySelector("#in-req").addEventListener("input", (e) => {
    state.requestsPerDay = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-tok").addEventListener("input", (e) => {
    state.avgInputTokens = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#out-tok").addEventListener("input", (e) => {
    state.avgOutputTokens = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-cache").addEventListener("input", (e) => {
    state.cacheHitPercent = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-batch").addEventListener("change", (e) => {
    state.useBatchApi = e.target.checked;
    render();
  });

  bindShareButton(() => state);
  render();
}

function mountN8nCalculator(root, initial) {
  const state = {
    monthlyExecutions: initial.monthlyExecutions ?? 120000,
    stepsPerExecution: initial.stepsPerExecution ?? 6,
    activeWorkflows: initial.activeWorkflows ?? 18,
    opsHoursPerMonth: initial.opsHoursPerMonth ?? 0.5,
    hourlyEngRate: initial.hourlyEngRate ?? 40,
    includeBackups: initial.includeBackups ?? true
  };

  root.innerHTML = `
    <div class="calc-layout">
      <div class="card">
        <h3>Automation Footprint</h3>
        <div class="field">
          <label>Monthly Executions <span class="hint" id="lbl-exec"></span></label>
          <input type="number" id="in-exec" min="500" max="10000000" step="1000" value="${state.monthlyExecutions}">
        </div>
        <div class="field">
          <label>Avg Nodes / Steps per Execution <span class="hint" id="lbl-steps"></span></label>
          <input type="number" id="in-steps" min="1" max="100" step="1" value="${state.stepsPerExecution}">
        </div>
        <div class="field">
          <label>Active Workflows <span class="hint" id="lbl-wf"></span></label>
          <input type="number" id="in-wf" min="1" max="500" step="1" value="${state.activeWorkflows}">
        </div>
        <div class="field">
          <label>Self-Host Maintenance (hrs/mo) <span class="hint" id="lbl-hrs"></span></label>
          <input type="number" id="in-hrs" min="0" max="20" step="0.25" value="${state.opsHoursPerMonth}">
        </div>
        <div class="field">
          <label>Engineering Rate ($/hr) <span class="hint" id="lbl-rate"></span></label>
          <input type="number" id="in-rate" min="0" max="300" step="5" value="${state.hourlyEngRate}">
        </div>
        <div class="field">
          <label class="checkbox-row">
            <input type="checkbox" id="in-bkp" ${state.includeBackups ? "checked" : ""}>
            Include Automated VPS Snapshots (+20%)
          </label>
        </div>
        <button id="copy-share-url" class="btn-secondary" style="width:100%;">Copy Shareable Scenario URL</button>
      </div>
      <div class="card">
        <div class="kpi-strip" id="n8n-kpis"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Deployment Option</th>
                <th>Category</th>
                <th class="num">Infra / SaaS</th>
                <th class="num">Ops Labor</th>
                <th class="num">Total / Mo</th>
              </tr>
            </thead>
            <tbody id="n8n-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const render = () => {
    const res = calculateN8nCosts(state);
    root.querySelector("#lbl-exec").textContent = fmtInt(state.monthlyExecutions);
    root.querySelector("#lbl-steps").textContent = state.stepsPerExecution;
    root.querySelector("#lbl-wf").textContent = state.activeWorkflows;
    root.querySelector("#lbl-hrs").textContent = `${state.opsHoursPerMonth}h`;
    root.querySelector("#lbl-rate").textContent = `$${state.hourlyEngRate}/h`;

    root.querySelector("#n8n-kpis").innerHTML = `
      <div class="kpi-box winner">
        <div class="kpi-label">Annual Savings vs n8n Cloud</div>
        <div class="kpi-value">${fmtUsd(res.annualSavingsVsCloud)}</div>
        <div class="kpi-sub">Spec: ${res.recommendedVpsSpec}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">n8n Cloud Est.</div>
        <div class="kpi-value">${fmtUsd(res.n8nCloudMonthly)}/mo</div>
        <div class="kpi-sub">${fmtInt(res.monthlyExecutions)} executions</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Make.com Est.</div>
        <div class="kpi-value">${fmtUsd(res.makeMonthly)}/mo</div>
        <div class="kpi-sub">${fmtInt(res.monthlyOperations)} billable ops</div>
      </div>
    `;

    root.querySelector("#n8n-tbody").innerHTML = res.providers
      .map(
        (p, idx) => `
      <tr class="${idx === 0 ? "best-row" : ""}">
        <td><strong>${p.name}</strong></td>
        <td>${p.type}</td>
        <td class="num">${fmtUsd(p.infraCost)}</td>
        <td class="num">${fmtUsd(p.opsCost)}</td>
        <td class="num">${fmtUsd(p.totalMonthly)}</td>
      </tr>`
      )
      .join("");
  };

  root.querySelector("#in-exec").addEventListener("input", (e) => {
    state.monthlyExecutions = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-steps").addEventListener("input", (e) => {
    state.stepsPerExecution = Number(e.target.value) || 1;
    render();
  });
  root.querySelector("#in-wf").addEventListener("input", (e) => {
    state.activeWorkflows = Number(e.target.value) || 1;
    render();
  });
  root.querySelector("#in-hrs").addEventListener("input", (e) => {
    state.opsHoursPerMonth = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-rate").addEventListener("input", (e) => {
    state.hourlyEngRate = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-bkp").addEventListener("change", (e) => {
    state.includeBackups = e.target.checked;
    render();
  });

  bindShareButton(() => state);
  render();
}

function mountScrapingCalculator(root, initial) {
  const state = {
    pagesPerMonth: initial.pagesPerMonth ?? 300000,
    antiBotLevel: initial.antiBotLevel ?? "medium",
    jsRenderPercent: initial.jsRenderPercent ?? 45,
    avgPageKb: initial.avgPageKb ?? 380,
    retryRatePercent: initial.retryRatePercent ?? 12
  };

  root.innerHTML = `
    <div class="calc-layout">
      <div class="card">
        <h3>Scraping Target Profile</h3>
        <div class="field">
          <label>Target Pages / Month <span class="hint" id="lbl-pages"></span></label>
          <input type="number" id="in-pages" min="1000" max="50000000" step="5000" value="${state.pagesPerMonth}">
        </div>
        <div class="field">
          <label>Anti-Bot Protection</label>
          <select id="in-antibot">
            <option value="low" ${state.antiBotLevel === "low" ? "selected" : ""}>Low (Basic headers / static HTML)</option>
            <option value="medium" ${state.antiBotLevel === "medium" ? "selected" : ""}>Medium (Cloudflare / rate limits)</option>
            <option value="high" ${state.antiBotLevel === "high" ? "selected" : ""}>High (DataDome / PerimeterX / Akamai)</option>
          </select>
        </div>
        <div class="field">
          <label>JS Headless Browser % <span class="hint" id="lbl-js"></span></label>
          <input type="range" id="in-js" min="0" max="100" step="5" value="${state.jsRenderPercent}">
        </div>
        <div class="field">
          <label>Avg Payload Size (KB/page) <span class="hint" id="lbl-kb"></span></label>
          <input type="number" id="in-kb" min="20" max="5000" step="20" value="${state.avgPageKb}">
        </div>
        <div class="field">
          <label>Retry Overhead % <span class="hint" id="lbl-retry"></span></label>
          <input type="range" id="in-retry" min="0" max="50" step="2" value="${state.retryRatePercent}">
        </div>
        <button id="copy-share-url" class="btn-secondary" style="width:100%;">Copy Shareable Scenario URL</button>
      </div>
      <div class="card">
        <div class="kpi-strip" id="scrape-kpis"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Scraping Stack</th>
                <th>Cost Drivers</th>
                <th class="num">Effective / 1k</th>
                <th class="num">Monthly Total</th>
              </tr>
            </thead>
            <tbody id="scrape-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const render = () => {
    const res = calculateScrapingCosts(state);
    root.querySelector("#lbl-pages").textContent = fmtInt(state.pagesPerMonth);
    root.querySelector("#lbl-js").textContent = `${state.jsRenderPercent}%`;
    root.querySelector("#lbl-kb").textContent = `${state.avgPageKb} KB`;
    root.querySelector("#lbl-retry").textContent = `${state.retryRatePercent}%`;

    root.querySelector("#scrape-kpis").innerHTML = `
      <div class="kpi-box winner">
        <div class="kpi-label">Lowest Monthly Stack</div>
        <div class="kpi-value">${fmtUsd(res.cheapest.monthlyCost)}</div>
        <div class="kpi-sub">${res.cheapest.name}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Bandwidth Volume</div>
        <div class="kpi-value">${res.gbTransferred.toFixed(1)} GB</div>
        <div class="kpi-sub">${fmtInt(res.effectivePages)} reqs incl. retries</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Best Cost / 1k Pages</div>
        <div class="kpi-value">${fmtUsd(res.cheapest.effectiveCpm)}</div>
        <div class="kpi-sub">All-in compute + proxy</div>
      </div>
    `;

    root.querySelector("#scrape-tbody").innerHTML = res.options
      .map(
        (o, idx) => `
      <tr class="${idx === 0 ? "best-row" : ""}">
        <td><strong>${o.name}</strong></td>
        <td style="color:var(--text-muted); font-size:0.84rem;">${o.breakdown}</td>
        <td class="num">${fmtUsd(o.effectiveCpm)}</td>
        <td class="num">${fmtUsd(o.monthlyCost)}</td>
      </tr>`
      )
      .join("");
  };

  root.querySelector("#in-pages").addEventListener("input", (e) => {
    state.pagesPerMonth = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-antibot").addEventListener("change", (e) => {
    state.antiBotLevel = e.target.value;
    render();
  });
  root.querySelector("#in-js").addEventListener("input", (e) => {
    state.jsRenderPercent = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-kb").addEventListener("input", (e) => {
    state.avgPageKb = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-retry").addEventListener("input", (e) => {
    state.retryRatePercent = Number(e.target.value) || 0;
    render();
  });

  bindShareButton(() => state);
  render();
}

function mountServerlessCalculator(root, initial) {
  const state = {
    monthlyRequests: initial.monthlyRequests ?? 50000000,
    avgWallMs: initial.avgWallMs ?? 45,
    avgCpuMs: initial.avgCpuMs ?? 8,
    lambdaMemoryMb: initial.lambdaMemoryMb ?? 512,
    payloadKb: initial.payloadKb ?? 12,
    useRestApiGateway: initial.useRestApiGateway ?? false,
    arm64: initial.arm64 ?? true
  };

  root.innerHTML = `
    <div class="calc-layout">
      <div class="card">
        <h3>Traffic & Execution Profile</h3>
        <div class="field">
          <label>Monthly Requests <span class="hint" id="lbl-sreq"></span></label>
          <input type="number" id="in-sreq" min="100000" max="2000000000" step="1000000" value="${state.monthlyRequests}">
        </div>
        <div class="field">
          <label>Avg Wall Time (ms) <span class="hint" id="lbl-wall"></span></label>
          <input type="number" id="in-wall" min="1" max="15000" step="5" value="${state.avgWallMs}">
        </div>
        <div class="field">
          <label>Avg Pure CPU Time (ms) <span class="hint" id="lbl-cpu"></span></label>
          <input type="number" id="in-cpu" min="1" max="5000" step="1" value="${state.avgCpuMs}">
        </div>
        <div class="field">
          <label>AWS Lambda Memory (MB) <span class="hint" id="lbl-mem"></span></label>
          <select id="in-mem">
            ${[128, 256, 512, 1024, 2048].map((m) => `<option value="${m}" ${state.lambdaMemoryMb === m ? "selected" : ""}>${m} MB</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Avg Response Payload (KB) <span class="hint" id="lbl-pkb"></span></label>
          <input type="number" id="in-pkb" min="1" max="5000" step="2" value="${state.payloadKb}">
        </div>
        <div class="field">
          <label class="checkbox-row">
            <input type="checkbox" id="in-rest" ${state.useRestApiGateway ? "checked" : ""}>
            Use AWS REST API Gateway ($3.50/M vs HTTP $1.00/M)
          </label>
        </div>
        <div class="field">
          <label class="checkbox-row">
            <input type="checkbox" id="in-arm" ${state.arm64 ? "checked" : ""}>
            Lambda ARM64 Graviton2 (-20% compute)
          </label>
        </div>
        <button id="copy-share-url" class="btn-secondary" style="width:100%;">Copy Shareable Scenario URL</button>
      </div>
      <div class="card">
        <div class="kpi-strip" id="srv-kpis"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Cost Line Item</th>
                <th class="num">Cloudflare Workers</th>
                <th class="num">AWS Lambda + API GW</th>
                <th class="num">DO App Platform</th>
              </tr>
            </thead>
            <tbody id="srv-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const render = () => {
    const res = calculateServerlessCosts(state);
    root.querySelector("#lbl-sreq").textContent = `${(state.monthlyRequests / 1e6).toFixed(1)}M`;
    root.querySelector("#lbl-wall").textContent = `${state.avgWallMs} ms`;
    root.querySelector("#lbl-cpu").textContent = `${state.avgCpuMs} ms`;
    root.querySelector("#lbl-mem").textContent = `${state.lambdaMemoryMb} MB`;
    root.querySelector("#lbl-pkb").textContent = `${state.payloadKb} KB`;

    const cfWins = res.savingsCloudflareVsAws >= 0;
    root.querySelector("#srv-kpis").innerHTML = `
      <div class="kpi-box winner">
        <div class="kpi-label">Cloudflare Workers</div>
        <div class="kpi-value">${fmtUsd(res.cloudflare.totalMonthly)}/mo</div>
        <div class="kpi-sub">Zero egress fee</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">AWS Lambda + GW</div>
        <div class="kpi-value">${fmtUsd(res.awsLambda.totalMonthly)}/mo</div>
        <div class="kpi-sub">${res.egressGb.toFixed(0)} GB egress</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Annual Delta (CF vs AWS)</div>
        <div class="kpi-value">${cfWins ? "+" : ""}${fmtUsd(res.annualSavingsCloudflareVsAws)}</div>
        <div class="kpi-sub">${cfWins ? "Saved with Edge Workers" : "AWS cheaper here"}</div>
      </div>
    `;

    root.querySelector("#srv-tbody").innerHTML = `
      <tr>
        <td>Base Plan / Containers</td>
        <td class="num">${fmtUsd(res.cloudflare.base)}</td>
        <td class="num">$0.00</td>
        <td class="num">${fmtUsd(res.doAppPlatform.totalMonthly)} (${res.doAppPlatform.instancesNeeded}x)</td>
      </tr>
      <tr>
        <td>Request Invocation Fees</td>
        <td class="num">${fmtUsd(res.cloudflare.requestsCost)}</td>
        <td class="num">${fmtUsd(res.awsLambda.requestsCost)}</td>
        <td class="num">Included</td>
      </tr>
      <tr>
        <td>Compute (CPU-ms vs GB-sec)</td>
        <td class="num">${fmtUsd(res.cloudflare.cpuCost)}</td>
        <td class="num">${fmtUsd(res.awsLambda.computeCost)}</td>
        <td class="num">Included</td>
      </tr>
      <tr>
        <td>API Gateway Fees</td>
        <td class="num">$0.00</td>
        <td class="num">${fmtUsd(res.awsLambda.apiGatewayCost)}</td>
        <td class="num">$0.00</td>
      </tr>
      <tr>
        <td>Egress Bandwidth (${res.egressGb.toFixed(0)} GB)</td>
        <td class="num">$0.00</td>
        <td class="num">${fmtUsd(res.awsLambda.egressCost)}</td>
        <td class="num">$0.00</td>
      </tr>
      <tr class="best-row">
        <td><strong>Total Monthly Bill</strong></td>
        <td class="num">${fmtUsd(res.cloudflare.totalMonthly)}</td>
        <td class="num">${fmtUsd(res.awsLambda.totalMonthly)}</td>
        <td class="num">${fmtUsd(res.doAppPlatform.totalMonthly)}</td>
      </tr>
    `;
  };

  root.querySelector("#in-sreq").addEventListener("input", (e) => {
    state.monthlyRequests = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-wall").addEventListener("input", (e) => {
    state.avgWallMs = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-cpu").addEventListener("input", (e) => {
    state.avgCpuMs = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-mem").addEventListener("change", (e) => {
    state.lambdaMemoryMb = Number(e.target.value) || 512;
    render();
  });
  root.querySelector("#in-pkb").addEventListener("input", (e) => {
    state.payloadKb = Number(e.target.value) || 0;
    render();
  });
  root.querySelector("#in-rest").addEventListener("change", (e) => {
    state.useRestApiGateway = e.target.checked;
    render();
  });
  root.querySelector("#in-arm").addEventListener("change", (e) => {
    state.arm64 = e.target.checked;
    render();
  });

  bindShareButton(() => state);
  render();
}

function boot() {
  initThemeToggle();
  const calcEl = document.getElementById("calculator-root");
  if (calcEl) {
    const kind = calcEl.dataset.calc;
    const preset = parseInitialParams(calcEl);
    if (kind === "llm") mountLlmCalculator(calcEl, preset);
    else if (kind === "n8n") mountN8nCalculator(calcEl, preset);
    else if (kind === "scraping") mountScrapingCalculator(calcEl, preset);
    else if (kind === "serverless") mountServerlessCalculator(calcEl, preset);
  }
  const ctaEl = document.getElementById("cta-container");
  if (ctaEl) {
    renderAffiliateCtas(ctaEl, ctaEl.dataset.category || "n8n");
  }
}

document.addEventListener("DOMContentLoaded", boot);
