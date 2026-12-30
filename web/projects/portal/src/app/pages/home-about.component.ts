import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { JournalPostItem, ProjectItem } from 'zeno-ui';
import { ABOUT_PROFILE } from '../data/profile-seed.data';
import { ContentService } from '../services/content.service';
import { DrawerStateService } from '../services/drawer-state.service';

@Component({
  selector: 'app-home-about',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container">
      <!-- Hero / Bio -->
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="mono-label">{{ profile.location.toUpperCase() }}</span>
            <h1 class="hero-title">{{ profile.name }}</h1>
            <p class="hero-headline">{{ profile.headline }}</p>

            <div class="hero-bio">
              @for (paragraph of profile.blurb; track paragraph) {
                <p>{{ paragraph }}</p>
              }
            </div>

            <div class="hero-actions">
              <button type="button" class="btn primary" (click)="drawer.open()">
                Ask Zeno <span class="kbd">⌘K</span>
              </button>
              <a routerLink="/projects" class="btn">Projects</a>
              <a routerLink="/tech-journal" class="btn">Tech Journal</a>
              <a routerLink="/travel-journal" class="btn">Travel Journal</a>
              <a [href]="profile.links.linkedin" target="_blank" rel="noopener noreferrer" class="btn ghost">
                LinkedIn ↗
              </a>
              <a [href]="profile.links.github" target="_blank" rel="noopener noreferrer" class="btn ghost">
                GitHub ↗
              </a>
            </div>
          </div>

          <figure class="hero-portrait">
            <img
              [src]="profile.portrait"
              [alt]="profile.portraitAlt"
              width="320"
              height="380"
              loading="eager"
            />
            <figcaption>{{ profile.portraitCredit }}</figcaption>
          </figure>
        </div>
      </section>

      <!-- Focus Areas -->
      <section class="section">
        <div class="section-heading">
          <h2>Focus Areas</h2>
          <span class="mono-dim">CURRENT EXPLORATIONS</span>
        </div>
        <div class="focus-grid">
          @for (area of profile.focusAreas; track area.title) {
            <div class="surface-card focus-card">
              <h3>{{ area.title }}</h3>
              <p>{{ area.description }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Featured Projects -->
      <section class="section">
        <div class="section-heading">
          <h2>Featured Projects</h2>
          <a routerLink="/projects" class="mono-link">All projects →</a>
        </div>

        @if (loading()) {
          <div class="skeleton-grid">
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
          </div>
        } @else if (featuredProjects().length === 0) {
          <div class="empty-panel">
            No featured projects published yet. Publish or seed projects in
            <a routerLink="/admin">/admin</a> to display them here.
          </div>
        } @else {
          <div class="card-grid">
            @for (project of featuredProjects(); track project.slug) {
              <a [routerLink]="['/projects', project.slug]" class="surface-card interactive project-tile">
                <div class="tile-meta">
                  <span class="pill accent">Featured</span>
                  <span class="mono-dim">{{ project.year }}</span>
                </div>
                <h3>{{ project.title }}</h3>
                <p>{{ project.summary }}</p>
                <div class="project-meta-rows">
                  @if ((project.languages?.length ?? 0) > 0) {
                    <div class="tags">
                      <span class="meta-k">Lang:</span>
                      @for (lang of project.languages ?? []; track lang) {
                        <span class="pill">{{ lang }}</span>
                      }
                    </div>
                  }
                  @if ((project.platforms?.length ?? 0) > 0) {
                    <div class="tags">
                      <span class="meta-k">Platforms:</span>
                      @for (platform of project.platforms ?? []; track platform) {
                        <span class="pill accent">{{ platform }}</span>
                      }
                    </div>
                  }
                </div>
              </a>
            }
          </div>
        }
      </section>

      <!-- Dual Journals Preview -->
      <section class="section dual-journals">
        <div>
          <div class="section-heading">
            <h2>Tech Projects Journal</h2>
            <a routerLink="/tech-journal" class="mono-link">All tech notes →</a>
          </div>

          @if (loading()) {
            <div class="skeleton-card"></div>
          } @else if (latestTechPosts().length === 0) {
            <div class="empty-panel">
              No tech journal entries published yet. Add build logs &amp; engineering notes in
              <a routerLink="/admin">/admin</a>.
            </div>
          } @else {
            <div class="journal-list">
              @for (post of latestTechPosts(); track post.slug) {
                <a [routerLink]="['/tech-journal', post.slug]" class="surface-card interactive journal-row">
                  <div class="journal-info">
                    <div class="tile-meta">
                      <span class="pill accent">Tech Projects</span>
                      @for (tag of post.tags.slice(0, 2); track tag) {
                        <span class="mono-dim">#{{ tag }}</span>
                      }
                    </div>
                    <h3>{{ post.title }}</h3>
                    <p class="subtitle">{{ post.subtitle }}</p>
                  </div>
                  @if (post.coverImageUrl) {
                    <img [src]="post.coverImageUrl" [alt]="post.title" class="journal-thumb" loading="lazy" />
                  }
                </a>
              }
            </div>
          }
        </div>

        <div>
          <div class="section-heading">
            <h2>Travel Journal</h2>
            <a routerLink="/travel-journal" class="mono-link">All trips →</a>
          </div>

          @if (loading()) {
            <div class="skeleton-card"></div>
          } @else if (latestTravelPosts().length === 0) {
            <div class="empty-panel">
              No travel journal entries published yet. Add trip stories &amp; photos in
              <a routerLink="/admin">/admin</a>.
            </div>
          } @else {
            <div class="journal-list">
              @for (post of latestTravelPosts(); track post.slug) {
                <a [routerLink]="['/travel-journal', post.slug]" class="surface-card interactive journal-row">
                  <div class="journal-info">
                    <div class="tile-meta">
                      <span class="pill accent">Travel</span>
                      @if (post.tripMeta?.country) {
                        <span class="mono-dim">
                          {{ post.tripMeta?.region ? post.tripMeta?.region + ', ' : '' }}{{ post.tripMeta?.country }}
                        </span>
                      }
                      @if (post.tripMeta?.dates) {
                        <span class="mono-dim">{{ post.tripMeta?.dates }}</span>
                      }
                    </div>
                    <h3>{{ post.title }}</h3>
                    <p class="subtitle">{{ post.subtitle }}</p>
                  </div>
                  @if (post.coverImageUrl) {
                    <img [src]="post.coverImageUrl" [alt]="post.title" class="journal-thumb" loading="lazy" />
                  }
                </a>
              }
            </div>
          }
        </div>
      </section>

      <!-- Background & Interests -->
      <section class="section background-grid">
        <div class="surface-card info-panel">
          <span class="mono-label">EXPERIENCE &amp; EDUCATION</span>
          @for (role of profile.experience; track role.org) {
            <div class="cred-row">
              <strong>{{ role.title }}</strong>
              <span class="mono-dim">{{ role.org }} · Current</span>
            </div>
          }
          @for (ed of profile.education; track ed.school) {
            <div class="cred-row">
              <strong>{{ ed.school }}</strong>
              <span class="cred-sub">{{ ed.credential }} ({{ ed.year }})</span>
            </div>
          }
        </div>

        <div class="surface-card info-panel">
          <span class="mono-label">OUTSIDE WORK</span>
          <h3>Interests</h3>
          <div class="tags">
            @for (item of profile.interests; track item) {
              <span class="pill">{{ item }}</span>
            }
          </div>
        </div>
      </section>
    </div>
  `,
  styles: `
    .hero {
      padding: 2rem 0 3rem;
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: 3rem;
    }

    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 260px;
      gap: 2.25rem;
      align-items: start;
    }

    .hero-portrait {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .hero-portrait img {
      width: 100%;
      aspect-ratio: 4 / 5;
      object-fit: cover;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      display: block;
    }

    .hero-portrait figcaption {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      color: var(--text-secondary);
      text-align: right;
    }

    @media (max-width: 820px) {
      .hero-grid {
        grid-template-columns: 1fr;
      }

      .hero-portrait {
        order: -1;
        max-width: 220px;
      }

      .hero-portrait figcaption {
        text-align: left;
      }
    }

    .hero-title {
      margin: 0.5rem 0 0.4rem;
      font-size: clamp(2.25rem, 5vw, 3.4rem);
      letter-spacing: -0.03em;
      line-height: 1.08;
    }

    .hero-headline {
      margin: 0 0 1.35rem;
      font-family: var(--font-mono);
      font-size: 0.88rem;
      color: var(--accent-bright);
    }

    .hero-bio {
      margin: 0 0 1.75rem;
      max-width: 700px;
      font-family: var(--font-serif);
      font-size: 1.15rem;
      line-height: 1.7;
      color: var(--text-secondary);
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .hero-bio p {
      margin: 0;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .btn.ghost {
      background: transparent;
      font-family: var(--font-mono);
      font-size: 0.8rem;
    }

    .kbd {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      padding: 0.1rem 0.35rem;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.14);
    }

    .section {
      margin-bottom: 3.25rem;
    }

    .mono-link {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: var(--accent-bright);
    }

    .focus-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 0.9rem;
    }

    .focus-card {
      padding: 1.15rem;
    }

    .focus-card h3 {
      margin: 0 0 0.4rem;
      font-size: 1rem;
    }

    .focus-card p {
      margin: 0;
      font-size: 0.88rem;
      color: var(--text-secondary);
      line-height: 1.5;
    }

    .card-grid,
    .skeleton-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1rem;
    }

    .dual-journals {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.75rem;
      align-items: start;
    }

    .background-grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 1.15rem;
    }

    @media (max-width: 860px) {
      .dual-journals,
      .background-grid {
        grid-template-columns: 1fr;
      }
    }

    .info-panel {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .info-panel h3 {
      margin: 0;
      font-size: 1.05rem;
    }

    .cred-row {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px solid var(--border-subtle);
    }

    .cred-row:last-child {
      padding-bottom: 0;
      border-bottom: none;
    }

    .cred-sub {
      font-size: 0.86rem;
      color: var(--text-secondary);
    }

    .project-tile {
      display: flex;
      flex-direction: column;
      padding: 1.25rem;
      color: inherit;
      text-decoration: none;
    }

    .project-tile:hover {
      text-decoration: none;
    }

    .tile-meta {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      margin-bottom: 0.55rem;
      flex-wrap: wrap;
    }

    .mono-dim {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      color: var(--text-secondary);
    }

    .project-tile h3,
    .journal-row h3 {
      margin: 0 0 0.4rem;
      font-size: 1.08rem;
      letter-spacing: -0.015em;
    }

    .project-tile p {
      margin: 0 0 1rem;
      font-size: 0.9rem;
      color: var(--text-secondary);
      flex: 1;
    }

    .project-meta-rows {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .meta-k {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      color: var(--text-secondary);
      align-self: center;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .journal-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .journal-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 1.1rem 1.2rem;
      color: inherit;
      text-decoration: none;
    }

    .journal-row:hover {
      text-decoration: none;
    }

    .subtitle {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 0.96rem;
      color: var(--text-secondary);
    }

    .journal-thumb {
      width: 96px;
      height: 68px;
      border-radius: var(--radius-sm);
      object-fit: cover;
      border: 1px solid var(--border-subtle);
      flex-shrink: 0;
    }

    .skeleton-card {
      height: 150px;
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      opacity: 0.6;
    }
  `,
})
export class HomeAboutComponent implements OnInit {
  private readonly content = inject(ContentService);
  readonly drawer = inject(DrawerStateService);

  readonly profile = ABOUT_PROFILE;
  readonly loading = signal(true);
  readonly featuredProjects = signal<ProjectItem[]>([]);
  readonly allPublishedPosts = signal<JournalPostItem[]>([]);

  readonly latestTechPosts = computed(() =>
    this.allPublishedPosts()
      .filter((p) => p.category === 'tech' || p.category === 'engineering')
      .slice(0, 3)
  );

  readonly latestTravelPosts = computed(() =>
    this.allPublishedPosts()
      .filter((p) => p.category === 'travel')
      .slice(0, 3)
  );

  async ngOnInit(): Promise<void> {
    try {
      const [projects, posts] = await Promise.all([
        this.content.getPublishedProjects(true),
        this.content.getPublishedJournalPosts(20),
      ]);
      this.featuredProjects.set(projects.slice(0, 4));
      this.allPublishedPosts.set(posts);
    } catch {
      // Allow home page to render gracefully before Firestore indexes/data are populated
    } finally {
      this.loading.set(false);
    }
  }
}
