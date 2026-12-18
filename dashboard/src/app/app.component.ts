import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PwaService } from './services/pwa.service';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class AppComponent {
  // Capture install/update events and initialize browser colors before lazy routes load.
  private readonly pwa = inject(PwaService);
  private readonly theme = inject(ThemeService);
}
