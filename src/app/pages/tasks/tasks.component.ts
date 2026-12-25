import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CareTask, TASK_TYPE_META } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { TaskDialogComponent } from './task-dialog.component';

type TaskFilter = 'open' | 'today' | 'completed' | 'all';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Care Tasks</h1>
          <p>Stay on top of watering, feeding, pruning, and harvest reminders.</p>
        </div>
        <button mat-flat-button type="button" (click)="openNewTask()">
          <mat-icon>add</mat-icon>
          New Task
        </button>
      </header>

      <div class="filter-chips">
        @for (f of filters; track f.value) {
          <button
            type="button"
            class="filter-chip"
            [class.active]="activeFilter() === f.value"
            (click)="activeFilter.set(f.value)"
          >
            {{ f.label }}
          </button>
        }
      </div>

      @if (filteredTasks().length === 0) {
        <div class="empty-state">
          <mat-icon>task_alt</mat-icon>
          <h3>No tasks in this view</h3>
          <p>Add a watering, fertilizing, or harvest reminder to keep your beds thriving.</p>
          <button mat-stroked-button type="button" (click)="openNewTask()">Create task</button>
        </div>
      } @else {
        <div class="tasks-list surface-card">
          @for (task of filteredTasks(); track task.id) {
            <div class="task-item" [class.done]="task.completed" [class.overdue]="!task.completed && isOverdue(task.dueDate)">
              <mat-checkbox
                [checked]="task.completed"
                (change)="toggle(task)"
                color="primary"
              ></mat-checkbox>

              <div class="task-body">
                <div class="task-title">{{ task.title }}</div>
                @if (task.notes) {
                  <p class="task-notes">{{ task.notes }}</p>
                }
                <div class="task-meta">
                  <span class="badge-chip" [style.color]="taskMeta[task.type].color">
                    <mat-icon>{{ taskMeta[task.type].icon }}</mat-icon>
                    {{ taskMeta[task.type].label }}
                  </span>
                  <span class="badge-chip" [class]="priorityClass(task.priority)">
                    {{ task.priority }}
                  </span>
                  @if (bedName(task.bedId); as bn) {
                    <span class="badge-chip">{{ bn }}</span>
                  }
                  <span class="due-label">
                    {{ task.dueDate === today ? 'Due Today' : task.dueDate }}
                  </span>
                </div>
              </div>

              <button mat-icon-button type="button" aria-label="Delete task" (click)="remove(task)">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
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

    .tasks-list {
      overflow: hidden;
    }

    .task-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 16px 18px 16px 10px;
      border-bottom: 1px solid var(--border-subtle);
      transition: background 140ms ease;

      &:last-child { border-bottom: none; }
      &:hover { background: #fcfbf7; }
      &.overdue { background: #fdf6f4; }
      &.done {
        opacity: 0.65;
        .task-title { text-decoration: line-through; }
      }
    }

    .task-body { flex: 1; min-width: 0; }
    .task-title { font-size: 0.96rem; font-weight: 600; margin-bottom: 4px; }
    .task-notes { margin: 0 0 8px; font-size: 0.85rem; color: var(--text-secondary); }
    .task-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
      text-transform: capitalize;
    }
    .due-label {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 500;
      margin-left: 4px;
    }
  `],
})
export class TasksComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly taskMeta = TASK_TYPE_META;
  readonly today = new Date().toISOString().slice(0, 10);
  readonly activeFilter = signal<TaskFilter>('open');

  readonly filters: Array<{ value: TaskFilter; label: string }> = [
    { value: 'open', label: 'Open' },
    { value: 'today', label: 'Due Today & Overdue' },
    { value: 'completed', label: 'Completed' },
    { value: 'all', label: 'All Tasks' },
  ];

  readonly filteredTasks = computed(() => {
    const f = this.activeFilter();
    return this.store.tasks().filter((t) => {
      if (f === 'open') return !t.completed;
      if (f === 'today') return !t.completed && t.dueDate <= this.today;
      if (f === 'completed') return t.completed;
      return true;
    });
  });

  isOverdue(dueDate: string): boolean {
    return dueDate < this.today;
  }

  priorityClass(p: CareTask['priority']): string {
    if (p === 'high') return 'danger';
    if (p === 'medium') return 'amber';
    return 'sage';
  }

  bedName(bedId?: string): string | undefined {
    if (!bedId) return undefined;
    return this.store.beds().find((b) => b.id === bedId)?.name;
  }

  openNewTask(): void {
    this.dialog
      .open(TaskDialogComponent, { width: '500px', maxWidth: '94vw' })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        await this.store.saveTask(result);
        this.snackBar.open('Task added', 'OK', { duration: 2000 });
      });
  }

  async toggle(task: CareTask): Promise<void> {
    await this.store.toggleTask(task);
    this.snackBar.open(task.completed ? 'Task reopened' : 'Task marked complete', 'OK', {
      duration: 1800,
    });
  }

  async remove(task: CareTask): Promise<void> {
    await this.store.deleteTask(task.id);
    this.snackBar.open('Task deleted', 'OK', { duration: 1800 });
  }
}
