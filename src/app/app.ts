import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { GardenStoreService } from './services/garden-store.service';
import { FirebaseService } from './services/firebase.service';
import { AuthDialogComponent } from './components/auth-dialog.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly dialog = inject(MatDialog);
  readonly store = inject(GardenStoreService);
  readonly firebase = inject(FirebaseService);

  readonly isMobile = toSignal(
    this.breakpointObserver.observe([Breakpoints.Handset, Breakpoints.TabletPortrait]).pipe(
      map((res) => res.matches)
    ),
    { initialValue: false }
  );

  readonly navItems: NavItem[] = [
    { label: 'Overview', route: '/', icon: 'space_dashboard', exact: true },
    { label: 'Garden Beds', route: '/beds', icon: 'grid_view' },
    { label: 'Plant Catalog', route: '/plants', icon: 'local_florist' },
    { label: 'Care Tasks', route: '/tasks', icon: 'water_drop' },
    { label: 'Journal', route: '/journal', icon: 'menu_book' },
    { label: 'Settings', route: '/settings', icon: 'tune' },
  ];

  readonly statusBadge = computed(() => {
    if (!this.firebase.configured) return { label: 'Local Demo', icon: 'offline_bolt', cloud: false };
    if (this.firebase.currentUser()) return { label: 'Synced', icon: 'cloud_done', cloud: true };
    return { label: 'Sign In', icon: 'cloud_off', cloud: false };
  });

  readonly currentMonthSeason = signal(this.computeSeason());

  openAuthDialog(): void {
    this.dialog.open(AuthDialogComponent, { width: '420px', maxWidth: '94vw' });
  }

  private computeSeason(): string {
    const m = new Date().getMonth();
    if (m >= 2 && m <= 4) return 'Spring Planting';
    if (m >= 5 && m <= 7) return 'Summer Growth';
    if (m >= 8 && m <= 10) return 'Autumn Harvest';
    return 'Winter Planning';
  }
}
