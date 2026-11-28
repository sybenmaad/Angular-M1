import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="auth-card">
        <p class="eyebrow"><span></span> BON RETOUR</p>
        <h1>On reprend<br/><em>le fil.</em></h1>
        <p class="auth-intro">Connecte-toi pour retrouver ta bibliothèque audio.</p>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="email">Adresse e-mail</label>
          <input id="email" type="email" formControlName="email" autocomplete="email" placeholder="toi@exemple.fr" [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <small class="field-error">Saisis une adresse e-mail valide.</small> }
          <label for="password">Mot de passe</label>
          <input id="password" type="password" formControlName="password" autocomplete="current-password" placeholder="Ton mot de passe" />
          @if (form.controls.password.touched && form.controls.password.invalid) { <small class="field-error">Le mot de passe est obligatoire.</small> }
          <button class="button primary full" type="submit" [disabled]="busy()">{{ busy() ? 'Connexion…' : 'Me connecter' }} <span>→</span></button>
        </form>
        <p class="auth-switch">Pas encore de compte ? <a routerLink="/register">Créer mon espace</a></p>
      </div>
      <aside class="auth-side"><div class="side-orbit">♪</div><p>Chaque morceau<br/><em>à sa place.</em></p><span>SONORA · ESPACE AUDIO PERSONNEL</span></aside>
    </section>
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });

  submit(): void {
    if (this.form.invalid || this.busy()) { this.form.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/library';
        void this.router.navigateByUrl(returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/library');
      },
      error: (error: HttpErrorResponse) => { this.error.set(error.error?.message || 'Connexion impossible. Vérifie tes identifiants.'); this.busy.set(false); },
    });
  }
}
