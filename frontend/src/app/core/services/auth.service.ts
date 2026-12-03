import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  AuthResponse,
  CustomerSignupPayload,
  LoginPayload,
  User
} from '../models/ecommerce.models';

const ACCESS_TOKEN_KEY = 'shopease_access_token';
const REFRESH_TOKEN_KEY = 'shopease_refresh_token';
const USER_KEY = 'shopease_auth_user';

/**
 * Manages authentication state, JWT access/refresh token persistence in localStorage,
 * customer mobile-only signup, and portal-aware login.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  readonly currentUser = signal<User | null>(this.readStoredUser());
  readonly accessToken = signal<string | null>(this.readStorage(ACCESS_TOKEN_KEY));

  readonly isAuthenticated = computed(() => !!this.accessToken() && !!this.currentUser());
  readonly isAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'ADMIN' || role === 'MANAGER';
  });
  readonly isCustomer = computed(() => this.currentUser()?.role === 'CUSTOMER');

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/login`, payload)
      .pipe(
        tap((res) => this.persistSession(res.data)),
        mapData()
      );
  }

  signupCustomer(payload: CustomerSignupPayload): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/signup`, payload)
      .pipe(
        tap((res) => this.persistSession(res.data)),
        mapData()
      );
  }

  refreshToken(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/refresh`, { refreshToken })
      .pipe(
        tap((res) => this.persistSession(res.data)),
        mapData()
      );
  }

  fetchCurrentUser(): Observable<User> {
    return this.http
      .get<ApiResponse<User>>(`${this.baseUrl}/me`)
      .pipe(
        tap((res) => {
          this.currentUser.set(res.data);
          this.writeStorage(USER_KEY, JSON.stringify(res.data));
        }),
        mapData()
      );
  }

  getAccessToken(): string | null {
    return this.accessToken() ?? this.readStorage(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.readStorage(REFRESH_TOKEN_KEY);
  }

  logout(redirectTo = '/login'): void {
    this.clearSession();
    this.router.navigateByUrl(redirectTo);
  }

  clearSession(): void {
    this.accessToken.set(null);
    this.currentUser.set(null);
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore storage errors
    }
  }

  private persistSession(auth: AuthResponse): void {
    this.accessToken.set(auth.accessToken);
    this.currentUser.set(auth.user);
    this.writeStorage(ACCESS_TOKEN_KEY, auth.accessToken);
    this.writeStorage(REFRESH_TOKEN_KEY, auth.refreshToken);
    this.writeStorage(USER_KEY, JSON.stringify(auth.user));
  }

  private readStoredUser(): User | null {
    const raw = this.readStorage(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage errors
    }
  }
}

import { map } from 'rxjs';
function mapData<T>() {
  return map((res: ApiResponse<T>) => res.data);
}
