import { Routes } from '@angular/router';
import { ownerAuthGuard } from './guards/owner-auth.guard';
import { AdminLoginComponent } from './pages/admin-login.component';
import { AdminShellComponent } from './pages/admin-shell.component';
import { HomeAboutComponent } from './pages/home-about.component';
import { JournalDetailComponent } from './pages/journal-detail.component';
import { JournalListComponent } from './pages/journal-list.component';
import { NotFoundComponent } from './pages/not-found.component';
import { ProjectDetailComponent } from './pages/project-detail.component';
import { ProjectsListComponent } from './pages/projects-list.component';

const SITE = 'Dylan Perry';

export const routes: Routes = [
  { path: '', component: HomeAboutComponent, title: `${SITE} — Engineering Portfolio & Journals` },
  { path: 'projects', component: ProjectsListComponent, title: `Projects · ${SITE}` },
  { path: 'projects/:slug', component: ProjectDetailComponent, title: `Project · ${SITE}` },
  {
    path: 'tech-journal',
    component: JournalListComponent,
    data: { journalKind: 'tech' },
    title: `Tech Projects Journal · ${SITE}`,
  },
  {
    path: 'tech-journal/:slug',
    component: JournalDetailComponent,
    data: { journalKind: 'tech' },
    title: `Tech Journal · ${SITE}`,
  },
  {
    path: 'travel-journal',
    component: JournalListComponent,
    data: { journalKind: 'travel' },
    title: `Travel Journal · ${SITE}`,
  },
  {
    path: 'travel-journal/:slug',
    component: JournalDetailComponent,
    data: { journalKind: 'travel' },
    title: `Travel Journal · ${SITE}`,
  },
  {
    path: 'journal',
    component: JournalListComponent,
    data: { journalKind: 'all' },
    title: `Journals · ${SITE}`,
  },
  { path: 'journal/:slug', component: JournalDetailComponent, title: `Journal · ${SITE}` },
  { path: 'admin/login', component: AdminLoginComponent, title: `Admin Sign In · ${SITE}` },
  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [ownerAuthGuard],
    title: `Admin Studio · ${SITE}`,
  },
  { path: '**', component: NotFoundComponent, title: `Not Found · ${SITE}` },
];
