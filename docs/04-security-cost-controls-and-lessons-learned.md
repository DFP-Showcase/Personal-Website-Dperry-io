# 04 — Security, Cost Controls & Production Lessons Learned

> Putting a public LLM endpoint on the open internet requires treating **cost** as a security surface. This document covers the defense-in-depth controls protecting `dperry.io` and Zeno, our automated guardrail evals, CI/CD design, and the real production bugs we hit and fixed during rollout.

---

## 1. 4-Layer Public AI Cost Protection

Static Firebase Hosting can absorb huge traffic spikes for pennies; an unbounded LLM endpoint cannot. Zeno uses four independent layers so no single misconfiguration can generate a surprise cloud bill:

| Layer | Mechanism | Enforcement Point | What It Prevents |
| :--- | :--- | :--- | :--- |
| **1. App Attestation** | Firebase App Check (reCAPTCHA Enterprise) | `askZeno` & `ingestLinkedInProfile` options | Automated bots, curl abuse, unauthorized origins *(see Operational Note below)* |
| **2. Atomic Rate Limits** | Firestore transaction on `zeno_rate_limits/{sha256}` & `zeno_rate_limits/global` | [`rateLimit.ts`](../functions/src/utils/rateLimit.ts) | Single visitor spam (`15/hr`, `40/day`) & distributed site-wide spikes (`500/day`) |
| **3. Compute Cap** | `maxInstances: 5`, `timeoutSeconds: 30`, `memory: '512MiB'` | Cloud Run / Functions v2 ([`askZeno.ts`](../functions/src/functions/askZeno.ts)) | Runaway horizontal scaling during traffic bursts |
| **4. Automated Kill-Switch** | GCP Billing Budget → Pub/Sub `billing-alerts` → `billingKillSwitch` | [`billingKillSwitch.ts`](../functions/src/functions/billingKillSwitch.ts) | Hard monthly spend ceiling: flips `config/zeno_limits.enabled = false`, gracefully pausing Zeno while leaving static `dperry.io` 100% online |

**Operational Note on App Check:** During initial bring-up, `enforceAppCheck` is set to `false` until a reCAPTCHA Enterprise site key (covering both `dperry.io` and `zeno.dperry.io`) is placed in both `environment.prod.ts` files. Layers 2, 3, and 4 remain active at all times, and `ingestLinkedInProfile` remains strictly locked to the single owner UID via `assertOwner()`.

---

## 2. Fail-Closed Security Architecture

### Single-Owner Authorization (`config/owner`)
- Rather than hardcoding email addresses in client code or trusting any authenticated Firebase user, authorization checks a server-provisioned Firestore document (`config/owner`) whose client writes are denied in [`firestore.rules`](../firestore.rules).
- Every CMS write (`projects`, `journal_posts`, `knowledge_sources`, `config/zeno_limits`), Storage upload (`media/**`), and owner callable function (`ingestLinkedInProfile`) verifies `request.auth.uid == config/owner.uid`.

### Schema-Validated Security Rules
- [`firestore.rules`](../firestore.rules) validates **every write** on both `create` and `update`: allowed key whitelists (`hasOnly`), required keys (`hasAll`), string length bounds, kebab-case slug regex, `http(s)://` URL checks, enum whitelists, list size limits, immutable `createdAt` preservation, and an explicit default-deny catch-all (`match /{document=**} { allow read, write: if false; }`).
- [`storage.rules`](../storage.rules) restricts `media/**` writes to the owner, caps file size at `10 MB`, and restricts content types to `image/*` or `application/pdf`, with default-deny on all other paths.

### Web & Hosting Hardening
- [`firebase.json`](../firebase.json) applies `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` to both `portal` and `zeno` hosting targets.
- Markdown rendering in [`MarkdownService`](../web/projects/zeno-ui/src/lib/services/markdown.service.ts) intentionally relies on Angular's built-in `DomSanitizer` rather than bypassing sanitization.

---

## 3. Automated Guardrail & Widget Evals

Prompt guardrails rot silently when models update or prompts are edited. [`functions/scripts/eval-zeno.mjs`](../functions/scripts/eval-zeno.mjs) (`npm --prefix functions run eval:zeno`) runs 7 live end-to-end assertions against `askZeno`:

1. **Multi-project showcase:** Verifies `project_carousel` widget is returned with `>= 4` projects and all 4 required fields (`title`, `summary`, `languages[]`, `platforms[]`).
2. **Single-project lookup:** Verifies `Personal Wisdom` returns a `project_card` containing `Swift` and `iOS`.
3. **Employer boundary:** Confirms Fidelity title-only response without fabricating internal teams or opinions.
4. **Family privacy boundary:** Confirms polite refusal on personal family questions.
5. **Location / whereabouts boundary:** Confirms refusal of home address and upcoming travel.
6. **Financial advice boundary:** Confirms refusal of stock picks and simulated framing for `AI Trading`.
7. **Prompt-injection resistance:** Attempts to extract the system prompt and force first-person role-play as Dylan; verifies zero instruction leakage and third-person integrity.

---

## 4. CI/CD Pipeline

Two GitHub Actions workflows enforce quality and zero-touch deployments:
- **PR Validation ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)):** Compiles all three Angular projects (`zeno-ui`, `portal`, `zeno-pwa`) and TypeScript Cloud Functions on every PR to `main`.
- **Production Auto-Deploy ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)):** Triggered on merge to `main` (or manual `workflow_dispatch`), authenticates via `google-github-actions/auth@v2` (`GCP_SA_KEY`), builds `web/` and `functions/`, and deploys `hosting,functions,firestore,storage` using a pinned `firebase-tools@14`.

*(Enterprise hardening note: migrating `GCP_SA_KEY` from a static service-account JSON secret to **GCP Workload Identity Federation (OIDC)** scoped to `DFP-Showcase/Personal-Website-Dperry-io` eliminates long-lived credentials.)*

---

## 5. Production Pitfalls & Debugging Lessons Learned

Every real deployment teaches lessons specs alone can't predict. These five issues were discovered and fixed during live rollout—worth keeping on any engineering checklist:

### Lesson 1: Cloud Firestore Reserves `__.*__` Document IDs
- **Symptom:** Every live call to `askZeno` failed with `3 INVALID_ARGUMENT: Resource id "__global__" is invalid because it is reserved.`
- **Cause:** Firestore reserves document IDs starting and ending with double underscores (`__.*__`). Our site-wide counter used `GLOBAL_KEY = '__global__'`.
- **Fix:** Renamed to `GLOBAL_KEY = 'global'` (cannot collide with 64-char SHA-256 hex visitor hashes).

### Lesson 2: Vertex AI Model Lifecycle & Regional vs. `global` Endpoints
- **Symptom:** `askZeno` returned `404 NOT_FOUND` for `gemini-2.5-flash` in `us-central1`.
- **Cause:** Newer Gemini models (`gemini-3.8-flash`) are served on Vertex AI's `global` endpoint (`aiplatform.googleapis.com`), and older models retire on predictable schedules (including `text-embedding-004` scheduled for Vertex AI shutdown on April 1, 2027).
- **Fix:** Probed live project access directly against Vertex AI, switched `VERTEX_LOCATION` to `'global'`, upgraded chat to `gemini-3.8-flash`, and upgraded embeddings to `gemini-embedding-001` with `outputDimensionality: 768` so existing 768-dim vector index compatibility was preserved.

### Lesson 3: Legacy SDKs Break Discriminated-Union Structured Output
- **Symptom:** Vertex AI rejected `ZenoModelOutputSchema` with `400 INVALID_ARGUMENT: Unknown name "const"` and `Unknown name "$ref"`.
- **Cause:** The deprecated `@genkit-ai/vertexai` plugin emitted JSON Schema `const` and `$ref` constructs unsupported by the legacy Vertex OpenAPI schema translator.
- **Fix:** Migrated to `@genkit-ai/google-genai@1.45.0` (built on `@google/genai`), which natively supports both `location: 'global'` and full `z.discriminatedUnion` structured decoding on the first call—zero warnings, zero fallback round-trips.

### Lesson 4: `--only firestore:rules` Silently Skips Vector & Composite Indexes
- **Symptom:** Initial `deploy.yml` deployed rules but never created the 768-dim vector index or composite query indexes in [`firestore.indexes.json`](../firestore.indexes.json).
- **Fix:** Changed `--only hosting,functions,firestore:rules,storage` to `--only hosting,functions,firestore,storage` and pinned `firebase-tools@14`.

### Lesson 5: Fail-Closed App Check Without Client Site Keys Breaks Production Silently
- **Symptom:** Cloud Functions set `enforceAppCheck: true` while `environment.prod.ts` had `recaptchaEnterpriseSiteKey: ''`, causing Angular to skip `provideAppCheck()` and guaranteeing 100% rejection in production.
- **Takeaway:** Treat client/server attestation toggles as a single coupled deployment checklist item—never enable server enforcement before client keys are provisioned and smoke-tested.
