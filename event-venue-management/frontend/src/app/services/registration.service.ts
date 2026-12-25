import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Registration, RegistrationStatus } from '../models/models';

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly baseUrl = '/api/registrations';

  constructor(private http: HttpClient) {}

  getAll(filters?: { eventId?: number | string; status?: string; search?: string }): Observable<Registration[]> {
    let params = new HttpParams();
    if (filters?.eventId) params = params.set('eventId', String(filters.eventId));
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    return this.http.get<Registration[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Registration> {
    return this.http.get<Registration>(`${this.baseUrl}/${id}`);
  }

  create(reg: Registration): Observable<Registration> {
    return this.http.post<Registration>(this.baseUrl, reg);
  }

  update(id: number, reg: Registration): Observable<Registration> {
    return this.http.put<Registration>(`${this.baseUrl}/${id}`, reg);
  }

  updateStatus(id: number, registrationStatus: RegistrationStatus): Observable<Registration> {
    return this.http.patch<Registration>(`${this.baseUrl}/${id}/status`, { registrationStatus });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
