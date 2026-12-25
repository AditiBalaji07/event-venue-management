import { Injectable, signal } from '@angular/core';
import { ToastMessage } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastMessage[]>([]);

  show(type: ToastMessage['type'], title: string, message: string, durationMs = 4500): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, type, title, message }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  success(title: string, message: string): void {
    this.show('success', title, message, 3600);
  }

  error(title: string, message: string): void {
    this.show('error', title, message, 6200);
  }

  warning(title: string, message: string): void {
    this.show('warning', title, message, 5000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
