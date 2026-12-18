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
    loadComponent: () =>
      import('./workspace.component').then((m) => m.WorkspaceComponent),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        title: 'Overview · Vibes',
        loadComponent: () =>
          import('./pages/overview.page').then((m) => m.OverviewPage),
      },
      {
        path: 'videos',
        title: 'Videos · Vibes',
        loadComponent: () =>
          import('./pages/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'saved',
        title: 'Saved · Vibes',
        data: { collection: 'saved' },
        loadComponent: () =>
          import('./pages/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'libraries',
        title: 'Media Libraries · Vibes',
        loadComponent: () =>
          import('./pages/libraries.page').then((m) => m.LibrariesPage),
      },
      {
        path: 'settings',
        title: 'Settings · Vibes',
        loadComponent: () =>
          import('./pages/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'categories',
        title: 'Categories · Vibes',
        loadComponent: () =>
          import('./pages/categories.page').then((m) => m.CategoriesPage),
      },
      {
        path: 'tags',
        title: 'Tags · Vibes',
        loadComponent: () =>
          import('./pages/tags.page').then((m) => m.TagsPage),
      },
      {
        path: 'users',
        title: 'Users · Vibes',
        loadComponent: () =>
          import('./pages/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'analytics',
        title: 'Analytics · Vibes',
        loadComponent: () =>
          import('./pages/analytics.page').then((m) => m.AnalyticsPage),
      },
    ],
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' },
];
