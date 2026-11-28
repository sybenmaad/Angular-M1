import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Track, TrackPage } from './models';

@Injectable({ providedIn: 'root' })
export class TrackService {
  private readonly http = inject(HttpClient);

  list(page: number, limit: number, query = ''): Observable<TrackPage> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (query.trim()) params = params.set('q', query.trim());
    return this.http.get<TrackPage>('/api/tracks', { params });
  }

  upload(title: string, audio: File): Observable<HttpEvent<Track>> {
    const body = new FormData();
    body.append('audio', audio, audio.name);
    body.append('title', title);
    return this.http.post<Track>('/api/tracks', body, {
      observe: 'events',
      reportProgress: true,
    });
  }

  audio(id: string): Observable<Blob> {
    return this.http.get(`/api/tracks/${encodeURIComponent(id)}/audio`, { responseType: 'blob' });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/tracks/${encodeURIComponent(id)}`);
  }
}
