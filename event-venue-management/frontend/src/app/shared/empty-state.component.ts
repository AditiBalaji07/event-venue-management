import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="state-box">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin:0 auto;">
        <rect x="3" y="4" width="18" height="16" rx="2"/>
        <path d="M3 10h18M8 14h4"/>
      </svg>
      <div class="state-title">{{ title }}</div>
      <div style="font-size:13.5px;max-width:380px;margin:0 auto;">{{ description }}</div>
    </div>
  `
})
export class EmptyStateComponent {
  @Input() title = 'No records found';
  @Input() description = 'Try adjusting your search filter or add a new record to get started.';
}
