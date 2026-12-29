import { Component, Input, OnChanges, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { JournalPostItem } from 'zeno-ui';
import { ContentService } from '../services/content.service';

type JournalKind = 'tech' | 'travel' | 'all';
type JournalFilter = 'all' | 'tech' | 'travel';

@Component({
  selector: 'app-journal-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container">
      <header class="page-header">
        <div class="header-top">
          <div>
            <span class="mono-label">{{ headerEyebrow() }}</span>
            <h1>{{ headerTitle() }}</h1>
            <p class="lead">{{ headerLead() }}</p>
          </div>
          <div class="journal-switcher">
            @if (mode() === 'tech') {
              <a routerLink="/travel-journal" class="btn">Switch to Travel Journal →</a>
            } @else if (mode() === 'travel') {
              <a routerLink="/tech-journal" class="btn">Switch to Tech Journal →</a>
            }
          </div>
        </div>
      </header>

      @if (mode() === 'all') {
        <div class="filters" role="tablist" aria-label="Journal filter">
          @for (tab of tabs; track tab.value) {
            <button
              type="button"
              role="tab"
              class="filter-tab"
              [class.active]="activeTab() === tab.value"
              [attr.aria-selected]="activeTab() === tab.value"
              (click)="activeTab.set(tab.value)"
            >
              {{ tab.label }}
            </button>
          }
        </div>
      }

      @if (availableTags().length > 0) {
        <div class="tag-bar">
          <button
            type="button"
            class="tag-pill"
            [class.active]="selectedTag() === 'All'"
            (click)="selectedTag.set('All')"
          >
            All tags
          </button>
          @for (tag of availableTags(); track tag) {
            <button
              type="button"
              class="tag-pill"
              [class.active]="selectedTag() === tag"
              (click)="selectedTag.set(tag)"
            >
              #{{ tag }}
            </button>
          }
        </div>
      }

      @if (loading()) {
        <div class="empty-panel">Loading journal entries…</div>
      } @else if (filteredPosts().length === 0) {
        <div class="empty-panel">
          No published entries in this journal yet. Add one anytime in
          <a routerLink="/admin">/admin</a>.
        </div>
      } @else {
        <div class="posts-grid">
          @for (post of filteredPosts(); track post.slug) {
            <a [routerLink]="postLink(post)" class="surface-card interactive post-card">
              @if (post.coverImageUrl) {
                <img [src]="post.coverImageUrl" [alt]="post.title" class="cover" loading="lazy" />
              }
              <div class="post-body">
                <div class="meta">
                  <span class="pill accent">{{ categoryLabel(post.category) }}</span>
                  @if (post.tripMeta?.country) {
                    <span class="mono-meta">
                      ● {{ post.tripMeta?.region ? post.tripMeta?.region + ', ' : '' }}{{ post.tripMeta?.country }}
                    </span>
                  }
                  @if (post.tripMeta?.dates) {
                    <span class="mono-meta">{{ post.tripMeta?.dates }}</span>
                  }
                </div>
                <h2>{{ post.title }}</h2>
                <p class="subtitle">{{ post.subtitle }}</p>
                @if (post.tags.length > 0) {
                  <div class="tags">
                    @for (tag of post.tags.slice(0, 4); track tag) {
                      <span class="pill">#{{ tag }}</span>
                    }
                  </div>
                }
              </div>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .page-header {
      margin-bottom: 1.5rem;
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .page-header h1 {
      margin: 0.4rem 0 0.45rem;
      font-size: 2.2rem;
      letter-spacing: -0.025em;
    }

    .lead {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.12rem;
      color: var(--text-secondary);
      max-width: 640px;
    }

    .filters,
    .tag-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-bottom: 1.25rem;
    }

    .filter-tab,
    .tag-pill {
      padding: 0.36rem 0.8rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-size: 0.84rem;
      font-weight: 500;
      cursor: pointer;
    }

    .tag-pill {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      padding: 0.28rem 0.68rem;
    }

    .filter-tab.active,
    .tag-pill.active {
      background: var(--accent-primary);
      border-color: var(--accent-primary);
      color: #ecf1ee;
    }

    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 1.2rem;
    }

    .post-card {
      overflow: hidden;
      display: flex;
      flex-direction: column;
      color: inherit;
      text-decoration: none;
    }

    .post-card:hover {
      text-decoration: none;
    }

    .cover {
      width: 100%;
      height: 190px;
      object-fit: cover;
      border-bottom: 1px solid var(--border-subtle);
    }

    .post-body {
      padding: 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      flex: 1;
    }

    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .mono-meta {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      color: var(--text-secondary);
    }

    h2 {
      margin: 0.1rem 0 0;
      font-size: 1.2rem;
      letter-spacing: -0.015em;
    }

    .subtitle {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1rem;
      color: var(--text-secondary);
      flex: 1;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-top: 0.4rem;
    }
  `,
})
export class JournalListComponent implements OnInit, OnChanges {
  @Input() journalKind: JournalKind = 'all';

  private readonly content = inject(ContentService);

  readonly tabs: Array<{ label: string; value: JournalFilter }> = [
    { label: 'All Journals', value: 'all' },
    { label: 'Tech Projects', value: 'tech' },
    { label: 'Travel', value: 'travel' },
  ];

  readonly mode = signal<JournalKind>('all');
  readonly loading = signal(true);
  readonly posts = signal<JournalPostItem[]>([]);
  readonly activeTab = signal<JournalFilter>('all');
  readonly selectedTag = signal('All');

  readonly headerEyebrow = computed(() => {
    const m = this.mode();
    if (m === 'tech') return 'TECHNOLOGY PROJECTS JOURNAL';
    if (m === 'travel') return 'TRAVEL JOURNAL';
    return 'JOURNALS';
  });

  readonly headerTitle = computed(() => {
    const m = this.mode();
    if (m === 'tech') return 'Tech Projects Journal';
    if (m === 'travel') return 'Travel Journal';
    return 'Tech & Travel Journals';
  });

  readonly headerLead = computed(() => {
    const m = this.mode();
    if (m === 'tech') {
      return 'Build logs, AI-assisted development notes, modernization experiments, and lessons learned while shipping.';
    }
    if (m === 'travel') {
      return 'Trip write-ups, favorite places, restaurants, and photo stories from around the world.';
    }
    return 'Two journals: technology project build logs and travel field notes.';
  });

  readonly scopedPosts = computed(() => {
    const m = this.mode();
    const list = this.posts();
    if (m === 'tech') {
      return list.filter((p) => p.category === 'tech' || p.category === 'engineering');
    }
    if (m === 'travel') {
      return list.filter((p) => p.category === 'travel');
    }
    const tab = this.activeTab();
    if (tab === 'tech') {
      return list.filter((p) => p.category === 'tech' || p.category === 'engineering');
    }
    if (tab === 'travel') {
      return list.filter((p) => p.category === 'travel');
    }
    return list;
  });

  readonly availableTags = computed(() => {
    const set = new Set<string>();
    for (const p of this.scopedPosts()) {
      for (const tag of p.tags ?? []) {
        set.add(tag);
      }
    }
    return Array.from(set).sort();
  });

  readonly filteredPosts = computed(() => {
    const tag = this.selectedTag();
    const list = this.scopedPosts();
    if (tag === 'All') return list;
    return list.filter((p) => p.tags?.includes(tag));
  });

  ngOnChanges(): void {
    this.mode.set(this.journalKind || 'all');
    this.selectedTag.set('All');
  }

  async ngOnInit(): Promise<void> {
    this.mode.set(this.journalKind || 'all');
    try {
      this.posts.set(await this.content.getPublishedJournalPosts());
    } catch {
      // Graceful fallback
    } finally {
      this.loading.set(false);
    }
  }

  postLink(post: JournalPostItem): string[] {
    if (post.category === 'travel') {
      return ['/travel-journal', post.slug];
    }
    if (post.category === 'tech' || post.category === 'engineering') {
      return ['/tech-journal', post.slug];
    }
    return ['/journal', post.slug];
  }

  categoryLabel(category: JournalPostItem['category']): string {
    if (category === 'travel') return 'Travel';
    if (category === 'tech' || category === 'engineering') return 'Tech Projects';
    return 'Journal';
  }
}
