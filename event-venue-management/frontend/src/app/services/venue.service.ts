import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Venue } from '../models/models';

@Injectable({ providedIn: 'root' })
export class VenueService {
  private readonly baseUrl = '/api/venues';

  constructor(private http: HttpClient) {}

  getAll(search = ''): Observable<Venue[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<Venue[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Venue> {
    return this.http.get<Venue>(`${this.baseUrl}/${id}`);
  }

  create(venue: Venue): Observable<Venue> {
    return this.http.post<Venue>(this.baseUrl, venue);
  }

  update(id: number, venue: Venue): Observable<Venue> {
    return this.http.put<Venue>(`${this.baseUrl}/${id}`, venue);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
