import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { routes } from './app.routes';
import { LoginPage } from './pages/login.page';
import { AuthService } from './services/auth.service';
import { MediaApiService } from './services/media-api.service';
import { WorkspaceComponent } from './workspace.component';

describe('Lazy workspace routes', () => {
  const admin = { id: 'admin', email: 'admin@example.test', role: 'admin' };
  let user: BehaviorSubject<typeof admin | null>;
  const getVideos = vi.fn();
  const getSummary = vi.fn();

  beforeEach(() => {
    user = new BehaviorSubject<typeof admin | null>(admin);
    getVideos
      .mockReset()
      .mockReturnValue(
        of({ videos: [], pagination: { total: 0, hasMore: false } }),
      );
    getSummary
      .mockReset()
      .mockReturnValue(of({ totalVideos: 0, totalSizeBytes: 0 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        {
          provide: AuthService,
          useValue: {
            get user() {
              return user.value;
            },
            user$: user.asObservable(),
            refresh: () => throwError(() => new Error('Session expired')),
          },
        },
        {
          provide: MediaApiService,
          useValue: {
            getVideos,
            getSummary,
            getTags: () => of([]),
            getCategories: () => of([]),
          },
        },
      ],
    });
  });

  it('preserves the shell while switching between Videos and Saved', async () => {
    const harness = await RouterTestingHarness.create();
    const workspace = await harness.navigateByUrl(
      '/dashboard/videos',
      WorkspaceComponent,
    );
    expect(
      harness.routeNativeElement?.querySelector('h1')?.textContent,
    ).toContain('A collection, entirely yours.');
    expect(getVideos).toHaveBeenLastCalledWith(
      expect.objectContaining({ collection: 'all' }),
    );

    expect(
      await harness.navigateByUrl('/dashboard/saved', WorkspaceComponent),
    ).toBe(workspace);
    expect(
      harness.routeNativeElement?.querySelector('h1')?.textContent,
    ).toContain('Saved for a moment.');
    expect(getVideos).toHaveBeenLastCalledWith(
      expect.objectContaining({ collection: 'saved' }),
    );
    expect(workspace.pageTitle).toBe('Saved');
  });

  it('redirects an expired deep link before requesting private collection data', async () => {
    user.next(null);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard/saved', LoginPage);
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('aside')).toBeNull();
    expect(getSummary).not.toHaveBeenCalled();
    expect(getVideos).not.toHaveBeenCalled();
  });

  it('checks the session again when navigating inside an existing workspace', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard/videos', WorkspaceComponent);
    user.next(null);
    await harness.navigateByUrl('/dashboard/settings', LoginPage);
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
