import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SessionRecord } from '../models/models';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly baseUrl = '/api/sessions';

  constructor(private http: HttpClient) {}

  getAll(filters?: { eventId?: number | string; venueId?: number | string; speakerId?: number | string; search?: string }): Observable<SessionRecord[]> {
    let params = new HttpParams();
    if (filters?.eventId) params = params.set('eventId', String(filters.eventId));
    if (filters?.venueId) params = params.set('venueId', String(filters.venueId));
    if (filters?.speakerId) params = params.set('speakerId', String(filters.speakerId));
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    return this.http.get<SessionRecord[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<SessionRecord> {
    return this.http.get<SessionRecord>(`${this.baseUrl}/${id}`);
  }

  create(session: SessionRecord): Observable<SessionRecord> {
    return this.http.post<SessionRecord>(this.baseUrl, session);
  }

  update(id: number, session: SessionRecord): Observable<SessionRecord> {
    return this.http.put<SessionRecord>(`${this.baseUrl}/${id}`, session);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
