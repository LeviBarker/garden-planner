import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  BedCell,
  GardenBed,
  GrowthStage,
  Plant,
  SOIL_LABELS,
  SUN_LABELS,
} from '../../models/garden.models';
import { CompanionAlert, GardenStoreService } from '../../services/garden-store.service';
import { BedDialogComponent } from './bed-dialog.component';

interface GridSlot {
  key: string;
  row: number;
  col: number;
  cell?: BedCell;
  plant?: Plant;
  alerts: CompanionAlert[];
  hasConflict: boolean;
  hasCompanion: boolean;
}

@Component({
  selector: 'app-beds',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Garden Beds</h1>
          <p>Plan square-foot layouts and check companion planting compatibility automatically.</p>
        </div>
        <button mat-flat-button type="button" (click)="openNewBedDialog()">
          <mat-icon>add</mat-icon>
          New Bed
        </button>
      </header>

      @if (store.beds().length === 0) {
        <div class="empty-state">
          <mat-icon>grid_view</mat-icon>
          <h3>Create your first garden bed</h3>
          <p>Start with a 4×3 raised bed or custom dimensions to arrange plants visually.</p>
          <button mat-flat-button type="button" (click)="openNewBedDialog()">
            <mat-icon>add</mat-icon>
            Add Garden Bed
          </button>
        </div>
      } @else {
        <div class="bed-tabs" role="tablist" aria-label="Select garden bed">
          @for (bed of store.beds(); track bed.id) {
            <button
              type="button"
              role="tab"
              class="bed-tab"
              [class.active]="selectedBed()?.id === bed.id"
              (click)="selectBed(bed.id)"
            >
              <span class="tab-name">{{ bed.name }}</span>
              <span class="tab-meta">{{ bed.cols }}×{{ bed.rows }} ft</span>
            </button>
          }
        </div>

        @if (selectedBed(); as bed) {
          <div class="planner-layout">
            <section class="bed-canvas surface-card">
              <div class="bed-toolbar">
                <div>
                  <h2>{{ bed.name }}</h2>
                  <div class="bed-badges">
                    <span class="badge-chip sage">
                      <mat-icon>wb_sunny</mat-icon>
                      {{ sunLabels[bed.sunExposure] }}
                    </span>
                    <span class="badge-chip">
                      <mat-icon>layers</mat-icon>
                      {{ soilLabels[bed.soilType] }}
                    </span>
                    <span class="badge-chip">
                      {{ bedPlantedCount() }} / {{ bed.rows * bed.cols }} planted
                    </span>
                  </div>
                  @if (bed.description) {
                    <p class="bed-desc">{{ bed.description }}</p>
                  }
                </div>
                <div class="bed-actions">
                  <button mat-icon-button type="button" matTooltip="Edit bed" (click)="openEditBedDialog(bed)">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button type="button" matTooltip="Delete bed" (click)="deleteBed(bed)">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>

              <div class="soil-frame">
                <div
                  class="bed-grid"
                  [style.grid-template-columns]="'repeat(' + bed.cols + ', minmax(72px, 1fr))'"
                >
                  @for (slot of gridSlots(); track slot.key) {
                    <button
                      type="button"
                      class="grid-cell"
                      [class.occupied]="!!slot.plant"
                      [class.selected]="selectedCellKey() === slot.key"
                      [class.conflict]="slot.hasConflict"
                      (click)="selectCell(slot.key)"
                      [attr.aria-label]="'Row ' + (slot.row + 1) + ', Column ' + (slot.col + 1) + (slot.plant ? ', ' + slot.plant.name : ', Empty')"
                    >
                      @if (slot.plant && slot.cell) {
                        <span class="plant-dot" [style.background]="slot.plant.color">
                          <mat-icon>{{ slot.plant.icon }}</mat-icon>
                        </span>
                        <span class="plant-name">{{ slot.plant.name }}</span>
                        <span class="stage-pill" [class]="slot.cell.status">
                          {{ stageLabel(slot.cell.status) }}
                        </span>
                        @if (slot.hasConflict) {
                          <span class="compat-badge avoid" matTooltip="Avoid planting near neighbor">!</span>
                        } @else if (slot.hasCompanion) {
                          <span class="compat-badge good" matTooltip="Great companion pairing">✓</span>
                        }
                      } @else {
                        <mat-icon class="empty-plus">add</mat-icon>
                        <span class="empty-label">Empty</span>
                      }
                      <span class="coord">{{ slot.row + 1 }},{{ slot.col + 1 }}</span>
                    </button>
                  }
                </div>
              </div>

              <div class="legend-row">
                <span><i class="dot good"></i> Companion match</span>
                <span><i class="dot avoid"></i> Avoid pairing</span>
                <span class="legend-hint">Click any 1×1 ft square to plant, update stage, or inspect neighbors.</span>
              </div>
            </section>

            <aside class="cell-inspector surface-card">
              @if (selectedSlot(); as slot) {
                <div class="inspector-header">
                  <div>
                    <div class="inspector-kicker">Square {{ slot.row + 1 }}, {{ slot.col + 1 }}</div>
                    <h3>{{ slot.plant ? slot.plant.name : 'Assign a Plant' }}</h3>
                  </div>
                  @if (slot.cell) {
                    <button mat-icon-button type="button" matTooltip="Clear square" (click)="clearSelectedCell()">
                      <mat-icon>close</mat-icon>
                    </button>
                  }
                </div>

                @if (slot.alerts.length > 0) {
                  <div class="alerts-box">
                    @for (alert of slot.alerts; track alert.neighborName) {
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

                <mat-form-field appearance="outline" class="full-w">
                  <mat-label>Plant</mat-label>
                  <mat-select [ngModel]="slot.cell?.plantId || ''" (ngModelChange)="assignPlant($event)">
                    @for (p of store.allPlants(); track p.id) {
                      <mat-option [value]="p.id">
                        {{ p.name }} ({{ p.spacingPerSqFt }}/sq ft)
                      </mat-option>
                    }
                  </mat-select>
                </mat-form-field>

                @if (slot.cell) {
                  <mat-form-field appearance="outline" class="full-w">
                    <mat-label>Growth Stage</mat-label>
                    <mat-select [ngModel]="slot.cell.status" (ngModelChange)="updateCellStage($event)">
                      <mat-option value="seedling">Seedling</mat-option>
                      <mat-option value="growing">Growing</mat-option>
                      <mat-option value="flowering">Flowering</mat-option>
                      <mat-option value="harvest-ready">Harvest Ready</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="full-w">
                    <mat-label>Planted Date</mat-label>
                    <input
                      matInput
                      type="date"
                      [ngModel]="slot.cell.plantedDate"
                      (ngModelChange)="updateCellDate($event)"
                    />
                  </mat-form-field>
                }

                @if (slot.plant) {
                  <div class="plant-quick-info">
                    <div class="info-pair">
                      <span>Spacing</span>
                      <strong>{{ slot.plant.spacingPerSqFt }} per sq ft</strong>
                    </div>
                    <div class="info-pair">
                      <span>Water</span>
                      <strong>Every {{ slot.plant.waterFrequencyDays }}d</strong>
                    </div>
                    <div class="info-pair">
                      <span>Harvest</span>
                      <strong>~{{ slot.plant.daysToHarvest }} days</strong>
                    </div>
                    @if (slot.plant.companions.length) {
                      <div class="companions-list">
                        <div class="label">Good companions</div>
                        <div class="chips">
                          @for (name of slot.plant.companions; track name) {
                            <span class="badge-chip sage">{{ name }}</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }

                <div class="quick-pick">
                  <div class="quick-pick-title">Quick assign</div>
                  <div class="quick-pick-grid">
                    @for (p of quickPlants(); track p.id) {
                      <button
                        type="button"
                        class="pick-btn"
                        [class.selected]="slot.cell?.plantId === p.id"
                        (click)="assignPlant(p.id)"
                      >
                        <span class="pick-dot" [style.background]="p.color"></span>
                        {{ p.name }}
                      </button>
                    }
                  </div>
                </div>
              } @else {
                <div class="inspector-empty">
                  <mat-icon>touch_app</mat-icon>
                  <h3>Select a square</h3>
                  <p>Click any cell in the garden bed to assign a crop, update its growth stage, or check neighbor compatibility.</p>
                </div>
              }
            </aside>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .bed-tabs {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }

    .bed-tab {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 16px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;

      .tab-meta {
        font-size: 0.78rem;
        font-weight: 500;
        opacity: 0.78;
      }

      &:hover { border-color: var(--brand-moss); color: var(--text-primary); }

      &.active {
        background: var(--brand-primary);
        border-color: var(--brand-primary);
        color: #fff;
      }
    }

    .planner-layout {
      display: grid;
      grid-template-columns: 1fr 330px;
      gap: 20px;
      align-items: start;
    }

    @media (max-width: 1040px) {
      .planner-layout { grid-template-columns: 1fr; }
    }

    .bed-canvas {
      padding: 22px;
    }

    .bed-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 18px;

      h2 { font-size: 1.4rem; font-weight: 600; margin-bottom: 8px; }
    }

    .bed-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bed-desc {
      margin: 10px 0 0;
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .bed-actions {
      display: flex;
      gap: 2px;
    }

    .soil-frame {
      padding: 14px;
      border-radius: 16px;
      background: #dfd5c2;
      border: 6px solid #a98e68;
      overflow-x: auto;
    }

    .bed-grid {
      display: grid;
      gap: 8px;
      min-width: fit-content;
    }

    .grid-cell {
      position: relative;
      aspect-ratio: 1;
      min-height: 98px;
      padding: 10px 8px 8px;
      border-radius: 12px;
      border: 1.5px dashed rgba(94, 77, 53, 0.35);
      background: #efe9dc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      font-family: inherit;
      text-align: center;
      transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease, background 120ms ease;

      &:hover {
        transform: translateY(-1px);
        background: #faf6ed;
        border-color: var(--brand-primary);
      }

      &.occupied {
        background: #fcfbf7;
        border-style: solid;
        border-color: #d6cfc0;
      }

      &.selected {
        border-style: solid;
        border-color: var(--brand-primary);
        box-shadow: 0 0 0 3px rgba(45, 90, 61, 0.22);
        background: #fff;
      }

      &.conflict {
        border-color: var(--brand-danger);
      }
    }

    .plant-dot {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      color: #fff;
      display: grid;
      place-items: center;
      box-shadow: 0 2px 6px rgba(0,0,0,0.16);

      mat-icon { font-size: 19px; width: 19px; height: 19px; }
    }

    .plant-name {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.15;
    }

    .stage-pill {
      font-size: 0.66rem;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--bg-surface-muted);
      color: var(--text-secondary);

      &.harvest-ready { background: var(--brand-terracotta-soft); color: var(--brand-terracotta); }
      &.flowering { background: var(--brand-amber-soft); color: #8c5e14; }
      &.growing { background: var(--brand-primary-soft); color: var(--brand-primary); }
    }

    .compat-badge {
      position: absolute;
      top: 6px;
      right: 6px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      color: #fff;
      font-size: 0.7rem;
      font-weight: 700;
      display: grid;
      place-items: center;

      &.good { background: #3b7d4f; }
      &.avoid { background: var(--brand-danger); }
    }

    .empty-plus {
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: #8b7b63;
    }

    .empty-label {
      font-size: 0.74rem;
      color: #7c6f5c;
      font-weight: 500;
    }

    .coord {
      position: absolute;
      top: 5px;
      left: 7px;
      font-size: 0.64rem;
      color: rgba(83, 97, 86, 0.55);
      font-weight: 600;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-top: 14px;
      font-size: 0.8rem;
      color: var(--text-secondary);

      span { display: inline-flex; align-items: center; gap: 6px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
      .dot.good { background: #3b7d4f; }
      .dot.avoid { background: var(--brand-danger); }
      .legend-hint { margin-left: auto; color: var(--text-muted); }
    }

    .cell-inspector {
      padding: 20px;
      position: sticky;
      top: 80px;
    }

    .inspector-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 14px;
      .inspector-kicker {
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--brand-moss);
      }
      h3 { font-size: 1.25rem; font-weight: 600; margin-top: 2px; }
    }

    .full-w { width: 100%; }

    .alerts-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;
    }

    .alert-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      font-size: 0.82rem;

      mat-icon { font-size: 17px; width: 17px; height: 17px; flex-shrink: 0; }
      &.good { background: var(--brand-primary-soft); color: var(--brand-primary); }
      &.avoid { background: var(--brand-danger-soft); color: var(--brand-danger); }
    }

    .plant-quick-info {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      padding: 12px;
      border-radius: 12px;
      background: var(--bg-canvas);
      margin-bottom: 16px;

      .info-pair {
        display: flex;
        flex-direction: column;
        span { font-size: 0.72rem; color: var(--text-muted); }
        strong { font-size: 0.82rem; color: var(--text-primary); }
      }

      .companions-list {
        grid-column: 1 / -1;
        margin-top: 6px;
        .label { font-size: 0.72rem; color: var(--text-muted); margin-bottom: 6px; }
        .chips { display: flex; flex-wrap: wrap; gap: 5px; }
      }
    }

    .quick-pick-title {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-secondary);
      margin-bottom: 8px;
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
      padding: 6px 10px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: #fff;
      font-family: inherit;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--text-primary);
      cursor: pointer;

      &:hover { border-color: var(--brand-moss); }
      &.selected { background: var(--brand-primary-soft); border-color: var(--brand-primary); color: var(--brand-primary); }
      .pick-dot { width: 8px; height: 8px; border-radius: 50%; }
    }

    .inspector-empty {
      text-align: center;
      padding: 36px 12px;
      color: var(--text-secondary);
      mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--brand-moss); margin-bottom: 8px; }
      h3 { font-size: 1.15rem; margin-bottom: 6px; }
      p { margin: 0; font-size: 0.86rem; }
    }
  `],
})
export class BedsComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);

  readonly sunLabels = SUN_LABELS;
  readonly soilLabels = SOIL_LABELS;

  readonly selectedBedId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('bed')
  );
  readonly selectedCellKey = signal<string | null>('0_0');

  readonly selectedBed = computed<GardenBed | null>(() => {
    const beds = this.store.beds();
    if (beds.length === 0) return null;
    const id = this.selectedBedId();
    return beds.find((b) => b.id === id) ?? beds[0];
  });

  readonly bedPlantedCount = computed(() => {
    const bed = this.selectedBed();
    return bed ? Object.keys(bed.cells ?? {}).length : 0;
  });

  readonly gridSlots = computed<GridSlot[]>(() => {
    const bed = this.selectedBed();
    if (!bed) return [];
    const plantMap = this.store.plantMap();
    const out: GridSlot[] = [];

    for (let r = 0; r < bed.rows; r++) {
      for (let c = 0; c < bed.cols; c++) {
        const key = `${r}_${c}`;
        const cell = bed.cells[key];
        const plant = cell ? plantMap.get(cell.plantId) : undefined;
        const alerts = cell ? this.store.getCellCompanionAlerts(bed, r, c) : [];
        out.push({
          key,
          row: r,
          col: c,
          cell,
          plant,
          alerts,
          hasConflict: alerts.some((a) => a.relation === 'avoid'),
          hasCompanion: alerts.some((a) => a.relation === 'good'),
        });
      }
    }
    return out;
  });

  readonly selectedSlot = computed<GridSlot | null>(() => {
    const key = this.selectedCellKey();
    if (!key) return null;
    return this.gridSlots().find((s) => s.key === key) ?? null;
  });

  readonly quickPlants = computed(() => this.store.allPlants().slice(0, 8));

  selectBed(bedId: string): void {
    this.selectedBedId.set(bedId);
    this.selectedCellKey.set('0_0');
  }

  selectCell(key: string): void {
    this.selectedCellKey.set(key);
  }

  stageLabel(stage: GrowthStage): string {
    switch (stage) {
      case 'harvest-ready':
        return 'Harvest';
      case 'flowering':
        return 'Flowering';
      case 'growing':
        return 'Growing';
      default:
        return 'Seedling';
    }
  }

  async assignPlant(plantId: string): Promise<void> {
    const bed = this.selectedBed();
    const key = this.selectedCellKey();
    if (!bed || !key || !plantId) return;

    const existing = bed.cells[key];
    await this.store.updateBedCell(bed.id, key, {
      plantId,
      plantedDate: existing?.plantedDate ?? new Date().toISOString().slice(0, 10),
      status: existing?.status ?? 'seedling',
      notes: existing?.notes,
    });
  }

  async updateCellStage(status: GrowthStage): Promise<void> {
    const bed = this.selectedBed();
    const key = this.selectedCellKey();
    if (!bed || !key || !bed.cells[key]) return;
    await this.store.updateBedCell(bed.id, key, { ...bed.cells[key], status });
  }

  async updateCellDate(plantedDate: string): Promise<void> {
    const bed = this.selectedBed();
    const key = this.selectedCellKey();
    if (!bed || !key || !bed.cells[key] || !plantedDate) return;
    await this.store.updateBedCell(bed.id, key, { ...bed.cells[key], plantedDate });
  }

  async clearSelectedCell(): Promise<void> {
    const bed = this.selectedBed();
    const key = this.selectedCellKey();
    if (!bed || !key) return;
    await this.store.updateBedCell(bed.id, key, null);
    this.snackBar.open('Square cleared', 'OK', { duration: 1800 });
  }

  openNewBedDialog(): void {
    this.dialog
      .open(BedDialogComponent, { width: '500px', maxWidth: '94vw' })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        await this.store.saveBed({ ...result, cells: {} });
        const latest = this.store.beds()[this.store.beds().length - 1];
        if (latest) this.selectBed(latest.id);
        this.snackBar.open(`Created "${result.name}"`, 'OK', { duration: 2200 });
      });
  }

  openEditBedDialog(bed: GardenBed): void {
    this.dialog
      .open(BedDialogComponent, { width: '500px', maxWidth: '94vw', data: bed })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        await this.store.saveBed({ ...result, cells: bed.cells }, bed.id);
        this.snackBar.open(`Updated "${result.name}"`, 'OK', { duration: 2200 });
      });
  }

  async deleteBed(bed: GardenBed): Promise<void> {
    if (!confirm(`Delete "${bed.name}" and its layout?`)) return;
    await this.store.deleteBed(bed.id);
    this.selectedBedId.set(this.store.beds()[0]?.id ?? null);
    this.snackBar.open(`Deleted "${bed.name}"`, 'OK', { duration: 2200 });
  }
}
