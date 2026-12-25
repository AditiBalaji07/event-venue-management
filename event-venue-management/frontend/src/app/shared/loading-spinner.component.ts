import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="state-box">
      <div class="spinner"></div>
      <div style="font-size:13.5px;color:var(--text-secondary);">{{ label }}</div>
    </div>
  `
})
export class LoadingSpinnerComponent {
  @Input() label = 'Loading records from server...';
}
