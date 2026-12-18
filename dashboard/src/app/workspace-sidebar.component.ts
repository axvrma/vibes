import { Component, inject, input, output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import {
  HlmDropdownMenu,
  HlmDropdownMenuItem,
  HlmDropdownMenuTrigger,
} from '@spartan-ng/helm/dropdown-menu';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'aside[appWorkspaceSidebar]',
  standalone: true,
  imports: [
    RouterModule,
    HlmButtonImports,
    HlmIconImports,
    HlmDropdownMenu,
    HlmDropdownMenuItem,
    HlmDropdownMenuTrigger,
  ],
  templateUrl: './workspace-sidebar.component.html',
  styleUrl: './workspace-sidebar.component.scss',
})
export class WorkspaceSidebarComponent {
  readonly userProfile = input.required<{ email: string; role: string }>();
  readonly collectionLinks =
    input.required<
      readonly { path: string; label: string; icon: string; exact: boolean }[]
    >();
  readonly closeNavigation = output<void>();
  private readonly auth = inject(AuthService);

  logout() {
    this.auth.logout().subscribe();
  }
  logoutAll() {
    this.auth.logoutAll().subscribe();
  }
}
