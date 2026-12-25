import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { GardenStoreService } from '../../services/garden-store.service';
import {
  CareTask,
  GardenBed,
  JOURNAL_TYPE_META,
  SUN_LABELS,
  TASK_TYPE_META,
} from '../../models/garden.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Good {{ timeOfDay() }}, {{ greetingName() }}</h1>
          <p>
            {{ store.stats().plantedSlots }} of {{ store.stats().totalSlots }} square feet planted across
            {{ store.stats().totalBeds }} active garden {{ store.stats().totalBeds === 1 ? 'bed' : 'beds' }}.
          </p>
        </div>
        <div class="header-actions">
          <a mat-stroked-button routerLink="/tasks">
            <mat-icon>add_task</mat-icon>
            Care Tasks
          </a>
          <a mat-flat-button routerLink="/beds">
            <mat-icon>grid_view</mat-icon>
            Plan Beds
          </a>
        </div>
      </header>

      <section class="stats-grid" aria-label="Garden summary metrics">
        <div class="stat-card surface-card">
          <div class="stat-icon sage"><mat-icon>grid_view</mat-icon></div>
          <div class="stat-value font-display">{{ store.stats().totalBeds }}</div>
          <div class="stat-label">Active Garden Beds</div>
          <div class="stat-hint">{{ store.stats().occupancyPercent }}% space planted</div>
        </div>

        <div class="stat-card surface-card">
          <div class="stat-icon moss"><mat-icon>yard</mat-icon></div>
          <div class="stat-value font-display">{{ store.stats().plantedSlots }}</div>
          <div class="stat-label">Planted Squares</div>
          <div class="stat-hint">{{ store.stats().totalSlots - store.stats().plantedSlots }} open slots</div>
        </div>

        <div class="stat-card surface-card">
          <div class="stat-icon terracotta"><mat-icon>agriculture</mat-icon></div>
          <div class="stat-value font-display">{{ store.stats().harvestReady }}</div>
          <div class="stat-label">Ready to Harvest</div>
          <div class="stat-hint">Across all beds</div>
        </div>

        <div class="stat-card surface-card">
          <div class="stat-icon amber"><mat-icon>water_drop</mat-icon></div>
          <div class="stat-value font-display">{{ store.stats().dueToday }}</div>
          <div class="stat-label">Tasks Due Today</div>
          <div class="stat-hint">{{ store.stats().openTasksCount }} open total</div>
        </div>
      </section>

      <div class="dashboard-columns">
        <section class="panel surface-card">
          <div class="panel-header">
            <h2>Your Garden Beds</h2>
            <a mat-button routerLink="/beds">Open planner</a>
          </div>

          @if (store.beds().length === 0) {
            <div class="inline-empty">
              <p>No beds created yet.</p>
              <a mat-stroked-button routerLink="/beds">Create your first bed</a>
            </div>
          } @else {
            <div class="beds-preview">
              @for (bed of store.beds(); track bed.id) {
                <a class="bed-row" routerLink="/beds" [queryParams]="{ bed: bed.id }">
                  <div class="bed-mini-grid" [style.grid-template-columns]="'repeat(' + bed.cols + ', 1fr)'">
                    @for (slot of getBedSlots(bed); track slot.key) {
                      <span
                        class="mini-cell"
                        [style.background]="slot.color || '#ebe6d9'"
                        [class.filled]="!!slot.color"
                      ></span>
                    }
                  </div>
                  <div class="bed-row-info">
                    <div class="bed-row-title">{{ bed.name }}</div>
                    <div class="bed-row-meta">
                      {{ bed.cols }}×{{ bed.rows }} ft · {{ sunLabels[bed.sunExposure] }}
                    </div>
                    <div class="occupancy-row">
                      <mat-progress-bar
                        mode="determinate"
                        [value]="getBedOccupancy(bed)"
                      ></mat-progress-bar>
                      <span>{{ getBedOccupancy(bed) }}%</span>
                    </div>
                  </div>
                  <mat-icon class="row-arrow">chevron_right</mat-icon>
                </a>
              }
            </div>
          }
        </section>

        <section class="panel surface-card">
          <div class="panel-header">
            <h2>Upcoming Care</h2>
            <a mat-button routerLink="/tasks">View all</a>
          </div>

          @if (upcomingTasks().length === 0) {
            <div class="inline-empty">
              <mat-icon>check_circle</mat-icon>
              <p>All caught up! Nothing pressing in the garden right now.</p>
            </div>
          } @else {
            <div class="task-list">
              @for (task of upcomingTasks(); track task.id) {
                <div class="task-row" [class.overdue]="isOverdue(task.dueDate)">
                  <mat-checkbox
                    [checked]="task.completed"
                    (change)="toggleTask(task)"
                    color="primary"
                  ></mat-checkbox>
                  <div class="task-info">
                    <div class="task-title">{{ task.title }}</div>
                    <div class="task-meta">
                      <span class="badge-chip" [style.color]="taskMeta[task.type].color">
                        <mat-icon>{{ taskMeta[task.type].icon }}</mat-icon>
                        {{ taskMeta[task.type].label }}
                      </span>
                      <span class="due-text">{{ formatDueDate(task.dueDate) }}</span>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </section>
      </div>

      @if (recentJournal().length > 0) {
        <section class="panel surface-card journal-strip">
          <div class="panel-header">
            <h2>Recent Journal & Harvests</h2>
            <a mat-button routerLink="/journal">Open journal</a>
          </div>
          <div class="journal-grid">
            @for (entry of recentJournal(); track entry.id) {
              <div class="journal-item">
                <div class="journal-top">
                  <span class="badge-chip" [style.color]="journalMeta[entry.entryType].color">
                    <mat-icon>{{ journalMeta[entry.entryType].icon }}</mat-icon>
                    {{ journalMeta[entry.entryType].label }}
                  </span>
                  <span class="entry-date">{{ entry.date }}</span>
                </div>
                <h3>{{ entry.title }}</h3>
                <p>{{ entry.notes }}</p>
                @if (entry.harvestAmount) {
                  <div class="harvest-pill">
                    <mat-icon>scale</mat-icon>
                    {{ entry.harvestAmount }}
                  </div>
                }
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: [`
    .header-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    @media (max-width: 960px) {
      .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 520px) {
      .stats-grid { grid-template-columns: 1fr; }
    }

    .stat-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .stat-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      margin-bottom: 8px;

      mat-icon { font-size: 20px; width: 20px; height: 20px; }
      &.sage { background: var(--brand-primary-soft); color: var(--brand-primary); }
      &.moss { background: #e8f0e4; color: var(--brand-moss); }
      &.terracotta { background: var(--brand-terracotta-soft); color: var(--brand-terracotta); }
      &.amber { background: var(--brand-amber-soft); color: #9a6919; }
    }

    .stat-value {
      font-size: 2rem;
      font-weight: 600;
      line-height: 1.05;
    }

    .stat-label {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .stat-hint {
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    .dashboard-columns {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    @media (max-width: 960px) {
      .dashboard-columns { grid-template-columns: 1fr; }
    }

    .panel {
      padding: 22px;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      h2 { font-size: 1.25rem; font-weight: 600; }
    }

    .beds-preview {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .bed-row {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      text-decoration: none;
      color: inherit;
      background: #fcfbf7;
      transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;

      &:hover {
        transform: translateY(-1px);
        border-color: var(--brand-moss);
        box-shadow: var(--shadow-sm);
      }
    }

    .bed-mini-grid {
      display: grid;
      gap: 3px;
      width: 72px;
      flex-shrink: 0;
      padding: 4px;
      border-radius: 8px;
      background: #e5dfd0;
    }

    .mini-cell {
      aspect-ratio: 1;
      border-radius: 3px;
      &.filled { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.28); }
    }

    .bed-row-info {
      flex: 1;
      min-width: 0;
    }

    .bed-row-title {
      font-weight: 700;
      font-size: 0.96rem;
      margin-bottom: 2px;
    }

    .bed-row-meta {
      font-size: 0.8rem;
      color: var(--text-secondary);
      margin-bottom: 8px;
    }

    .occupancy-row {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--brand-primary);
      mat-progress-bar { flex: 1; border-radius: 4px; height: 6px; }
    }

    .row-arrow {
      color: var(--text-muted);
    }

    .task-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .task-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 10px 10px 10px 4px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: #fcfbf7;

      &.overdue {
        border-color: #e6c6bf;
        background: #fdf6f4;
      }
    }

    .task-info { flex: 1; min-width: 0; }
    .task-title { font-size: 0.92rem; font-weight: 600; margin-bottom: 5px; }
    .task-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .due-text {
      font-size: 0.78rem;
      color: var(--text-muted);
      font-weight: 500;
    }

    .inline-empty {
      text-align: center;
      padding: 28px 16px;
      color: var(--text-secondary);
      mat-icon { color: var(--brand-moss); font-size: 32px; width: 32px; height: 32px; margin-bottom: 6px; }
      p { margin: 0 0 12px; font-size: 0.9rem; }
    }

    .journal-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    @media (max-width: 960px) {
      .journal-grid { grid-template-columns: 1fr; }
    }

    .journal-item {
      padding: 16px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: #fcfbf7;

      .journal-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
      }
      .entry-date { font-size: 0.78rem; color: var(--text-muted); }
      h3 { font-size: 1.02rem; font-weight: 600; margin-bottom: 6px; }
      p {
        margin: 0;
        font-size: 0.86rem;
        color: var(--text-secondary);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .harvest-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 10px;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--brand-terracotta);
        mat-icon { font-size: 15px; width: 15px; height: 15px; }
      }
    }
  `],
})
export class DashboardComponent {
  readonly store = inject(GardenStoreService);
  private readonly snackBar = inject(MatSnackBar);

  readonly sunLabels = SUN_LABELS;
  readonly taskMeta = TASK_TYPE_META;
  readonly journalMeta = JOURNAL_TYPE_META;

  readonly upcomingTasks = computed(() =>
    this.store
      .tasks()
      .filter((t) => !t.completed)
      .slice(0, 5)
  );

  readonly recentJournal = computed(() => this.store.journal().slice(0, 3));

  readonly greetingName = computed(() => {
    const name = this.store.profile().displayName.trim();
    if (!name || name === 'Home Gardener') return 'Gardener';
    return name.split(' ')[0];
  });

  timeOfDay(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  getBedSlots(bed: GardenBed): Array<{ key: string; color: string | null }> {
    const plantMap = this.store.plantMap();
    const out: Array<{ key: string; color: string | null }> = [];
    for (let r = 0; r < bed.rows; r++) {
      for (let c = 0; c < bed.cols; c++) {
        const key = `${r}_${c}`;
        const cell = bed.cells[key];
        const plant = cell ? plantMap.get(cell.plantId) : undefined;
        out.push({ key, color: plant?.color ?? null });
      }
    }
    return out;
  }

  getBedOccupancy(bed: GardenBed): number {
    const total = bed.rows * bed.cols;
    if (!total) return 0;
    return Math.round((Object.keys(bed.cells ?? {}).length / total) * 100);
  }

  isOverdue(dueDate: string): boolean {
    return dueDate < new Date().toISOString().slice(0, 10);
  }

  formatDueDate(dueDate: string): string {
    const today = new Date().toISOString().slice(0, 10);
    if (dueDate === today) return 'Today';
    if (dueDate < today) return `Overdue (${dueDate})`;
    return `Due ${dueDate}`;
  }

  async toggleTask(task: CareTask): Promise<void> {
    await this.store.toggleTask(task);
    this.snackBar.open(task.completed ? 'Task reopened' : 'Task completed!', 'OK', {
      duration: 2000,
    });
  }
}
