import { Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import type { ZenoNavigationEvent, ZenoProjectCardData, ZenoWidgetBlock } from '../models/zeno.models';
import { ZenoProjectCardComponent } from './zeno-project-card.component';

type ProjectCarouselData = Extract<ZenoWidgetBlock, { type: 'project_carousel' }>['data'];

@Component({
  selector: 'lib-zeno-project-carousel',
  standalone: true,
  imports: [ZenoProjectCardComponent],
  template: `
    <section class="carousel-shell" (keydown.arrowleft)="prev()" (keydown.arrowright)="next()">
      <header class="carousel-header">
        <div>
          <span class="eyebrow">DFP-SHOWCASE PROJECTS</span>
          <h4 class="title">{{ data.title }}</h4>
        </div>

        @if (projects().length > 1) {
          <div class="nav-controls">
            <span class="counter">{{ currentIndex() + 1 }} / {{ projects().length }}</span>
            <button type="button" class="nav-btn" (click)="prev()" aria-label="Previous project">‹</button>
            <button type="button" class="nav-btn" (click)="next()" aria-label="Next project">›</button>
          </div>
        }
      </header>

      @if (activeProject(); as project) {
        <div class="slide-body">
          <lib-zeno-project-card
            [data]="project"
            (navigateToContent)="navigateToContent.emit($event)"
          />
        </div>
      }

      @if (projects().length > 1) {
        <div class="selector-strip" role="tablist" aria-label="Projects in carousel">
          @for (project of projects(); track project.slug + $index; let idx = $index) {
            <button
              type="button"
              role="tab"
              class="selector-pill"
              [class.active]="currentIndex() === idx"
              [attr.aria-selected]="currentIndex() === idx"
              (click)="goTo(idx)"
            >
              {{ project.title }}
            </button>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .carousel-shell {
      background: var(--bg-base);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .carousel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .eyebrow {
      font-family: var(--font-mono);
      font-size: 0.68rem;
      letter-spacing: 0.08em;
      color: var(--accent-bright);
      display: block;
    }

    .title {
      margin: 0.15rem 0 0;
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .nav-controls {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }

    .counter {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      color: var(--text-secondary);
      margin-right: 0.2rem;
    }

    .nav-btn {
      width: 28px;
      height: 28px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-size: 1rem;
      line-height: 1;
      cursor: pointer;
    }

    .nav-btn:hover {
      border-color: var(--accent-bright);
      color: var(--accent-bright);
    }

    .slide-body {
      width: 100%;
    }

    .selector-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }

    .selector-pill {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      padding: 0.22rem 0.55rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-secondary);
      cursor: pointer;
    }

    .selector-pill.active,
    .selector-pill:hover {
      border-color: var(--accent-bright);
      background: var(--accent-muted);
      color: var(--accent-bright);
    }
  `,
})
export class ZenoProjectCarouselComponent implements OnChanges {
  @Input({ required: true }) data!: ProjectCarouselData;
  @Output() navigateToContent = new EventEmitter<ZenoNavigationEvent>();

  readonly currentIndex = signal(0);

  ngOnChanges(): void {
    this.currentIndex.set(0);
  }

  projects(): ZenoProjectCardData[] {
    return Array.isArray(this.data?.projects) ? this.data.projects : [];
  }

  activeProject(): ZenoProjectCardData | null {
    const list = this.projects();
    if (list.length === 0) return null;
    const idx = Math.min(this.currentIndex(), list.length - 1);
    return list[idx] ?? null;
  }

  prev(): void {
    const total = this.projects().length;
    if (total <= 1) return;
    this.currentIndex.update((i) => (i - 1 + total) % total);
  }

  next(): void {
    const total = this.projects().length;
    if (total <= 1) return;
    this.currentIndex.update((i) => (i + 1) % total);
  }

  goTo(index: number): void {
    this.currentIndex.set(index);
  }
}
