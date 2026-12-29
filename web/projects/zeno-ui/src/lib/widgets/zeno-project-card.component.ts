import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { ZenoNavigationEvent, ZenoProjectCardData } from '../models/zeno.models';

@Component({
  selector: 'lib-zeno-project-card',
  standalone: true,
  template: `
    <article
      class="project-card"
      (click)="openProject()"
      role="button"
      tabindex="0"
      (keydown.enter)="openProject()"
    >
      <div class="card-top">
        <span class="badge-type">PROJECT</span>
        @if (data.year) {
          <span class="year-mono">{{ data.year }}</span>
        }
      </div>

      <h4 class="title">{{ data.title }}</h4>
      <p class="summary">{{ data.summary }}</p>

      <div class="meta-groups">
        @if (displayLanguages().length > 0) {
          <div class="meta-row">
            <span class="meta-label">Languages</span>
            <div class="pill-list">
              @for (lang of displayLanguages(); track lang) {
                <span class="lang-pill">{{ lang }}</span>
              }
            </div>
          </div>
        }

        @if (displayPlatforms().length > 0) {
          <div class="meta-row">
            <span class="meta-label">Platforms</span>
            <div class="pill-list">
              @for (platform of displayPlatforms(); track platform) {
                <span class="platform-pill">{{ platform }}</span>
              }
            </div>
          </div>
        }
      </div>

      <div class="card-footer">
        <span class="read-link">View project →</span>
        <div class="ext-links" (click)="$event.stopPropagation()">
          @if (data.repoUrl) {
            <a [href]="data.repoUrl" target="_blank" rel="noopener noreferrer" class="ext-btn">GitHub ↗</a>
          }
          @if (data.liveUrl) {
            <a [href]="data.liveUrl" target="_blank" rel="noopener noreferrer" class="ext-btn primary">Live ↗</a>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    .project-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 1rem 1.15rem;
      cursor: pointer;
      transition: border-color 160ms ease, transform 160ms ease, background-color 160ms ease;
    }

    .project-card:hover {
      border-color: var(--accent-bright);
      background: var(--bg-elevated);
      transform: translateY(-1px);
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.45rem;
    }

    .badge-type {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      letter-spacing: 0.08em;
      color: var(--accent-bright);
      background: var(--accent-muted);
      padding: 0.15rem 0.5rem;
      border-radius: var(--radius-pill);
    }

    .year-mono {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--text-secondary);
    }

    .title {
      margin: 0 0 0.35rem;
      font-size: 1.05rem;
      font-weight: 600;
      letter-spacing: -0.015em;
      color: var(--text-primary);
    }

    .summary {
      margin: 0 0 0.85rem;
      font-size: 0.88rem;
      color: var(--text-secondary);
      line-height: 1.5;
    }

    .meta-groups {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 0.85rem;
    }

    .meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
    }

    .meta-label {
      font-family: var(--font-mono);
      font-size: 0.68rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-secondary);
      min-width: 72px;
    }

    .pill-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.32rem;
    }

    .lang-pill,
    .platform-pill {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      padding: 0.16rem 0.5rem;
      border-radius: var(--radius-sm);
    }

    .lang-pill {
      background: var(--bg-base);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
    }

    .platform-pill {
      background: var(--accent-muted);
      border: 1px solid var(--accent-primary);
      color: var(--accent-bright);
    }

    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding-top: 0.65rem;
      border-top: 1px solid var(--border-subtle);
    }

    .read-link {
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--accent-bright);
    }

    .ext-links {
      display: flex;
      gap: 0.45rem;
    }

    .ext-btn {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      padding: 0.25rem 0.55rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-base);
      color: var(--text-primary);
      text-decoration: none;
    }

    .ext-btn:hover {
      border-color: var(--accent-bright);
      color: var(--accent-bright);
      text-decoration: none;
    }

    .ext-btn.primary {
      background: var(--accent-primary);
      border-color: var(--accent-primary);
      color: #ecf1ee;
    }
  `,
})
export class ZenoProjectCardComponent {
  @Input({ required: true }) data!: ZenoProjectCardData;
  @Output() navigateToContent = new EventEmitter<ZenoNavigationEvent>();

  displayLanguages(): string[] {
    if (Array.isArray(this.data?.languages) && this.data.languages.length > 0) {
      return this.data.languages;
    }
    return this.data?.techStack ?? [];
  }

  displayPlatforms(): string[] {
    return Array.isArray(this.data?.platforms) ? this.data.platforms : [];
  }

  openProject(): void {
    if (this.data?.slug) {
      this.navigateToContent.emit({ type: 'project', slug: this.data.slug });
    }
  }
}
