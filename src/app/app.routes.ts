import { Routes } from '@angular/router';
import { AboutComponent } from './pages/about/about.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'about' },
  { path: 'about', loadComponent: (async() => (await import('./pages/about/about.component')).AboutComponent), title: 'About Me' },
  { path: 'resume', loadComponent: (async() => (await import('./pages/resume/resume.component')).ResumeComponent), title: 'Resume' },
  // { path: 'portfolio', component: PortfolioComponent, title: 'Portfolio' },
  // { path: 'blog', component: BlogComponent, title: 'Blog' },
  // { path: 'contact', component: ContactComponent, title: 'Contact' },
  // { path: '404', component: NotFoundComponent, title: 'Not Found' },
  { path: '**', redirectTo: '404' },
];
