import { Injectable, signal, computed, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  User,
  AuthTokens,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  RefreshTokenRequest,
  ChangePasswordRequest,
  UpdateProfileRequest,
  JwtPayload
} from '../models';

const TOKEN_KEY = 'auction_access_token';
const REFRESH_TOKEN_KEY = 'auction_refresh_token';
const USER_KEY = 'auction_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  // Signals for reactive state
  readonly #user = signal<User | null>(null);
  readonly #accessToken = signal<string | null>(null);
  readonly #refreshToken = signal<string | null>(null);
  readonly #isLoading = signal(false);
  readonly #error = signal<string | null>(null);

  // Public computed signals
  readonly user = this.#user.asReadonly();
  readonly accessToken = this.#accessToken.asReadonly();
  readonly isAuthenticated = computed(() => !!this.#accessToken() && !!this.#user());
  readonly isLoading = this.#isLoading.asReadonly();
  readonly error = this.#error.asReadonly();

  // Token expiration check
  readonly isTokenExpired = computed(() => {
    const token = this.#accessToken();
    if (!token) return true;
    return this.isJwtExpired(token);
  });

  // User roles
  readonly userRoles = computed(() => {
    const token = this.#accessToken();
    if (!token) return [];
    const payload = this.decodeJwt(token);
    return payload?.roles || [];
  });

  readonly isAdmin = computed(() => this.userRoles().includes('Admin'));
  readonly isSeller = computed(() => this.userRoles().includes('Seller'));

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Load tokens from localStorage on init
    this.loadStoredAuth();

    // Auto-refresh token before expiry
    effect(() => {
      const token = this.#accessToken();
      if (token) {
        const payload = this.decodeJwt(token);
        if (payload?.exp) {
          const expiresIn = (payload.exp * 1000) - Date.now();
          // Refresh 5 minutes before expiry
          const refreshIn = Math.max(expiresIn - 5 * 60 * 1000, 60 * 1000);
          setTimeout(() => this.refreshToken().subscribe(), refreshIn);
        }
      }
    });
  }

  private loadStoredAuth(): void {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      const userStr = localStorage.getItem(USER_KEY);

      if (token && !this.isJwtExpired(token)) {
        this.#accessToken.set(token);
        this.#refreshToken.set(refreshToken);
        if (userStr) {
          this.#user.set(JSON.parse(userStr));
        }
      } else if (refreshToken) {
        // Try to refresh expired token
        this.refreshToken().subscribe({
          error: () => this.clearAuth()
        });
      } else {
        this.clearAuth();
      }
    } catch {
      this.clearAuth();
    }
  }

  private storeAuth(response: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, response.tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, response.tokens.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.#accessToken.set(response.tokens.accessToken);
    this.#refreshToken.set(response.tokens.refreshToken);
    this.#user.set(response.user);
  }

  private clearAuth(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.#accessToken.set(null);
    this.#refreshToken.set(null);
    this.#user.set(null);
  }

  private decodeJwt(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload;
    } catch {
      return null;
    }
  }

  private isJwtExpired(token: string): boolean {
    const payload = this.decodeJwt(token);
    if (!payload?.exp) return true;
    return Date.now() >= payload.exp * 1000;
  }

  getAccessToken(): string | null {
    const token = this.#accessToken();
    if (token && this.isJwtExpired(token)) {
      // Trigger refresh in background
      this.refreshToken().subscribe();
    }
    return token;
  }

  // Auth API calls
  login(credentials: LoginRequest): Observable<AuthResponse> {
    this.#isLoading.set(true);
    this.#error.set(null);

    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        this.storeAuth(response);
        this.#isLoading.set(false);
      }),
      catchError(err => {
        this.#isLoading.set(false);
        this.#error.set(err.error?.message || 'Login failed');
        return throwError(() => err);
      })
    );
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    this.#isLoading.set(true);
    this.#error.set(null);

    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data).pipe(
      tap(response => {
        this.storeAuth(response);
        this.#isLoading.set(false);
      }),
      catchError(err => {
        this.#isLoading.set(false);
        this.#error.set(err.error?.message || 'Registration failed');
        return throwError(() => err);
      })
    );
  }

  logout(): void {
    this.clearAuth();
    this.router.navigate(['/login']);
  }

  refreshToken(): Observable<AuthTokens> {
    const refreshToken = this.#refreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token'));
    }

    return this.http.post<AuthTokens>(`${this.apiUrl}/refresh`, { refreshToken } as RefreshTokenRequest).pipe(
      tap(tokens => {
        localStorage.setItem(TOKEN_KEY, tokens.accessToken);
        localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
        this.#accessToken.set(tokens.accessToken);
        this.#refreshToken.set(tokens.refreshToken);
      }),
      catchError(err => {
        this.clearAuth();
        return throwError(() => err);
      })
    );
  }

  changePassword(data: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/change-password`, data);
  }

  updateProfile(data: UpdateProfileRequest): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/profile`, data).pipe(
      tap(user => {
        this.#user.set(user);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      })
    );
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/profile`).pipe(
      tap(user => {
        this.#user.set(user);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      })
    );
  }

  // Utility methods
  hasRole(role: string): boolean {
    return this.userRoles().includes(role);
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some(role => this.hasRole(role));
  }

  clearError(): void {
    this.#error.set(null);
  }
}