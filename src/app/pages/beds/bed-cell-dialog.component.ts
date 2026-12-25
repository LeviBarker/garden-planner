import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { BedCell, GardenBed, GrowthStage, Plant } from '../../models/garden.models';
import { CompanionAlert, GardenStoreService } from '../../services/garden-store.service';

export interface BedCellDialogData {
  bed: GardenBed;
  row: number;
  col: number;
  cell?: BedCell;
}

export type BedCellDialogResult =
  | { action: 'save'; cell: BedCell }
  | { action: 'clear' };

@Component({
  selector: 'app-bed-cell-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
  ],
  template: `
    <div class="dialog-header">
      <div>
        <div class="kicker">{{ data.bed.name }} · Row {{ data.row + 1 }}, Col {{ data.col + 1 }}</div>
        <h2 mat-dialog-title class="font-display">
          {{ data.cell ? 'Edit Square' : 'Plant Square' }}
        </h2>
      </div>
      @if (selectedPlant(); as p) {
        <div class="header-plant-badge" [style.background]="p.color">
          <mat-icon>{{ p.icon }}</mat-icon>
        </div>
      }
    </div>

    <mat-dialog-content class="cell-dialog-body">
      <div class="quick-pick">
        <div class="section-label">Quick pick</div>
        <div class="quick-pick-grid">
          @for (p of quickPlants(); track p.id) {
            <button
              type="button"
              class="pick-btn"
              [class.selected]="plantId() === p.id"
              (click)="plantId.set(p.id)"
            >
              <span class="pick-dot" [style.background]="p.color"></span>
              {{ p.name }}
            </button>
          }
        </div>
      </div>

      <div class="dialog-form-grid">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Plant</mat-label>
          <mat-select [ngModel]="plantId()" (ngModelChange)="plantId.set($event)" required>
            @for (p of store.allPlants(); track p.id) {
              <mat-option [value]="p.id">
                {{ p.name }} ({{ p.spacingPerSqFt }}/sq ft · {{ p.category }})
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Growth Stage</mat-label>
          <mat-select [(ngModel)]="status">
            <mat-option value="seedling">Seedling</mat-option>
            <mat-option value="growing">Growing</mat-option>
            <mat-option value="flowering">Flowering</mat-option>
            <mat-option value="harvest-ready">Harvest Ready</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Planted Date</mat-label>
          <input matInput type="date" [(ngModel)]="plantedDate" required />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Square Notes (optional)</mat-label>
          <textarea
            matInput
            [(ngModel)]="notes"
            rows="2"
            maxlength="300"
            placeholder="Variety, trellis note, germination status…"
          ></textarea>
        </mat-form-field>
      </div>

      @if (liveAlerts().length > 0) {
        <div class="alerts-box">
          <div class="section-label">Neighbor compatibility</div>
          @for (alert of liveAlerts(); track alert.neighborName) {
            <div class="alert-row" [class]="alert.relation">
              <mat-icon>{{ alert.relation === 'good' ? 'check_circle' : 'warning' }}</mat-icon>
              <span>
                @if (alert.relation === 'good') {
                  Thrives next to <strong>{{ alert.neighborName }}</strong>
                } @else {
                  Avoid planting next to <strong>{{ alert.neighborName }}</strong>
                }
              </span>
            </div>
          }
        </div>
      }

      @if (selectedPlant(); as p) {
        <div class="plant-summary">
          <div class="spec-grid">
            <div class="spec-item">
              <span>Spacing</span>
              <strong>{{ p.spacingPerSqFt }} / sq ft</strong>
            </div>
            <div class="spec-item">
              <span>Water</span>
              <strong>Every {{ p.waterFrequencyDays }}d</strong>
            </div>
            <div class="spec-item">
              <span>Harvest</span>
              <strong>~{{ p.daysToHarvest }} days</strong>
            </div>
          </div>
          @if (p.companions.length > 0) {
            <div class="companions-row">
              <span class="companions-label">Pairs well with:</span>
              @for (name of p.companions; track name) {
                <span class="badge-chip sage">{{ name }}</span>
              }
            </div>
          }
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions class="dialog-actions">
      @if (data.cell) {
        <button mat-stroked-button color="warn" type="button" (click)="clear()">
          <mat-icon>delete_outline</mat-icon>
          Clear Square
        </button>
      }
      <span class="spacer"></span>
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="button" [disabled]="!plantId() || !plantedDate" (click)="save()">
        {{ data.cell ? 'Save Changes' : 'Plant Square' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 20px 24px 0;

      h2 {
        padding: 0;
        margin: 2px 0 0;
        font-size: 1.45rem;
        line-height: 1.2;
      }
    }

    .kicker {
      font-size: 0.76rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--brand-moss);
    }

    .header-plant-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      color: #fff;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.14);

      mat-icon { font-size: 22px; width: 22px; height: 22px; }
    }

    .cell-dialog-body {
      padding-top: 14px !important;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .section-label {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--text-secondary);
      margin-bottom: 6px;
    }

    .quick-pick-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .pick-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 11px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: #fff;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-primary);
      cursor: pointer;
      transition: all 120ms ease;

      &:hover { border-color: var(--brand-moss); }
      &.selected {
        background: var(--brand-primary-soft);
        border-color: var(--brand-primary);
        color: var(--brand-primary);
      }
      .pick-dot { width: 8px; height: 8px; border-radius: 50%; }
    }

    .alerts-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .alert-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 10px;
      font-size: 0.84rem;

      mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      &.good { background: var(--brand-primary-soft); color: var(--brand-primary); }
      &.avoid { background: var(--brand-danger-soft); color: var(--brand-danger); }
    }

    .plant-summary {
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--bg-canvas);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .spec-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;

      .spec-item {
        display: flex;
        flex-direction: column;
        span { font-size: 0.72rem; color: var(--text-muted); }
        strong { font-size: 0.86rem; color: var(--text-primary); }
      }
    }

    .companions-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      .companions-label { font-size: 0.75rem; color: var(--text-muted); margin-right: 2px; }
    }

    .dialog-actions {
      display: flex;
      align-items: center;
      padding: 8px 24px 18px !important;
      gap: 8px;
      .spacer { flex: 1; }
    }
  `],
})
export class BedCellDialogComponent {
  readonly store = inject(GardenStoreService);
  readonly data = inject<BedCellDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<BedCellDialogComponent, BedCellDialogResult>);

  readonly plantId = signal<string>(this.data.cell?.plantId ?? '');
  status: GrowthStage = this.data.cell?.status ?? 'seedling';
  plantedDate = this.data.cell?.plantedDate ?? new Date().toISOString().slice(0, 10);
  notes = this.data.cell?.notes ?? '';

  readonly quickPlants = computed(() => this.store.allPlants().slice(0, 8));

  readonly selectedPlant = computed<Plant | undefined>(() => {
    const id = this.plantId();
    return id ? this.store.plantMap().get(id) : undefined;
  });

  readonly liveAlerts = computed<CompanionAlert[]>(() => {
    const plant = this.selectedPlant();
    if (!plant) return [];

    const alerts: CompanionAlert[] = [];
    const seen = new Set<string>();
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];

    for (const [dr, dc] of dirs) {
      const nCell = this.data.bed.cells[`${this.data.row + dr}_${this.data.col + dc}`];
      if (!nCell) continue;
      const neighbor = this.store.plantMap().get(nCell.plantId);
      if (!neighbor || neighbor.id === plant.id || seen.has(neighbor.name)) continue;

      const isGood =
        plant.companions.includes(neighbor.name) || neighbor.companions.includes(plant.name);
      const isAvoid =
        plant.avoid.includes(neighbor.name) || neighbor.avoid.includes(plant.name);

      if (isAvoid) {
        alerts.push({ neighborName: neighbor.name, relation: 'avoid' });
        seen.add(neighbor.name);
      } else if (isGood) {
        alerts.push({ neighborName: neighbor.name, relation: 'good' });
        seen.add(neighbor.name);
      }
    }

    return alerts;
  });

  save(): void {
    const id = this.plantId();
    if (!id || !this.plantedDate) return;
    this.dialogRef.close({
      action: 'save',
      cell: {
        plantId: id,
        plantedDate: this.plantedDate,
        status: this.status,
        notes: this.notes.trim() || undefined,
      },
    });
  }

  clear(): void {
    this.dialogRef.close({ action: 'clear' });
  }
}
