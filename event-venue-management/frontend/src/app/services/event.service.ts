import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EventRecord, EventStatus } from '../models/models';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly baseUrl = '/api/events';

  constructor(private http: HttpClient) {}

  getAll(search = '', status = ''): Observable<EventRecord[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    if (status) params = params.set('status', status);
    return this.http.get<EventRecord[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<EventRecord> {
    return this.http.get<EventRecord>(`${this.baseUrl}/${id}`);
  }

  create(event: EventRecord): Observable<EventRecord> {
    return this.http.post<EventRecord>(this.baseUrl, event);
  }

  update(id: number, event: EventRecord): Observable<EventRecord> {
    return this.http.put<EventRecord>(`${this.baseUrl}/${id}`, event);
  }

  updateStatus(id: number, eventStatus: EventStatus): Observable<EventRecord> {
    return this.http.patch<EventRecord>(`${this.baseUrl}/${id}/status`, { eventStatus });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
