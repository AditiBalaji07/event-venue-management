import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ToastContainerComponent } from './shared/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ToastContainerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  readonly mobileMenuOpen = signal(false);
  readonly currentSection = signal('Operations Dashboard');

  constructor(private router: Router) {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.mobileMenuOpen.set(false);
        const url = e.urlAfterRedirects;
        if (url.startsWith('/venues')) this.currentSection.set('Venues & Capacity Master');
        else if (url.startsWith('/events/new')) this.currentSection.set('Create Event');
        else if (url.includes('/edit')) this.currentSection.set('Edit Event');
        else if (url.startsWith('/events/')) this.currentSection.set('Event Detail & Overview');
        else if (url.startsWith('/events')) this.currentSection.set('Events Management');
        else if (url.startsWith('/speakers')) this.currentSection.set('Speaker Directory');
        else if (url.startsWith('/sessions')) this.currentSection.set('Session Timetable');
        else if (url.startsWith('/registrations')) this.currentSection.set('Attendee Registrations');
        else this.currentSection.set('Operations Dashboard');
      });
  }

  toggleMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
