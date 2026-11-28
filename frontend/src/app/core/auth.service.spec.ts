import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.clear(); });

  it('sends login credentials to the API and saves the returned session', () => {
    service.login({ email: 'demo@example.com', password: 'Demo1234!' }).subscribe();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'demo@example.com', password: 'Demo1234!' });
    request.flush({ token: 'session-token', user: { id: 'u1', name: 'Demo', email: 'demo@example.com' } });
    expect(localStorage.getItem('guitar-portal-token')).toBe('session-token');
    expect(service.currentUser()?.id).toBe('u1');
  });
});
