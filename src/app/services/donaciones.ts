import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Donacion } from '../models/Donacion';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root',
})
export class DonacionesService {
  private http = inject(HttpClient);
  private url = `${API_URL}/donaciones`;

  getAll(): Observable<Donacion[]> {
    return this.http.get<Donacion[]>(this.url);
  }

  getById(id: string): Observable<Donacion> {
    return this.http.get<Donacion>(`${this.url}/${id}`);
  }

  add(item: Donacion): Observable<Donacion> {
    return this.http.post<Donacion>(this.url, item);
  }

  update(item: Donacion): Observable<Donacion> {
    return this.http.put<Donacion>(`${this.url}/${item.id}`, item);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
