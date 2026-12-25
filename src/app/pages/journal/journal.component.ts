import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  JOURNAL_TYPE_META,
  JournalEntry,
  JournalEntryType,
} from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { JournalDialogComponent } from './journal-dialog.component';

@Component({
  selector: 'app-journal',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Journal & Harvests</h1>
          <p>Capture seasonal observations, soil amendments, weather shifts, and harvest weights.</p>
        </div>
        <button mat-flat-button type="button" (click)="openNewEntry()">
          <mat-icon>add</mat-icon>
          Log Entry
        </button>
      </header>

      <div class="filter-chips">
        <button
          type="button"
          class="filter-chip"
          [class.active]="selectedType() === 'all'"
          (click)="selectedType.set('all')"
        >
          All Entries
        </button>
        @for (k of entryTypes; track k) {
          <button
            type="button"
            class="filter-chip"
            [class.active]="selectedType() === k"
            (click)="selectedType.set(k)"
          >
            {{ journalMeta[k].label }}
          </button>
        }
      </div>

      @if (filteredEntries().length === 0) {
        <div class="empty-state">
          <mat-icon>menu_book</mat-icon>
          <h3>Your garden journal is waiting</h3>
          <p>Start logging harvests, first blooms, and soil notes to build season-over-season insight.</p>
          <button mat-stroked-button type="button" (click)="openNewEntry()">Log first entry</button>
        </div>
      } @else {
        <div class="entries-grid">
          @for (entry of filteredEntries(); track entry.id) {
            <article class="entry-card surface-card">
              <div class="entry-top">
                <span class="badge-chip" [style.color]="journalMeta[entry.entryType].color">
                  <mat-icon>{{ journalMeta[entry.entryType].icon }}</mat-icon>
                  {{ journalMeta[entry.entryType].label }}
                </span>
                <div class="entry-right">
                  <span class="entry-date">{{ entry.date }}</span>
                  <button mat-icon-button type="button" aria-label="Delete entry" (click)="remove(entry)">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>

              <h3>{{ entry.title }}</h3>
              <p class="entry-notes">{{ entry.notes }}</p>

              <div class="entry-footer">
                @if (entry.harvestAmount) {
                  <span class="badge-chip terracotta">
                    <mat-icon>scale</mat-icon>
                    {{ entry.harvestAmount }}
                  </span>
                }
                @if (bedName(entry.bedId); as bn) {
                  <span class="badge-chip">{{ bn }}</span>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }

    .filter-chip {
      padding: 7px 14px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      &.active { background: var(--brand-primary); border-color: var(--brand-primary); color: #fff; }
    }

    .entries-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 18px;
    }

    .entry-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .entry-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .entry-right {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .entry-date {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 500;
    }

    h3 {
      font-size: 1.18rem;
      font-weight: 600;
    }

    .entry-notes {
      margin: 0;
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.5;
      white-space: pre-line;
    }

    .entry-footer {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: auto;
      padding-top: 6px;
    }
  `],
})
export class JournalComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly journalMeta = JOURNAL_TYPE_META;
  readonly entryTypes: JournalEntryType[] = ['observation', 'harvest', 'milestone', 'soil', 'weather'];
  readonly selectedType = signal<JournalEntryType | 'all'>('all');

  readonly filteredEntries = computed(() => {
    const t = this.selectedType();
    return this.store.journal().filter((e) => t === 'all' || e.entryType === t);
  });

  bedName(bedId?: string): string | undefined {
    if (!bedId) return undefined;
    return this.store.beds().find((b) => b.id === bedId)?.name;
  }

  openNewEntry(): void {
    this.dialog
      .open(JournalDialogComponent, { width: '520px', maxWidth: '94vw' })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        await this.store.addJournalEntry(result);
        this.snackBar.open('Journal entry saved', 'OK', { duration: 2000 });
      });
  }

  async remove(entry: JournalEntry): Promise<void> {
    await this.store.deleteJournalEntry(entry.id);
    this.snackBar.open('Entry deleted', 'OK', { duration: 1800 });
  }
}
