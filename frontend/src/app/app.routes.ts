import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/home.page').then((page) => page.HomePage) },
  { path: 'login', loadComponent: () => import('./pages/login.page').then((page) => page.LoginPage) },
  { path: 'register', loadComponent: () => import('./pages/register.page').then((page) => page.RegisterPage) },
  { path: 'library', canActivate: [authGuard], loadComponent: () => import('./pages/library.page').then((page) => page.LibraryPage) },
  { path: 'profile', canActivate: [authGuard], loadComponent: () => import('./pages/profile.page').then((page) => page.ProfilePage) },
  { path: '**', redirectTo: '' },
];
