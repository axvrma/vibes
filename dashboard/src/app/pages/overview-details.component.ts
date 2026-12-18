import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { Overview } from '../services/media.models';

@Component({
  selector: 'app-overview-details',
  standalone: true,
  imports: [CommonModule, RouterLink, HlmButtonImports, HlmIconImports],
  templateUrl: './overview-details.component.html',
  styleUrl: './overview-details.component.scss',
})
export class OverviewDetailsComponent {
  readonly summary = input.required<Overview>();
  readonly indexedPercent = input.required<number>();
  readonly updatedAt = input<Date>();
}
