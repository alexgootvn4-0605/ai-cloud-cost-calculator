/**
 * Modular Affiliate & Cross-Link Configuration
 * Update partner referral IDs or UTM tags here to propagate across all 21 pages.
 */
export const AFFILIATE_CONFIG = {
  site: {
    name: "CloudCostBench",
    tagline: "Zero-fluff TCO calculators for AI APIs, self-hosted automation, scraping, and edge compute.",
    baseUrl: "https://alexgootvn4-0605.github.io/ai-cloud-cost-calculator"
  },
  partners: {
    digitalocean: {
      id: "digitalocean",
      name: "DigitalOcean",
      badge: "$200 Free Credit",
      cta: "Deploy n8n / Scraper on DigitalOcean",
      description: "Predictable Droplet pricing ($6-$24/mo) with simple 1-click Docker & managed Postgres.",
      url: "https://www.digitalocean.com/?refcode=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["vps", "n8n", "scraping", "serverless"]
    },
    vultr: {
      id: "vultr",
      name: "Vultr",
      badge: "High-Freq NVMe",
      cta: "Launch High-Frequency VPS on Vultr",
      description: "Global edge regions starting at $6/mo with fast single-core clocks for headless browsers.",
      url: "https://www.vultr.com/?ref=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["vps", "n8n", "scraping"]
    },
    cloudways: {
      id: "cloudways",
      name: "Cloudways",
      badge: "Managed Cloud",
      cta: "Try Managed Cloud Hosting on Cloudways",
      description: "Managed DigitalOcean/Vultr/AWS stacks without raw sysadmin maintenance.",
      url: "https://www.cloudways.com/en/?id=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["vps", "n8n", "serverless"]
    },
    make: {
      id: "make",
      name: "Make (Integromat)",
      badge: "Visual Automation",
      cta: "Start Free on Make (1,000 ops/mo)",
      description: "Zero-ops visual workflow SaaS when engineering maintenance outweighs VPS savings.",
      url: "https://www.make.com/en/register?pc=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["n8n", "automation"]
    },
    apify: {
      id: "apify",
      name: "Apify Partner Cloud",
      badge: "Pay-Per-Event",
      cta: "Run Managed Scrapers on Apify ($5 Free/mo)",
      description: "Serverless Actor runtime with built-in anti-bot proxies, queues, and dataset exports.",
      url: "https://www.apify.com/?fpr=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["scraping", "llm"]
    },
    railway: {
      id: "railway",
      name: "Railway",
      badge: "Instant Docker",
      cta: "Deploy n8n / Workers on Railway",
      description: "Usage-based container hosting ($5/mo base) with instant GitHub deploys and Postgres.",
      url: "https://railway.app/?referralCode=cloudcostbench&utm_source=cloudcostbench&utm_medium=calculator",
      categories: ["n8n", "serverless", "vps"]
    }
  },
  ownProducts: {
    apifyProfile: {
      id: "apify-profile",
      name: "Production Apify Actors",
      badge: "Ready-to-Run",
      cta: "Browse Our Live Apify Scrapers",
      description: "Production-tested Pay-Per-Event web scrapers and structured data extractors.",
      url: "https://apify.com/thoughtful_jujube_nf1"
    },
    payhipStore: {
      id: "payhip-store",
      name: "DevIntel Store",
      badge: "Templates & Kits",
      cta: "Get Automation & Data Kits on Payhip",
      description: "Self-hosted n8n blueprints, scraper starter kits, and AI cost optimization playbooks.",
      url: "https://payhip.com/DevIntelStore"
    }
  }
};

export function getPartnersForCategory(category) {
  return Object.values(AFFILIATE_CONFIG.partners).filter((p) =>
    p.categories.includes(category)
  );
}

if (typeof window !== "undefined") {
  window.AFFILIATE_CONFIG = AFFILIATE_CONFIG;
}
