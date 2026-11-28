import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="auth-card">
        <p class="eyebrow"><span></span> UN NOUVEAU DÉPART</p>
        <h1>Crée ton<br/><em>espace.</em></h1>
        <p class="auth-intro">Quelques secondes et ta bibliothèque t’attend.</p>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="name">Ton nom</label>
          <input id="name" type="text" formControlName="name" autocomplete="name" placeholder="Camille Martin" />
          @if (form.controls.name.touched && form.controls.name.invalid) { <small class="field-error">Le nom doit contenir au moins 2 caractères.</small> }
          <label for="email">Adresse e-mail</label>
          <input id="email" type="email" formControlName="email" autocomplete="email" placeholder="toi@exemple.fr" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <small class="field-error">Saisis une adresse e-mail valide.</small> }
          <label for="password">Mot de passe</label>
          <input id="password" type="password" formControlName="password" autocomplete="new-password" placeholder="8 caractères minimum" />
          @if (form.controls.password.touched && form.controls.password.invalid) { <small class="field-error">Choisis un mot de passe d’au moins 8 caractères.</small> }
          <button class="button primary full" type="submit" [disabled]="busy()">{{ busy() ? 'Création…' : 'Créer mon compte' }} <span>→</span></button>
        </form>
        <p class="auth-switch">Déjà inscrit·e ? <a routerLink="/login">Me connecter</a></p>
      </div>
      <aside class="auth-side"><div class="side-orbit">♫</div><p>Fais de la place<br/><em>au son.</em></p><span>SONORA · ESPACE AUDIO PERSONNEL</span></aside>
    </section>
  `,
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid || this.busy()) { this.form.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set('');
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl('/library'),
      error: (error: HttpErrorResponse) => { this.error.set(error.error?.message || 'Création du compte impossible.'); this.busy.set(false); },
    });
  }
}
