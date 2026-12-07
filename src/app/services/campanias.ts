import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Campania } from '../models/Campania';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root',
})
export class CampaniasService {
  private http = inject(HttpClient);
  private url = `${API_URL}/campanias`;

  getAll(): Observable<Campania[]> {
    return this.http.get<Campania[]>(this.url);
  }

  getById(id: string): Observable<Campania> {
    return this.http.get<Campania>(`${this.url}/${id}`);
  }

  add(item: Campania): Observable<Campania> {
    return this.http.post<Campania>(this.url, item);
  }

  update(item: Campania): Observable<Campania> {
    return this.http.put<Campania>(`${this.url}/${item.id}`, item);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
