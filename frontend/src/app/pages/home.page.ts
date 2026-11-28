import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero page-shell">
      <div class="hero-copy">
        <p class="eyebrow"><span></span> TON ESPACE AUDIO, À TOI</p>
        <h1>Toute ta musique.<br><em>Un seul endroit.</em></h1>
        <p class="hero-text">Garde tes morceaux près de toi. Écoute, organise et retrouve ta bibliothèque audio depuis ton espace personnel.</p>
        <div class="hero-actions"><a class="button primary" routerLink="/register">Créer mon espace <span>↗</span></a><a class="text-link" routerLink="/login">J’ai déjà un compte <span>→</span></a></div>
        <div class="hero-note"><span class="note-icon">♫</span><span>Une bibliothèque privée, accessible partout.</span></div>
      </div>
      <div class="hero-art" aria-label="Illustration abstraite de formes inspirées par la musique" role="img">
        <div class="art-glow"></div><div class="art-disc"><div class="disc-ring ring-one"></div><div class="disc-ring ring-two"></div><div class="disc-core">S</div></div>
        <div class="art-note note-a">♪</div><div class="art-note note-b">♫</div><div class="art-label">SOUND<br/>IN MOTION</div>
      </div>
    </section>
    <section class="feature-strip page-shell" aria-label="Fonctionnalités">
      <article><span class="feature-number">01</span><h2>À toi</h2><p>Ton espace reste personnel et sécurisé.</p></article>
      <article><span class="feature-number">02</span><h2>À portée</h2><p>Tous tes morceaux dans une bibliothèque claire.</p></article>
      <article><span class="feature-number">03</span><h2>À l’écoute</h2><p>Écoute tes fichiers sans exposer ton compte.</p></article>
    </section>
  `,
})
export class HomePage {}
