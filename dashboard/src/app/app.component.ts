import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  inject,
} from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterOutlet,
  RouterModule,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';
import { PwaService } from './services/pwa.service';
import { ThemeService } from './services/theme.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import {
  HlmDropdownMenu,
  HlmDropdownMenuItem,
  HlmDropdownMenuTrigger,
} from '@spartan-ng/helm/dropdown-menu';
import { provideIcons } from '@ng-icons/core';
import {
  lucideBookmark,
  lucideClapperboard,
  lucideLayoutDashboard,
  lucideFolder,
  lucideTag,
  lucideUsers,
  lucideChartColumn,
  lucideLogOut,
  lucideMonitorSmartphone,
  lucideMenu,
  lucideChevronDown,
  lucideChevronRight,
  lucideSettings2,
  lucideX,
  lucideDownload,
  lucideSun,
  lucideMoon,
  lucideWifiOff,
  lucideRefreshCw,
} from '@ng-icons/lucide';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterModule,
    CommonModule,
    CdkTrapFocus,
    HlmButtonImports,
    HlmIconImports,
    HlmDropdownMenu,
    HlmDropdownMenuItem,
    HlmDropdownMenuTrigger,
  ],
  providers: [
    provideIcons({
      lucideBookmark,
      lucideClapperboard,
      lucideLayoutDashboard,
      lucideFolder,
      lucideTag,
      lucideUsers,
      lucideChartColumn,
      lucideLogOut,
      lucideMonitorSmartphone,
      lucideMenu,
      lucideChevronDown,
      lucideChevronRight,
      lucideSettings2,
      lucideX,
      lucideDownload,
      lucideSun,
      lucideMoon,
      lucideWifiOff,
      lucideRefreshCw,
    }),
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly pwa = inject(PwaService);
  readonly theme = inject(ThemeService);
  private readonly cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  @ViewChild('menuButton') menuButton?: ElementRef<HTMLButtonElement>;
  @ViewChild('content') content?: ElementRef<HTMLElement>;
  isSidebarOpen = false;
  isMobile = false;
  pageTitle = 'Overview';
  readonly collectionLinks = [
    {
      path: '/dashboard',
      label: 'Overview',
      icon: 'lucideLayoutDashboard',
      exact: true,
    },
    {
      path: '/dashboard/videos',
      label: 'Videos',
      icon: 'lucideClapperboard',
      exact: false,
    },
    { path: '/dashboard/saved', label: 'Saved', icon: 'lucideBookmark', exact: false },
    {
      path: '/dashboard/libraries',
      label: 'Media Libraries',
      icon: 'lucideFolder',
      exact: false,
    },
    {
      path: '/dashboard/categories',
      label: 'Categories',
      icon: 'lucideFolder',
      exact: false,
    },
    { path: '/dashboard/tags', label: 'Tags', icon: 'lucideTag', exact: false },
  ];

  constructor() {
    inject(BreakpointObserver)
      .observe('(max-width: 1023px)')
      .pipe(takeUntilDestroyed())
      .subscribe((state) => {
        this.isMobile = state.matches;
        if (!state.matches) this.isSidebarOpen = false;
        this.cdr.markForCheck();
      });
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.isSidebarOpen = false;
        const path = event.urlAfterRedirects.split('?')[0];
        this.pageTitle =
          [
            ...this.collectionLinks,
            { path: '/dashboard/users', label: 'Users' },
            { path: '/dashboard/analytics', label: 'Analytics' },
            { path: '/dashboard/settings', label: 'Settings' },
          ].find((link) => link.path === path)?.label || 'Overview';
        this.content?.nativeElement.scrollTo({ top: 0 });
        this.cdr.markForCheck();
      });
  }

  skipToContent(event: Event) {
    event.preventDefault();
    this.content?.nativeElement.focus();
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }
  closeSidebar() {
    if (!this.isSidebarOpen) return;
    this.isSidebarOpen = false;
    this.menuButton?.nativeElement.focus();
  }
  @HostListener('document:keydown.escape') onEscape() {
    this.closeSidebar();
  }
  logout() {
    this.auth.logout().subscribe();
  }
  logoutAll() {
    this.auth.logoutAll().subscribe();
  }
}
