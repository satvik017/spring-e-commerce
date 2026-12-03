import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Product } from '../models/ecommerce.models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/products`;

  getAll(search?: string, categoryId?: number | null, active?: boolean | null): Observable<Product[]> {
    let params = new HttpParams();
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    if (categoryId !== null && categoryId !== undefined) {
      params = params.set('categoryId', String(categoryId));
    }
    if (active !== null && active !== undefined) {
      params = params.set('active', String(active));
    }
    return this.http
      .get<ApiResponse<Product[]>>(this.baseUrl, { params })
      .pipe(map((res) => res.data));
  }

  getById(id: number): Observable<Product> {
    return this.http
      .get<ApiResponse<Product>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(product: Product): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(this.baseUrl, product)
      .pipe(map((res) => res.data));
  }

  update(id: number, product: Product): Observable<Product> {
    return this.http
      .put<ApiResponse<Product>>(`${this.baseUrl}/${id}`, product)
      .pipe(map((res) => res.data));
  }

  toggleStatus(id: number): Observable<Product> {
    return this.http
      .patch<ApiResponse<Product>>(`${this.baseUrl}/${id}/toggle-status`, {})
      .pipe(map((res) => res.data));
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => void 0));
  }
}
