import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TrackService } from '../core/track.service';
import { Track } from '../core/models';
import { debounceTime, distinctUntilChanged } from 'rxjs';

const MAX_AUDIO_SIZE = 25 * 1024 * 1024;
const AUDIO_MIMES = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg', 'audio/flac', 'audio/x-flac', 'audio/mp4', 'audio/aac', 'audio/webm', 'audio/3gpp', 'audio/3gpp2']);
const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.webm', '.3gp', '.3g2']);

@Component({
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, MatSnackBarModule],
  template: `
    <section class="library page-shell">
      <div class="library-heading">
        <div><p class="eyebrow"><span></span> TON ESPACE AUDIO</p><h1>Ta <em>bibliothèque.</em></h1><p class="heading-copy">Tes morceaux, rangés au même endroit.</p></div>
        <div class="track-total"><strong>{{ total() }}</strong><span>{{ total() === 1 ? 'morceau' : 'morceaux' }}</span></div>
      </div>

      <section class="upload-panel" aria-labelledby="upload-title">
        <div class="upload-icon" aria-hidden="true">↑</div>
        <div class="upload-copy"><p class="eyebrow">AJOUTER À LA COLLECTION</p><h2 id="upload-title">Un nouveau son ?</h2><p>MP3, WAV, OGG, FLAC, M4A · 25 Mo maximum</p></div>
        <form class="upload-form" [formGroup]="form" (ngSubmit)="upload()">
          <label class="visually-hidden" for="track-title">Titre du morceau</label>
          <input id="track-title" formControlName="title" placeholder="Titre du morceau" [disabled]="uploading()" />
          <label class="file-pick" for="track-audio">{{ file()?.name || 'Choisir un fichier' }}</label>
          <input class="visually-hidden" id="track-audio" type="file" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.webm" (change)="selectFile($event)" [disabled]="uploading()" />
          <button class="button primary" type="submit" [disabled]="uploading() || form.invalid || !file()">{{ uploading() ? 'Envoi…' : 'Ajouter' }} <span>＋</span></button>
        </form>
        @if (fileError()) { <p class="upload-error" role="alert">{{ fileError() }}</p> }
        @if (uploading()) { <div class="progress-wrap"><div class="progress-label"><span>Envoi du morceau</span><strong>{{ uploadPercent() }}%</strong></div><progress [value]="uploadPercent()" max="100" aria-label="Progression de l’envoi"></progress></div> }
      </section>

      <div class="list-heading"><div><p class="eyebrow">TA COLLECTION</p><h2>Récemment ajoutés</h2></div><span class="page-indicator">Page {{ page() }} / {{ pages() || 1 }}</span></div>
      <form class="track-search" role="search" (submit)="$event.preventDefault()">
        <label class="visually-hidden" for="track-search">Rechercher un morceau</label>
        <span aria-hidden="true">⌕</span>
        <input id="track-search" type="search" [formControl]="searchControl" placeholder="Titre ou nom de fichier" autocomplete="off" />
        @if (searchControl.value) { <button type="button" (click)="searchControl.setValue('')" aria-label="Effacer la recherche">Effacer</button> }
      </form>
      @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
      @if (loading()) { <div class="loading-state" role="status"><span class="spinner"></span>Chargement de ta bibliothèque…</div> }
      @else if (!tracks().length) {
        <div class="empty-state"><div class="empty-note">♫</div><h3>{{ searchQuery() ? 'Aucun morceau trouvé.' : 'La première piste est pour toi.' }}</h3><p>{{ searchQuery() ? 'Essaie un autre titre ou nom de fichier.' : 'Ajoute un fichier audio pour le retrouver ici.' }}</p></div>
      } @else {
        <div class="track-grid">
          @for (track of tracks(); track track._id) {
            <article class="track-card">
              <div class="track-art" [class.playing]="currentTrack()?._id === track._id"><span class="art-wave">♫</span><span class="art-index">{{ $index + 1 + (page() - 1) * limit }}</span></div>
              <div class="track-info"><h3>{{ track.title }}</h3><p>{{ track.originalName }}</p><div class="track-meta"><span>{{ track.mimeType.replace('audio/', '').toUpperCase() }}</span><span>{{ track.size / 1024 / 1024 | number:'1.1-1' }} Mo</span><span>{{ track.createdAt | date:'dd/MM/yyyy' }}</span></div></div>
              <div class="track-actions"><button type="button" class="icon-button" (click)="play(track)" [disabled]="loadingAudio()" [attr.aria-label]="currentTrack()?._id === track._id ? 'Recharger ' + track.title : 'Écouter ' + track.title">{{ loadingAudio() && currentTrack()?._id === track._id ? '…' : '▶' }}</button><button type="button" class="icon-button delete" (click)="remove(track)" [disabled]="deletingId() === track._id" [attr.aria-label]="'Supprimer ' + track.title">{{ deletingId() === track._id ? '…' : '×' }}</button></div>
            </article>
          }
        </div>
      }

      @if (currentTrack()) {
        <section class="player-panel" aria-label="Lecteur audio">
          <div class="player-title"><span class="player-mark">♫</span><div><small>EN ÉCOUTE</small><strong>{{ currentTrack()?.title }}</strong></div></div>
          @if (audioError()) { <p class="field-error" role="alert">{{ audioError() }}</p> }
          @if (audioUrl()) { <audio controls autoplay [src]="audioUrl()" (error)="audioError.set('La lecture de ce fichier a échoué.')">Ton navigateur ne prend pas en charge la lecture audio.</audio> }
        </section>
      }

      <div class="pagination" aria-label="Pagination bibliothèque">
        <button class="page-button" type="button" (click)="loadPage(page() - 1)" [disabled]="loading() || page() <= 1">← <span>Précédent</span></button>
        <span>{{ page() }} <i>/</i> {{ pages() || 1 }}</span>
        <button class="page-button" type="button" (click)="loadPage(page() + 1)" [disabled]="loading() || page() >= pages()"> <span>Suivant</span> →</button>
      </div>
    </section>
  `,
})
export class LibraryPage implements OnInit, OnDestroy {
  private readonly api = inject(TrackService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  readonly limit = 5;
  readonly tracks = signal<Track[]>([]);
  readonly page = signal(1);
  readonly pages = signal(0);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly file = signal<File | null>(null);
  readonly fileError = signal('');
  readonly uploading = signal(false);
  readonly uploadPercent = signal(0);
  readonly currentTrack = signal<Track | null>(null);
  readonly audioUrl = signal<string | null>(null);
  readonly audioError = signal('');
  readonly loadingAudio = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchQuery = signal('');
  private requestVersion = 0;
  readonly form = this.fb.group({ title: ['', [Validators.required, Validators.maxLength(160)]] });

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      const query = value.trim();
      this.searchQuery.set(query);
      this.loadPage(1, query);
    });
    this.loadPage(1);
  }

  loadPage(pageNumber: number, query = this.searchQuery()): void {
    if (pageNumber < 1 || (this.pages() > 0 && pageNumber > this.pages())) return;
    const requestVersion = ++this.requestVersion;
    this.loading.set(true);
    this.error.set('');
    this.api.list(pageNumber, this.limit, query).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        if (requestVersion !== this.requestVersion) return;
        const pageCount = result.pages;
        if (result.total > 0 && pageNumber > pageCount) { this.loading.set(false); this.loadPage(pageCount); return; }
        this.tracks.set(result.items);
        this.page.set(result.page);
        this.pages.set(pageCount);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => { if (requestVersion !== this.requestVersion) return; this.error.set(error.error?.message || 'Impossible de charger les morceaux.'); this.loading.set(false); },
    });
  }

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const chosen = input.files?.[0] || null;
    this.fileError.set('');
    this.file.set(null);
    if (!chosen) return;
    const extension = `.${chosen.name.split('.').pop()?.toLowerCase() || ''}`;
    if (chosen.size > MAX_AUDIO_SIZE) { this.fileError.set('Le fichier dépasse la limite de 25 Mo.'); input.value = ''; return; }
    if (!AUDIO_MIMES.has(chosen.type.toLowerCase()) || !AUDIO_EXTENSIONS.has(extension)) { this.fileError.set('Format non pris en charge. Choisis un fichier MP3, WAV, OGG, FLAC, M4A, AAC ou WEBM.'); input.value = ''; return; }
    this.file.set(chosen);
    if (!this.form.controls.title.value.trim()) {
      const inferredTitle = chosen.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      this.form.controls.title.setValue(inferredTitle.slice(0, 160));
    }
  }

  upload(): void {
    const audio = this.file();
    if (!audio || this.form.invalid || this.uploading()) { this.form.markAllAsTouched(); return; }
    this.uploading.set(true);
    this.uploadPercent.set(0);
    this.fileError.set('');
    this.api.upload(this.form.controls.title.value.trim(), audio).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          const percent = event.total ? Math.round((event.loaded / event.total) * 100) : 0;
          this.uploadPercent.set(Math.min(percent, 100));
        } else if (event.type === HttpEventType.Response && event.body) {
          this.snack.open('Morceau ajouté à ta bibliothèque.', 'Fermer', { duration: 3500 });
          this.form.reset();
          this.file.set(null);
          this.searchControl.setValue('', { emitEvent: false });
          this.searchQuery.set('');
          this.uploadPercent.set(100);
          this.loadPage(1);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.fileError.set(error.error?.message || 'Envoi impossible. Réessaie dans un instant.');
        this.uploading.set(false);
        this.uploadPercent.set(0);
      },
      complete: () => this.uploading.set(false),
    });
  }

  play(track: Track): void {
    if (this.loadingAudio()) return;
    this.releaseAudioUrl();
    this.currentTrack.set(track);
    this.audioError.set('');
    this.loadingAudio.set(true);
    this.api.audio(track._id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => { this.audioUrl.set(URL.createObjectURL(blob)); this.loadingAudio.set(false); },
      error: (error: HttpErrorResponse) => { this.audioError.set(error.error?.message || 'Lecture impossible pour cette piste.'); this.loadingAudio.set(false); },
    });
  }

  remove(track: Track): void {
    if (this.deletingId() || !window.confirm(`Supprimer « ${track.title} » de ta bibliothèque ?`)) return;
    this.deletingId.set(track._id);
    this.api.delete(track._id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        if (this.currentTrack()?._id === track._id) { this.currentTrack.set(null); this.releaseAudioUrl(); }
        this.snack.open('Morceau supprimé.', 'Fermer', { duration: 3000 });
        this.deletingId.set(null);
        this.loadPage(this.page());
      },
      error: (error: HttpErrorResponse) => {
        this.snack.open(error.status === 404 ? 'Cette piste a déjà été supprimée.' : error.error?.message || 'Suppression impossible.', 'Fermer', { duration: 4000 });
        this.deletingId.set(null);
        if (error.status === 404) this.loadPage(this.page());
      },
    });
  }

  ngOnDestroy(): void { this.releaseAudioUrl(); }

  private releaseAudioUrl(): void {
    const url = this.audioUrl();
    if (url) URL.revokeObjectURL(url);
    this.audioUrl.set(null);
  }
}
