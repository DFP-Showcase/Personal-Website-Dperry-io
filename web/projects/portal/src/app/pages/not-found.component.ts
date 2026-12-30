import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DrawerStateService } from '../services/drawer-state.service';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container narrow">
      <div class="surface-card not-found-card">
        <span class="mono-label">404 · PAGE NOT FOUND</span>
        <h1>Nothing at this path</h1>
        <p class="lead">
          That page may have moved or doesn’t exist yet. Try one of the sections below, or ask Zeno
          where to look.
        </p>
        <div class="actions">
          <a routerLink="/" class="btn primary">Home / About</a>
          <a routerLink="/projects" class="btn">Projects</a>
          <a routerLink="/tech-journal" class="btn">Tech Journal</a>
          <a routerLink="/travel-journal" class="btn">Travel Journal</a>
          <button type="button" class="btn" (click)="drawer.open()">Ask Zeno ⌘K</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .narrow {
      max-width: 680px;
      padding-top: 3rem;
    }

    .not-found-card {
      padding: 2.25rem;
    }

    h1 {
      margin: 0.45rem 0 0.75rem;
      font-size: clamp(1.8rem, 4vw, 2.3rem);
      letter-spacing: -0.025em;
    }

    .lead {
      margin: 0 0 1.5rem;
      color: var(--text-secondary);
      font-family: var(--font-serif);
      font-size: 1.08rem;
      line-height: 1.65;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
  `,
})
export class NotFoundComponent {
  readonly drawer = inject(DrawerStateService);
}
