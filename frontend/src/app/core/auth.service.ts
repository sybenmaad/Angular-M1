import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse, User } from './models';

const TOKEN_KEY = 'guitar-portal-token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<User | null>(null);
  private readonly http = inject(HttpClient);

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', credentials).pipe(tap((response) => this.accept(response)));
  }

  register(details: { name: string; email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', details).pipe(tap((response) => this.accept(response)));
  }

  loadCurrentUser(): Observable<User> {
    return this.http.get<User>('/api/users/me').pipe(tap((user) => this.currentUser.set(user)));
  }

  updateName(name: string): Observable<User> {
    return this.http.put<User>('/api/users/me', { name }).pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.currentUser.set(null);
  }

  clearSession(): void {
    this.logout();
  }

  private accept(response: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, response.token);
    this.currentUser.set(response.user);
  }
}
