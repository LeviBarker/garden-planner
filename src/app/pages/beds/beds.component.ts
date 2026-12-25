import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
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
import {
  BedCellDialogComponent,
  BedCellDialogData,
  BedCellDialogResult,
} from './bed-cell-dialog.component';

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
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatTooltipModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Garden Beds</h1>
          <p>Click any square foot to plant, edit growth stage, add notes, or check companion pairings.</p>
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
                [style.grid-template-columns]="'repeat(' + bed.cols + ', minmax(112px, 1fr))'"
              >
                @for (slot of gridSlots(); track slot.key) {
                  <button
                    type="button"
                    class="grid-cell"
                    [class.occupied]="!!slot.plant"
                    [class.conflict]="slot.hasConflict"
                    (click)="openCellDialog(bed, slot)"
                    [attr.aria-label]="'Row ' + (slot.row + 1) + ', Column ' + (slot.col + 1) + (slot.plant ? ', ' + slot.plant.name : ', Empty')"
                  >
                    @if (slot.plant && slot.cell) {
                      <span
                        class="plant-photo-circle"
                        [style.border-color]="slot.plant.color"
                        [style.background]="slot.plant.color"
                      >
                        @if (store.getPlantImage(slot.plant) && !brokenImages.has(slot.plant.id)) {
                          <img
                            class="plant-photo"
                            [src]="store.getPlantImage(slot.plant)"
                            [alt]="slot.plant.name"
                            loading="lazy"
                            (error)="onImgError(slot.plant.id)"
                          />
                        } @else {
                          <span class="plant-initial">{{ slot.plant.name.charAt(0).toUpperCase() }}</span>
                        }
                      </span>
                      <span class="plant-name">{{ slot.plant.name }}</span>
                      <span class="stage-pill" [class]="slot.cell.status">
                        {{ stageLabel(slot.cell.status) }}
                      </span>
                      @if (slot.cell.notes) {
                        <mat-icon class="note-indicator" matTooltip="Has notes">notes</mat-icon>
                      }
                      @if (slot.hasConflict) {
                        <span class="compat-badge avoid" matTooltip="Avoid planting near neighbor">!</span>
                      } @else if (slot.hasCompanion) {
                        <span class="compat-badge good" matTooltip="Great companion pairing">✓</span>
                      }
                    } @else {
                      <mat-icon class="empty-plus">add</mat-icon>
                      <span class="empty-label">Plant square</span>
                    }
                    <span class="coord">{{ slot.row + 1 }},{{ slot.col + 1 }}</span>
                  </button>
                }
              </div>
            </div>

            <div class="legend-row">
              <span><i class="dot good"></i> Companion match</span>
              <span><i class="dot avoid"></i> Avoid pairing</span>
              <span class="legend-hint">Click any 1×1 ft square to open the edit dialog.</span>
            </div>
          </section>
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

    .bed-canvas {
      padding: 24px;
    }

    .bed-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 18px;

      h2 { font-size: 1.45rem; font-weight: 600; margin-bottom: 8px; }
    }

    .bed-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bed-desc {
      margin: 10px 0 0;
      font-size: 0.9rem;
      color: var(--text-secondary);
    }

    .bed-actions {
      display: flex;
      gap: 2px;
    }

    .soil-frame {
      padding: 16px;
      border-radius: 16px;
      background: #dfd5c2;
      border: 6px solid #a98e68;
      overflow-x: auto;
    }

    .bed-grid {
      display: grid;
      gap: 10px;
      min-width: fit-content;
    }

    .grid-cell {
      position: relative;
      min-height: 126px;
      padding: 14px 10px 10px;
      border-radius: 12px;
      border: 1.5px dashed rgba(94, 77, 53, 0.35);
      background: #efe9dc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      cursor: pointer;
      font-family: inherit;
      text-align: center;
      transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease, background 120ms ease;

      &:hover {
        transform: translateY(-2px);
        background: #faf6ed;
        border-color: var(--brand-primary);
        box-shadow: 0 4px 14px rgba(45, 90, 61, 0.14);
      }

      &.occupied {
        background: #fcfbf7;
        border-style: solid;
        border-color: #d6cfc0;
      }

      &.conflict {
        border-color: var(--brand-danger);
      }
    }

    .plant-photo-circle {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      overflow: hidden;
      border: 2.5px solid var(--border-subtle);
      background: #efe9dc;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
      flex-shrink: 0;
    }

    .plant-photo {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .plant-initial {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      color: #fff;
      font-family: 'Fraunces', Georgia, serif;
      font-size: 1.2rem;
      font-weight: 600;
    }

    .plant-name {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.2;
    }

    .stage-pill {
      font-size: 0.7rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--bg-surface-muted);
      color: var(--text-secondary);

      &.harvest-ready { background: var(--brand-terracotta-soft); color: var(--brand-terracotta); }
      &.flowering { background: var(--brand-amber-soft); color: #8c5e14; }
      &.growing { background: var(--brand-primary-soft); color: var(--brand-primary); }
    }

    .note-indicator {
      position: absolute;
      bottom: 6px;
      right: 6px;
      font-size: 14px;
      width: 14px;
      height: 14px;
      color: var(--text-muted);
    }

    .compat-badge {
      position: absolute;
      top: 7px;
      right: 7px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
      display: grid;
      place-items: center;

      &.good { background: #3b7d4f; }
      &.avoid { background: var(--brand-danger); }
    }

    .empty-plus {
      font-size: 22px;
      width: 22px;
      height: 22px;
      color: #8b7b63;
    }

    .empty-label {
      font-size: 0.78rem;
      color: #7c6f5c;
      font-weight: 600;
    }

    .coord {
      position: absolute;
      top: 6px;
      left: 8px;
      font-size: 0.68rem;
      color: rgba(83, 97, 86, 0.55);
      font-weight: 600;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-top: 14px;
      font-size: 0.82rem;
      color: var(--text-secondary);

      span { display: inline-flex; align-items: center; gap: 6px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
      .dot.good { background: #3b7d4f; }
      .dot.avoid { background: var(--brand-danger); }
      .legend-hint { margin-left: auto; color: var(--text-muted); }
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

  selectBed(bedId: string): void {
    this.selectedBedId.set(bedId);
  }

  readonly brokenImages = new Set<string>();

  onImgError(plantId: string): void {
    this.brokenImages.add(plantId);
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

  openCellDialog(bed: GardenBed, slot: GridSlot): void {
    this.dialog
      .open<BedCellDialogComponent, BedCellDialogData, BedCellDialogResult>(
        BedCellDialogComponent,
        {
          width: '540px',
          maxWidth: '94vw',
          data: { bed, row: slot.row, col: slot.col, cell: slot.cell },
        }
      )
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        if (result.action === 'clear') {
          await this.store.updateBedCell(bed.id, slot.key, null);
          this.snackBar.open(`Cleared Row ${slot.row + 1}, Col ${slot.col + 1}`, 'OK', {
            duration: 2000,
          });
          return;
        }
        await this.store.updateBedCell(bed.id, slot.key, result.cell);
        const plantName = this.store.plantMap().get(result.cell.plantId)?.name ?? 'Plant';
        this.snackBar.open(
          `Saved ${plantName} at Row ${slot.row + 1}, Col ${slot.col + 1}`,
          'OK',
          { duration: 2200 }
        );
      });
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
