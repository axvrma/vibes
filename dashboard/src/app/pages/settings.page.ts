import { Component, inject } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
  lucideSun,
  lucideMoon,
  lucideDownload,
  lucideMonitorSmartphone,
  lucideCheck,
  lucideServer,
  lucideArrowUpRight,
} from '@ng-icons/lucide';
import { PwaService } from '../services/pwa.service';
import { ThemeService } from '../services/theme.service';

@Component({
  standalone: true,
  imports: [HlmButtonImports, HlmIconImports],
  providers: [
    provideIcons({
      lucideSun,
      lucideMoon,
      lucideDownload,
      lucideMonitorSmartphone,
      lucideCheck,
      lucideServer,
      lucideArrowUpRight,
    }),
  ],
  template: ` <div class="settings-page">
    <header>
      <p class="eyebrow">MAKE IT YOURS</p>
      <h1>Settings</h1>
      <p class="description">A workspace that feels right at home.</p>
    </header>
    <section class="setting-panel">
      <div class="setting-icon">
        <ng-icon
          hlm
          [name]="theme.dark() ? 'lucideMoon' : 'lucideSun'"
          size="sm"
        />
      </div>
      <div class="setting-content">
        <h2>Appearance</h2>
        <p>
          Choose a comfortable canvas for your collection. Your preference stays
          on this device.
        </p>
        <div class="theme-options" role="group" aria-label="Color theme">
          <button
            hlmBtn
            [variant]="theme.dark() ? 'default' : 'outline'"
            [attr.aria-pressed]="theme.dark()"
            (click)="theme.set(true)"
          >
            <ng-icon hlm name="lucideMoon" size="sm" />Dark</button
          ><button
            hlmBtn
            [variant]="!theme.dark() ? 'default' : 'outline'"
            [attr.aria-pressed]="!theme.dark()"
            (click)="theme.set(false)"
          >
            <ng-icon hlm name="lucideSun" size="sm" />Light
          </button>
        </div>
      </div>
    </section>
    <section class="setting-panel">
      <div class="setting-icon">
        <ng-icon hlm name="lucideMonitorSmartphone" size="sm" />
      </div>
      <div class="setting-content">
        <h2>Take your workspace with you</h2>
        <p>
          Install Vibes for a dedicated window and a shortcut on your home
          screen.
        </p>
        @if (pwa.installed()) {
          <div class="installed-label">
            <ng-icon hlm name="lucideCheck" size="sm" />You’re using the
            installed app.
          </div>
        } @else if (pwa.canInstall()) {
          <button
            hlmBtn
            class="install-button"
            (click)="pwa.install()"
            [disabled]="pwa.installing()"
          >
            <ng-icon hlm name="lucideDownload" size="sm" />{{
              pwa.installing() ? 'Opening installer…' : 'Install Vibes'
            }}
          </button>
        } @else {
          <div class="install-instructions">
            <p>
              <strong>Chrome or Edge</strong> Open the browser menu and choose
              Install Vibes or Install this page as an app, when available.
            </p>
            <p>
              <strong>iPhone or iPad</strong> In Safari, tap Share, then Add to
              Home Screen.
            </p>
          </div>
        }
        <p class="offline-note">
          The interface can reopen offline after your first visit. Sign-in,
          videos, and collection changes require a connection to your server.
        </p>
      </div>
    </section>
    <section class="setting-panel">
      <div class="setting-icon">
        <ng-icon hlm name="lucideServer" size="sm" />
      </div>
      <div class="setting-content">
        <h2>Your server</h2>
        <p>
          Media folders, upload limits, allowed origins, and backups are managed
          on your server. Refer to the upgrade and backup guide included with
          Vibes for configuration.
        </p>
        <div class="version-label">
          Vibes 2.3 <span>·</span> Your private video universe
        </div>
      </div>
    </section>
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .settings-page {
      max-width: 850px;
      display: grid;
      gap: 24px;
    }
    .eyebrow {
      font-size: 9px;
      letter-spacing: 1.7px;
      color: var(--muted-foreground);
      margin-bottom: 8px;
    }
    .description {
      font-size: 12px;
      color: var(--muted-foreground);
      margin-top: 8px;
    }
    .setting-panel {
      padding: 28px;
      display: flex;
      gap: 20px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--card);
    }
    .setting-icon {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: var(--muted);
      display: grid;
      place-items: center;
      color: var(--vibes-secondary);
      flex-shrink: 0;
    }
    .setting-content {
      min-width: 0;
      flex: 1;
    }
    h2 {
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 9px;
    }
    .setting-content p {
      font-size: 12px;
      line-height: 1.8;
      color: var(--muted-foreground);
    }
    .theme-options {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }
    .theme-options button {
      min-width: 110px;
    }
    .install-button,
    .installed-label {
      margin-top: 20px;
    }
    .installed-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: var(--vibes-success);
    }
    .install-instructions {
      background: var(--muted);
      padding: 16px;
      border-radius: 8px;
      margin-top: 18px;
    }
    .install-instructions p + p {
      margin-top: 12px;
    }
    .install-instructions strong {
      display: block;
      color: var(--foreground);
      font-weight: 500;
    }
    .setting-content .offline-note {
      font-size: 11px;
      margin-top: 20px;
    }
    .version-label {
      margin-top: 22px;
      font-size: 10px;
      color: var(--muted-foreground);
    }
    .version-label span {
      margin-inline: 7px;
    }
    @media (max-width: 599px) {
      .setting-panel {
        padding: 22px 18px;
        gap: 13px;
      }
      .setting-icon {
        width: 30px;
        height: 30px;
      }
      .theme-options {
        flex-wrap: wrap;
      }
      .theme-options button {
        min-width: 90px;
      }
      .setting-content p {
        font-size: 12px;
      }
      .setting-content .offline-note {
        font-size: 11px;
      }
    }
  `,
})
export class SettingsPage {
  readonly theme = inject(ThemeService);
  readonly pwa = inject(PwaService);
}
