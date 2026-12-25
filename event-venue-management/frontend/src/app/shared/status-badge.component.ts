import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="badgeClass">
      {{ displayLabel }}
    </span>
  `
})
export class StatusBadgeComponent {
  @Input({ required: true }) status = '';

  get badgeClass(): string {
    switch (this.status.toUpperCase()) {
      case 'PUBLISHED': return 'badge-published';
      case 'CONFIRMED': return 'badge-confirmed';
      case 'ONGOING': return 'badge-ongoing';
      case 'WAITLISTED': return 'badge-waitlisted';
      case 'DRAFT': return 'badge-draft';
      case 'COMPLETED': return 'badge-completed';
      case 'CANCELLED': return 'badge-cancelled';
      default: return 'badge-neutral';
    }
  }

  get displayLabel(): string {
    if (!this.status) return '—';
    return this.status.charAt(0).toUpperCase() + this.status.slice(1).toLowerCase();
  }
}
