import { Component, ElementRef, ViewChild, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { MediaApiService } from '../../services/media-api.service';

@Component({
  selector: 'app-video-player-dialog', standalone: true,
  imports: [CommonModule, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideX })],
  template: `
    <div class="relative flex flex-col h-full bg-black text-white rounded-3xl overflow-hidden">
      <header class="flex items-center justify-between gap-4 p-4 absolute top-0 w-full z-10 bg-gradient-to-b from-black/80 to-transparent">
        <h2 class="text-lg font-semibold truncate">{{ context.title || 'Video player' }}</h2>
        <button hlmBtn variant="ghost" size="icon" aria-label="Close video" (click)="closeDialog()"><ng-icon hlm name="lucideX" /></button>
      </header>
      <div class="flex-1 flex items-center justify-center min-h-[50vh]">
        <video #video [src]="streamUrl" controls autoplay playsinline preload="metadata"
          (error)="failed()" (waiting)="waiting()" (stalled)="waiting()" (playing)="playing()" (canplay)="playing()" (loadedmetadata)="restorePosition()"
          class="w-full h-full max-h-[85vh] object-contain"></video>
      </div>
      @if (error) {
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 p-8 text-center" role="alert">
          <p>{{error}}</p><button hlmBtn (click)="retry()" [disabled]="retrying">{{retrying?'Reconnecting…':'Retry playback'}}</button>
        </div>
      }
    </div>
  `,
})
export class VideoPlayerDialogComponent implements OnInit, OnDestroy {
  private ref = inject(BrnDialogRef, { optional: true });
  private api = inject(MediaApiService);
  private cdr = inject(ChangeDetectorRef);
  readonly context = injectBrnDialogContext<{ title: string; streamUrl: string; videoId?: string }>({ optional: true }) || { title: '', streamUrl: '' };
  @ViewChild('video') video?: ElementRef<HTMLVideoElement>;
  streamUrl = ''; error = ''; retrying = false;
  private attempts = 0;
  private resumeAt = 0;
  private stallTimer?: ReturnType<typeof setTimeout>;
  private request?: Subscription;
  ngOnInit() { this.streamUrl = this.context.streamUrl; }
  ngOnDestroy() { clearTimeout(this.stallTimer); this.request?.unsubscribe(); this.video?.nativeElement.pause(); }
  waiting() {
    if (this.stallTimer) return;
    this.stallTimer = setTimeout(() => { this.stallTimer = undefined; this.failed(); }, 25000);
  }
  playing() { clearTimeout(this.stallTimer); this.stallTimer = undefined; }
  failed() {
    this.playing();
    if (this.retrying) return;
    this.error = 'This video couldn’t load. Check your connection and retry.';
    if (this.attempts++ === 0 && this.context.videoId) this.retry();
    this.cdr.markForCheck();
  }
  retry() {
    if (this.retrying) return;
    this.resumeAt = this.video?.nativeElement.currentTime || this.resumeAt;
    this.retrying = true;
    if (!this.context.videoId) {
      this.video?.nativeElement.load(); this.error = ''; this.retrying = false; return;
    }
    this.request = this.api.mediaTicket(this.context.videoId, 'stream').subscribe({
      next: ticket => {
        this.streamUrl = ticket.url; this.error = ''; this.retrying = false;
        this.cdr.detectChanges(); this.video?.nativeElement.load(); this.waiting();
      },
      error: () => { this.retrying = false; this.error = 'Couldn’t reconnect. Please try again when connected.'; this.cdr.markForCheck(); },
    });
  }
  restorePosition() {
    const video = this.video?.nativeElement;
    if (video && this.resumeAt > 0 && Number.isFinite(video.duration)) video.currentTime = Math.min(this.resumeAt, Math.max(0, video.duration - .1));
  }
  closeDialog() { this.video?.nativeElement.pause(); this.ref?.close(); }
}
