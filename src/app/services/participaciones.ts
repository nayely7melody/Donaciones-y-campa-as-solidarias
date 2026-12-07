import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Participacion } from '../models/Participacion';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root',
})
export class ParticipacionesService {
  private http = inject(HttpClient);
  private url = `${API_URL}/participaciones`;

  getAll(): Observable<Participacion[]> {
    return this.http.get<Participacion[]>(this.url);
  }

  getById(id: string): Observable<Participacion> {
    return this.http.get<Participacion>(`${this.url}/${id}`);
  }

  add(item: Participacion): Observable<Participacion> {
    return this.http.post<Participacion>(this.url, item);
  }

  update(item: Participacion): Observable<Participacion> {
    return this.http.put<Participacion>(`${this.url}/${item.id}`, item);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
