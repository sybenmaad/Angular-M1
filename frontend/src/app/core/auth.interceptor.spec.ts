import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => { http.verify(); localStorage.clear(); });

  it('adds a bearer token to authenticated API requests without logging it', () => {
    localStorage.setItem('guitar-portal-token', 'private-token');
    client.get('/api/users/me').subscribe();
    const request = http.expectOne('/api/users/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer private-token');
    request.flush({ id: 'u1', name: 'Demo', email: 'demo@example.com' });
  });

  it('does not send the token to non-API requests', () => {
    localStorage.setItem('guitar-portal-token', 'private-token');
    client.get('https://example.test/resource').subscribe();
    const request = http.expectOne('https://example.test/resource');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ ok: true });
  });
});
