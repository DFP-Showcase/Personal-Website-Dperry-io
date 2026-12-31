# 01 — Spec-Driven Development in Practice

> **Core thesis:** In AI-assisted software engineering, the bottleneck is rarely typing speed—it is **alignment**. Writing concise, concrete specifications before generating code turns an AI coding agent from a noisy autocomplete tool into a reliable implementation partner, and gives human engineers a single artifact to review before a line of infrastructure or UI code exists.

---

## 1. Why We Started With Specs Instead of Code

Before building the Angular workspace, Cloud Functions, or Firestore rules, the entire system was decomposed into six focused specification documents under [`specs/`](../specs/):

| Spec | Boundary Owned | Key Decisions Locked Early |
| :--- | :--- | :--- |
| [`spec_01_architecture_design_system.md`](../specs/spec_01_architecture_design_system.md) | System topology, visual tokens, Firestore collections | Dark Forest Green & Warm Slate palette, multisite hosting (`dperry.io` + `zeno.dperry.io`), single-owner `config/owner` authorization |
| [`spec_02_angular_frontend_zeno_pwa_admin_cms.md`](../specs/spec_02_angular_frontend_zeno_pwa_admin_cms.md) | Angular workspace layout, PWA manifest, `/admin` studio | Multi-project workspace (`zeno-ui` + `portal` + `zeno-pwa`), split-pane Markdown CMS, drag-and-drop media uploads |
| [`spec_03_zeno_generative_ui_architecture.md`](../specs/spec_03_zeno_generative_ui_architecture.md) | Generative UI contract & widget catalog | Discriminated-union `ZenoWidgetBlock` schema, surface-agnostic `ZenoChatCoreComponent`, `?s={sessionId}` cross-subdomain handoff |
| [`spec_04_firebase_genkit_ai_backend.md`](../specs/spec_04_firebase_genkit_ai_backend.md) | RAG pipeline, triggers, `askZeno` flow | Automatic Firestore write triggers, ~500-token overlapping chunks, native 768-dim Firestore vector search, structured JSON output |
| [`spec_05_companion_mobile_cms_app_ios.md`](../specs/spec_05_companion_mobile_cms_app_ios.md) | Companion iOS authoring workflow | Shared Firestore data contract and Storage conventions for mobile capture |
| [`spec_06_security_billing_ci_cd.md`](../specs/spec_06_security_billing_ci_cd.md) | Security rules, cost caps, GitHub Actions CI/CD | Default-deny Firestore/Storage rules, 4-layer public AI billing protection, automated GitHub Actions deploy |

### What That Bought Us Immediately

1. **Cross-Layer Contract Consistency on Day 1**
   Because `spec_03` defined the exact TypeScript/Zod shape of `ZenoResponse`, the Angular widget components (`web/projects/zeno-ui`) and the Node.js Genkit backend (`functions/src`) were built against the same discriminated union without integration mismatches.
2. **Elimination of "Vibe-Coding Drift"**
   Without a spec, multi-session AI development tends to invent competing folder layouts, duplicate state stores, or silently weaken security rules to make a feature "just work." Anchoring every change to explicit boundaries kept the architecture remarkably cohesive across dozens of edits.
3. **Reviewable Architecture Before Sunk Cost**
   Deciding *in Markdown* to use native Firestore Vector Search instead of spinning up a separate managed vector DB—or choosing a bounded widget catalog over arbitrary LLM-generated HTML—took minutes to debate and saved days of rework.
4. **Portability Across Clouds**
   Because the domain concepts (public vs. draft separation, bounded Generative UI components, privacy guardrails, rate limits, kill-switch) lived in clear specs rather than tangled framework glue, the same product architecture was built across **two completely different stacks**—Firebase/Genkit/Vertex AI (`dperry.io`) and AWS Amplify Gen 2/Java 25 Spring Boot Lambda/Amazon Bedrock (`dfperry.me`)—making cross-cloud trade-offs easy to compare objectively.

---

## 2. Specs Are Living Contracts, Not Waterfall Stone Tablets

A common misconception about spec-driven development is that it means rigid upfront waterfall design. In reality, **specs shine most when reality pushes back**—because they make every deviation explicit and traceable.

Here are five concrete moments where production feedback or evolving product intent changed the original design:

### Evolution 1: "First-Person Digital Twin" → "Third-Person AI Guide" With Explicit Privacy Guardrails
- **Original Spec (`spec_03`/`spec_04`):** Zeno spoke in first person as a "digital twin."
- **What Changed:** For a public-facing site belonging to an engineering executive, pretending to *be* the person invites persona-hijacking and ambiguity around authoritative statements. We shifted Zeno in [`askZeno.ts`](../functions/src/functions/askZeno.ts) to a **third-person AI guide** (named after Zeno of Citium, founder of Stoicism) with non-negotiable guardrails enforced in prompt structure and verified via automated evals ([`eval-zeno.mjs`](../functions/scripts/eval-zeno.mjs)):
  - Never share or speculate on family details.
  - Share only regional location (Triangle area, NC) and already-published trips—never home address, schedule, or upcoming travel.
  - Employer rule: state title & employer only (`VP, Software Engineering at Fidelity Investments`), never internal teams, projects, colleagues, or opinions.
  - Zero financial, investment, tax, legal, or medical advice (including framing the `AI Trading` repo strictly as a simulated learning project).

### Evolution 2: Single Journal → Dual Dedicated Journals (`Tech Projects` & `Travel`)
- **Original Spec (`spec_02`):** One `/journal` route with three categories (`travel`, `life`, `engineering`).
- **What Changed:** Product intent crystallized around two distinct editorial streams—a **Technology Projects Journal** (`/tech-journal`) and a **Travel Journal** (`/travel-journal`)—alongside the **Projects** portfolio showcase (`/projects`).
- **Backwards-Compatible Execution:** Rather than breaking existing data contracts, [`firestore.rules`](../firestore.rules) expanded allowed categories to `['travel', 'tech', 'engineering', 'life']`, legacy `engineering` posts automatically roll into the Tech Projects Journal, and `/journal/:slug` remains valid alongside `/tech-journal/:slug` and `/travel-journal/:slug`.

### Evolution 3: Adding `project_carousel` and Standardized 4-Field Cards Across an Entire GitHub Org
- **Original Spec (`spec_03`):** Single `project_card` widget displaying `techStack` and `year`.
- **What Changed:** When showcasing all 8 repositories in the `DFP-Showcase` GitHub organization, visitors asking *"What projects is Dylan building?"* needed an interactive **carousel** (`project_carousel`) where every card consistently presents four high-signal facts:
  1. **Project Name**
  2. **Brief Description**
  3. **Languages** (detected directly from each repository)
  4. **Platforms** (`iOS`, `Android`, `Web`, `PWA`, `Firebase`, `AWS`, `Google Cloud`)
- Every repository in `DFP-Showcase` also received a standardized `SHOWCASE.md` via pull request so metadata lives close to the source code.

### Evolution 4: Privacy-by-Construction Photo & Location Handling
- **Original Spec (`spec_02`):** Direct photo upload to Cloud Storage and raw `lat/lng` displayed on journal detail pages.
- **What Changed:**
  - Every uploaded image in `/admin` is now re-encoded client-side through a browser `<canvas>` ([`image-sanitize.ts`](../web/projects/portal/src/app/utils/image-sanitize.ts)), stripping all EXIF/GPS metadata before bytes ever leave the browser.
  - Public journal detail badges display only city/region/country (`PublicLocation` discipline), keeping numeric coordinates reserved strictly for stylized map pins.

### Evolution 5: Production Cloud Realities (SDKs, Models & Reserved IDs)
- **Original Spec (`spec_04`):** `@genkit-ai/vertexai` with `gemini-2.5-flash` and `text-embedding-004` in `us-central1`.
- **Production Reality:** Live smoke tests caught three concrete platform issues (detailed in [Doc 04](04-security-cost-controls-and-lessons-learned.md)):
  - Firestore rejects `__global__` as a reserved document ID (`__.*__`).
  - `gemini-2.5-flash` returned `404 NOT_FOUND` in `us-central1`, while `gemini-3.8-flash` and `gemini-embedding-001` (with `outputDimensionality: 768`) succeeded on Vertex AI `global`.
  - The deprecated `@genkit-ai/vertexai` plugin emitted JSON Schema `const`/`$ref` rejected by Vertex AI's `response_schema`, whereas migrating to `@genkit-ai/google-genai` enabled native `z.discriminatedUnion` structured output on the first call.

---

## 3. Practical SDD Playbook for Enterprise Teams

If you are bringing spec-driven development to a team at work, five habits deliver 90% of the value:

1. **Keep specs small, bounded, and file-backed in the repo.** Six 50–150 line Markdown files beat one 80-page Confluence doc that nobody updates.
2. **Put contracts (schemas, API shapes, security invariants) in the spec first.** Ambiguity in prose creates bugs in code; explicit TypeScript/Zod types eliminate whole classes of misunderstanding.
3. **Separate "non-negotiable invariants" from "implementation choices."** Privacy boundaries, auth rules, and cost caps are invariants; model IDs and CSS layouts are tunable implementation details.
4. **Pair specs with executable verification.** A spec that says *"Zeno never reveals internal employer details"* is aspirational until [`eval-zeno.mjs`](../functions/scripts/eval-zeno.mjs) tests it automatically on every release.
5. **Treat PRs as atomic spec-to-production checkpoints.** Every major change in this repo landed through small, verifiable PRs validated by automated builds (`ci.yml`) and auto-deployed on merge (`deploy.yml`).
