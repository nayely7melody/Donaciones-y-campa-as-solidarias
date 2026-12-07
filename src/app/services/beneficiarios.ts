import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Beneficiario } from '../models/Beneficiario';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root',
})
export class BeneficiariosService {
  private http = inject(HttpClient);
  private url = `${API_URL}/beneficiarios`;

  getAll(): Observable<Beneficiario[]> {
    return this.http.get<Beneficiario[]>(this.url);
  }

  getById(id: string): Observable<Beneficiario> {
    return this.http.get<Beneficiario>(`${this.url}/${id}`);
  }

  add(item: Beneficiario): Observable<Beneficiario> {
    return this.http.post<Beneficiario>(this.url, item);
  }

  update(item: Beneficiario): Observable<Beneficiario> {
    return this.http.put<Beneficiario>(`${this.url}/${item.id}`, item);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
