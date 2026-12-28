"use client";
import { useState } from "react";
import styles from "./pricing.module.css";

type Currency = "INR" | "USD";

interface FeatureItem {
  title: string;
  description: string;
}

interface PricingPlan {
  id: string;
  name: string;
  featured?: boolean;
  popularTag?: string;
  prices: {
    INR: { monthly: string; annual: string };
    USD: { monthly: string; annual: string };
  };
  ctaLabel: string;
  ctaHref: string;
  featuresTitle: string;
  features: FeatureItem[];
}

const PRICING_PLANS: PricingPlan[] = [
  {
    id: "basic",
    name: "Basic Plan",
    prices: {
      INR: { monthly: "₹10,000", annual: "₹8,000" },
      USD: { monthly: "$119", annual: "$95" },
    },
    ctaLabel: "Deploy Basic Agent",
    ctaHref: "tel:9963935878",
    featuresTitle: "12 High-Level Technical Capabilities",
    features: [
      {
        title: "Multi-Model Router v1:",
        description:
          "Dynamic latency-aware routing across frontier LLMs & fast quantized SLMs.",
      },
      {
        title: "128K Token Context Window:",
        description:
          "Extended sliding-window attention with KV-cache compression.",
      },
      {
        title: "Hybrid Vector RAG Engine:",
        description:
          "Dense semantic embeddings + BM25 lexical search with cross-encoder reranking.",
      },
      {
        title: "Deterministic Function Calling:",
        description:
          "JSON-schema validated tool execution with automatic retry backoff.",
      },
      {
        title: "Sandboxed Code Interpreter:",
        description:
          "Ephemeral micro-VM runtime for Python, Node.js, and Bash execution.",
      },
      {
        title: "Real-Time Web Grounding:",
        description:
          "Citation-backed SERP ingestion with domain filtering and hallucination guards.",
      },
      {
        title: "Semantic Long-Term Memory:",
        description:
          "Persistent vector graph storing user preferences, facts, and task history.",
      },
      {
        title: "Multimodal I/O Pipeline:",
        description:
          "Native ingestion for PDFs, CSVs, screenshots, OCR, and voice-to-text transcripts.",
      },
      {
        title: "REST & Webhook SDK:",
        description:
          "Token-metered API endpoints with OpenTelemetry latency tracing.",
      },
      {
        title: "Zero-Training Privacy Guarantee:",
        description:
          "Strict TLS 1.3 in transit & AES-256 encryption at rest; zero prompt retention.",
      },
      {
        title: "Prompt Injection Firewall:",
        description:
          "Real-time guardrail classifier mitigating jailbreaks & indirect injection.",
      },
      {
        title: "100K Autonomous Agent Actions/mo:",
        description:
          "Pooled compute credits with real-time token telemetry dashboard.",
      },
    ],
  },
  {
    id: "pro",
    name: "Pro Plan",
    featured: true,
    popularTag: "Most Popular • Best Price/Compute",
    prices: {
      INR: { monthly: "₹15,000", annual: "₹12,000" },
      USD: { monthly: "$179", annual: "$143" },
    },
    ctaLabel: "Launch Pro Swarm",
    ctaHref: "tel:9963935878",
    featuresTitle: "Everything in Basic + 12 Pro Modules",
    features: [
      {
        title: "Hierarchical Multi-Agent Orchestrator:",
        description:
          "Supervisor-worker DAG workflows with parallel sub-agent spawning.",
      },
      {
        title: "1M Token Context Window:",
        description:
          "Long-horizon codebase, contract, and repository-scale reasoning.",
      },
      {
        title: "Agentic GraphRAG:",
        description:
          "Knowledge-graph entity extraction fused with hybrid vector retrieval.",
      },
      {
        title: "Autonomous Browser & Computer Use:",
        description:
          "Headless Playwright DOM navigation, form synthesis & visual grounding.",
      },
      {
        title: "Deep Research Synthesis Engine:",
        description:
          "Recursive multi-hop web, academic, and API intelligence reports.",
      },
      {
        title: "MCP (Model Context Protocol) Hub:",
        description:
          "Native plug-and-play connectors for GitHub, Slack, Jira, Notion & SQL DBs.",
      },
      {
        title: "CI/CD & Git Agent Integration:",
        description:
          "Automated PR code reviews, unit-test generation, and branch debugging.",
      },
      {
        title: "Scheduled Cron & Event Triggers:",
        description:
          "Autonomous background execution via webhooks, email, or calendar events.",
      },
      {
        title: "Full-Duplex Voice Streaming:",
        description:
          "Sub-300ms WebRTC speech-to-speech with interruption handling.",
      },
      {
        title: "Deterministic Evals & Observability:",
        description:
          "LLM-as-a-judge regression testing, trace replay & token cost attribution.",
      },
      {
        title: "Role-Based Access Control (RBAC):",
        description:
          "Team workspaces, API key scoping & audit-logged secret vaults.",
      },
      {
        title: "1M Autonomous Agent Actions/mo:",
        description:
          "Priority GPU inference queues with burst concurrency scaling.",
      },
    ],
  },
  {
    id: "advanced",
    name: "Advanced Plan",
    prices: {
      INR: { monthly: "₹20,000", annual: "₹16,000" },
      USD: { monthly: "$239", annual: "$191" },
    },
    ctaLabel: "Unlock Sovereign AI",
    ctaHref: "tel:9963935878",
    featuresTitle: "Everything in Pro + 12 Enterprise Systems",
    features: [
      {
        title: "Multi-Agent Swarm Mesh (100+ Nodes):",
        description:
          "Self-healing distributed agent clusters with consensus voting.",
      },
      {
        title: "2M+ Token Context & Cache Pinning:",
        description:
          "Persistent prompt caching cutting repeated inference latency up to 80%.",
      },
      {
        title: "Bring Your Own Model (BYOM) / LoRA:",
        description:
          "Deploy fine-tuned open-weights, vLLM endpoints, or custom adapters.",
      },
      {
        title: "VPC Peering & Private Data Residency:",
        description:
          "Dedicated regional inference enclaves (India, US, EU) with zero egress.",
      },
      {
        title: "SAML 2.0 SSO, SCIM & MFA:",
        description:
          "Automated enterprise identity provisioning & granular session policies.",
      },
      {
        title: "Enterprise Compliance Suite:",
        description:
          "SOC 2 Type II, ISO 27001, GDPR & HIPAA-ready Business Associate terms.",
      },
      {
        title: "BYOK (Customer-Managed Keys):",
        description:
          "Hardware Security Module (HSM) & KMS-backed envelope encryption.",
      },
      {
        title: "Human-in-the-Loop (HITL) Governance:",
        description:
          "Policy-gated approval workflows for high-stakes financial/API actions.",
      },
      {
        title: "Dedicated High-Throughput GPUs:",
        description:
          "Isolated H100/B200 tensor capacity with guaranteed TTFT latency SLAs.",
      },
      {
        title: "Zero-Trust DDoS & IP Allowlisting:",
        description:
          "PrivateLink connectivity, mTLS authentication & SIEM log streaming.",
      },
      {
        title: "Custom Fine-Tuning & RLHF Pipeline:",
        description:
          "Automated synthetic dataset curation from verified production traces.",
      },
      {
        title: "5M Agent Actions/mo + Dedicated FDE:",
        description:
          "24/7 Forward Deployed Engineer & 99.99% uptime guarantee.",
      },
    ],
  },
];

export default function PricingClient() {
  const [isAnnual, setIsAnnual] = useState(true);
  const [currency, setCurrency] = useState<Currency>("INR");

  const billingNote = isAnnual
    ? "Billed annually (20% discount applied)"
    : "Billed monthly • Cancel anytime";

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        {/* Hero Header */}
        <header className={styles.heroHeader}>
          <div className={styles.badge}>
            Get Coupons Based on Your Website Usage
          </div>
          <h1 className={styles.title}>
            Next-Gen <span className={styles.gradientText}>AI - &quot;HAI&quot;</span>
          </h1>

          <div className={styles.controls}>
            <div className={styles.toggleGroup}>
              <span>Monthly</span>
              <label className={styles.switch} aria-label="Toggle Annual Billing">
                <input
                  type="checkbox"
                  checked={isAnnual}
                  onChange={(e) => setIsAnnual(e.target.checked)}
                />
                <span className={styles.slider} />
              </label>
              <span>
                Annual <span className={styles.savePill}>SAVE 20%</span>
              </span>
            </div>

            <div className={styles.toggleGroup}>
              <button
                type="button"
                className={`${styles.currencyBtn} ${
                  currency === "INR" ? styles.active : ""
                }`}
                onClick={() => setCurrency("INR")}
              >
                INR (₹)
              </button>
              <button
                type="button"
                className={`${styles.currencyBtn} ${
                  currency === "USD" ? styles.active : ""
                }`}
                onClick={() => setCurrency("USD")}
              >
                USD ($)
              </button>
            </div>
          </div>
        </header>

        {/* 3-Tier Pricing Cards */}
        <section className={styles.pricingGrid} aria-label="Pricing plans">
          {PRICING_PLANS.map((plan) => {
            const amount = isAnnual
              ? plan.prices[currency].annual
              : plan.prices[currency].monthly;

            return (
              <article
                key={plan.id}
                className={`${styles.card} ${
                  plan.featured ? styles.featured : ""
                }`}
              >
                {plan.popularTag && (
                  <div className={styles.popularTag}>{plan.popularTag}</div>
                )}

                <h2 className={styles.tierName}>{plan.name}</h2>

                <div className={styles.priceBox}>
                  <span className={styles.priceAmount}>{amount}</span>
                  <span className={styles.pricePeriod}>/ month</span>
                </div>
                <div className={styles.billingNote}>{billingNote}</div>

                <a href={plan.ctaHref} className={styles.ctaBtn}>
                  {plan.ctaLabel}
                </a>

                <div className={styles.featuresTitle}>{plan.featuresTitle}</div>
                <ul className={styles.featuresList}>
                  {plan.features.map((feature) => (
                    <li key={feature.title}>
                      <strong>{feature.title}</strong> {feature.description}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
