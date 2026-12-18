import { Routes } from '@angular/router';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · Vibes',
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'dashboard',
    title: 'Overview · Vibes',
    loadComponent: () =>
      import('./pages/overview.page').then((m) => m.OverviewPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/videos',
    title: 'Videos · Vibes',
    loadComponent: () =>
      import('./pages/dashboard.page').then((m) => m.DashboardPage),
    canActivate: [authGuard],
  },
  { path: 'dashboard/saved', title: 'Saved · Vibes', data: { collection: 'saved' }, loadComponent: () => import('./pages/dashboard.page').then(m => m.DashboardPage), canActivate: [authGuard] },
  {
    path: 'dashboard/libraries',
    title: 'Media Libraries · Vibes',
    loadComponent: () =>
      import('./pages/libraries.page').then((m) => m.LibrariesPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/settings',
    title: 'Settings · Vibes',
    loadComponent: () =>
      import('./pages/settings.page').then((m) => m.SettingsPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/categories',
    title: 'Categories · Vibes',
    loadComponent: () =>
      import('./pages/categories.page').then((m) => m.CategoriesPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/tags',
    title: 'Tags · Vibes',
    loadComponent: () => import('./pages/tags.page').then((m) => m.TagsPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/users',
    title: 'Users · Vibes',
    loadComponent: () => import('./pages/users.page').then((m) => m.UsersPage),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/analytics',
    title: 'Analytics · Vibes',
    loadComponent: () =>
      import('./pages/analytics.page').then((m) => m.AnalyticsPage),
    canActivate: [authGuard],
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' },
];
