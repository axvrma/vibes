import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { fromEvent } from 'rxjs';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

@Injectable({ providedIn: 'root' })
export class PwaService {
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private installPrompt: InstallPrompt | null = null;
  readonly online = signal(navigator.onLine);
  readonly installed = signal(
    window.matchMedia('(display-mode: standalone)').matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
  );
  readonly canInstall = signal(false);
  readonly installing = signal(false);
  readonly installError = signal('');
  readonly updateReady = signal(false);
  readonly recoveryNeeded = signal(false);

  constructor() {
    fromEvent(window, 'online')
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.online.set(true);
        this.checkForUpdate();
      });
    fromEvent(window, 'offline')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.online.set(false));
    fromEvent(window, 'beforeinstallprompt')
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        event.preventDefault();
        this.installPrompt = event as InstallPrompt;
        this.canInstall.set(!this.installed());
      });
    fromEvent(window, 'appinstalled')
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.installed.set(true);
        this.canInstall.set(false);
        this.installPrompt = null;
      });
    if (this.updates?.isEnabled) {
      this.updates.versionUpdates
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => {
          if (event.type === 'VERSION_READY') this.updateReady.set(true);
        });
      this.updates.unrecoverable
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.recoveryNeeded.set(true));
      fromEvent(document, 'visibilitychange')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          if (document.visibilityState === 'visible') this.checkForUpdate();
        });
    }
  }

  async install() {
    if (!this.installPrompt || this.installing()) return;
    const prompt = this.installPrompt;
    this.installError.set('');
    this.installing.set(true);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      this.installError.set(
        'Installation could not start. Use your browser’s menu to install Vibes.',
      );
    } finally {
      this.installPrompt = null;
      this.canInstall.set(false);
      this.installing.set(false);
    }
  }

  private checkForUpdate() {
    if (this.updates?.isEnabled && this.online())
      void this.updates.checkForUpdate().catch(() => {});
  }
  reload() {
    window.location.reload();
  }
}
