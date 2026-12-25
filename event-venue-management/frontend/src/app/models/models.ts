export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type EventType = 'CONFERENCE' | 'WORKSHOP' | 'SEMINAR' | 'INTERNAL' | 'EXHIBITION' | 'WEBINAR';
export type RegistrationStatus = 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';

export interface Venue {
  venueId?: number;
  venueCode: string;
  venueName: string;
  address: string;
  city: string;
  capacity: number;
  facilities?: string;
  sessionCount?: number;
}

export interface EventRecord {
  eventId?: number;
  eventCode: string;
  eventName: string;
  eventType: string;
  startDate: string;
  endDate: string;
  description?: string;
  eventStatus: EventStatus;
  sessionCount?: number;
  totalSessionCapacity?: number;
  activeRegistrationCount?: number;
  confirmedCount?: number;
  waitlistedCount?: number;
  cancelledCount?: number;
  remainingCapacity?: number;
}

export interface Speaker {
  speakerId?: number;
  speakerName: string;
  organisation: string;
  email: string;
  phone: string;
  expertise: string;
  sessionCount?: number;
}

export interface SessionRecord {
  sessionId?: number;
  eventId: number;
  eventCode?: string;
  eventName?: string;
  eventStatus?: string;
  venueId: number;
  venueCode?: string;
  venueName?: string;
  venueCity?: string;
  venueCapacity?: number;
  speakerId: number;
  speakerName?: string;
  speakerOrganisation?: string;
  sessionTitle: string;
  startDateTime: string;
  endDateTime: string;
  sessionCapacity: number;
}

export interface Registration {
  registrationId?: number;
  eventId: number;
  eventCode?: string;
  eventName?: string;
  eventStatus?: string;
  attendeeName: string;
  attendeeEmail: string;
  phone: string;
  registrationDate?: string;
  registrationStatus: RegistrationStatus;
  sessionSelection?: string;
}

export interface DashboardSummary {
  totalEvents: number;
  upcomingEventsCount: number;
  ongoingEventsCount: number;
  draftEventsCount: number;
  totalVenues: number;
  totalVenueCapacity: number;
  totalSpeakers: number;
  totalSessions: number;
  totalRegistrations: number;
  activeRegistrations: number;
  confirmedRegistrations: number;
  waitlistedRegistrations: number;
  cancelledRegistrations: number;
  totalScheduledCapacity: number;
  eventsByStatus: Record<string, number>;
  upcomingEvents: EventRecord[];
  upcomingSessions: SessionRecord[];
  recentRegistrations: Registration[];
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}
