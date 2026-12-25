import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FirebaseService } from '../../services/firebase.service';
import { GardenStoreService } from '../../services/garden-store.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Settings & Firebase</h1>
          <p>Manage your gardener profile, backup data, and connect Cloud Firestore sync.</p>
        </div>
      </header>

      <div class="settings-grid">
        <section class="settings-card surface-card">
          <h2>Gardener Profile</h2>
          <p class="card-sub">Personalize your dashboard greeting and growing zone.</p>
          <form class="profile-form" (ngSubmit)="saveProfile()">
            <mat-form-field appearance="outline">
              <mat-label>Display Name</mat-label>
              <input matInput name="displayName" [(ngModel)]="displayName" maxlength="80" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Hardiness Zone (e.g. 8b)</mat-label>
              <input matInput name="zone" [(ngModel)]="zone" maxlength="20" />
            </mat-form-field>
            <button mat-flat-button type="submit">Save Profile</button>
          </form>
        </section>

        <section class="settings-card surface-card">
          <h2>Firebase Cloud Connection</h2>
          <div class="status-banner" [class.live]="firebase.configured">
            <mat-icon>{{ firebase.configured ? 'cloud_done' : 'offline_bolt' }}</mat-icon>
            <div>
              <strong>{{ firebase.configured ? 'Firebase Configured' : 'Local Demo Mode Active' }}</strong>
              <p>
                @if (firebase.configured) {
                  Connected to your Firebase project. Sign in to sync beds, tasks, and journal entries across devices.
                } @else {
                  Changes persist in browser localStorage until you add your Firebase web config to
                  <code>src/environments/environment.ts</code>.
                }
              </p>
            </div>
          </div>

          <div class="setup-code">
            <div class="code-label">Deploy Firestore Rules, Indexes & Hosting</div>
            <pre>npx -y firebase-tools&#64;latest login
npx -y firebase-tools&#64;latest use &lt;YOUR_PROJECT_ID&gt;
npx -y firebase-tools&#64;latest deploy --only firestore,auth
npm run build
npx -y firebase-tools&#64;latest deploy --only hosting</pre>
          </div>
        </section>

        <section class="settings-card surface-card span-full">
          <h2>Data Management</h2>
          <p class="card-sub">Export a JSON snapshot of your entire garden or restore the sample beds.</p>
          <div class="data-actions">
            <button mat-stroked-button type="button" (click)="exportJson()">
              <mat-icon>download</mat-icon>
              Export Garden JSON
            </button>
            <button mat-stroked-button type="button" (click)="resetDemo()" [disabled]="store.isCloudActive()">
              <mat-icon>restart_alt</mat-icon>
              Reset Local Demo Data
            </button>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }

    @media (max-width: 900px) {
      .settings-grid { grid-template-columns: 1fr; }
    }

    .span-full {
      grid-column: 1 / -1;
    }

    .settings-card {
      padding: 24px;
      h2 { font-size: 1.25rem; font-weight: 600; margin-bottom: 6px; }
      .card-sub { margin: 0 0 18px; font-size: 0.88rem; color: var(--text-secondary); }
    }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: flex-start;
      mat-form-field { width: 100%; }
    }

    .status-banner {
      display: flex;
      gap: 12px;
      padding: 14px;
      border-radius: 12px;
      background: var(--brand-amber-soft);
      color: #6f4b10;
      margin: 14px 0 16px;

      mat-icon { color: var(--brand-amber); flex-shrink: 0; margin-top: 2px; }
      p { margin: 4px 0 0; font-size: 0.85rem; line-height: 1.45; }
      code {
        background: rgba(255,255,255,0.7);
        padding: 1px 5px;
        border-radius: 4px;
        font-size: 0.8rem;
      }

      &.live {
        background: var(--brand-primary-soft);
        color: var(--brand-primary);
        mat-icon { color: var(--brand-primary); }
      }
    }

    .setup-code {
      .code-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--text-secondary);
        margin-bottom: 6px;
      }
      pre {
        margin: 0;
        padding: 12px 14px;
        border-radius: 10px;
        background: #232d25;
        color: #e4ede6;
        font-size: 0.78rem;
        overflow-x: auto;
        line-height: 1.55;
      }
    }

    .data-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
  `],
})
export class SettingsComponent {
  readonly firebase = inject(FirebaseService);
  readonly store = inject(GardenStoreService);
  private readonly snackBar = inject(MatSnackBar);

  displayName = this.store.profile().displayName;
  zone = this.store.profile().zone ?? '';

  async saveProfile(): Promise<void> {
    await this.store.updateProfile({
      displayName: this.displayName,
      zone: this.zone,
    });
    this.snackBar.open('Profile updated', 'OK', { duration: 2000 });
  }

  exportJson(): void {
    const data = this.store.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdant-garden-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open('Backup exported', 'OK', { duration: 2000 });
  }

  async resetDemo(): Promise<void> {
    if (!confirm('Reset local demo beds, tasks, and journal entries to defaults?')) return;
    await this.store.resetDemoData();
    this.snackBar.open('Demo data restored', 'OK', { duration: 2200 });
  }
}
