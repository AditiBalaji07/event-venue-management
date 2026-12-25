import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { VenueService } from '../../services/venue.service';
import { ToastService } from '../../services/toast.service';
import { Venue } from '../../models/models';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

@Component({
  selector: 'app-venues',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Venues &amp; Capacity Master</h1>
        <p class="page-subtitle">Manage event halls, room capacities, locations, and available AV facilities.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" (click)="openCreate()" id="btn-add-venue">+ Add Venue</button>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" class="search-input" placeholder="Search by code, venue name, city, or facilities..."
                   [(ngModel)]="searchTerm" (ngModelChange)="load()">
          </div>
        </div>
        <div class="segmented">
          <button type="button" [class.active]="viewMode() === 'cards'" (click)="viewMode.set('cards')">Cards</button>
          <button type="button" [class.active]="viewMode() === 'table'" (click)="viewMode.set('table')">Table</button>
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Loading venues..."></app-loading-spinner>
      } @else if (venues().length === 0) {
        <app-empty-state title="No venues found" description="Add your first venue or clear the search filter."></app-empty-state>
      } @else if (viewMode() === 'cards') {
        <div class="directory-grid">
          @for (v of venues(); track v.venueId) {
            <article class="dir-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <span class="code-tag">{{ v.venueCode }}</span>
                  <h3 style="font-size:16px;font-weight:700;margin-top:8px;">{{ v.venueName }}</h3>
                  <div class="cell-sub">{{ v.city }} · {{ v.address }}</div>
                </div>
                <div style="text-align:right;flex-shrink:0;">
                  <div class="mono" style="font-size:20px;font-weight:700;color:var(--accent-primary);">{{ v.capacity }}</div>
                  <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;">Seats</div>
                </div>
              </div>

              @if (v.facilities) {
                <div class="facility-chips">
                  @for (f of splitFacilities(v.facilities); track f) {
                    <span class="facility-chip">{{ f }}</span>
                  }
                </div>
              }

              <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:12.5px;color:var(--text-secondary);">
                  <strong class="mono">{{ v.sessionCount || 0 }}</strong> scheduled session(s)
                </span>
                <div class="row-actions">
                  <button type="button" class="btn btn-ghost btn-sm" (click)="selectedVenue.set(v)">Details</button>
                  <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(v)">Edit</button>
                  <button type="button" class="btn-icon danger" (click)="deleteTarget.set(v)" title="Delete venue">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Venue Name</th>
                <th>City</th>
                <th>Capacity</th>
                <th>Sessions</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (v of venues(); track v.venueId) {
                <tr>
                  <td><span class="code-tag">{{ v.venueCode }}</span></td>
                  <td>
                    <div class="cell-primary">{{ v.venueName }}</div>
                    <div class="cell-sub">{{ v.address }}</div>
                  </td>
                  <td>{{ v.city }}</td>
                  <td class="mono" style="font-weight:600;">{{ v.capacity }}</td>
                  <td class="mono">{{ v.sessionCount || 0 }}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-ghost btn-sm" (click)="selectedVenue.set(v)">Details</button>
                      <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(v)">Edit</button>
                      <button type="button" class="btn-icon danger" (click)="deleteTarget.set(v)" title="Delete venue">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <!-- Create / Edit Modal -->
    @if (formOpen()) {
      <div class="modal-backdrop" (click)="closeForm()">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2 class="modal-title">{{ editingId() ? 'Edit Venue' : 'Add New Venue' }}</h2>
            <button type="button" class="btn-icon" (click)="closeForm()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert alert-error">{{ formError() }}</div>
              }
              <div class="form-grid">
                <div class="form-field">
                  <label class="form-label" for="venueCode">Venue Code <span class="req">*</span></label>
                  <input id="venueCode" type="text" class="form-control mono" formControlName="venueCode"
                         placeholder="e.g. VEN-PUN-01" [class.invalid]="invalid('venueCode')">
                  @if (invalid('venueCode')) {
                    <span class="field-error">Required (3–30 characters).</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="venueCapacity">Capacity (seats) <span class="req">*</span></label>
                  <input id="venueCapacity" type="number" class="form-control mono" formControlName="capacity"
                         min="1" placeholder="e.g. 120" [class.invalid]="invalid('capacity')">
                  @if (invalid('capacity')) {
                    <span class="field-error">Capacity must be a positive number (≥ 1).</span>
                  }
                </div>
                <div class="form-field full">
                  <label class="form-label" for="venueName">Venue Name <span class="req">*</span></label>
                  <input id="venueName" type="text" class="form-control" formControlName="venueName"
                         placeholder="e.g. Grand Meridian Auditorium" [class.invalid]="invalid('venueName')">
                  @if (invalid('venueName')) {
                    <span class="field-error">Venue name is required (2–150 characters).</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="venueCity">City <span class="req">*</span></label>
                  <input id="venueCity" type="text" class="form-control" formControlName="city"
                         placeholder="e.g. Mumbai" [class.invalid]="invalid('city')">
                  @if (invalid('city')) {
                    <span class="field-error">City is required (2–100 characters).</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="venueAddress">Address <span class="req">*</span></label>
                  <input id="venueAddress" type="text" class="form-control" formControlName="address"
                         placeholder="Street and building details" [class.invalid]="invalid('address')">
                  @if (invalid('address')) {
                    <span class="field-error">Address is required (min 5 characters).</span>
                  }
                </div>
                <div class="form-field full">
                  <label class="form-label" for="venueFacilities">Facilities (comma-separated)</label>
                  <textarea id="venueFacilities" class="form-control" formControlName="facilities"
                            placeholder="4K Projector, Wireless Mics, Hybrid Streaming, Wi-Fi"></textarea>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Create Venue') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Detail Modal -->
    @if (selectedVenue(); as v) {
      <div class="modal-backdrop" (click)="selectedVenue.set(null)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <span class="code-tag">{{ v.venueCode }}</span>
              <h2 class="modal-title" style="margin-top:6px;">{{ v.venueName }}</h2>
            </div>
            <button type="button" class="btn-icon" (click)="selectedVenue.set(null)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="detail-grid">
              <div>
                <div class="detail-item-label">City</div>
                <div class="detail-item-val">{{ v.city }}</div>
              </div>
              <div>
                <div class="detail-item-label">Maximum Capacity</div>
                <div class="detail-item-val mono">{{ v.capacity }} seats</div>
              </div>
              <div style="grid-column:1 / -1;">
                <div class="detail-item-label">Address</div>
                <div class="detail-item-val">{{ v.address }}</div>
              </div>
              <div>
                <div class="detail-item-label">Scheduled Sessions</div>
                <div class="detail-item-val mono">{{ v.sessionCount || 0 }}</div>
              </div>
              <div style="grid-column:1 / -1;">
                <div class="detail-item-label">Facilities</div>
                <div class="facility-chips" style="margin-top:6px;">
                  @if (v.facilities) {
                    @for (f of splitFacilities(v.facilities); track f) {
                      <span class="facility-chip">{{ f }}</span>
                    }
                  } @else {
                    <span class="cell-sub">None recorded</span>
                  }
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="selectedVenue.set(null)">Close</button>
            <button type="button" class="btn btn-primary" (click)="openEdit(v); selectedVenue.set(null)">Edit Venue</button>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Venue"
      [message]="'Delete ' + (deleteTarget()?.venueName || 'this venue') + ' permanently?'"
      hint="Venues with scheduled sessions cannot be deleted until those sessions are reassigned or removed."
      confirmText="Delete Venue"
      [busy]="deleting()"
      (cancel)="deleteTarget.set(null)"
      (confirm)="confirmDelete()">
    </app-confirm-dialog>
  `
})
export class VenuesComponent implements OnInit {
  private readonly venueService = inject(VenueService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly venues = signal<Venue[]>([]);
  readonly loading = signal(true);
  readonly viewMode = signal<'cards' | 'table'>('cards');
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly selectedVenue = signal<Venue | null>(null);
  readonly deleteTarget = signal<Venue | null>(null);
  readonly deleting = signal(false);

  searchTerm = '';

  readonly form = this.fb.nonNullable.group({
    venueCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    venueName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    address: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
    city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    capacity: [50, [Validators.required, Validators.min(1)]],
    facilities: ['', [Validators.maxLength(500)]]
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.venueService.getAll(this.searchTerm).subscribe({
      next: (data) => {
        this.venues.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load venues', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({ venueCode: '', venueName: '', address: '', city: '', capacity: 60, facilities: '' });
    this.formOpen.set(true);
  }

  openEdit(v: Venue): void {
    this.editingId.set(v.venueId ?? null);
    this.formError.set('');
    this.form.reset({
      venueCode: v.venueCode,
      venueName: v.venueName,
      address: v.address,
      city: v.city,
      capacity: v.capacity,
      facilities: v.facilities ?? ''
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
  }

  invalid(ctrl: string): boolean {
    const c = this.form.get(ctrl);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    const payload: Venue = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id ? this.venueService.update(id, payload) : this.venueService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Venue updated' : 'Venue created', `${saved.venueName} saved successfully.`);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(extractApiError(err));
      }
    });
  }

  confirmDelete(): void {
    const v = this.deleteTarget();
    if (!v?.venueId) return;
    this.deleting.set(true);
    this.venueService.delete(v.venueId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Venue deleted', `${v.venueName} has been removed.`);
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error('Cannot delete venue', extractApiError(err));
      }
    });
  }

  splitFacilities(raw: string): string[] {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
}
