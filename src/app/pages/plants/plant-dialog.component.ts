import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { GrowingSeason, PlantCategory, SunExposure } from '../../models/garden.models';

@Component({
  selector: 'app-plant-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title class="font-display">Add Custom Plant</h2>
    <mat-dialog-content>
      <form class="dialog-form-grid" id="plantForm" (ngSubmit)="save()">
        <mat-form-field appearance="outline">
          <mat-label>Plant Name</mat-label>
          <input matInput name="name" [(ngModel)]="name" required maxlength="80" placeholder="e.g. Sugar Snap Pea" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select name="category" [(ngModel)]="category">
            <mat-option value="vegetable">Vegetable</mat-option>
            <mat-option value="herb">Herb</mat-option>
            <mat-option value="flower">Flower</mat-option>
            <mat-option value="fruit">Fruit</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Sun Requirement</mat-label>
          <mat-select name="sun" [(ngModel)]="sun">
            <mat-option value="full-sun">Full Sun</mat-option>
            <mat-option value="partial-shade">Partial Shade</mat-option>
            <mat-option value="full-shade">Full Shade</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Primary Season</mat-label>
          <mat-select name="season" [(ngModel)]="season">
            <mat-option value="spring">Spring</mat-option>
            <mat-option value="summer">Summer</mat-option>
            <mat-option value="fall">Fall</mat-option>
            <mat-option value="winter">Winter</mat-option>
            <mat-option value="all-season">All Season</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Water Every (days)</mat-label>
          <input matInput type="number" name="waterFrequencyDays" [(ngModel)]="waterFrequencyDays" min="1" max="30" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Days to Harvest</mat-label>
          <input matInput type="number" name="daysToHarvest" [(ngModel)]="daysToHarvest" min="1" max="365" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Plants per sq ft</mat-label>
          <input matInput type="number" name="spacingPerSqFt" [(ngModel)]="spacingPerSqFt" min="1" max="36" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Badge Color</mat-label>
          <input matInput type="color" name="color" [(ngModel)]="color" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Good Companions (comma-separated)</mat-label>
          <input matInput name="companionsText" [(ngModel)]="companionsText" placeholder="e.g. Rainbow Carrot, Sweet Basil" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Growing Notes</mat-label>
          <textarea matInput name="notes" [(ngModel)]="notes" rows="2" maxlength="500"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="submit" form="plantForm" [disabled]="!name.trim()">
        Save Plant
      </button>
    </mat-dialog-actions>
  `,
})
export class PlantDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PlantDialogComponent>);

  name = '';
  category: PlantCategory = 'vegetable';
  sun: SunExposure = 'full-sun';
  season: GrowingSeason = 'spring';
  waterFrequencyDays = 2;
  daysToHarvest = 60;
  spacingPerSqFt = 4;
  color = '#3f7a4d';
  companionsText = '';
  notes = '';

  save(): void {
    if (!this.name.trim()) return;
    const iconByCat: Record<PlantCategory, string> = {
      vegetable: 'spa',
      herb: 'yard',
      flower: 'local_florist',
      fruit: 'favorite',
    };
    this.dialogRef.close({
      name: this.name.trim(),
      category: this.category,
      sun: this.sun,
      season: this.season,
      waterFrequencyDays: Math.min(30, Math.max(1, Number(this.waterFrequencyDays) || 2)),
      daysToHarvest: Math.min(365, Math.max(1, Number(this.daysToHarvest) || 60)),
      spacingPerSqFt: Math.min(36, Math.max(1, Number(this.spacingPerSqFt) || 1)),
      companions: this.companionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      avoid: [],
      color: this.color || '#3f7a4d',
      icon: iconByCat[this.category],
      notes: this.notes.trim(),
    });
  }
}
