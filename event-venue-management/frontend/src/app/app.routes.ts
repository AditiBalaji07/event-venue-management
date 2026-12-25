import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { VenuesComponent } from './pages/venues/venues.component';
import { SpeakersComponent } from './pages/speakers/speakers.component';
import { EventsListComponent } from './pages/events/events-list.component';
import { EventFormComponent } from './pages/events/event-form.component';
import { EventDetailComponent } from './pages/events/event-detail.component';
import { SessionsComponent } from './pages/sessions/sessions.component';
import { RegistrationsComponent } from './pages/registrations/registrations.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, title: 'Dashboard — VenueFlow' },
  { path: 'venues', component: VenuesComponent, title: 'Venues — VenueFlow' },
  { path: 'speakers', component: SpeakersComponent, title: 'Speakers — VenueFlow' },
  { path: 'events', component: EventsListComponent, title: 'Events — VenueFlow' },
  { path: 'events/new', component: EventFormComponent, title: 'Create Event — VenueFlow' },
  { path: 'events/:id/edit', component: EventFormComponent, title: 'Edit Event — VenueFlow' },
  { path: 'events/:id', component: EventDetailComponent, title: 'Event Details — VenueFlow' },
  { path: 'sessions', component: SessionsComponent, title: 'Session Timetable — VenueFlow' },
  { path: 'registrations', component: RegistrationsComponent, title: 'Registrations — VenueFlow' },
  { path: '**', redirectTo: 'dashboard' }
];
