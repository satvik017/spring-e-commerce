import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Category } from '../models/ecommerce.models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/categories`;

  getAll(search?: string, activeOnly = false): Observable<Category[]> {
    let params = new HttpParams();
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    if (activeOnly) {
      params = params.set('activeOnly', 'true');
    }
    return this.http
      .get<ApiResponse<Category[]>>(this.baseUrl, { params })
      .pipe(map((res) => res.data));
  }

  getById(id: number): Observable<Category> {
    return this.http
      .get<ApiResponse<Category>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(category: Category): Observable<Category> {
    return this.http
      .post<ApiResponse<Category>>(this.baseUrl, category)
      .pipe(map((res) => res.data));
  }

  update(id: number, category: Category): Observable<Category> {
    return this.http
      .put<ApiResponse<Category>>(`${this.baseUrl}/${id}`, category)
      .pipe(map((res) => res.data));
  }

  toggleStatus(id: number): Observable<Category> {
    return this.http
      .patch<ApiResponse<Category>>(`${this.baseUrl}/${id}/toggle-status`, {})
      .pipe(map((res) => res.data));
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => void 0));
  }
}
