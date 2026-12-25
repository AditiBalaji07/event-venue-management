import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { RegistrationService } from '../../services/registration.service';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { EventRecord, Registration, RegistrationStatus } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

@Component({
  selector: 'app-registrations',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Attendee Registrations</h1>
        <p class="page-subtitle">Register attendees, enforce event capacity limits, manage cancellations, and export records.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" (click)="exportCsv()" [disabled]="registrations().length === 0" id="btn-export-csv">
          Export CSV
        </button>
        <button type="button" class="btn btn-primary" (click)="openCreate()" id="btn-add-registration">+ Register Attendee</button>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" class="search-input" placeholder="Search attendee, email, or event..."
                   [(ngModel)]="searchTerm" (ngModelChange)="load()">
          </div>
          <select class="filter-select" [(ngModel)]="eventFilter" (ngModelChange)="load()">
            <option value="">All Events</option>
            @for (ev of events(); track ev.eventId) {
              <option [value]="ev.eventId">{{ ev.eventName }}</option>
            }
          </select>
          <select class="filter-select" [(ngModel)]="statusFilter" (ngModelChange)="load()">
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="WAITLISTED">Waitlisted</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">
          <strong class="mono">{{ registrations().length }}</strong> record(s)
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Loading attendee registrations..."></app-loading-spinner>
      } @else if (registrations().length === 0) {
        <app-empty-state title="No registrations found" description="Register an attendee or change your active filters."></app-empty-state>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Attendee</th>
                <th>Event</th>
                <th>Sessions</th>
                <th>Date</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (r of registrations(); track r.registrationId) {
                <tr>
                  <td>
                    <div class="cell-primary">{{ r.attendeeName }}</div>
                    <div class="cell-sub">{{ r.attendeeEmail }}</div>
                    <div class="cell-sub mono" style="font-size:11.5px;">{{ r.phone }}</div>
                  </td>
                  <td style="max-width:190px;">
                    <div class="cell-primary" style="font-size:13px;">{{ r.eventName }}</div>
                    <div class="cell-sub"><span class="code-tag">{{ r.eventCode }}</span></div>
                  </td>
                  <td style="font-size:12.5px;color:var(--text-secondary);max-width:160px;">
                    {{ r.sessionSelection || 'All tracks' }}
                  </td>
                  <td class="mono" style="font-size:12px;color:var(--text-secondary);white-space:nowrap;">
                    {{ r.registrationDate | date:'MMM d, y' }}
                  </td>
                  <td><app-status-badge [status]="r.registrationStatus"></app-status-badge></td>
                  <td>
                    <div class="row-actions" style="gap:2px;">
                      <button type="button" class="btn btn-ghost btn-sm" style="padding:5px 7px;" (click)="selectedReg.set(r)">View</button>
                      <button type="button" class="btn btn-ghost btn-sm" style="padding:5px 7px;" (click)="openEdit(r)">Edit</button>
                      @if (r.registrationStatus !== 'CANCELLED') {
                        <button type="button" class="btn btn-ghost btn-sm" style="padding:5px 7px;color:var(--accent-warm);" (click)="cancelTarget.set(r)">Cancel</button>
                      } @else {
                        <button type="button" class="btn btn-ghost btn-sm" style="padding:5px 7px;color:var(--accent-primary);" (click)="reactivate(r)">Restore</button>
                      }
                      <button type="button" class="btn-icon danger" (click)="deleteTarget.set(r)" title="Delete registration">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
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
      <div class="modal-backdrop" (click)="formOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2 class="modal-title">{{ editingId() ? 'Edit Registration' : 'Register Attendee' }}</h2>
            <button type="button" class="btn-icon" (click)="formOpen.set(false)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert alert-error">{{ formError() }}</div>
              }
              <div class="form-grid">
                <div class="form-field full">
                  <label class="form-label" for="regEvent">Event <span class="req">*</span></label>
                  <select id="regEvent" class="form-control" formControlName="eventId" [class.invalid]="invalid('eventId')">
                    <option [ngValue]="0" disabled>Select an event...</option>
                    @for (ev of events(); track ev.eventId) {
                      <option [ngValue]="ev.eventId">
                        {{ ev.eventCode }} — {{ ev.eventName }} ({{ ev.activeRegistrationCount || 0 }}/{{ ev.totalSessionCapacity || 0 }} active)
                      </option>
                    }
                  </select>
                  @if (selectedEventHint(); as eh) {
                    <span class="field-hint">
                      Remaining seats: {{ eh.remainingCapacity || 0 }} · Status: {{ eh.eventStatus }}
                    </span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="attendeeName">Attendee Name <span class="req">*</span></label>
                  <input id="attendeeName" type="text" class="form-control" formControlName="attendeeName"
                         placeholder="Full name" [class.invalid]="invalid('attendeeName')">
                  @if (invalid('attendeeName')) {
                    <span class="field-error">Attendee name is required (min 2 chars).</span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="attendeeEmail">Attendee Email <span class="req">*</span></label>
                  <input id="attendeeEmail" type="email" class="form-control" formControlName="attendeeEmail"
                         placeholder="attendee@company.com" [class.invalid]="invalid('attendeeEmail')">
                  @if (invalid('attendeeEmail')) {
                    <span class="field-error">Enter a valid email address.</span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="attendeePhone">Phone Number <span class="req">*</span></label>
                  <input id="attendeePhone" type="text" class="form-control mono" formControlName="phone"
                         placeholder="+91 98200 10201" [class.invalid]="invalid('phone')">
                  @if (invalid('phone')) {
                    <span class="field-error">Enter a valid phone number.</span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="regDate">Registration Date</label>
                  <input id="regDate" type="date" class="form-control mono" formControlName="registrationDate">
                </div>

                <div class="form-field">
                  <label class="form-label" for="regStatus">Status <span class="req">*</span></label>
                  <select id="regStatus" class="form-control" formControlName="registrationStatus">
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="WAITLISTED">Waitlisted</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>

                <div class="form-field full">
                  <label class="form-label" for="sessionSelection">Session Selection (optional)</label>
                  <input id="sessionSelection" type="text" class="form-control" formControlName="sessionSelection"
                         placeholder="e.g. Keynote, Clean REST Contracts">
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Register Attendee') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Detail Modal -->
    @if (selectedReg(); as r) {
      <div class="modal-backdrop" (click)="selectedReg.set(null)">
        <div class="modal-panel sm" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <app-status-badge [status]="r.registrationStatus"></app-status-badge>
              <h2 class="modal-title" style="margin-top:6px;">{{ r.attendeeName }}</h2>
            </div>
            <button type="button" class="btn-icon" (click)="selectedReg.set(null)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="detail-grid" style="grid-template-columns:1fr;">
              <div>
                <div class="detail-item-label">Event</div>
                <div class="detail-item-val">{{ r.eventCode }} — {{ r.eventName }}</div>
              </div>
              <div>
                <div class="detail-item-label">Email</div>
                <div class="detail-item-val">{{ r.attendeeEmail }}</div>
              </div>
              <div>
                <div class="detail-item-label">Phone</div>
                <div class="detail-item-val mono">{{ r.phone }}</div>
              </div>
              <div>
                <div class="detail-item-label">Registration Date</div>
                <div class="detail-item-val mono">{{ r.registrationDate | date:'mediumDate' }}</div>
              </div>
              <div>
                <div class="detail-item-label">Session Selection</div>
                <div class="detail-item-val">{{ r.sessionSelection || 'General Admission / All Sessions' }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="selectedReg.set(null)">Close</button>
            <button type="button" class="btn btn-primary" (click)="openEdit(r); selectedReg.set(null)">Edit</button>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!cancelTarget()"
      title="Cancel Registration"
      [message]="'Cancel registration for ' + (cancelTarget()?.attendeeName || '') + '?'"
      hint="Cancelled registrations remain in the audit list but stop counting toward active event capacity."
      confirmText="Cancel Registration"
      [danger]="false"
      [busy]="busyAction()"
      (cancel)="cancelTarget.set(null)"
      (confirm)="confirmCancel()">
    </app-confirm-dialog>

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Registration"
      [message]="'Permanently delete the registration record for ' + (deleteTarget()?.attendeeName || '') + '?'"
      confirmText="Delete Record"
      [busy]="busyAction()"
      (cancel)="deleteTarget.set(null)"
      (confirm)="confirmDelete()">
    </app-confirm-dialog>
  `
})
export class RegistrationsComponent implements OnInit {
  private readonly regService = inject(RegistrationService);
  private readonly eventService = inject(EventService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly registrations = signal<Registration[]>([]);
  readonly events = signal<EventRecord[]>([]);
  readonly loading = signal(true);
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly selectedReg = signal<Registration | null>(null);
  readonly cancelTarget = signal<Registration | null>(null);
  readonly deleteTarget = signal<Registration | null>(null);
  readonly busyAction = signal(false);

  searchTerm = '';
  eventFilter = '';
  statusFilter = '';

  readonly form = this.fb.nonNullable.group({
    eventId: [0, [Validators.required, Validators.min(1)]],
    attendeeName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    attendeeEmail: ['', [Validators.required, Validators.email, Validators.maxLength(180)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9][0-9\s\-()]{6,22}$/)]],
    registrationDate: [new Date().toISOString().slice(0, 10)],
    registrationStatus: ['CONFIRMED' as RegistrationStatus, [Validators.required]],
    sessionSelection: ['', [Validators.maxLength(300)]]
  });

  ngOnInit(): void {
    const qEvent = this.route.snapshot.queryParamMap.get('eventId');
    if (qEvent) this.eventFilter = qEvent;
    this.refreshAll();
  }

  refreshAll(): void {
    this.loading.set(true);
    forkJoin({
      events: this.eventService.getAll(),
      registrations: this.regService.getAll({
        eventId: this.eventFilter,
        status: this.statusFilter,
        search: this.searchTerm
      })
    }).subscribe({
      next: ({ events, registrations }) => {
        this.events.set(events);
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load registrations', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  load(): void {
    this.loading.set(true);
    this.regService.getAll({
      eventId: this.eventFilter,
      status: this.statusFilter,
      search: this.searchTerm
    }).subscribe({
      next: (data) => {
        this.registrations.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load registrations', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  selectedEventHint(): EventRecord | undefined {
    const id = this.form.controls.eventId.value;
    return this.events().find((e) => e.eventId === id);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set('');
    const defaultEventId = this.eventFilter
      ? Number(this.eventFilter)
      : (this.events().find((e) => e.eventStatus === 'PUBLISHED' || e.eventStatus === 'ONGOING')?.eventId ?? this.events()[0]?.eventId ?? 0);
    this.form.reset({
      eventId: defaultEventId,
      attendeeName: '',
      attendeeEmail: '',
      phone: '',
      registrationDate: new Date().toISOString().slice(0, 10),
      registrationStatus: 'CONFIRMED',
      sessionSelection: ''
    });
    this.formOpen.set(true);
  }

  openEdit(r: Registration): void {
    this.editingId.set(r.registrationId ?? null);
    this.formError.set('');
    this.form.reset({
      eventId: r.eventId,
      attendeeName: r.attendeeName,
      attendeeEmail: r.attendeeEmail,
      phone: r.phone,
      registrationDate: r.registrationDate ?? new Date().toISOString().slice(0, 10),
      registrationStatus: r.registrationStatus,
      sessionSelection: r.sessionSelection ?? ''
    });
    this.formOpen.set(true);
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
    const payload: Registration = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id ? this.regService.update(id, payload) : this.regService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Registration updated' : 'Attendee registered', `${saved.attendeeName} saved.`);
        this.refreshAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(extractApiError(err));
      }
    });
  }

  confirmCancel(): void {
    const r = this.cancelTarget();
    if (!r?.registrationId) return;
    this.busyAction.set(true);
    this.regService.updateStatus(r.registrationId, 'CANCELLED').subscribe({
      next: () => {
        this.busyAction.set(false);
        this.cancelTarget.set(null);
        this.toast.success('Registration cancelled', `${r.attendeeName} no longer counts toward active capacity.`);
        this.refreshAll();
      },
      error: (err) => {
        this.busyAction.set(false);
        this.cancelTarget.set(null);
        this.toast.error('Cancel failed', extractApiError(err));
      }
    });
  }

  reactivate(r: Registration): void {
    if (!r.registrationId) return;
    this.regService.updateStatus(r.registrationId, 'CONFIRMED').subscribe({
      next: () => {
        this.toast.success('Registration restored', `${r.attendeeName} is confirmed again.`);
        this.refreshAll();
      },
      error: (err) => this.toast.error('Cannot restore registration', extractApiError(err))
    });
  }

  confirmDelete(): void {
    const r = this.deleteTarget();
    if (!r?.registrationId) return;
    this.busyAction.set(true);
    this.regService.delete(r.registrationId).subscribe({
      next: () => {
        this.busyAction.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Record deleted', `Removed registration for ${r.attendeeName}.`);
        this.refreshAll();
      },
      error: (err) => {
        this.busyAction.set(false);
        this.deleteTarget.set(null);
        this.toast.error('Delete failed', extractApiError(err));
      }
    });
  }

  exportCsv(): void {
    const headers = ['ID', 'Event Code', 'Event Name', 'Attendee Name', 'Email', 'Phone', 'Registration Date', 'Status', 'Session Selection'];
    const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = this.registrations().map((r) => [
      r.registrationId,
      r.eventCode,
      r.eventName,
      r.attendeeName,
      r.attendeeEmail,
      r.phone,
      r.registrationDate,
      r.registrationStatus,
      r.sessionSelection ?? ''
    ].map(esc).join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast.success('CSV exported', `Downloaded ${rows.length} attendee registration(s).`);
  }
}
