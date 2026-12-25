import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardSummary, EventRecord } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Event Operations Dashboard</h1>
        <p class="page-subtitle">Live overview of venues, scheduled sessions, speakers, and attendee capacity.</p>
      </div>
      <div class="header-actions">
        <a routerLink="/registrations" class="btn btn-secondary">+ Register Attendee</a>
        <a routerLink="/sessions" class="btn btn-secondary">Schedule Session</a>
        <a routerLink="/events/new" class="btn btn-primary">+ Create Event</a>
      </div>
    </div>

    @if (loading()) {
      <div class="card"><app-loading-spinner label="Loading live dashboard metrics from MySQL..."></app-loading-spinner></div>
    } @else if (error()) {
      <div class="alert alert-error">
        <div>
          <strong>Could not load dashboard.</strong> {{ error() }}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" style="margin-left:auto;" (click)="load()">Retry</button>
      </div>
    } @else {
      @if (summary(); as s) {
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">
            <span>Total Events</span>
            <span class="kpi-accent">{{ s.upcomingEventsCount }} active</span>
          </div>
          <div class="kpi-value">{{ s.totalEvents }}</div>
          <div class="kpi-meta">{{ s.ongoingEventsCount }} ongoing · {{ s.draftEventsCount }} draft</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label">
            <span>Venues</span>
            <span>{{ s.totalVenueCapacity }} seats</span>
          </div>
          <div class="kpi-value">{{ s.totalVenues }}</div>
          <div class="kpi-meta">Combined maximum room capacity</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label">
            <span>Scheduled Sessions</span>
            <span>{{ s.totalSpeakers }} speakers</span>
          </div>
          <div class="kpi-value">{{ s.totalSessions }}</div>
          <div class="kpi-meta">{{ s.totalScheduledCapacity }} aggregate session seats</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label">
            <span>Active Registrations</span>
            <span class="kpi-warm">{{ s.cancelledRegistrations }} cancelled</span>
          </div>
          <div class="kpi-value">{{ s.activeRegistrations }}</div>
          <div class="kpi-meta">{{ s.confirmedRegistrations }} confirmed · {{ s.waitlistedRegistrations }} waitlisted</div>
        </div>
      </div>

      <div class="dashboard-grid">
        <!-- Upcoming Events -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Upcoming &amp; Ongoing Events</h2>
              <div class="card-caption">Capacity counts exclude cancelled registrations</div>
            </div>
            <a routerLink="/events" class="btn btn-ghost btn-sm">View all →</a>
          </div>

          @if (s.upcomingEvents.length === 0) {
            <app-empty-state title="No upcoming events" description="Create and publish an event to monitor capacity and sessions here."></app-empty-state>
          } @else {
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Capacity Fill</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ev of s.upcomingEvents; track ev.eventId) {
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
                      <td><app-status-badge [status]="ev.eventStatus"></app-status-badge></td>
                      <td style="min-width:155px;">
                        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
                          <span class="mono" style="font-weight:600;">{{ ev.activeRegistrationCount || 0 }} / {{ ev.totalSessionCapacity || 0 }}</span>
                          <span style="color:var(--text-muted);">{{ fillPct(ev) }}%</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill"
                               [class.warn]="fillPct(ev) >= 75 && fillPct(ev) < 100"
                               [class.full]="fillPct(ev) >= 100"
                               [style.width.%]="fillPct(ev)"></div>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <!-- Event Lifecycle Breakdown -->
        <section class="card card-pad">
          <h2 class="card-title" style="margin-bottom:4px;">Event Status Breakdown</h2>
          <p class="card-caption" style="margin:0 0 20px;">Current lifecycle distribution across all events</p>

          <div style="display:flex;flex-direction:column;gap:14px;">
            @for (item of statusBreakdown(s); track item.status) {
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <app-status-badge [status]="item.status"></app-status-badge>
                  <span class="mono" style="font-size:13px;font-weight:600;">{{ item.count }}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill"
                       [class.warn]="item.status === 'DRAFT'"
                       [class.full]="item.status === 'CANCELLED'"
                       [style.width.%]="s.totalEvents > 0 ? (item.count / s.totalEvents) * 100 : 0"></div>
                </div>
              </div>
            }
          </div>

          <div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border-subtle);display:flex;gap:10px;flex-wrap:wrap;">
            <a routerLink="/venues" class="btn btn-secondary btn-sm">Manage Venues</a>
            <a routerLink="/speakers" class="btn btn-secondary btn-sm">Speaker Directory</a>
          </div>
        </section>
      </div>

      <div class="two-col-grid">
        <!-- Upcoming Sessions -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Upcoming Sessions</h2>
              <div class="card-caption">Conflict-checked timetable slots</div>
            </div>
            <a routerLink="/sessions" class="btn btn-ghost btn-sm">Timetable →</a>
          </div>
          @if (s.upcomingSessions.length === 0) {
            <app-empty-state title="No upcoming sessions" description="Schedule a session from the Timetable page."></app-empty-state>
          } @else {
            <div style="padding:14px 20px;display:flex;flex-direction:column;gap:12px;">
              @for (ses of s.upcomingSessions; track ses.sessionId) {
                <div style="padding:12px 14px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);background:var(--bg-subtle);">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                    <div class="cell-primary" style="font-size:13.5px;">{{ ses.sessionTitle }}</div>
                    <span class="session-time" style="flex-shrink:0;">{{ ses.startDateTime | date:'MMM d, HH:mm' }}</span>
                  </div>
                  <div class="cell-sub" style="margin-top:5px;">
                    {{ ses.venueName }} · {{ ses.speakerName }} · <span class="mono">{{ ses.sessionCapacity }} seats</span>
                  </div>
                </div>
              }
            </div>
          }
        </section>

        <!-- Recent Registrations -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recent Registrations</h2>
              <div class="card-caption">Latest attendee activity</div>
            </div>
            <a routerLink="/registrations" class="btn btn-ghost btn-sm">View all →</a>
          </div>
          @if (s.recentRegistrations.length === 0) {
            <app-empty-state title="No registrations yet" description="Register an attendee to start tracking event capacity."></app-empty-state>
          } @else {
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Attendee</th>
                    <th>Event</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of s.recentRegistrations; track r.registrationId) {
                    <tr>
                      <td>
                        <div class="cell-primary" style="font-size:13.5px;">{{ r.attendeeName }}</div>
                        <div class="cell-sub">{{ r.attendeeEmail }}</div>
                      </td>
                      <td style="font-size:13px;color:var(--text-secondary);">
                        {{ r.eventName }}
                        <div class="cell-sub">{{ r.registrationDate | date:'mediumDate' }}</div>
                      </td>
                      <td><app-status-badge [status]="r.registrationStatus"></app-status-badge></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>
      }
    }
  <section class="tableau-analytics" style="margin-top: 24px; overflow-x: auto;">
  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
    <h2>Event Venue Analytics Dashboard</h2>
    <a [href]="tableauShareUrl" target="_blank" rel="noopener noreferrer">Open in Tableau</a>
  </div>
  <iframe
    title="Tableau Event Venue Analytics Dashboard"
    [src]="tableauEmbedUrl"
    style="width: 100%; min-width: 1000px; height: 850px; border: 0;"
    allowfullscreen>
  </iframe>
</section>
  `
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly summary = signal<DashboardSummary | null>(null);
  private readonly sanitizer = inject(DomSanitizer);

  readonly tableauShareUrl =
  'https://public.tableau.com/app/profile/aditi.balaji7061/viz/VenueFlowAnalytics/Dashboard1';

  readonly tableauEmbedUrl: SafeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
  'https://public.tableau.com/views/VenueFlowAnalytics/Dashboard1?:embed=yes&:showVizHome=no'
);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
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

  statusBreakdown(s: DashboardSummary): Array<{ status: string; count: number }> {
    return Object.entries(s.eventsByStatus || {}).map(([status, count]) => ({ status, count }));
  }
}
