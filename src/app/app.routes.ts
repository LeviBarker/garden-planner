import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { BedsComponent } from './pages/beds/beds.component';
import { PlantsComponent } from './pages/plants/plants.component';
import { TasksComponent } from './pages/tasks/tasks.component';
import { JournalComponent } from './pages/journal/journal.component';
import { SettingsComponent } from './pages/settings/settings.component';

export const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
    title: 'Overview — Verdant Garden Planner',
  },
  {
    path: 'beds',
    component: BedsComponent,
    title: 'Garden Beds — Verdant',
  },
  {
    path: 'plants',
    component: PlantsComponent,
    title: 'Plant Catalog — Verdant',
  },
  {
    path: 'tasks',
    component: TasksComponent,
    title: 'Care Tasks — Verdant',
  },
  {
    path: 'journal',
    component: JournalComponent,
    title: 'Journal & Harvests — Verdant',
  },
  {
    path: 'settings',
    component: SettingsComponent,
    title: 'Firebase & Settings — Verdant',
  },
  { path: '**', redirectTo: '' },
];
