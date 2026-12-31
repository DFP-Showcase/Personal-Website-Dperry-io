# 03 — Event-Driven RAG, Indexing & Data Model

> **Design goal:** Zero always-on vector databases, zero manual re-indexing scripts, and zero draft leakage—publishing, editing, unpublishing, or deleting content in `/admin` keeps Zeno's knowledge index synchronized automatically.

---

## 1. Firestore Data Model & Access Boundaries

All content, metadata, vector chunks, rate limits, and short-lived sessions live in a single Cloud Firestore database with explicit collection-level isolation enforced by [`firestore.rules`](../firestore.rules):

| Collection / Document | Public Read | Owner Write | Server-Only (Admin SDK) | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `projects/{id}` | Only if `status == 'published'` | Full CRUD (validated) | Read via triggers | Portfolio projects (`DFP-Showcase` catalog + custom entries) |
| `journal_posts/{id}` | Only if `status == 'published'` | Full CRUD (validated) | Read via triggers | Dual journals: `category: 'tech'` (`engineering` legacy) & `'travel'` |
| `knowledge_sources/{id}` | Denied | Full CRUD (validated) | Read via `askZeno` & triggers | Private Zeno persona (`persona`), FAQs, LinkedIn profile (`linkedin`) |
| `knowledge_chunks/{id}` | Denied | Denied | Read/Write only | Embedded 768-dim vector chunks queried by `askZeno` |
| `zeno_rate_limits/{key}` | Denied | Denied | Read/Write only | Hashed visitor buckets + `global` daily circuit breaker |
| `zeno_sessions/{id}` | Single-doc `get` if unexpired; `list` denied | Delete only | — | 24h cross-subdomain handoff snapshots (`dperry.io` → `zeno.dperry.io`) |
| `config/owner` | Owner `get` only | Denied (Console/CLI only) | Read via `assertOwner()` | Authoritative single owner Firebase Auth UID |
| `config/zeno_limits` | Owner `get` only | Owner update (validated) | Read/Write (`billingKillSwitch`) | Kill-switch flag (`enabled`), rate limits, pause copy |

---

## 2. Event-Driven Indexing Pipeline

Rather than running scheduled batch ETL jobs or requiring an author to remember to "rebuild the index," three Cloud Functions v2 Firestore triggers ([`functions/src/triggers/indexing.ts`](../functions/src/triggers/indexing.ts)) react immediately to document writes:

```mermaid
flowchart LR
  Admin["/admin CMS<br/>(Owner Authenticated)"] -->|Write / Edit / Delete| Docs["projects/{id}<br/>journal_posts/{id}<br/>knowledge_sources/{id}"]
  Docs -->|onDocumentWritten| Trigger["Indexing Trigger<br/>(maxInstances: 5)"]
  Trigger -->|Deleted or status != 'published'| Purge["deleteChunksForSource()<br/>Remove stale vectors"]
  Trigger -->|Published| Chunker["chunkText()<br/>~500 tokens · 80 overlap"]
  Chunker --> Embed["embedText()<br/>gemini-embedding-001 (768d)"]
  Embed --> Batch["Batch Upsert (400/batch)<br/>knowledge_chunks/{col}__{id}__{idx}"]
```

### Publish-Gating (Drafts Never Enter the Vector Store)
Both `onProjectWrite` and `onJournalPostWrite` enforce a strict publish gate:
- If `afterSnap` does not exist (deleted) **or** `doc.status !== 'published'` (saved as draft or unpublished), the trigger immediately calls `deleteChunksForSource(collection, docId)` and returns.
- Result: **Drafts are structurally unreachable by Zeno**, not merely filtered out by a prompt instruction.

### Metadata Preservation for Generative UI
Plain-text chunks alone aren't enough for Zeno to render rich UI widgets accurately. Each trigger attaches structured `metadata` onto every chunk so retrieved context carries exact machine-readable fields:
- **Projects:** `slug`, `summary`, `languages[]`, `platforms[]`, `techStack[]`, `year`, `featured`, `repoUrl`, `liveUrl`, `coverImageUrl`.
- **Journal Posts:** `slug`, `category`, `tags[]`, `subtitle`, `coverImageUrl`, `gallery[]`, and `tripMeta` (`country`, `region`, `dates`, `lat`, `lng`, `distanceMiles`)—enabling `trip_card`, `trip_map`, and `photo_carousel` without hallucinated URLs or coordinates.
- **Knowledge Sources:** `type` (`persona` or `linkedin`) and parsed `structuredData` (`roles[]`, `skills[]`, `education[]`).

---

## 3. Token-Aware Overlapping Chunker

[`functions/src/utils/chunker.ts`](../functions/src/utils/chunker.ts) splits long Markdown documents into semantically clean overlapping windows using a ~4 characters/token heuristic (`targetTokens: 500`, `overlapTokens: 80`):

1. **Natural break hierarchy** (searching backwards from the target window end down to 60% of window length):
   1. Paragraph boundary (`\n\n`)
   2. Line break (`\n`)
   3. Sentence punctuation (`. `, `! `, `? `)
   4. Word space (` `)
   5. Hard cut fallback (only for unbroken strings like base64 or long URLs)
2. **Clean overlap advancement:** After stepping back by `overlapChars`, `advanceToWordBoundary()` shifts forward past any partial word so every chunk begins cleanly at a word boundary.
3. **Orphan-free replacement ([`indexer.ts`](../functions/src/utils/indexer.ts)):**
   - Before writing new chunks, `indexDocumentChunks()` clears existing chunks for `(sourceCollection, sourceId)` so shrinking an article never leaves stale trailing chunks (`__4`, `__5`) behind.
   - New chunks are written with deterministic IDs (`${sourceCollection}__${sourceId}__${idx}`) in Firestore batches of 400, storing vectors via `FieldValue.vector(embeddings[idx])`.

---

## 4. Why Native Firestore Vector Search (vs. a Dedicated Vector DB)

[`firestore.indexes.json`](../firestore.indexes.json) defines a single 768-dimension `FLAT` vector index alongside the app's composite query indexes:

```json
{
  "collectionGroup": "knowledge_chunks",
  "queryScope": "COLLECTION",
  "fields": [
    {
      "fieldPath": "embedding",
      "vectorConfig": {
        "dimension": 768,
        "flat": {}
      }
    }
  ]
}
```

**Trade-off analysis:**
- **Why it wins here:** Zero idle monthly cost (pay-per-read), no extra network hop or VPC/NAT gateway, single IAM boundary, single CI/CD deployment (`firebase deploy --only firestore`), and exact nearest-neighbor recall (`FLAT`) for corpora up to tens of thousands of chunks.
- **When to graduate at enterprise scale:** Once a corpus grows to millions of documents, needs complex hybrid BM25 + vector reranking, or requires high-QPS multi-tenant ACL filtering at low p99 latency, move retrieval behind a dedicated search service (Vertex AI Vector Search, OpenSearch Serverless, pgvector, etc.) while keeping the **exact same `ZenoResponse` contract and frontend untouched**.

---

## 5. LinkedIn Ingestion Pipeline (`ingestLinkedInProfile`)

[`functions/src/functions/ingestLinkedInProfile.ts`](../functions/src/functions/ingestLinkedInProfile.ts) provides an owner-only callable endpoint (`assertOwner(request.auth)`):
- Accepts either a LinkedIn "Save to PDF" base64 payload or pasted raw text from `/admin`.
- Calls Gemini with `LinkedInExtractionOutputSchema` (`temperature: 0.1`) to extract both clean `rawText` and structured `{ summary, roles[], skills[], education[] }`.
- Persists to `knowledge_sources/linkedin` using `{ merge: true }` (preserving `createdAt`), which automatically fires `onKnowledgeSourceWrite` to chunk and embed the new career data.

---

## 6. Privacy-by-Construction Media & Location Handling

Two privacy patterns carried over from `dfperry.me` are built directly into the data flow:

1. **Client-Side EXIF / GPS Stripping ([`image-sanitize.ts`](../web/projects/portal/src/app/utils/image-sanitize.ts)):**
   - Before any photo uploaded in `/admin` touches Firebase Storage, `stripImageExif()` decodes the image into an offscreen HTML `<canvas>`, caps its longest dimension at `2048px`, and re-encodes it as WebP (`0.88` quality, JPEG fallback).
   - Because `<canvas>` only holds pixel buffers, **all EXIF headers, camera serial numbers, and embedded GPS coordinates are destroyed in the browser** before upload.
2. **Public Location Abstraction:**
   - Travel posts display only city/region and country badges publicly ([`journal-detail.component.ts`](../web/projects/portal/src/app/pages/journal-detail.component.ts)), avoiding raw coordinate disclosure on article pages while keeping optional coarse lat/lng available solely for Zeno's stylized SVG trip map.
