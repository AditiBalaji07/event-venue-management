import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SessionService } from '../../services/session.service';
import { EventService } from '../../services/event.service';
import { VenueService } from '../../services/venue.service';
import { SpeakerService } from '../../services/speaker.service';
import { ToastService } from '../../services/toast.service';
import { EventRecord, SessionRecord, Speaker, Venue } from '../../models/models';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

function timeRangeValidator(group: AbstractControl): ValidationErrors | null {
  const s = group.get('startDateTime')?.value;
  const e = group.get('endDateTime')?.value;
  if (s && e && e <= s) return { timeRangeInvalid: true };
  return null;
}

@Component({
  selector: 'app-sessions',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Session Timetable</h1>
        <p class="page-subtitle">Schedule sessions with automated venue and speaker overlap conflict prevention.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" (click)="openCreate()" id="btn-schedule-session">+ Schedule Session</button>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" class="search-input" placeholder="Search title, venue, speaker..."
                   [(ngModel)]="searchTerm" (ngModelChange)="loadSessions()">
          </div>
          <select class="filter-select" [(ngModel)]="eventFilter" (ngModelChange)="loadSessions()">
            <option value="">All Events</option>
            @for (ev of events(); track ev.eventId) {
              <option [value]="ev.eventId">{{ ev.eventName }}</option>
            }
          </select>
          <select class="filter-select" [(ngModel)]="venueFilter" (ngModelChange)="loadSessions()">
            <option value="">All Venues</option>
            @for (v of venues(); track v.venueId) {
              <option [value]="v.venueId">{{ v.venueName }}</option>
            }
          </select>
          <select class="filter-select" [(ngModel)]="speakerFilter" (ngModelChange)="loadSessions()">
            <option value="">All Speakers</option>
            @for (sp of speakers(); track sp.speakerId) {
              <option [value]="sp.speakerId">{{ sp.speakerName }}</option>
            }
          </select>
        </div>

        <div class="segmented">
          <button type="button" [class.active]="viewMode() === 'timetable'" (click)="viewMode.set('timetable')">Timetable</button>
          <button type="button" [class.active]="viewMode() === 'table'" (click)="viewMode.set('table')">List</button>
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Loading session timetable..."></app-loading-spinner>
      } @else if (sessions().length === 0) {
        <app-empty-state title="No sessions scheduled" description="Schedule a session or widen your active filters."></app-empty-state>
      } @else if (viewMode() === 'timetable') {
        <div style="padding:22px;">
          @for (group of groupedByDay(); track group.dateKey) {
            <div class="timetable-day">
              <div class="timetable-day-header">
                <span class="date-chip">{{ group.dateKey | date:'EEE, MMM d, y' }}</span>
                <span style="font-size:12.5px;color:var(--text-muted);">{{ group.items.length }} session(s)</span>
              </div>
              <div class="timetable-grid">
                @for (ses of group.items; track ses.sessionId) {
                  <article class="session-slot">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <span class="session-time">{{ ses.startDateTime | date:'HH:mm' }} – {{ ses.endDateTime | date:'HH:mm' }}</span>
                      <span class="code-tag">{{ ses.eventCode }}</span>
                    </div>

                    <div class="session-slot-title">{{ ses.sessionTitle }}</div>

                    <div class="session-meta-row">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                      <span>{{ ses.eventName }}</span>
                    </div>
                    <div class="session-meta-row">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V7l7-4 7 4v14"/></svg>
                      <span><strong>{{ ses.venueName }}</strong> ({{ ses.venueCity }})</span>
                    </div>
                    <div class="session-meta-row">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>
                      <span>{{ ses.speakerName }}</span>
                    </div>

                    <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;">
                      <span class="mono" style="font-size:12px;color:var(--text-secondary);">
                        Cap: <strong>{{ ses.sessionCapacity }}</strong> / {{ ses.venueCapacity }}
                      </span>
                      <div class="row-actions">
                        <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(ses)">Edit</button>
                        <button type="button" class="btn-icon danger" (click)="deleteTarget.set(ses)" title="Delete session">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                        </button>
                      </div>
                    </div>
                  </article>
                }
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Schedule</th>
                <th>Venue</th>
                <th>Speaker</th>
                <th>Capacity</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ses of sessions(); track ses.sessionId) {
                <tr>
                  <td>
                    <div class="cell-primary">{{ ses.sessionTitle }}</div>
                    <div class="cell-sub"><span class="code-tag">{{ ses.eventCode }}</span> {{ ses.eventName }}</div>
                  </td>
                  <td style="white-space:nowrap;font-size:13px;" class="mono">
                    {{ ses.startDateTime | date:'MMM d, HH:mm' }}<br>
                    <span style="color:var(--text-muted);font-size:11.5px;">to {{ ses.endDateTime | date:'MMM d, HH:mm' }}</span>
                  </td>
                  <td>
                    <div class="cell-primary" style="font-size:13.5px;">{{ ses.venueName }}</div>
                    <div class="cell-sub">{{ ses.venueCity }}</div>
                  </td>
                  <td>
                    <div class="cell-primary" style="font-size:13.5px;">{{ ses.speakerName }}</div>
                    <div class="cell-sub">{{ ses.speakerOrganisation }}</div>
                  </td>
                  <td class="mono" style="font-weight:600;">{{ ses.sessionCapacity }} / {{ ses.venueCapacity }}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(ses)">Edit</button>
                      <button type="button" class="btn-icon danger" (click)="deleteTarget.set(ses)" title="Delete session">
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

    <!-- Schedule / Edit Modal -->
    @if (formOpen()) {
      <div class="modal-backdrop" (click)="formOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2 class="modal-title">{{ editingId() ? 'Edit Session' : 'Schedule New Session' }}</h2>
            <button type="button" class="btn-icon" (click)="formOpen.set(false)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert alert-error">
                  <div><strong>Schedule rejected:</strong> {{ formError() }}</div>
                </div>
              }
              <div class="form-grid">
                <div class="form-field full">
                  <label class="form-label" for="sessionTitle">Session Title <span class="req">*</span></label>
                  <input id="sessionTitle" type="text" class="form-control" formControlName="sessionTitle"
                         placeholder="e.g. Keynote: Designing Resilient Systems" [class.invalid]="invalid('sessionTitle')">
                  @if (invalid('sessionTitle')) {
                    <span class="field-error">Session title is required (3–200 characters).</span>
                  }
                </div>

                <div class="form-field full">
                  <label class="form-label" for="sessionEvent">Event <span class="req">*</span></label>
                  <select id="sessionEvent" class="form-control" formControlName="eventId" [class.invalid]="invalid('eventId')">
                    <option [ngValue]="0" disabled>Select an event...</option>
                    @for (ev of events(); track ev.eventId) {
                      <option [ngValue]="ev.eventId">{{ ev.eventCode }} — {{ ev.eventName }} ({{ ev.startDate }} to {{ ev.endDate }})</option>
                    }
                  </select>
                  @if (selectedEventHint(); as eh) {
                    <span class="field-hint">Valid session dates: {{ eh.startDate }} through {{ eh.endDate }} · Status: {{ eh.eventStatus }}</span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="sessionVenue">Venue <span class="req">*</span></label>
                  <select id="sessionVenue" class="form-control" formControlName="venueId" [class.invalid]="invalid('venueId')">
                    <option [ngValue]="0" disabled>Select a venue...</option>
                    @for (v of venues(); track v.venueId) {
                      <option [ngValue]="v.venueId">{{ v.venueName }} ({{ v.capacity }} max)</option>
                    }
                  </select>
                </div>

                <div class="form-field">
                  <label class="form-label" for="sessionSpeaker">Speaker <span class="req">*</span></label>
                  <select id="sessionSpeaker" class="form-control" formControlName="speakerId" [class.invalid]="invalid('speakerId')">
                    <option [ngValue]="0" disabled>Select a speaker...</option>
                    @for (sp of speakers(); track sp.speakerId) {
                      <option [ngValue]="sp.speakerId">{{ sp.speakerName }} ({{ sp.organisation }})</option>
                    }
                  </select>
                </div>

                <div class="form-field">
                  <label class="form-label" for="sessionStart">Start Date &amp; Time <span class="req">*</span></label>
                  <input id="sessionStart" type="datetime-local" class="form-control mono" formControlName="startDateTime"
                         [class.invalid]="invalid('startDateTime')">
                </div>

                <div class="form-field">
                  <label class="form-label" for="sessionEnd">End Date &amp; Time <span class="req">*</span></label>
                  <input id="sessionEnd" type="datetime-local" class="form-control mono" formControlName="endDateTime"
                         [class.invalid]="invalid('endDateTime') || form.hasError('timeRangeInvalid')">
                  @if (form.hasError('timeRangeInvalid')) {
                    <span class="field-error">End time must be after start time.</span>
                  }
                </div>

                <div class="form-field">
                  <label class="form-label" for="sessionCapacity">Session Capacity <span class="req">*</span></label>
                  <input id="sessionCapacity" type="number" class="form-control mono" formControlName="sessionCapacity" min="1"
                         [class.invalid]="invalid('sessionCapacity')">
                  @if (selectedVenueHint(); as vh) {
                    <span class="field-hint">Venue limit: max {{ vh.capacity }} seats at {{ vh.venueName }}.</span>
                  }
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Validating...' : (editingId() ? 'Save Changes' : 'Schedule Session') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Session"
      [message]="'Remove session ' + (deleteTarget()?.sessionTitle || '') + ' from the timetable?'"
      hint="Deletion is blocked if removing this session reduces total event capacity below active registrations."
      confirmText="Delete Session"
      [busy]="deleting()"
      (cancel)="deleteTarget.set(null)"
      (confirm)="confirmDelete()">
    </app-confirm-dialog>
  `
})
export class SessionsComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly speakerService = inject(SpeakerService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly sessions = signal<SessionRecord[]>([]);
  readonly events = signal<EventRecord[]>([]);
  readonly venues = signal<Venue[]>([]);
  readonly speakers = signal<Speaker[]>([]);
  readonly loading = signal(true);
  readonly viewMode = signal<'timetable' | 'table'>('timetable');

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly deleteTarget = signal<SessionRecord | null>(null);
  readonly deleting = signal(false);

  searchTerm = '';
  eventFilter = '';
  venueFilter = '';
  speakerFilter = '';

  readonly groupedByDay = computed(() => {
    const map = new Map<string, SessionRecord[]>();
    for (const s of this.sessions()) {
      const dateKey = s.startDateTime.slice(0, 10);
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(s);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, items]) => ({ dateKey, items }));
  });

  readonly form = this.fb.nonNullable.group({
    sessionTitle: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    eventId: [0, [Validators.required, Validators.min(1)]],
    venueId: [0, [Validators.required, Validators.min(1)]],
    speakerId: [0, [Validators.required, Validators.min(1)]],
    startDateTime: ['', [Validators.required]],
    endDateTime: ['', [Validators.required]],
    sessionCapacity: [40, [Validators.required, Validators.min(1)]]
  }, { validators: timeRangeValidator });

  ngOnInit(): void {
    const qEvent = this.route.snapshot.queryParamMap.get('eventId');
    if (qEvent) this.eventFilter = qEvent;

    forkJoin({
      events: this.eventService.getAll(),
      venues: this.venueService.getAll(),
      speakers: this.speakerService.getAll()
    }).subscribe({
      next: ({ events, venues, speakers }) => {
        this.events.set(events);
        this.venues.set(venues);
        this.speakers.set(speakers);
        this.loadSessions();
      },
      error: (err) => {
        this.toast.error('Failed to load master data', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  loadSessions(): void {
    this.loading.set(true);
    this.sessionService.getAll({
      eventId: this.eventFilter,
      venueId: this.venueFilter,
      speakerId: this.speakerFilter,
      search: this.searchTerm
    }).subscribe({
      next: (data) => {
        this.sessions.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load sessions', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  selectedEventHint(): EventRecord | undefined {
    const id = this.form.controls.eventId.value;
    return this.events().find((e) => e.eventId === id);
  }

  selectedVenueHint(): Venue | undefined {
    const id = this.form.controls.venueId.value;
    return this.venues().find((v) => v.venueId === id);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set('');
    const defaultEventId = this.eventFilter ? Number(this.eventFilter) : (this.events()[0]?.eventId ?? 0);
    const defaultEv = this.events().find((e) => e.eventId === defaultEventId);
    const defaultDate = defaultEv?.startDate ?? '2027-01-14';
    this.form.reset({
      sessionTitle: '',
      eventId: defaultEventId,
      venueId: this.venues()[0]?.venueId ?? 0,
      speakerId: this.speakers()[0]?.speakerId ?? 0,
      startDateTime: `${defaultDate}T10:00`,
      endDateTime: `${defaultDate}T11:30`,
      sessionCapacity: 40
    });
    this.formOpen.set(true);
  }

  openEdit(s: SessionRecord): void {
    this.editingId.set(s.sessionId ?? null);
    this.formError.set('');
    this.form.reset({
      sessionTitle: s.sessionTitle,
      eventId: s.eventId,
      venueId: s.venueId,
      speakerId: s.speakerId,
      startDateTime: s.startDateTime.slice(0, 16),
      endDateTime: s.endDateTime.slice(0, 16),
      sessionCapacity: s.sessionCapacity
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
    const raw = this.form.getRawValue();
    const payload: SessionRecord = {
      ...raw,
      startDateTime: raw.startDateTime.length === 16 ? raw.startDateTime + ':00' : raw.startDateTime,
      endDateTime: raw.endDateTime.length === 16 ? raw.endDateTime + ':00' : raw.endDateTime
    };
    const id = this.editingId();
    const req$ = id ? this.sessionService.update(id, payload) : this.sessionService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Session updated' : 'Session scheduled', `${saved.sessionTitle} saved without conflicts.`);
        this.loadSessions();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(extractApiError(err));
      }
    });
  }

  confirmDelete(): void {
    const s = this.deleteTarget();
    if (!s?.sessionId) return;
    this.deleting.set(true);
    this.sessionService.delete(s.sessionId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Session deleted', `${s.sessionTitle} removed from timetable.`);
        this.loadSessions();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error('Cannot delete session', extractApiError(err));
      }
    });
  }
}
