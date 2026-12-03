import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, CreateOrderRequest, Order, OrderStatus } from '../models/ecommerce.models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/orders`;

  getAll(search?: string, status?: OrderStatus | '', userId?: number | null): Observable<Order[]> {
    let params = new HttpParams();
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    if (status) {
      params = params.set('status', status);
    }
    if (userId !== null && userId !== undefined) {
      params = params.set('userId', String(userId));
    }
    return this.http
      .get<ApiResponse<Order[]>>(this.baseUrl, { params })
      .pipe(map((res) => res.data));
  }

  getMyOrders(): Observable<Order[]> {
    return this.http
      .get<ApiResponse<Order[]>>(`${this.baseUrl}/my-orders`)
      .pipe(map((res) => res.data));
  }

  getById(id: number): Observable<Order> {
    return this.http
      .get<ApiResponse<Order>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: CreateOrderRequest): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(this.baseUrl, payload)
      .pipe(map((res) => res.data));
  }

  updateStatus(id: number, status: OrderStatus, notes?: string): Observable<Order> {
    return this.http
      .patch<ApiResponse<Order>>(`${this.baseUrl}/${id}/status`, { status, notes })
      .pipe(map((res) => res.data));
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => void 0));
  }
}
