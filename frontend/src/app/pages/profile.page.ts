import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, MatSnackBarModule],
  template: `
    <section class="profile-wrap page-shell">
      <div class="section-heading"><p class="eyebrow"><span></span> TON COMPTE</p><h1>Mon <em>profil</em></h1><p>Garde tes informations à jour.</p></div>
      @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
      <form class="profile-card" [formGroup]="form" (ngSubmit)="save()">
        <div class="avatar">{{ initials() }}</div>
        <div class="profile-fields">
          <label for="profile-name">Nom affiché</label>
          <input id="profile-name" formControlName="name" autocomplete="name" />
          @if (form.controls.name.touched && form.controls.name.invalid) { <small class="field-error">Le nom doit contenir entre 2 et 80 caractères.</small> }
          <label for="profile-email">Adresse e-mail</label>
          <input id="profile-email" type="email" [value]="auth.currentUser()?.email || ''" disabled />
          <button class="button primary" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer les changements' }} <span>→</span></button>
        </div>
      </form>
    </section>
  `,
})
export class ProfilePage implements OnInit {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({ name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]] });

  ngOnInit(): void {
    this.auth.loadCurrentUser().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (user) => this.form.controls.name.setValue(user.name),
      error: () => this.error.set('Impossible de charger le profil.'),
    });
  }

  initials(): string {
    return (this.auth.currentUser()?.name || 'S').split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  }

  save(): void {
    if (this.form.invalid || this.saving()) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set('');
    this.auth.updateName(this.form.getRawValue().name).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.snack.open('Profil mis à jour.', 'Fermer', { duration: 3000 }); this.saving.set(false); },
      error: (error: HttpErrorResponse) => { this.error.set(error.error?.message || 'La modification du profil a échoué.'); this.saving.set(false); },
    });
  }
}
