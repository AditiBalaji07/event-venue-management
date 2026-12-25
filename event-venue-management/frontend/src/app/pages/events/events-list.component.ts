import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { EventRecord } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

@Component({
  selector: 'app-events-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Events Management</h1>
        <p class="page-subtitle">Create, schedule, and monitor event lifecycles and registration capacity.</p>
      </div>
      <div class="header-actions">
        <a routerLink="/events/new" class="btn btn-primary" id="btn-create-event">+ Create Event</a>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" class="search-input" placeholder="Search by event code, name, or type..."
                   [(ngModel)]="searchTerm" (ngModelChange)="load()">
          </div>
          <select class="filter-select" [(ngModel)]="statusFilter" (ngModelChange)="load()">
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ONGOING">Ongoing</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">
          <strong class="mono">{{ events().length }}</strong> event(s)
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Loading events..."></app-loading-spinner>
      } @else if (events().length === 0) {
        <app-empty-state title="No events found" description="Create an event or adjust your search/status filters."></app-empty-state>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Dates</th>
                <th>Sessions</th>
                <th>Registrations / Cap</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ev of events(); track ev.eventId) {
                <tr>
                  <td>
                    <a [routerLink]="['/events', ev.eventId]" class="cell-primary" style="color:var(--accent-primary);">
                      {{ ev.eventName }}
                    </a>
                    <div class="cell-sub"><span class="code-tag">{{ ev.eventCode }}</span> &nbsp;{{ ev.eventType }}</div>
                  </td>
                  <td style="white-space:nowrap;font-size:13px;color:var(--text-secondary);">
                    {{ ev.startDate | date:'mediumDate' }}<br>
                    <span style="color:var(--text-muted);font-size:12px;">to {{ ev.endDate | date:'mediumDate' }}</span>
                  </td>
                  <td class="mono" style="font-weight:600;">{{ ev.sessionCount || 0 }}</td>
                  <td style="min-width:165px;">
                    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
                      <span class="mono" style="font-weight:600;">{{ ev.activeRegistrationCount || 0 }} / {{ ev.totalSessionCapacity || 0 }}</span>
                      <span style="color:var(--text-muted);">{{ ev.remainingCapacity || 0 }} left</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill"
                           [class.warn]="fillPct(ev) >= 75 && fillPct(ev) < 100"
                           [class.full]="fillPct(ev) >= 100"
                           [style.width.%]="fillPct(ev)"></div>
                    </div>
                  </td>
                  <td><app-status-badge [status]="ev.eventStatus"></app-status-badge></td>
                  <td>
                    <div class="row-actions">
                      <a [routerLink]="['/events', ev.eventId]" class="btn btn-ghost btn-sm">View</a>
                      <a [routerLink]="['/events', ev.eventId, 'edit']" class="btn btn-ghost btn-sm">Edit</a>
                      <button type="button" class="btn-icon danger" (click)="deleteTarget.set(ev)" title="Delete event">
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

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Event"
      [message]="'Delete event ' + (deleteTarget()?.eventName || '') + '?'"
      hint="Events with sessions or registrations cannot be hard-deleted. Mark them as Cancelled from the Event Detail page instead."
      confirmText="Delete Event"
      [busy]="deleting()"
      (cancel)="deleteTarget.set(null)"
      (confirm)="confirmDelete()">
    </app-confirm-dialog>
  `
})
export class EventsListComponent implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);

  readonly events = signal<EventRecord[]>([]);
  readonly loading = signal(true);
  readonly deleteTarget = signal<EventRecord | null>(null);
  readonly deleting = signal(false);

  searchTerm = '';
  statusFilter = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.eventService.getAll(this.searchTerm, this.statusFilter).subscribe({
      next: (data) => {
        this.events.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load events', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  fillPct(ev: EventRecord): number {
    const cap = ev.totalSessionCapacity ?? 0;
    if (cap <= 0) return 0;
    return Math.min(100, Math.round(((ev.activeRegistrationCount ?? 0) / cap) * 100));
  }

  confirmDelete(): void {
    const ev = this.deleteTarget();
    if (!ev?.eventId) return;
    this.deleting.set(true);
    this.eventService.delete(ev.eventId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Event deleted', `${ev.eventName} removed.`);
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error('Cannot delete event', extractApiError(err));
      }
    });
  }
}
