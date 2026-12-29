import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  GalleryPhoto,
  JournalPostItem,
  KnowledgeSourceItem,
  MarkdownService,
  ProjectItem,
  ZenoLimitsDoc,
} from 'zeno-ui';
import {
  DEFAULT_ZENO_PERSONA_TEXT,
  DEFAULT_ZENO_PERSONA_TITLE,
  SEED_PROJECTS,
} from '../data/profile-seed.data';
import { ContentService } from '../services/content.service';
import { OwnerAuthService } from '../services/owner-auth.service';

type EditorStream = 'tech' | 'travel' | 'project';
type StatusFilter = 'all' | 'published' | 'draft';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="admin-wrap">
      <header class="admin-header">
        <div>
          <span class="mono-label">ADMIN CMS STUDIO</span>
          <h1>Journals, Projects &amp; Zeno</h1>
        </div>
        <div class="header-right">
          <div class="tab-bar">
            <button
              type="button"
              class="btn"
              [class.primary]="activeTab() === 'content'"
              (click)="activeTab.set('content')"
            >
              Journals &amp; Projects
            </button>
            <button
              type="button"
              class="btn"
              [class.primary]="activeTab() === 'knowledge'"
              (click)="activeTab.set('knowledge')"
            >
              Zeno Knowledge &amp; Limits
            </button>
          </div>
          <button type="button" class="btn" (click)="logout()">Sign Out</button>
        </div>
      </header>

      @if (toast(); as msg) {
        <div class="toast" role="status">{{ msg }}</div>
      }

      @if (activeTab() === 'content') {
        <div class="cms-grid">
          <!-- Sidebar list -->
          <aside class="surface-card sidebar">
            <div class="mode-switch">
              <button
                type="button"
                class="subtab"
                [class.active]="editorType() === 'tech'"
                (click)="switchEditorType('tech')"
              >
                Tech Journal ({{ techPosts().length }})
              </button>
              <button
                type="button"
                class="subtab"
                [class.active]="editorType() === 'travel'"
                (click)="switchEditorType('travel')"
              >
                Travel ({{ travelPosts().length }})
              </button>
              <button
                type="button"
                class="subtab"
                [class.active]="editorType() === 'project'"
                (click)="switchEditorType('project')"
              >
                Projects ({{ projects().length }})
              </button>
            </div>

            <div class="sidebar-controls">
              <button type="button" class="btn primary new-btn" (click)="createNewEntry()">
                + New {{ newEntryLabel() }}
              </button>

              @if (editorType() === 'project') {
                <button
                  type="button"
                  class="btn seed-btn"
                  (click)="seedProjects()"
                  [disabled]="saving()"
                  title="Seed all 8 repositories from the DFP-Showcase organization (skips existing slugs)"
                >
                  Seed DFP-Showcase (8)
                </button>
                <button
                  type="button"
                  class="btn seed-btn"
                  (click)="syncGitHubShowcase()"
                  [disabled]="saving()"
                  title="Fetch any new public repositories from github.com/DFP-Showcase"
                >
                  Sync Public Org Repos
                </button>
              }

              <div class="status-filter">
                @for (f of statusFilters; track f) {
                  <button
                    type="button"
                    class="mini-pill"
                    [class.active]="statusFilter() === f"
                    (click)="statusFilter.set(f)"
                  >
                    {{ f }}
                  </button>
                }
              </div>
            </div>

            <div class="item-list">
              @if (editorType() === 'project') {
                @if (visibleProjects().length === 0) {
                  <p class="empty-list">No projects match this filter.</p>
                }
                @for (project of visibleProjects(); track project.id || project.slug) {
                  <button
                    type="button"
                    class="item-row"
                    [class.selected]="selectedProject().slug === project.slug && selectedProject().id === project.id"
                    (click)="selectProject(project)"
                  >
                    <span class="item-title">{{ project.title || '(Untitled)' }}</span>
                    <span class="item-meta">
                      <span class="status-dot" [class.live]="project.status === 'published'"></span>
                      {{ project.status }} · {{ project.year }}
                    </span>
                  </button>
                }
              } @else {
                @if (visibleJournalPosts().length === 0) {
                  <p class="empty-list">
                    No {{ editorType() === 'tech' ? 'tech journal' : 'travel journal' }} entries yet.
                  </p>
                }
                @for (post of visibleJournalPosts(); track post.id || post.slug) {
                  <button
                    type="button"
                    class="item-row"
                    [class.selected]="selectedPost().slug === post.slug && selectedPost().id === post.id"
                    (click)="selectPost(post)"
                  >
                    <span class="item-title">{{ post.title || '(Untitled)' }}</span>
                    <span class="item-meta">
                      <span class="status-dot" [class.live]="post.status === 'published'"></span>
                      {{ post.status }}
                      @if (post.tripMeta?.country) {
                        · {{ post.tripMeta?.country }}
                      }
                    </span>
                  </button>
                }
              }
            </div>
          </aside>

          <!-- Main Split-Pane Editor -->
          <section class="surface-card editor-pane">
            @if (editorType() !== 'project') {
              <div class="editor-banner">
                <div>
                  <span class="mono-label">
                    {{ editorType() === 'tech' ? 'TECH PROJECTS JOURNAL' : 'TRAVEL JOURNAL' }}
                  </span>
                  <h2>{{ postDraft.id ? 'Edit Entry' : 'New Entry' }}</h2>
                </div>
                @if (postDraft.status === 'published' && postDraft.slug) {
                  <a
                    [routerLink]="[editorType() === 'travel' ? '/travel-journal' : '/tech-journal', postDraft.slug]"
                    target="_blank"
                    class="btn"
                  >
                    View Live ↗
                  </a>
                }
              </div>

              <div class="form-row two-col">
                <label>
                  <span>Title</span>
                  <input type="text" [(ngModel)]="postDraft.title" (blur)="syncPostSlug()" />
                </label>
                <label>
                  <span>Slug (kebab-case)</span>
                  <input type="text" [(ngModel)]="postDraft.slug" />
                </label>
              </div>

              <div class="form-row two-col">
                <label>
                  <span>Subtitle</span>
                  <input
                    type="text"
                    [(ngModel)]="postDraft.subtitle"
                    [placeholder]="editorType() === 'tech' ? 'What you built, learned, or benchmarked' : 'Highlights from the trip'"
                  />
                </label>
                <label>
                  <span>Journal</span>
                  <select [(ngModel)]="postDraft.category">
                    <option value="tech">Technology Projects Journal</option>
                    <option value="travel">Travel Journal</option>
                  </select>
                </label>
              </div>

              <div class="form-row two-col">
                <label>
                  <span>Tags (comma-separated)</span>
                  <input
                    type="text"
                    [(ngModel)]="postTagsCsv"
                    [placeholder]="editorType() === 'tech' ? 'ai-agents, angular, java, build-log' : 'italy, food, hiking, photography'"
                  />
                </label>
                <label>
                  <span>Cover Image URL</span>
                  <input type="url" [(ngModel)]="postDraft.coverImageUrl" placeholder="https://..." />
                </label>
              </div>

              @if (postDraft.category === 'travel') {
                <!-- Travel Metadata Drawer -->
                <details class="trip-drawer" open>
                  <summary>Trip Metadata (location badge &amp; Zeno Interactive Trip Map)</summary>
                  <div class="trip-fields">
                    <label><span>Country</span><input type="text" [(ngModel)]="tripMetaDraft.country" placeholder="Italy" /></label>
                    <label><span>Region / City</span><input type="text" [(ngModel)]="tripMetaDraft.region" placeholder="Tuscany" /></label>
                    <label><span>Dates</span><input type="text" [(ngModel)]="tripMetaDraft.dates" placeholder="Oct 2026" /></label>
                    <label><span>Map Latitude (for Zeno map only)</span><input type="number" step="0.0001" [(ngModel)]="tripMetaDraft.lat" /></label>
                    <label><span>Map Longitude (for Zeno map only)</span><input type="number" step="0.0001" [(ngModel)]="tripMetaDraft.lng" /></label>
                    <label><span>Distance (mi)</span><input type="number" step="0.1" [(ngModel)]="tripMetaDraft.distanceMiles" /></label>
                  </div>
                </details>
              }

              <!-- Drag-and-drop EXIF-stripped Media Uploader -->
              <div
                class="dropzone"
                [class.dragging]="isDragging()"
                (dragover)="onDragOver($event)"
                (dragleave)="isDragging.set(false)"
                (drop)="onDropMedia($event, 'journal_posts')"
              >
                <span>
                  {{
                    uploadingMedia()
                      ? 'Stripping EXIF/GPS & uploading to Firebase Storage…'
                      : 'Drag & drop photos here (EXIF/GPS metadata is stripped automatically before upload)'
                  }}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  (change)="onFileInputMedia($event, 'journal_posts')"
                />
              </div>

              @if (postGallery.length > 0) {
                <div class="gallery-editor">
                  @for (photo of postGallery; track photo.url + $index; let idx = $index) {
                    <div class="gallery-row">
                      <img [src]="photo.url" alt="" />
                      <input type="text" [(ngModel)]="photo.caption" placeholder="Caption" />
                      <input type="text" [(ngModel)]="photo.location" placeholder="Location" />
                      <button type="button" class="btn" (click)="postDraft.coverImageUrl = photo.url">Set Cover</button>
                      <button type="button" class="btn danger" (click)="removeGalleryPhoto(idx)">×</button>
                    </div>
                  }
                </div>
              }

              <!-- Split-Pane Markdown Editor & Live Preview -->
              <div class="split-editor">
                <div class="pane">
                  <span class="pane-label">Markdown</span>
                  <textarea
                    rows="14"
                    [(ngModel)]="postDraft.bodyMarkdown"
                    [placeholder]="editorType() === 'tech' ? 'Document architecture decisions, experiments, code snippets...' : 'Write trip notes, favorite restaurants, places to remember...'"
                  ></textarea>
                </div>
                <div class="pane preview-pane">
                  <span class="pane-label">Live Editorial Preview</span>
                  <div class="editorial-prose" [innerHTML]="markdown.toHtml(postDraft.bodyMarkdown)"></div>
                </div>
              </div>

              <div class="editor-actions">
                <div class="left-actions">
                  <button type="button" class="btn" (click)="saveCurrentPost('draft')" [disabled]="saving()">
                    Save Draft
                  </button>
                  <button type="button" class="btn primary" (click)="saveCurrentPost('published')" [disabled]="saving()">
                    Publish Live
                  </button>
                </div>
                @if (postDraft.id) {
                  <button type="button" class="btn danger" (click)="deleteCurrentPost()" [disabled]="saving()">
                    Delete Entry
                  </button>
                }
              </div>
            } @else {
              <!-- Project Editor -->
              <div class="editor-banner">
                <div>
                  <span class="mono-label">PROJECTS PORTFOLIO</span>
                  <h2>{{ projectDraft.id ? 'Edit Project' : 'New Project' }}</h2>
                </div>
                @if (projectDraft.status === 'published' && projectDraft.slug) {
                  <a [routerLink]="['/projects', projectDraft.slug]" target="_blank" class="btn">
                    View Live ↗
                  </a>
                }
              </div>

              <div class="form-row two-col">
                <label>
                  <span>Project Title</span>
                  <input type="text" [(ngModel)]="projectDraft.title" (blur)="syncProjectSlug()" />
                </label>
                <label>
                  <span>Slug (kebab-case)</span>
                  <input type="text" [(ngModel)]="projectDraft.slug" />
                </label>
              </div>

              <label class="form-row">
                <span>Summary (required)</span>
                <input type="text" [(ngModel)]="projectDraft.summary" placeholder="One-sentence summary of what this project does" />
              </label>

              <div class="form-row two-col">
                <label>
                  <span>Languages (comma-separated)</span>
                  <input type="text" [(ngModel)]="projectLanguagesCsv" placeholder="TypeScript, Swift, Python" />
                </label>
                <label>
                  <span>Platforms (comma-separated)</span>
                  <input type="text" [(ngModel)]="projectPlatformsCsv" placeholder="iOS, Android, Web, Firebase, AWS" />
                </label>
              </div>

              <div class="form-row three-col">
                <label>
                  <span>Tech Stack (comma-separated)</span>
                  <input type="text" [(ngModel)]="projectTechCsv" placeholder="Angular, Firebase Genkit, Gemini 2.5" />
                </label>
                <label>
                  <span>Year</span>
                  <input type="number" [(ngModel)]="projectDraft.year" />
                </label>
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="projectDraft.featured" />
                  <span>Featured on Home</span>
                </label>
              </div>

              <div class="form-row three-col">
                <label><span>Repo URL</span><input type="url" [(ngModel)]="projectDraft.repoUrl" /></label>
                <label><span>Live URL</span><input type="url" [(ngModel)]="projectDraft.liveUrl" /></label>
                <label><span>Cover Image URL</span><input type="url" [(ngModel)]="projectDraft.coverImageUrl" /></label>
              </div>

              <div
                class="dropzone"
                [class.dragging]="isDragging()"
                (dragover)="onDragOver($event)"
                (dragleave)="isDragging.set(false)"
                (drop)="onDropMedia($event, 'projects')"
              >
                <span>
                  {{ uploadingMedia() ? 'Stripping EXIF & uploading cover image…' : 'Drag & drop cover image here (EXIF/GPS stripped automatically)' }}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  (change)="onFileInputMedia($event, 'projects')"
                />
              </div>

              <div class="split-editor">
                <div class="pane">
                  <span class="pane-label">Architecture Notes (Markdown)</span>
                  <textarea rows="14" [(ngModel)]="projectDraft.bodyMarkdown"></textarea>
                </div>
                <div class="pane preview-pane">
                  <span class="pane-label">Live Preview</span>
                  <div class="editorial-prose" [innerHTML]="markdown.toHtml(projectDraft.bodyMarkdown)"></div>
                </div>
              </div>

              <div class="editor-actions">
                <div class="left-actions">
                  <button type="button" class="btn" (click)="saveCurrentProject('draft')" [disabled]="saving()">
                    Save Draft
                  </button>
                  <button type="button" class="btn primary" (click)="saveCurrentProject('published')" [disabled]="saving()">
                    Publish Live
                  </button>
                </div>
                @if (projectDraft.id) {
                  <button type="button" class="btn danger" (click)="deleteCurrentProject()" [disabled]="saving()">
                    Delete Project
                  </button>
                }
              </div>
            }
          </section>
        </div>
      } @else {
        <!-- Tab 2: Zeno Knowledge Base & Limits -->
        <div class="knowledge-grid">
          <!-- Persona & Knowledge Editor -->
          <section class="surface-card panel">
            <span class="mono-label">KNOWLEDGE_SOURCES/PERSONA</span>
            <h2>Zeno Knowledge Base</h2>
            <p class="hint">
              Always injected into Zeno’s context alongside retrieved projects and journal entries.
              Privacy guardrails (family, address, Fidelity title-only, no financial advice) are enforced in Cloud Functions.
            </p>
            <label class="form-row">
              <span>Title</span>
              <input type="text" [(ngModel)]="personaTitle" />
            </label>
            <label class="form-row">
              <span>Public Facts &amp; FAQ Raw Text</span>
              <textarea rows="12" [(ngModel)]="personaText"></textarea>
            </label>
            <div class="left-actions">
              <button type="button" class="btn primary" (click)="savePersona()" [disabled]="saving()">
                Save &amp; Auto-Index
              </button>
              <button type="button" class="btn" (click)="loadDefaultPersona()" [disabled]="saving()">
                Load Profile Defaults
              </button>
            </div>
          </section>

          <!-- LinkedIn Uploader -->
          <section class="surface-card panel">
            <span class="mono-label">INGESTLINKEDINPROFILE</span>
            <h2>LinkedIn Profile Uploader</h2>
            <p class="hint">
              Upload a LinkedIn "Save to PDF" export or paste raw profile text. Gemini extracts
              structured <code>roles[]</code> and <code>skills[]</code> into <code>knowledge_sources/linkedin</code>.
            </p>

            <label class="form-row">
              <span>Upload LinkedIn PDF</span>
              <input type="file" accept="application/pdf" (change)="onLinkedInPdfSelected($event)" />
            </label>

            @if (linkedInFileName()) {
              <div class="pill accent">Selected PDF: {{ linkedInFileName() }}</div>
            }

            <label class="form-row">
              <span>Or Paste Raw LinkedIn Text / JSON</span>
              <textarea rows="8" [(ngModel)]="linkedInRawText" placeholder="Paste career roles, skills, education..."></textarea>
            </label>

            <button
              type="button"
              class="btn primary"
              (click)="submitLinkedIn()"
              [disabled]="ingestingLinkedIn() || (!linkedInPdfBase64 && !linkedInRawText.trim())"
            >
              {{ ingestingLinkedIn() ? 'Extracting with Gemini 2.5…' : 'Ingest LinkedIn Profile' }}
            </button>

            @if (linkedInStatus(); as status) {
              <p class="status-note">{{ status }}</p>
            }
          </section>

          <!-- Index Health & Kill-Switch Panel -->
          <section class="surface-card panel full-width">
            <span class="mono-label">INDEX HEALTH &amp; BILLING KILL-SWITCH</span>
            <h2>Zeno Runtime Controls</h2>

            <div class="health-stats">
              <div class="stat-box">
                <span class="stat-label">Zeno Status</span>
                <strong [class.ok]="limitsDraft.enabled" [class.paused]="!limitsDraft.enabled">
                  {{ limitsDraft.enabled ? 'Enabled (Live)' : 'Paused (Kill-Switch Active)' }}
                </strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Published Content</span>
                <strong>
                  {{ publishedProjectsCount() }} projects · {{ publishedTechCount() }} tech · {{ publishedTravelCount() }} travel
                </strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Knowledge Sources</span>
                <strong>{{ knowledgeSources().length }} documents</strong>
              </div>
            </div>

            <div class="form-row four-col">
              <label class="checkbox-label">
                <input type="checkbox" [(ngModel)]="limitsDraft.enabled" />
                <span>Zeno Enabled</span>
              </label>
              <label>
                <span>Global Daily Limit</span>
                <input type="number" [(ngModel)]="limitsDraft.dailyLimit" />
              </label>
              <label>
                <span>Hourly / Visitor</span>
                <input type="number" [(ngModel)]="limitsDraft.hourlyPerVisitorLimit" />
              </label>
              <label>
                <span>Daily / Visitor</span>
                <input type="number" [(ngModel)]="limitsDraft.dailyPerVisitorLimit" />
              </label>
            </div>

            <label class="form-row">
              <span>Pause Message (shown when kill-switch is active)</span>
              <input
                type="text"
                [(ngModel)]="limitsDraft.pauseMessage"
                placeholder="Zeno is resting until next month to stay within budget."
              />
            </label>

            <div class="editor-actions">
              <button type="button" class="btn primary" (click)="saveLimits()" [disabled]="saving()">
                Save Limits &amp; Kill-Switch
              </button>
              <button type="button" class="btn" (click)="reindexAll()" [disabled]="reindexing()">
                {{ reindexing() ? 'Triggering Re-index…' : 'Re-index All Published Content' }}
              </button>
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .admin-wrap {
      max-width: 1280px;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
    }

    .admin-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .admin-header h1 {
      margin: 0.35rem 0 0;
      font-size: 1.75rem;
      letter-spacing: -0.02em;
    }

    .header-right {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
    }

    .tab-bar {
      display: flex;
      gap: 0.45rem;
    }

    .toast {
      padding: 0.65rem 1rem;
      margin-bottom: 1.25rem;
      border-radius: var(--radius-sm);
      background: var(--accent-muted);
      border: 1px solid var(--accent-bright);
      color: var(--text-primary);
      font-size: 0.88rem;
    }

    .cms-grid {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 1.15rem;
      align-items: start;
    }

    @media (max-width: 960px) {
      .cms-grid {
        grid-template-columns: 1fr;
      }
    }

    .sidebar {
      padding: 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .mode-switch {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.3rem;
    }

    .subtab {
      padding: 0.45rem 0.35rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-base);
      font-size: 0.74rem;
      cursor: pointer;
      color: var(--text-secondary);
    }

    .subtab.active {
      background: var(--accent-muted);
      border-color: var(--accent-bright);
      color: var(--accent-bright);
      font-weight: 600;
    }

    .sidebar-controls {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .new-btn,
    .seed-btn {
      width: 100%;
    }

    .status-filter {
      display: flex;
      gap: 0.3rem;
    }

    .mini-pill {
      flex: 1;
      padding: 0.25rem 0.4rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--bg-base);
      color: var(--text-secondary);
      font-family: var(--font-mono);
      font-size: 0.7rem;
      text-transform: capitalize;
      cursor: pointer;
    }

    .mini-pill.active {
      border-color: var(--accent-bright);
      color: var(--accent-bright);
      background: var(--accent-muted);
    }

    .item-list {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      max-height: 520px;
      overflow-y: auto;
    }

    .empty-list {
      margin: 0.5rem 0;
      font-size: 0.82rem;
      color: var(--text-secondary);
      text-align: center;
    }

    .item-row {
      text-align: left;
      padding: 0.55rem 0.7rem;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      background: var(--bg-base);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .item-row.selected,
    .item-row:hover {
      border-color: var(--accent-bright);
      background: var(--bg-elevated);
    }

    .item-title {
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--text-primary);
    }

    .item-meta {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      color: var(--text-secondary);
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--warning);
    }

    .status-dot.live {
      background: var(--accent-bright);
    }

    .editor-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--border-subtle);
    }

    .editor-banner h2 {
      margin: 0.25rem 0 0;
      font-size: 1.2rem;
    }

    .editor-pane,
    .panel {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .form-row {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .three-col {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .four-col {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.85rem;
    }

    @media (max-width: 760px) {
      .two-col,
      .three-col,
      .four-col {
        grid-template-columns: 1fr;
      }
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      font-size: 0.82rem;
      color: var(--text-secondary);
    }

    input[type='text'],
    input[type='url'],
    input[type='number'],
    select,
    textarea {
      width: 100%;
      padding: 0.55rem 0.7rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-base);
      color: var(--text-primary);
      font-size: 0.88rem;
    }

    .checkbox-label {
      flex-direction: row;
      align-items: center;
      gap: 0.5rem;
      align-self: end;
      padding-bottom: 0.45rem;
    }

    .trip-drawer {
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 0.75rem 0.9rem;
      background: var(--bg-base);
    }

    .trip-drawer summary {
      cursor: pointer;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--accent-bright);
    }

    .trip-fields {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.7rem;
      margin-top: 0.85rem;
    }

    .dropzone {
      border: 1.5px dashed var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 0.9rem 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      font-size: 0.82rem;
      color: var(--text-secondary);
      background: var(--bg-base);
    }

    .dropzone.dragging {
      border-color: var(--accent-bright);
      background: var(--accent-muted);
    }

    .gallery-editor {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .gallery-row {
      display: grid;
      grid-template-columns: 56px 1fr 1fr auto auto;
      gap: 0.5rem;
      align-items: center;
    }

    .gallery-row img {
      width: 56px;
      height: 40px;
      object-fit: cover;
      border-radius: 4px;
    }

    .split-editor {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.85rem;
    }

    @media (max-width: 820px) {
      .split-editor {
        grid-template-columns: 1fr;
      }
    }

    .pane {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .pane-label {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-secondary);
      text-transform: uppercase;
    }

    .preview-pane {
      padding: 0.8rem 1rem;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      background: var(--bg-base);
      max-height: 360px;
      overflow-y: auto;
    }

    .editor-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding-top: 0.5rem;
      border-top: 1px solid var(--border-subtle);
    }

    .left-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .knowledge-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.15rem;
    }

    @media (max-width: 900px) {
      .knowledge-grid {
        grid-template-columns: 1fr;
      }
    }

    .full-width {
      grid-column: 1 / -1;
    }

    .panel h2 {
      margin: 0;
      font-size: 1.2rem;
    }

    .hint {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-secondary);
    }

    .status-note {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: var(--accent-bright);
    }

    .health-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .stat-box {
      padding: 0.85rem 1rem;
      background: var(--bg-base);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .stat-label {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-secondary);
    }

    .ok {
      color: var(--accent-bright);
    }

    .paused {
      color: var(--warning);
    }
  `,
})
export class AdminShellComponent implements OnInit {
  private readonly content = inject(ContentService);
  private readonly ownerAuth = inject(OwnerAuthService);
  private readonly router = inject(Router);
  readonly markdown = inject(MarkdownService);

  readonly statusFilters: StatusFilter[] = ['all', 'published', 'draft'];

  readonly activeTab = signal<'content' | 'knowledge'>('content');
  readonly editorType = signal<EditorStream>('tech');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly toast = signal<string | null>(null);
  readonly saving = signal(false);
  readonly uploadingMedia = signal(false);
  readonly isDragging = signal(false);
  readonly ingestingLinkedIn = signal(false);
  readonly reindexing = signal(false);

  readonly posts = signal<JournalPostItem[]>([]);
  readonly projects = signal<ProjectItem[]>([]);
  readonly knowledgeSources = signal<KnowledgeSourceItem[]>([]);
  readonly selectedPost = signal<JournalPostItem>(this.emptyPost('tech'));
  readonly selectedProject = signal<ProjectItem>(this.emptyProject());
  readonly linkedInFileName = signal<string | null>(null);
  readonly linkedInStatus = signal<string | null>(null);

  readonly techPosts = computed(() =>
    this.posts().filter((p) => p.category === 'tech' || p.category === 'engineering')
  );

  readonly travelPosts = computed(() =>
    this.posts().filter((p) => p.category === 'travel')
  );

  readonly visibleJournalPosts = computed(() => {
    const base = this.editorType() === 'travel' ? this.travelPosts() : this.techPosts();
    const filter = this.statusFilter();
    if (filter === 'all') return base;
    return base.filter((p) => p.status === filter);
  });

  readonly visibleProjects = computed(() => {
    const filter = this.statusFilter();
    if (filter === 'all') return this.projects();
    return this.projects().filter((p) => p.status === filter);
  });

  postDraft: JournalPostItem = this.emptyPost('tech');
  postTagsCsv = '';
  postGallery: GalleryPhoto[] = [];
  tripMetaDraft: {
    country?: string;
    region?: string;
    dates?: string;
    lat?: number | null;
    lng?: number | null;
    distanceMiles?: number | null;
  } = {};

  projectDraft: ProjectItem = this.emptyProject();
  projectLanguagesCsv = '';
  projectPlatformsCsv = '';
  projectTechCsv = '';

  personaTitle = DEFAULT_ZENO_PERSONA_TITLE;
  personaText = '';
  linkedInPdfBase64: string | null = null;
  linkedInRawText = '';

  limitsDraft: ZenoLimitsDoc = {
    enabled: true,
    dailyLimit: 500,
    hourlyPerVisitorLimit: 15,
    dailyPerVisitorLimit: 40,
  };

  async ngOnInit(): Promise<void> {
    await this.reloadAll();
  }

  newEntryLabel(): string {
    const type = this.editorType();
    if (type === 'tech') return 'Tech Journal Entry';
    if (type === 'travel') return 'Travel Entry';
    return 'Project';
  }

  publishedProjectsCount(): number {
    return this.projects().filter((p) => p.status === 'published').length;
  }

  publishedTechCount(): number {
    return this.techPosts().filter((p) => p.status === 'published').length;
  }

  publishedTravelCount(): number {
    return this.travelPosts().filter((p) => p.status === 'published').length;
  }

  switchEditorType(type: EditorStream): void {
    this.editorType.set(type);
    if (type === 'tech') {
      const first = this.techPosts()[0];
      this.selectPost(first ?? this.emptyPost('tech'));
    } else if (type === 'travel') {
      const first = this.travelPosts()[0];
      this.selectPost(first ?? this.emptyPost('travel'));
    } else {
      const first = this.projects()[0];
      this.selectProject(first ?? this.emptyProject());
    }
  }

  createNewEntry(): void {
    const type = this.editorType();
    if (type === 'project') {
      this.selectProject(this.emptyProject());
    } else {
      this.selectPost(this.emptyPost(type));
    }
  }

  selectPost(post: JournalPostItem): void {
    const normalizedCategory: JournalPostItem['category'] =
      post.category === 'engineering' ? 'tech' : post.category;
    this.selectedPost.set(post);
    this.postDraft = { ...post, category: normalizedCategory };
    this.postTagsCsv = (post.tags ?? []).join(', ');
    this.postGallery = (post.gallery ?? []).map((g) => ({ ...g }));
    this.tripMetaDraft = { ...(post.tripMeta ?? {}) };
  }

  selectProject(project: ProjectItem): void {
    this.selectedProject.set(project);
    this.projectDraft = { ...project };
    this.projectLanguagesCsv = (project.languages ?? []).join(', ');
    this.projectPlatformsCsv = (project.platforms ?? []).join(', ');
    this.projectTechCsv = (project.techStack ?? []).join(', ');
  }

  syncPostSlug(): void {
    if (!this.postDraft.slug && this.postDraft.title) {
      this.postDraft.slug = this.slugify(this.postDraft.title);
    }
  }

  syncProjectSlug(): void {
    if (!this.projectDraft.slug && this.projectDraft.title) {
      this.projectDraft.slug = this.slugify(this.projectDraft.title);
    }
  }

  async saveCurrentPost(status: 'draft' | 'published'): Promise<void> {
    this.syncPostSlug();
    if (!this.postDraft.title.trim() || !this.postDraft.slug.trim()) {
      this.showToast('Title and slug are required.');
      return;
    }

    this.saving.set(true);
    try {
      const cleanedTripMeta = this.postDraft.category === 'travel' ? this.buildTripMeta() : null;
      const toSave: JournalPostItem = {
        ...this.postDraft,
        slug: this.slugify(this.postDraft.slug),
        status,
        tags: this.parseCsv(this.postTagsCsv),
        gallery: this.postGallery.length > 0 ? this.postGallery : null,
        tripMeta: cleanedTripMeta,
      };
      const id = await this.content.saveJournalPost(toSave);
      this.postDraft.id = id;
      this.postDraft.status = status;
      this.editorType.set(toSave.category === 'travel' ? 'travel' : 'tech');
      await this.reloadAll();
      this.showToast(
        status === 'published'
          ? 'Journal entry published (Zeno auto-indexing triggered).'
          : 'Journal draft saved.'
      );
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Failed to save journal entry.');
    } finally {
      this.saving.set(false);
    }
  }

  async deleteCurrentPost(): Promise<void> {
    if (!this.postDraft.id) return;
    this.saving.set(true);
    try {
      const stream = this.editorType() === 'travel' ? 'travel' : 'tech';
      await this.content.deleteJournalPost(this.postDraft.id);
      this.selectPost(this.emptyPost(stream));
      await this.reloadAll();
      this.showToast('Journal entry deleted.');
    } finally {
      this.saving.set(false);
    }
  }

  async saveCurrentProject(status: 'draft' | 'published'): Promise<void> {
    this.syncProjectSlug();
    if (!this.projectDraft.title.trim() || !this.projectDraft.slug.trim()) {
      this.showToast('Project title and slug are required.');
      return;
    }
    if (!this.projectDraft.summary.trim()) {
      this.showToast('Project summary is required.');
      return;
    }

    this.saving.set(true);
    try {
      const toSave: ProjectItem = {
        ...this.projectDraft,
        slug: this.slugify(this.projectDraft.slug),
        summary: this.projectDraft.summary.trim(),
        status,
        languages: this.parseCsv(this.projectLanguagesCsv),
        platforms: this.parseCsv(this.projectPlatformsCsv),
        techStack: this.parseCsv(this.projectTechCsv),
      };
      const id = await this.content.saveProject(toSave);
      this.projectDraft.id = id;
      this.projectDraft.status = status;
      await this.reloadAll();
      this.showToast(
        status === 'published'
          ? 'Project published (Zeno auto-indexing triggered).'
          : 'Project draft saved.'
      );
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      this.saving.set(false);
    }
  }

  async deleteCurrentProject(): Promise<void> {
    if (!this.projectDraft.id) return;
    this.saving.set(true);
    try {
      await this.content.deleteProject(this.projectDraft.id);
      this.selectProject(this.emptyProject());
      await this.reloadAll();
      this.showToast('Project deleted.');
    } finally {
      this.saving.set(false);
    }
  }

  async seedProjects(): Promise<void> {
    this.saving.set(true);
    try {
      const created = await this.content.seedStarterProjects(SEED_PROJECTS);
      await this.reloadAll();
      this.showToast(
        created > 0
          ? `Seeded ${created} DFP-Showcase project(s) into Firestore (Zeno auto-indexing triggered).`
          : 'All 8 DFP-Showcase projects already exist in Firestore.'
      );
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Failed to seed projects.');
    } finally {
      this.saving.set(false);
    }
  }

  async syncGitHubShowcase(): Promise<void> {
    this.saving.set(true);
    try {
      const created = await this.content.syncPublicDfpShowcaseRepos();
      await this.reloadAll();
      this.showToast(
        created > 0
          ? `Imported ${created} new public repo(s) from github.com/DFP-Showcase.`
          : 'No new public repositories found in github.com/DFP-Showcase.'
      );
    } catch (err: unknown) {
      this.showToast(
        err instanceof Error ? err.message : 'Failed to sync from DFP-Showcase GitHub org.'
      );
    } finally {
      this.saving.set(false);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDropMedia(event: DragEvent, target: 'projects' | 'journal_posts'): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      void this.uploadFiles(Array.from(files), target);
    }
  }

  onFileInputMedia(event: Event, target: 'projects' | 'journal_posts'): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      void this.uploadFiles(Array.from(input.files), target);
      input.value = '';
    }
  }

  removeGalleryPhoto(index: number): void {
    this.postGallery.splice(index, 1);
  }

  loadDefaultPersona(): void {
    this.personaTitle = DEFAULT_ZENO_PERSONA_TITLE;
    this.personaText = DEFAULT_ZENO_PERSONA_TEXT;
    this.showToast('Loaded profile defaults into the editor — click "Save & Auto-Index" to publish.');
  }

  async savePersona(): Promise<void> {
    this.saving.set(true);
    try {
      await this.content.saveKnowledgeSource({
        id: 'persona',
        type: 'persona',
        title: this.personaTitle.trim() || DEFAULT_ZENO_PERSONA_TITLE,
        rawText: this.personaText,
      });
      await this.reloadAll();
      this.showToast('Saved knowledge_sources/persona (Zeno auto-indexing triggered).');
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Failed to save persona.');
    } finally {
      this.saving.set(false);
    }
  }

  onLinkedInPdfSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.linkedInFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      this.linkedInPdfBase64 = result;
    };
    reader.readAsDataURL(file);
  }

  async submitLinkedIn(): Promise<void> {
    this.ingestingLinkedIn.set(true);
    this.linkedInStatus.set(null);
    try {
      const res = await this.content.ingestLinkedIn({
        pdfBase64: this.linkedInPdfBase64 ?? undefined,
        rawText: this.linkedInRawText.trim() || undefined,
      });
      this.linkedInStatus.set(
        `Indexed ${res.rolesCount} roles and ${res.skillsCount} skills (${res.rawTextLength} chars).`
      );
      this.linkedInPdfBase64 = null;
      this.linkedInFileName.set(null);
      await this.reloadAll();
    } catch (err: unknown) {
      this.linkedInStatus.set(
        err instanceof Error ? err.message : 'LinkedIn ingestion failed.'
      );
    } finally {
      this.ingestingLinkedIn.set(false);
    }
  }

  async saveLimits(): Promise<void> {
    this.saving.set(true);
    try {
      await this.content.saveZenoLimits(this.limitsDraft);
      this.showToast('Updated config/zeno_limits.');
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Failed to update limits.');
    } finally {
      this.saving.set(false);
    }
  }

  async reindexAll(): Promise<void> {
    this.reindexing.set(true);
    try {
      const count = await this.content.reindexAllPublishedContent();
      this.showToast(`Triggered re-indexing across ${count} published documents and knowledge sources.`);
    } finally {
      this.reindexing.set(false);
    }
  }

  async logout(): Promise<void> {
    await this.ownerAuth.logout();
    void this.router.navigate(['/']);
  }

  private async reloadAll(): Promise<void> {
    try {
      const [posts, projects, sources, limits] = await Promise.all([
        this.content.getAllJournalPostsForAdmin(),
        this.content.getAllProjectsForAdmin(),
        this.content.getAllKnowledgeSources(),
        this.content.getZenoLimits(),
      ]);
      this.posts.set(posts);
      this.projects.set(projects);
      this.knowledgeSources.set(sources);
      this.limitsDraft = { ...limits };

      const persona = sources.find((s) => s.id === 'persona');
      if (persona) {
        this.personaTitle = persona.title;
        this.personaText = persona.rawText;
      } else if (!this.personaText) {
        this.personaTitle = DEFAULT_ZENO_PERSONA_TITLE;
        this.personaText = DEFAULT_ZENO_PERSONA_TEXT;
      }
    } catch {
      // Allow UI to render cleanly even if collections are empty
    }
  }

  private async uploadFiles(files: File[], target: 'projects' | 'journal_posts'): Promise<void> {
    this.uploadingMedia.set(true);
    const docId =
      target === 'journal_posts'
        ? this.postDraft.id || this.slugify(this.postDraft.slug || this.postDraft.title || 'draft')
        : this.projectDraft.id ||
          this.slugify(this.projectDraft.slug || this.projectDraft.title || 'draft');

    try {
      for (const file of files) {
        const url = await this.content.uploadMediaFile(target, docId, file);
        if (target === 'projects') {
          this.projectDraft.coverImageUrl = url;
        } else {
          if (!this.postDraft.coverImageUrl) {
            this.postDraft.coverImageUrl = url;
          }
          this.postGallery.push({ url, caption: '', location: this.tripMetaDraft.country || '' });
        }
      }
      this.showToast(`Stripped EXIF/GPS & uploaded ${files.length} image(s) to Cloud Storage.`);
    } catch (err: unknown) {
      this.showToast(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      this.uploadingMedia.set(false);
    }
  }

  private buildTripMeta() {
    const m = this.tripMetaDraft;
    const hasAny = Boolean(
      m.country?.trim() ||
        m.region?.trim() ||
        m.dates?.trim() ||
        typeof m.lat === 'number' ||
        typeof m.lng === 'number' ||
        typeof m.distanceMiles === 'number'
    );
    if (!hasAny) return null;

    const out: Record<string, unknown> = {};
    if (m.country?.trim()) out['country'] = m.country.trim();
    if (m.region?.trim()) out['region'] = m.region.trim();
    if (m.dates?.trim()) out['dates'] = m.dates.trim();
    if (typeof m.lat === 'number' && !Number.isNaN(m.lat)) out['lat'] = m.lat;
    if (typeof m.lng === 'number' && !Number.isNaN(m.lng)) out['lng'] = m.lng;
    if (typeof m.distanceMiles === 'number' && !Number.isNaN(m.distanceMiles)) {
      out['distanceMiles'] = m.distanceMiles;
    }
    return out;
  }

  private parseCsv(csv: string): string[] {
    return csv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  private slugify(input: string): string {
    return input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private emptyPost(category: 'tech' | 'travel'): JournalPostItem {
    return {
      slug: '',
      title: '',
      subtitle: '',
      category,
      tags: [],
      bodyMarkdown: '',
      coverImageUrl: null,
      gallery: null,
      tripMeta: null,
      status: 'draft',
    };
  }

  private emptyProject(): ProjectItem {
    return {
      slug: '',
      title: '',
      summary: '',
      bodyMarkdown: '',
      techStack: [],
      repoUrl: null,
      liveUrl: null,
      coverImageUrl: null,
      featured: false,
      status: 'draft',
      year: new Date().getFullYear(),
    };
  }

  private showToast(message: string): void {
    this.toast.set(message);
    setTimeout(() => {
      if (this.toast() === message) {
        this.toast.set(null);
      }
    }, 5000);
  }
}
