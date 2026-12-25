import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Overview — Verdant Garden Planner',
  },
  {
    path: 'beds',
    loadComponent: () =>
      import('./pages/beds/beds.component').then((m) => m.BedsComponent),
    title: 'Garden Beds — Verdant',
  },
  {
    path: 'plants',
    loadComponent: () =>
      import('./pages/plants/plants.component').then((m) => m.PlantsComponent),
    title: 'Plant Catalog — Verdant',
  },
  {
    path: 'tasks',
    loadComponent: () =>
      import('./pages/tasks/tasks.component').then((m) => m.TasksComponent),
    title: 'Care Tasks — Verdant',
  },
  {
    path: 'journal',
    loadComponent: () =>
      import('./pages/journal/journal.component').then((m) => m.JournalComponent),
    title: 'Journal & Harvests — Verdant',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./pages/settings/settings.component').then((m) => m.SettingsComponent),
    title: 'Firebase & Settings — Verdant',
  },
  { path: '**', redirectTo: '' },
];
