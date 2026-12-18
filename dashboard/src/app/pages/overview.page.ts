import { OverviewDetailsComponent } from './overview-details.component';
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
  lucideArrowUpRight,
  lucideArrowRight,
  lucideClapperboard,
  lucideFolder,
  lucideHardDrive,
  lucideTag,
  lucideRefreshCw,
  lucideUpload,
  lucideActivity,
  lucideCheck,
  lucideClock,
  lucideCircleAlert,
} from '@ng-icons/lucide';
import { MediaApiService } from '../services/media-api.service';
import { Overview } from '../services/media.models';
import { PwaService } from '../services/pwa.service';

@Component({
  standalone: true,
  imports: [
    OverviewDetailsComponent,
    CommonModule,
    RouterLink,
    HlmButtonImports,
    HlmIconImports,
  ],
  providers: [
    provideIcons({
      lucideArrowUpRight,
      lucideArrowRight,
      lucideClapperboard,
      lucideFolder,
      lucideHardDrive,
      lucideTag,
      lucideRefreshCw,
      lucideUpload,
      lucideActivity,
      lucideCheck,
      lucideClock,
      lucideCircleAlert,
    }),
  ],
  templateUrl: './overview.page.html',
  styleUrl: './overview.page.scss',
})
export class OverviewPage implements OnInit {
  private readonly api = inject(MediaApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  readonly pwa = inject(PwaService);
  summary?: Overview;
  error = '';
  loading = false;
  updatedAt?: Date;
  readonly today = new Date();

  ngOnInit() {
    this.load();
  }
  load() {
    if (this.loading) return;
    this.error = '';
    this.loading = true;
    this.api
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          this.updatedAt = new Date();
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.error =
            'Could not load your overview. Check your connection and try again.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }
  get indexedPercent() {
    const total =
      (this.summary?.indexedVideos || 0) + (this.summary?.uploadedVideos || 0);
    return total ? ((this.summary?.indexedVideos || 0) / total) * 100 : 0;
  }
  bytes(value: number) {
    if (!value) return '0 B';
    const unit = Math.min(Math.floor(Math.log(value) / Math.log(1024)), 4);
    return `${(value / Math.pow(1024, unit)).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${['B', 'KB', 'MB', 'GB', 'TB'][unit]}`;
  }
}
