import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { EventRecord, EventStatus } from '../../models/models';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { extractApiError } from '../../services/error-util';

function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  if (start && end && end < start) {
    return { dateRangeInvalid: true };
  }
  return null;
}

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LoadingSpinnerComponent],
  template: `
    <div class="page-header">
      <div>
        <a routerLink="/events" style="font-size:13px;color:var(--accent-primary);font-weight:600;display:inline-block;margin-bottom:6px;">← Back to Events</a>
        <h1 class="page-title">{{ isEdit() ? 'Edit Event' : 'Create New Event' }}</h1>
        <p class="page-subtitle">Define event code, schedule window, lifecycle status, and operational description.</p>
      </div>
    </div>

    <div class="card" style="max-width:820px;">
      @if (loading()) {
        <app-loading-spinner label="Loading event details..."></app-loading-spinner>
      } @else {
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="card-pad">
            @if (formError()) {
              <div class="alert alert-error">{{ formError() }}</div>
            }
            @if (isEdit()) {
              <div class="alert alert-info">
                Updating event dates validates all existing sessions to ensure none fall outside the new date range.
              </div>
            }
            <div class="form-grid">
              <div class="form-field">
                <label class="form-label" for="eventCode">Event Code <span class="req">*</span></label>
                <input id="eventCode" type="text" class="form-control mono" formControlName="eventCode"
                       placeholder="e.g. EVT-2027-05" [class.invalid]="invalid('eventCode')">
                @if (invalid('eventCode')) {
                  <span class="field-error">Required (3–30 characters).</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="eventType">Event Type <span class="req">*</span></label>
                <select id="eventType" class="form-control" formControlName="eventType" [class.invalid]="invalid('eventType')">
                  <option value="CONFERENCE">Conference</option>
                  <option value="WORKSHOP">Workshop</option>
                  <option value="SEMINAR">Seminar</option>
                  <option value="INTERNAL">Internal</option>
                  <option value="EXHIBITION">Exhibition</option>
                  <option value="WEBINAR">Webinar</option>
                </select>
              </div>

              <div class="form-field full">
                <label class="form-label" for="eventName">Event Name <span class="req">*</span></label>
                <input id="eventName" type="text" class="form-control" formControlName="eventName"
                       placeholder="e.g. Cloud Infrastructure Summit 2027" [class.invalid]="invalid('eventName')">
                @if (invalid('eventName')) {
                  <span class="field-error">Event name is required (3–180 characters).</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="startDate">Start Date <span class="req">*</span></label>
                <input id="startDate" type="date" class="form-control mono" formControlName="startDate"
                       [class.invalid]="invalid('startDate')">
                @if (invalid('startDate')) {
                  <span class="field-error">Start date is required.</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="endDate">End Date <span class="req">*</span></label>
                <input id="endDate" type="date" class="form-control mono" formControlName="endDate"
                       [class.invalid]="invalid('endDate') || form.hasError('dateRangeInvalid')">
                @if (invalid('endDate')) {
                  <span class="field-error">End date is required.</span>
                } @else if (form.hasError('dateRangeInvalid')) {
                  <span class="field-error">End date must be on or after the start date.</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="eventStatus">Lifecycle Status <span class="req">*</span></label>
                <select id="eventStatus" class="form-control" formControlName="eventStatus">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ONGOING">Ongoing</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div class="form-field full">
                <label class="form-label" for="description">Description</label>
                <textarea id="description" class="form-control" formControlName="description" rows="4"
                          placeholder="Outline event objectives, tracks, and audience details..."></textarea>
                <span class="field-hint">Max 2,000 characters.</span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <a [routerLink]="isEdit() ? ['/events', eventId()] : ['/events']" class="btn btn-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (isEdit() ? 'Update Event' : 'Create Event') }}
            </button>
          </div>
        </form>
      }
    </div>
  `
})
export class EventFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly eventId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly form = this.fb.nonNullable.group({
    eventCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    eventName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(180)]],
    eventType: ['CONFERENCE', [Validators.required]],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    description: ['', [Validators.maxLength(2000)]],
    eventStatus: ['DRAFT' as EventStatus, [Validators.required]]
  }, { validators: dateRangeValidator });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.eventId.set(id);
      this.isEdit.set(true);
      this.loading.set(true);
      this.eventService.getById(id).subscribe({
        next: (ev) => {
          this.form.reset({
            eventCode: ev.eventCode,
            eventName: ev.eventName,
            eventType: ev.eventType,
            startDate: ev.startDate,
            endDate: ev.endDate,
            description: ev.description ?? '',
            eventStatus: ev.eventStatus
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.formError.set(extractApiError(err));
          this.loading.set(false);
        }
      });
    }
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
    const payload: EventRecord = this.form.getRawValue();
    const id = this.eventId();
    const req$ = id ? this.eventService.update(id, payload) : this.eventService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(id ? 'Event updated' : 'Event created', `${saved.eventName} persisted to MySQL.`);
        this.router.navigate(['/events', saved.eventId]);
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(extractApiError(err));
      }
    });
  }
}
