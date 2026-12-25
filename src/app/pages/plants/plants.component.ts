import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Plant, PlantCategory, SUN_LABELS } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { PlantDialogComponent } from './plant-dialog.component';

@Component({
  selector: 'app-plants',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-shell">
      <header class="page-header">
        <div>
          <h1>Plant Catalog</h1>
          <p>Browse spacing, watering cadence, harvest timing, and companion pairings.</p>
        </div>
        <button mat-flat-button type="button" (click)="openAddPlantDialog()">
          <mat-icon>add</mat-icon>
          Add Custom Plant
        </button>
      </header>

      <div class="filter-bar">
        <mat-form-field appearance="outline" class="search-field" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <input
            matInput
            placeholder="Search plants or companions…"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
          />
        </mat-form-field>

        <div class="category-chips">
          @for (cat of categories; track cat.value) {
            <button
              type="button"
              class="filter-chip"
              [class.active]="selectedCategory() === cat.value"
              (click)="selectedCategory.set(cat.value)"
            >
              {{ cat.label }}
            </button>
          }
        </div>
      </div>

      @if (filteredPlants().length === 0) {
        <div class="empty-state">
          <mat-icon>search_off</mat-icon>
          <h3>No matching plants</h3>
          <p>Try clearing your search filter or add a custom plant variety.</p>
          <button mat-stroked-button type="button" (click)="search.set(''); selectedCategory.set('all')">
            Reset filters
          </button>
        </div>
      } @else {
        <div class="plants-grid">
          @for (plant of filteredPlants(); track plant.id) {
            <article class="plant-card surface-card">
              <div class="plant-card-top">
                <div class="plant-photo-wrap" [style.border-color]="plant.color" [style.background]="plant.color">
                  @if (store.getPlantImage(plant) && !brokenImages.has(plant.id)) {
                    <img
                      class="plant-photo"
                      [src]="store.getPlantImage(plant)"
                      [alt]="plant.name"
                      loading="lazy"
                      (error)="onImgError(plant.id)"
                    />
                  } @else {
                    <span class="plant-initial">{{ plant.name.charAt(0).toUpperCase() }}</span>
                  }
                </div>
                <div class="plant-heading">
                  <h3>{{ plant.name }}</h3>
                  @if (plant.scientificName) {
                    <span class="latin">{{ plant.scientificName }}</span>
                  }
                </div>
                @if (plant.isCustom) {
                  <button
                    mat-icon-button
                    type="button"
                    aria-label="Delete custom plant"
                    (click)="deleteCustomPlant(plant)"
                  >
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                }
              </div>

              <div class="meta-pills">
                <span class="badge-chip">{{ plant.category }}</span>
                <span class="badge-chip sage">{{ sunLabels[plant.sun] }}</span>
                <span class="badge-chip amber">{{ plant.season }}</span>
              </div>

              <div class="spec-row">
                <div>
                  <span>Spacing</span>
                  <strong>{{ plant.spacingPerSqFt }} / ft²</strong>
                </div>
                <div>
                  <span>Water</span>
                  <strong>Every {{ plant.waterFrequencyDays }}d</strong>
                </div>
                <div>
                  <span>Harvest</span>
                  <strong>{{ plant.daysToHarvest }}d</strong>
                </div>
              </div>

              @if (plant.notes) {
                <p class="plant-notes">{{ plant.notes }}</p>
              }

              @if (plant.companions.length > 0) {
                <div class="pairing-line">
                  <mat-icon class="good">check_circle</mat-icon>
                  <span>Pairs with {{ plant.companions.join(', ') }}</span>
                </div>
              }
              @if (plant.avoid.length > 0) {
                <div class="pairing-line">
                  <mat-icon class="avoid">block</mat-icon>
                  <span>Keep away from {{ plant.avoid.join(', ') }}</span>
                </div>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 22px;
    }

    .search-field {
      flex: 1;
      min-width: 240px;
      max-width: 380px;
      background: var(--bg-surface);
      border-radius: 12px;
    }

    .category-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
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

      &:hover { border-color: var(--brand-moss); color: var(--text-primary); }
      &.active { background: var(--brand-primary); border-color: var(--brand-primary); color: #fff; }
    }

    .plants-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 18px;
    }

    .plant-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: transform 140ms ease, box-shadow 140ms ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
      }
    }

    .plant-card-top {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .plant-photo-wrap {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      overflow: hidden;
      flex-shrink: 0;
      border: 2px solid var(--border-subtle);
      background: #efe9dc;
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
      font-size: 1.35rem;
      font-weight: 600;
    }

    .plant-heading {
      flex: 1;
      min-width: 0;
      h3 { font-size: 1.12rem; font-weight: 600; line-height: 1.2; }
      .latin { font-size: 0.78rem; color: var(--text-muted); font-style: italic; }
    }

    .meta-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      text-transform: capitalize;
    }

    .spec-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bg-canvas);

      div { display: flex; flex-direction: column; }
      span { font-size: 0.72rem; color: var(--text-muted); }
      strong { font-size: 0.85rem; }
    }

    .plant-notes {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .pairing-line {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      font-size: 0.8rem;
      color: var(--text-secondary);

      mat-icon { font-size: 16px; width: 16px; height: 16px; margin-top: 1px; flex-shrink: 0; }
      mat-icon.good { color: #3b7d4f; }
      mat-icon.avoid { color: var(--brand-danger); }
    }
  `],
})
export class PlantsComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly sunLabels = SUN_LABELS;
  readonly search = signal('');
  readonly selectedCategory = signal<PlantCategory | 'all'>('all');

  readonly categories: Array<{ value: PlantCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All Plants' },
    { value: 'vegetable', label: 'Vegetables' },
    { value: 'herb', label: 'Herbs' },
    { value: 'flower', label: 'Flowers' },
    { value: 'fruit', label: 'Fruits' },
  ];

  readonly filteredPlants = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.store.allPlants().filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.scientificName?.toLowerCase().includes(q) ?? false) ||
        p.companions.some((c) => c.toLowerCase().includes(q)) ||
        (p.notes?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  openAddPlantDialog(): void {
    this.dialog
      .open(PlantDialogComponent, { width: '520px', maxWidth: '94vw' })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        await this.store.addCustomPlant(result);
        this.snackBar.open(`Added "${result.name}" to catalog`, 'OK', { duration: 2200 });
      });
  }

  readonly brokenImages = new Set<string>();

  onImgError(plantId: string): void {
    this.brokenImages.add(plantId);
  }

  async deleteCustomPlant(plant: Plant): Promise<void> {
    if (!confirm(`Remove custom plant "${plant.name}"?`)) return;
    await this.store.deleteCustomPlant(plant.id);
    this.snackBar.open(`Removed "${plant.name}"`, 'OK', { duration: 2000 });
  }
}
