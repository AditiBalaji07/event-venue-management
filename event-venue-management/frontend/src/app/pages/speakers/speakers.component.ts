import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { SpeakerService } from '../../services/speaker.service';
import { ToastService } from '../../services/toast.service';
import { Speaker } from '../../models/models';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { extractApiError } from '../../services/error-util';

@Component({
  selector: 'app-speakers',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ConfirmDialogComponent, LoadingSpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Speaker Directory</h1>
        <p class="page-subtitle">Maintain keynote speakers, organisations, contact information, and expertise areas.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" (click)="openCreate()" id="btn-add-speaker">+ Add Speaker</button>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" class="search-input" placeholder="Search name, org, or expertise..."
                   [(ngModel)]="searchTerm" (ngModelChange)="load()">
          </div>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">
          <strong class="mono">{{ speakers().length }}</strong> speaker(s)
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Loading speakers..."></app-loading-spinner>
      } @else if (speakers().length === 0) {
        <app-empty-state title="No speakers found" description="Add a speaker profile or adjust your search query."></app-empty-state>
      } @else {
        <div class="directory-grid">
          @for (sp of speakers(); track sp.speakerId) {
            <article class="dir-card">
              <div style="display:flex;align-items:center;gap:12px;">
                <div class="avatar-circle">{{ initials(sp.speakerName) }}</div>
                <div style="min-width:0;">
                  <h3 style="font-size:15.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{{ sp.speakerName }}</h3>
                  <div class="cell-sub">{{ sp.organisation }}</div>
                </div>
              </div>

              <div class="facility-chips">
                @for (tag of splitExpertise(sp.expertise); track tag) {
                  <span class="facility-chip">{{ tag }}</span>
                }
              </div>

              <div style="font-size:12.5px;color:var(--text-secondary);display:flex;flex-direction:column;gap:3px;">
                <div>{{ sp.email }}</div>
                <div class="mono">{{ sp.phone }}</div>
              </div>

              <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:12.5px;color:var(--text-secondary);">
                  <strong class="mono">{{ sp.sessionCount || 0 }}</strong> session(s)
                </span>
                <div class="row-actions">
                  <button type="button" class="btn btn-ghost btn-sm" (click)="selectedSpeaker.set(sp)">Details</button>
                  <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(sp)">Edit</button>
                  <button type="button" class="btn-icon danger" (click)="deleteTarget.set(sp)" title="Delete speaker">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>

    <!-- Create / Edit Modal -->
    @if (formOpen()) {
      <div class="modal-backdrop" (click)="formOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2 class="modal-title">{{ editingId() ? 'Edit Speaker' : 'Add Speaker' }}</h2>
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
                <div class="form-field">
                  <label class="form-label" for="speakerName">Full Name <span class="req">*</span></label>
                  <input id="speakerName" type="text" class="form-control" formControlName="speakerName"
                         placeholder="e.g. Dr. Ananya Deshmukh" [class.invalid]="invalid('speakerName')">
                  @if (invalid('speakerName')) {
                    <span class="field-error">Speaker name is required (2–150 characters).</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="organisation">Organisation <span class="req">*</span></label>
                  <input id="organisation" type="text" class="form-control" formControlName="organisation"
                         placeholder="e.g. Meridian Cloud Labs" [class.invalid]="invalid('organisation')">
                  @if (invalid('organisation')) {
                    <span class="field-error">Organisation is required.</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="speakerEmail">Email Address <span class="req">*</span></label>
                  <input id="speakerEmail" type="email" class="form-control" formControlName="email"
                         placeholder="speaker@organisation.com" [class.invalid]="invalid('email')">
                  @if (invalid('email')) {
                    <span class="field-error">Please enter a valid unique email address.</span>
                  }
                </div>
                <div class="form-field">
                  <label class="form-label" for="speakerPhone">Phone Number <span class="req">*</span></label>
                  <input id="speakerPhone" type="text" class="form-control mono" formControlName="phone"
                         placeholder="+91 98201 44102" [class.invalid]="invalid('phone')">
                  @if (invalid('phone')) {
                    <span class="field-error">Enter a valid phone number (min 7 digits/chars).</span>
                  }
                </div>
                <div class="form-field full">
                  <label class="form-label" for="expertise">Expertise (comma-separated) <span class="req">*</span></label>
                  <input id="expertise" type="text" class="form-control" formControlName="expertise"
                         placeholder="Distributed Systems, Spring Boot, Observability" [class.invalid]="invalid('expertise')">
                  @if (invalid('expertise')) {
                    <span class="field-error">Expertise area is required.</span>
                  }
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Add Speaker') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Detail Modal -->
    @if (selectedSpeaker(); as sp) {
      <div class="modal-backdrop" (click)="selectedSpeaker.set(null)">
        <div class="modal-panel sm" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2 class="modal-title">{{ sp.speakerName }}</h2>
            <button type="button" class="btn-icon" (click)="selectedSpeaker.set(null)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="detail-grid" style="grid-template-columns:1fr;">
              <div>
                <div class="detail-item-label">Organisation</div>
                <div class="detail-item-val">{{ sp.organisation }}</div>
              </div>
              <div>
                <div class="detail-item-label">Email</div>
                <div class="detail-item-val">{{ sp.email }}</div>
              </div>
              <div>
                <div class="detail-item-label">Phone</div>
                <div class="detail-item-val mono">{{ sp.phone }}</div>
              </div>
              <div>
                <div class="detail-item-label">Assigned Sessions</div>
                <div class="detail-item-val mono">{{ sp.sessionCount || 0 }}</div>
              </div>
              <div>
                <div class="detail-item-label">Expertise</div>
                <div class="facility-chips" style="margin-top:6px;">
                  @for (tag of splitExpertise(sp.expertise); track tag) {
                    <span class="facility-chip">{{ tag }}</span>
                  }
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="selectedSpeaker.set(null)">Close</button>
            <button type="button" class="btn btn-primary" (click)="openEdit(sp); selectedSpeaker.set(null)">Edit</button>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Speaker"
      [message]="'Remove ' + (deleteTarget()?.speakerName || 'this speaker') + ' from the directory?'"
      hint="Speakers currently assigned to scheduled sessions cannot be deleted."
      confirmText="Delete Speaker"
      [busy]="deleting()"
      (cancel)="deleteTarget.set(null)"
      (confirm)="confirmDelete()">
    </app-confirm-dialog>
  `
})
export class SpeakersComponent implements OnInit {
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly speakers = signal<Speaker[]>([]);
  readonly loading = signal(true);
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly selectedSpeaker = signal<Speaker | null>(null);
  readonly deleteTarget = signal<Speaker | null>(null);
  readonly deleting = signal(false);

  searchTerm = '';

  readonly form = this.fb.nonNullable.group({
    speakerName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    organisation: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(180)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9][0-9\s\-()]{6,22}$/)]],
    expertise: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(250)]]
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.speakerService.getAll(this.searchTerm).subscribe({
      next: (data) => {
        this.speakers.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load speakers', extractApiError(err));
        this.loading.set(false);
      }
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({ speakerName: '', organisation: '', email: '', phone: '', expertise: '' });
    this.formOpen.set(true);
  }

  openEdit(sp: Speaker): void {
    this.editingId.set(sp.speakerId ?? null);
    this.formError.set('');
    this.form.reset({
      speakerName: sp.speakerName,
      organisation: sp.organisation,
      email: sp.email,
      phone: sp.phone,
      expertise: sp.expertise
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
    const payload: Speaker = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id ? this.speakerService.update(id, payload) : this.speakerService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Speaker updated' : 'Speaker added', `${saved.speakerName} saved successfully.`);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(extractApiError(err));
      }
    });
  }

  confirmDelete(): void {
    const sp = this.deleteTarget();
    if (!sp?.speakerId) return;
    this.deleting.set(true);
    this.speakerService.delete(sp.speakerId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Speaker deleted', `${sp.speakerName} removed.`);
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error('Cannot delete speaker', extractApiError(err));
      }
    });
  }

  initials(name: string): string {
    return name
      .replace(/^Dr\.\s*/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  splitExpertise(raw: string): string[] {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
}
