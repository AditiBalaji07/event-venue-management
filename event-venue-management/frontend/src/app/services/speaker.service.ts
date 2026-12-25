import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Speaker } from '../models/models';

@Injectable({ providedIn: 'root' })
export class SpeakerService {
  private readonly baseUrl = '/api/speakers';

  constructor(private http: HttpClient) {}

  getAll(search = ''): Observable<Speaker[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<Speaker[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Speaker> {
    return this.http.get<Speaker>(`${this.baseUrl}/${id}`);
  }

  create(speaker: Speaker): Observable<Speaker> {
    return this.http.post<Speaker>(this.baseUrl, speaker);
  }

  update(id: number, speaker: Speaker): Observable<Speaker> {
    return this.http.put<Speaker>(`${this.baseUrl}/${id}`, speaker);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
