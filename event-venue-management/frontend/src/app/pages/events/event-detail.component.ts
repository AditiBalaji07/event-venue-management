import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { EventService } from '../../services/event.service';
import { SessionService } from '../../services/session.service';
import { RegistrationService } from '../../services/registration.service';
import { ToastService } from '../../services/toast.service';
import { EventRecord, EventStatus, Registration, SessionRecord } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    @if (loading()) {
      <div class="card"><app-loading-spinner label="Loading event overview..."></app-loading-spinner></div>
    } @else {
      @if (event(); as ev) {
      <div class="page-header">
        <div>
          <a routerLink="/events" style="font-size:13px;color:var(--accent-primary);font-weight:600;display:inline-block;margin-bottom:6px;">← Back to Events</a>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="code-tag">{{ ev.eventCode }}</span>
            <app-status-badge [status]="ev.eventStatus"></app-status-badge>
            <span class="badge badge-neutral">{{ ev.eventType }}</span>
          </div>
          <h1 class="page-title" style="margin-top:8px;">{{ ev.eventName }}</h1>
          <p class="page-subtitle">{{ ev.startDate | date:'mediumDate' }} – {{ ev.endDate | date:'mediumDate' }}</p>
        </div>

        <div class="header-actions">
          <select class="filter-select" [ngModel]="ev.eventStatus" (ngModelChange)="changeStatus($event)" aria-label="Change event status">
            <option value="DRAFT">Status: Draft</option>
            <option value="PUBLISHED">Status: Published</option>
            <option value="ONGOING">Status: Ongoing</option>
            <option value="COMPLETED">Status: Completed</option>
            <option value="CANCELLED">Status: Cancelled</option>
          </select>
          <a [routerLink]="['/events', ev.eventId, 'edit']" class="btn btn-secondary">Edit Event</a>
          <button type="button" class="btn btn-danger" (click)="deleteOpen.set(true)">Delete</button>
        </div>
      </div>

      @if (ev.description) {
        <div class="card card-pad" style="margin-bottom:20px;">
          <div class="detail-item-label">Overview</div>
          <p style="margin:6px 0 0;color:var(--text-secondary);line-height:1.65;">{{ ev.description }}</p>
        </div>
      }

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Scheduled Sessions</div>
          <div class="kpi-value">{{ ev.sessionCount || 0 }}</div>
          <div class="kpi-meta"><span class="mono">{{ ev.totalSessionCapacity || 0 }}</span> total session seats</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Active Registrations</div>
          <div class="kpi-value">{{ ev.activeRegistrationCount || 0 }}</div>
          <div class="kpi-meta">{{ ev.confirmedCount || 0 }} confirmed · {{ ev.waitlistedCount || 0 }} waitlisted</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Remaining Capacity</div>
          <div class="kpi-value" style="color:var(--accent-primary);">{{ ev.remainingCapacity || 0 }}</div>
          <div class="progress-track" style="margin-top:4px;">
            <div class="progress-fill" [class.warn]="fillPct(ev) >= 75 && fillPct(ev) < 100" [class.full]="fillPct(ev) >= 100" [style.width.%]="fillPct(ev)"></div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Cancelled</div>
          <div class="kpi-value" style="color:var(--text-muted);">{{ ev.cancelledCount || 0 }}</div>
          <div class="kpi-meta">Excluded from active capacity</div>
        </div>
      </div>

      <div class="two-col-grid">
        <!-- Event Sessions -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Event Sessions</h2>
              <div class="card-caption">Assigned venues &amp; speakers</div>
            </div>
            <a routerLink="/sessions" [queryParams]="{ eventId: ev.eventId }" class="btn btn-secondary btn-sm">Manage Timetable</a>
          </div>
          @if (sessions().length === 0) {
            <app-empty-state title="No sessions scheduled" description="Assign venues and speakers on the Session Timetable page."></app-empty-state>
          } @else {
            <div style="padding:14px 18px;display:flex;flex-direction:column;gap:10px;">
              @for (s of sessions(); track s.sessionId) {
                <div style="padding:12px 14px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);background:var(--bg-subtle);">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                    <div class="cell-primary" style="font-size:13.5px;">{{ s.sessionTitle }}</div>
                    <span class="session-time" style="flex-shrink:0;">{{ s.startDateTime | date:'MMM d, HH:mm' }}–{{ s.endDateTime | date:'HH:mm' }}</span>
                  </div>
                  <div class="cell-sub" style="margin-top:5px;">
                    {{ s.venueName }} ({{ s.venueCity }}) · {{ s.speakerName }} · <span class="mono">{{ s.sessionCapacity }} seats</span>
                  </div>
                </div>
              }
            </div>
          }
        </section>

        <!-- Event Registrations -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Attendee Registrations</h2>
              <div class="card-caption">Live capacity tracking</div>
            </div>
            <a routerLink="/registrations" [queryParams]="{ eventId: ev.eventId }" class="btn btn-secondary btn-sm">View / Export</a>
          </div>
          @if (registrations().length === 0) {
            <app-empty-state title="No attendees registered" description="Register attendees from the Registrations page."></app-empty-state>
          } @else {
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Attendee</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of registrations(); track r.registrationId) {
                    <tr>
                      <td>
                        <div class="cell-primary" style="font-size:13.5px;">{{ r.attendeeName }}</div>
                        <div class="cell-sub">{{ r.attendeeEmail }}</div>
                      </td>
                      <td><app-status-badge [status]="r.registrationStatus"></app-status-badge></td>
                      <td style="text-align:right;">
                        @if (r.registrationStatus !== 'CANCELLED') {
                          <button type="button" class="btn btn-ghost btn-sm" (click)="cancelReg(r)">Cancel</button>
                        } @else {
                          <button type="button" class="btn btn-ghost btn-sm" (click)="restoreReg(r)">Restore</button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>

      <app-confirm-dialog
        [open]="deleteOpen()"
        title="Delete Event"
        [message]="'Permanently delete ' + ev.eventName + '?'"
        hint="Events with sessions or registrations cannot be deleted. Set status to Cancelled instead."
        confirmText="Delete Event"
        [busy]="deleting()"
        (cancel)="deleteOpen.set(false)"
        (confirm)="confirmDelete()">
      </app-confirm-dialog>
      } @else {
        <div class="alert alert-error">{{ error() || 'Event not found.' }}</div>
      }
    }
  `
})
export class EventDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly sessionService = inject(SessionService);
  private readonly regService = inject(RegistrationService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly event = signal<EventRecord | null>(null);
  readonly sessions = signal<SessionRecord[]>([]);
  readonly registrations = signal<Registration[]>([]);
  readonly deleteOpen = signal(false);
  readonly deleting = signal(false);

  private id = 0;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      event: this.eventService.getById(this.id),
      sessions: this.sessionService.getAll({ eventId: this.id }),
      registrations: this.regService.getAll({ eventId: this.id })
    }).subscribe({
      next: ({ event, sessions, registrations }) => {
        this.event.set(event);
        this.sessions.set(sessions);
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  fillPct(ev: EventRecord): number {
    const cap = ev.totalSessionCapacity ?? 0;
    if (cap <= 0) return 0;
    return Math.min(100, Math.round(((ev.activeRegistrationCount ?? 0) / cap) * 100));
  }

  changeStatus(status: EventStatus): void {
    this.eventService.updateStatus(this.id, status).subscribe({
      next: (updated) => {
        this.event.set(updated);
        this.toast.success('Status updated', `Event marked as ${status}.`);
      },
      error: (err) => this.toast.error('Status update failed', extractApiError(err))
    });
  }

  cancelReg(r: Registration): void {
    if (!r.registrationId) return;
    this.regService.updateStatus(r.registrationId, 'CANCELLED').subscribe({
      next: () => {
        this.toast.success('Registration cancelled', `${r.attendeeName} removed from active capacity.`);
        this.load();
      },
      error: (err) => this.toast.error('Action failed', extractApiError(err))
    });
  }

  restoreReg(r: Registration): void {
    if (!r.registrationId) return;
    this.regService.updateStatus(r.registrationId, 'CONFIRMED').subscribe({
      next: () => {
        this.toast.success('Registration restored', `${r.attendeeName} is now confirmed.`);
        this.load();
      },
      error: (err) => this.toast.error('Cannot restore registration', extractApiError(err))
    });
  }

  confirmDelete(): void {
    this.deleting.set(true);
    this.eventService.delete(this.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toast.success('Event deleted', 'The event record was removed.');
        this.router.navigate(['/events']);
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteOpen.set(false);
        this.toast.error('Cannot delete event', extractApiError(err));
      }
    });
  }
}
