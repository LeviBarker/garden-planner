import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FirebaseService } from '../services/firebase.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-auth-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatTabsModule,
    MatSnackBarModule,
  ],
  template: `
    <h2 mat-dialog-title class="font-display">
      @if (firebase.currentUser()) {
        Your Garden Account
      } @else {
        Firebase Sync
      }
    </h2>

    <mat-dialog-content class="auth-body">
      @if (!firebase.configured) {
        <div class="demo-callout">
          <mat-icon>offline_bolt</mat-icon>
          <div>
            <strong>Running in Local Demo Mode</strong>
            <p>
              Add your Firebase web config in <code>src/environments/environment.ts</code>
              to enable Email/Password, Google Sign-In, and real-time Cloud Firestore sync.
              All changes are currently saved safely in your browser.
            </p>
          </div>
        </div>
        <div class="setup-steps">
          <p><strong>Quick setup commands:</strong></p>
          <pre>npx -y firebase-tools&#64;latest apps:sdkconfig WEB &lt;APP_ID&gt;
npx -y firebase-tools&#64;latest deploy --only firestore,auth</pre>
        </div>
      } @else if (firebase.currentUser(); as user) {
        <div class="signed-in-card">
          <div class="user-avatar">
            <mat-icon>person</mat-icon>
          </div>
          <div>
            <div class="user-name">{{ user.displayName || (user.isAnonymous ? 'Guest Gardener' : 'Gardener') }}</div>
            <div class="user-email">{{ user.email || 'Anonymous Firebase session' }}</div>
          </div>
        </div>
        <p class="sync-note">
          <mat-icon>cloud_done</mat-icon>
          Beds, custom plants, care tasks, and journal entries sync live to Firestore under your account.
        </p>
      } @else {
        <mat-tab-group dynamicHeight>
          <mat-tab label="Sign In">
            <form class="auth-form" (ngSubmit)="submitSignIn()">
              <mat-form-field appearance="outline">
                <mat-label>Email</mat-label>
                <input matInput type="email" name="loginEmail" [(ngModel)]="email" required />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Password</mat-label>
                <input matInput type="password" name="loginPassword" [(ngModel)]="password" required />
              </mat-form-field>
              @if (errorMsg()) {
                <div class="auth-error">{{ errorMsg() }}</div>
              }
              <button mat-flat-button type="submit" [disabled]="loading()">
                {{ loading() ? 'Signing in…' : 'Sign In with Email' }}
              </button>
            </form>
          </mat-tab>

          <mat-tab label="Create Account">
            <form class="auth-form" (ngSubmit)="submitSignUp()">
              <mat-form-field appearance="outline">
                <mat-label>Display Name</mat-label>
                <input matInput type="text" name="displayName" [(ngModel)]="displayName" required />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Email</mat-label>
                <input matInput type="email" name="signupEmail" [(ngModel)]="email" required />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Password (6+ chars)</mat-label>
                <input matInput type="password" name="signupPassword" [(ngModel)]="password" required minlength="6" />
              </mat-form-field>
              @if (errorMsg()) {
                <div class="auth-error">{{ errorMsg() }}</div>
              }
              <button mat-flat-button type="submit" [disabled]="loading()">
                {{ loading() ? 'Creating…' : 'Create Account' }}
              </button>
            </form>
          </mat-tab>
        </mat-tab-group>

        <div class="divider"><span>or</span></div>

        <div class="alt-providers">
          <button mat-stroked-button type="button" (click)="signInGoogle()" [disabled]="loading()">
            <mat-icon>login</mat-icon>
            Continue with Google
          </button>
          <button mat-stroked-button type="button" (click)="signInGuest()" [disabled]="loading()">
            <mat-icon>person_outline</mat-icon>
            Continue as Guest
          </button>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      @if (!firebase.configured) {
        <button mat-stroked-button type="button" (click)="goToSettings()">Open Setup Guide</button>
      }
      @if (firebase.currentUser()) {
        <button mat-stroked-button color="warn" type="button" (click)="signOut()">Sign Out</button>
      }
      <button mat-flat-button mat-dialog-close type="button">Done</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .auth-body {
      min-width: 300px;
      padding-top: 8px !important;
    }
    .demo-callout {
      display: flex;
      gap: 12px;
      padding: 14px;
      border-radius: 12px;
      background: var(--brand-amber-soft);
      color: #6f4b10;
      font-size: 0.88rem;
      mat-icon { color: var(--brand-amber); flex-shrink: 0; margin-top: 2px; }
      p { margin: 4px 0 0; line-height: 1.45; }
      code {
        background: rgba(255,255,255,0.7);
        padding: 1px 5px;
        border-radius: 4px;
        font-size: 0.82rem;
      }
    }
    .setup-steps {
      margin-top: 14px;
      font-size: 0.84rem;
      color: var(--text-secondary);
      p { margin: 0 0 6px; }
      pre {
        margin: 0;
        padding: 10px 12px;
        border-radius: 8px;
        background: #232d25;
        color: #e4ede6;
        font-size: 0.76rem;
        overflow-x: auto;
      }
    }
    .signed-in-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px;
      border-radius: 12px;
      background: var(--brand-primary-soft);
      .user-avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--brand-primary);
        color: #fff;
        display: grid;
        place-items: center;
      }
      .user-name { font-weight: 700; color: var(--text-primary); }
      .user-email { font-size: 0.82rem; color: var(--text-secondary); }
    }
    .sync-note {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 14px 0 0;
      font-size: 0.86rem;
      color: var(--text-secondary);
      mat-icon { color: var(--brand-primary); font-size: 18px; width: 18px; height: 18px; margin-top: 2px; }
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 14px;
    }
    .auth-error {
      color: var(--brand-danger);
      font-size: 0.82rem;
      margin-bottom: 8px;
    }
    .divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 16px 0 12px;
      color: var(--text-muted);
      font-size: 0.8rem;
      &::before, &::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--border-subtle);
      }
    }
    .alt-providers {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
  `],
})
export class AuthDialogComponent {
  readonly firebase = inject(FirebaseService);
  private readonly dialogRef = inject(MatDialogRef<AuthDialogComponent>);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  email = '';
  password = '';
  displayName = '';
  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  async submitSignIn(): Promise<void> {
    if (!this.email || !this.password) return;
    this.loading.set(true);
    this.errorMsg.set(null);
    try {
      await this.firebase.signInEmail(this.email, this.password);
      this.snackBar.open('Signed in to Firebase', 'OK', { duration: 2500 });
      this.dialogRef.close();
    } catch (err: unknown) {
      this.errorMsg.set(this.friendlyError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async submitSignUp(): Promise<void> {
    if (!this.email || !this.password || !this.displayName) return;
    this.loading.set(true);
    this.errorMsg.set(null);
    try {
      await this.firebase.signUpEmail(this.email, this.password, this.displayName);
      this.snackBar.open('Account created & synced', 'OK', { duration: 2500 });
      this.dialogRef.close();
    } catch (err: unknown) {
      this.errorMsg.set(this.friendlyError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async signInGoogle(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    try {
      await this.firebase.signInWithGoogle();
      this.dialogRef.close();
    } catch (err: unknown) {
      this.errorMsg.set(this.friendlyError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async signInGuest(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    try {
      await this.firebase.signInGuest();
      this.dialogRef.close();
    } catch (err: unknown) {
      this.errorMsg.set(this.friendlyError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async signOut(): Promise<void> {
    await this.firebase.signOutUser();
    this.snackBar.open('Signed out', 'OK', { duration: 2200 });
    this.dialogRef.close();
  }

  goToSettings(): void {
    this.dialogRef.close();
    this.router.navigateByUrl('/settings');
  }

  private friendlyError(err: unknown): string {
    const msg = err instanceof Error ? err.message : 'Authentication failed.';
    return msg.replace(/^Firebase:\s*/i, '');
  }
}
