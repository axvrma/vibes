import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(!document.documentElement.classList.contains('light'));
  constructor() {
    this.updateBrowserColor();
  }

  private updateBrowserColor() {
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', this.dark() ? '#101013' : '#fbf9fc');
  }

  toggle() {
    this.set(!this.dark());
  }
  set(dark: boolean) {
    this.dark.set(dark);
    this.updateBrowserColor();
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('light', !dark);
    try {
      localStorage.setItem('vibes-theme', dark ? 'dark' : 'light');
    } catch {
      /* Storage can be unavailable in private contexts. */
    }
  }
}
