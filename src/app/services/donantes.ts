import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Donante } from '../models/Donante';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root',
})
export class DonantesService {
  private http = inject(HttpClient);
  private url = `${API_URL}/donantes`;

  getAll(): Observable<Donante[]> {
    return this.http.get<Donante[]>(this.url);
  }

  getById(id: string): Observable<Donante> {
    return this.http.get<Donante>(`${this.url}/${id}`);
  }

  add(item: Donante): Observable<Donante> {
    return this.http.post<Donante>(this.url, item);
  }

  update(item: Donante): Observable<Donante> {
    return this.http.put<Donante>(`${this.url}/${item.id}`, item);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
