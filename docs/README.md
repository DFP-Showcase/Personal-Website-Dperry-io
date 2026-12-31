# Engineering Documentation — dperry.io & Zeno

This directory documents **how `dperry.io` and Zeno were designed, built, and hardened**, with particular emphasis on two patterns designed to transfer directly to enterprise engineering teams:

1. **Spec-Driven Development (SDD)** with AI coding agents.
2. **Bounded Generative UI** — using strictly typed LLM structured outputs to compose vetted, accessible, design-system components (from a single project card up to an interactive carousel) directly inside conversational interfaces without ever executing LLM-generated HTML or JavaScript.

---

## Reading Map

| Document | Focus | Recommended Audience |
| :--- | :--- | :--- |
| **[01 — Spec-Driven Development](01-spec-driven-development.md)** | Why writing specs before code accelerated delivery, how specs act as shared memory for human + AI teams, and how we evolved specs when production reality pushed back. | Engineering leaders, tech leads, product-minded engineers |
| **[02 — Zeno Generative UI Reference Architecture](02-zeno-generative-ui-deep-dive.md)** | **Flagship reference doc.** End-to-end trace from user keystroke → rate limiting → RAG retrieval → Zod-constrained Gemini structured output → exact JSON wire payload → Angular `@switch` widget host → interactive `project_carousel` and 4-field `project_card`. Includes an enterprise adaptation guide. | Staff/principal engineers, frontend architects, AI platform teams |
| **[03 — Event-Driven RAG, Indexing & Data Model](03-rag-indexing-and-data-model.md)** | Zero-ops Firestore write triggers, publish-gated indexing, token-aware overlapping chunking, native 768-dim Firestore Vector Search, and privacy-by-construction photo EXIF stripping. | Backend engineers, data/AI engineers |
| **[04 — Security, Cost Controls & Production Lessons](04-security-cost-controls-and-lessons-learned.md)** | 4-layer public AI cost protection, fail-closed security rules, automated guardrail evals, CI/CD, and real production bugs we hit and fixed along the way. | Security reviewers, SRE/platform engineers, full-stack builders |

---

## System Overview at a Glance

```mermaid
flowchart TB
  subgraph Surfaces["Shared Angular Library: web/projects/zeno-ui"]
    Portal["dperry.io (Angular Portal)<br/>About · Projects · Tech Journal · Travel Journal · /admin CMS<br/>+ ⌘K Zeno Drawer"]
    PWA["zeno.dperry.io (Standalone PWA)<br/>Full-screen Zeno · Offline Shell · ?s= Session Handoff"]
  end

  subgraph Backend["Firebase Functions v2 (Node 22 · Genkit · @genkit-ai/google-genai)"]
    AskZeno["askZeno (onCall)<br/>Zod Input · Rate Limit Tx · RAG · Structured Output"]
    Triggers["Firestore Triggers<br/>onProjectWrite · onJournalPostWrite · onKnowledgeSourceWrite"]
    LinkedIn["ingestLinkedInProfile (Owner-only onCall)"]
    KillSwitch["billingKillSwitch (Pub/Sub: billing-alerts)"]
  end

  subgraph Platform["Google Cloud & Firebase"]
    Firestore["Cloud Firestore<br/>Content · 768-dim Vector Index · Rate Limits · 24h Sessions"]
    Storage["Cloud Storage<br/>EXIF-stripped WebP/JPEG Media"]
    Vertex["Vertex AI (global)<br/>gemini-3.8-flash · gemini-embedding-001 (768d)"]
    Budget["GCP Billing Budget Alert"]
  end

  Portal --> Firestore
  Portal --> Storage
  Portal --> AskZeno
  Portal --> LinkedIn
  PWA --> AskZeno
  PWA --> Firestore

  AskZeno --> Firestore
  AskZeno --> Vertex
  Triggers --> Firestore
  Triggers --> Vertex
  LinkedIn --> Vertex
  LinkedIn --> Firestore
  Budget --> KillSwitch
  KillSwitch --> Firestore
```

## Key Source Files Referenced in These Docs

- **Specs:** [`specs/`](../specs/) (`spec_01` through `spec_06`)
- **Shared Generative UI Contract:** [`functions/src/schemas/zeno.schema.ts`](../functions/src/schemas/zeno.schema.ts) ↔ [`web/projects/zeno-ui/src/lib/models/zeno.models.ts`](../web/projects/zeno-ui/src/lib/models/zeno.models.ts)
- **Zeno Flow & Guardrails:** [`functions/src/functions/askZeno.ts`](../functions/src/functions/askZeno.ts)
- **Widget Host & Carousel:** [`web/projects/zeno-ui/src/lib/components/zeno-widget-host.component.ts`](../web/projects/zeno-ui/src/lib/components/zeno-widget-host.component.ts), [`zeno-project-carousel.component.ts`](../web/projects/zeno-ui/src/lib/widgets/zeno-project-carousel.component.ts), [`zeno-project-card.component.ts`](../web/projects/zeno-ui/src/lib/widgets/zeno-project-card.component.ts)
- **RAG Indexing & Chunking:** [`functions/src/triggers/indexing.ts`](../functions/src/triggers/indexing.ts), [`functions/src/utils/indexer.ts`](../functions/src/utils/indexer.ts), [`functions/src/utils/chunker.ts`](../functions/src/utils/chunker.ts)
- **Rate Limits & Kill-Switch:** [`functions/src/utils/rateLimit.ts`](../functions/src/utils/rateLimit.ts), [`functions/src/functions/billingKillSwitch.ts`](../functions/src/functions/billingKillSwitch.ts)
- **Automated Evals:** [`functions/scripts/eval-zeno.mjs`](../functions/scripts/eval-zeno.mjs)
