import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, User, UserRole, UserStatus } from '../models/ecommerce.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  getAll(search?: string, role?: UserRole | '', status?: UserStatus | ''): Observable<User[]> {
    let params = new HttpParams();
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    if (role) {
      params = params.set('role', role);
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http
      .get<ApiResponse<User[]>>(this.baseUrl, { params })
      .pipe(map((res) => res.data));
  }

  getById(id: number): Observable<User> {
    return this.http
      .get<ApiResponse<User>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(user: User): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(this.baseUrl, user)
      .pipe(map((res) => res.data));
  }

  update(id: number, user: User): Observable<User> {
    return this.http
      .put<ApiResponse<User>>(`${this.baseUrl}/${id}`, user)
      .pipe(map((res) => res.data));
  }

  updateStatus(id: number, status: UserStatus): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.baseUrl}/${id}/status`, { status })
      .pipe(map((res) => res.data));
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => void 0));
  }
}
