import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { WorkspaceComponent } from './workspace.component';
import { AuthService } from './services/auth.service';
describe('Vibes shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: AuthService,
          useValue: {
            user$: of({ email: 'admin@example.test', role: 'admin' }),
            logout: () => of({}),
            logoutAll: () => of({}),
          },
        },
      ],
    }).compileComponents();
  });
  it('renders Vibes branding and administrative navigation', () => {
    const fixture = TestBed.createComponent(WorkspaceComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Vibes');
    expect(
      el.querySelector('a[href="/dashboard/libraries"]')?.textContent,
    ).toContain('Media Libraries');
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe(
      'Main navigation',
    );
  });
  it('toggles mobile navigation', () => {
    const fixture = TestBed.createComponent(WorkspaceComponent);
    fixture.componentInstance.toggleSidebar();
    expect(fixture.componentInstance.isSidebarOpen).toBe(true);
    fixture.componentInstance.toggleSidebar();
    expect(fixture.componentInstance.isSidebarOpen).toBe(false);
  });
  it('removes a closed mobile drawer from keyboard navigation', () => {
    const fixture = TestBed.createComponent(WorkspaceComponent);
    fixture.componentInstance.isMobile = true;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('aside')?.hasAttribute('inert')).toBe(true);
    (el.querySelector('.menu-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('aside')?.hasAttribute('inert')).toBe(false);
    expect(el.querySelector('.workspace-body')?.hasAttribute('inert')).toBe(
      true,
    );
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('aside')?.hasAttribute('inert')).toBe(true);
  });
});
