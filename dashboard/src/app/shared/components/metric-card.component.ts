import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
  lucideVideo,
  lucideDatabase,
  lucideFolder,
  lucideTag,
} from '@ng-icons/lucide';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  imports: [CommonModule, HlmCardImports, HlmIconImports],
  styles: `
    :host {
      display: block;
      min-width: 0;
      height: 100%;
    }
    .metric-card {
      height: 100%;
    }
    .metric-label {
      padding-right: 8px;
    }
    .metric-value {
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.6px;
    }
    @media (max-width: 599px) {
      .metric-card {
        padding: 16px;
      }
      .metric-label {
        font-size: 10px;
      }
      .metric-icon {
        width: 24px;
        height: 24px;
      }
      .metric-value {
        font-size: 22px;
      }
    }
  `,
  template: `
    <div
      hlmCard
      class="metric-card flex flex-col p-5 shadow-sm transition-colors hover:bg-muted/30 cursor-default"
    >
      <div class="flex items-center justify-between pb-3">
        <span
          class="metric-label text-xs font-medium text-muted-foreground tracking-tight"
          >{{ title }}</span
        >
        <div
          class="metric-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
          [ngClass]="colorClass"
        >
          <ng-icon hlm [name]="icon" class="h-4 w-4"></ng-icon>
        </div>
      </div>
      <div>
        <div class="metric-value text-2xl font-semibold leading-none">
          {{ value }}
        </div>
        <p class="text-xs text-muted-foreground mt-1" *ngIf="subtitle">
          {{ subtitle }}
        </p>
      </div>
    </div>
  `,
})
export class MetricCardComponent {
  @Input() title!: string;
  @Input() value!: string | number;
  @Input() subtitle?: string;
  @Input() icon!: string;
  @Input() colorClass: string = 'bg-primary/10 text-primary';
}
