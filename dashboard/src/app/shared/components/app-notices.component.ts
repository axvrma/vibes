import { Component, inject } from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { lucideRefreshCw, lucideWifiOff } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-notices',
  standalone: true,
  imports: [HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideRefreshCw, lucideWifiOff })],
  templateUrl: './app-notices.component.html',
  styleUrl: './app-notices.component.scss',
})
export class AppNoticesComponent {
  readonly pwa = inject(PwaService);
}
