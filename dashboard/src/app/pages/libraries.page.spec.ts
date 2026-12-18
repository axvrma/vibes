import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LibrariesPage } from './libraries.page';
import { MediaApiService } from '../services/media-api.service';
import { FeedbackService } from '../shared/components/confirmation-dialog.component';
describe('Media libraries', () => {
  let api: MockedObject<
    Pick<
      MediaApiService,
      | 'getLibraries'
      | 'getMediaRoots'
      | 'getCategories'
      | 'startScan'
      | 'createLibrary'
      | 'getScans'
      | 'getScan'
    >
  >;
  beforeEach(async () => {
    api = {
      getLibraries: vi.fn().mockName('MediaApiService.getLibraries'),
      getMediaRoots: vi.fn().mockName('MediaApiService.getMediaRoots'),
      getCategories: vi.fn().mockName('MediaApiService.getCategories'),
      startScan: vi.fn().mockName('MediaApiService.startScan'),
      createLibrary: vi.fn().mockName('MediaApiService.createLibrary'),
      getScans: vi.fn().mockName('MediaApiService.getScans'),
      getScan: vi.fn().mockName('MediaApiService.getScan'),
    };
    api.getLibraries.mockReturnValue(of({ libraries: [] }));
    api.getMediaRoots.mockReturnValue(
      of({ roots: [{ id: 'vibes', path: '/media/vibes' }] }),
    );
    api.getCategories.mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [LibrariesPage],
      providers: [
        provideRouter([]),
        { provide: MediaApiService, useValue: api },
        { provide: FeedbackService, useValue: { confirm: async () => true } },
      ],
    }).compileComponents();
  });
  it('shows real empty state and authorized roots', () => {
    const fixture = TestBed.createComponent(LibrariesPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Your universe starts here',
    );
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('/media/vibes');
  });
  it('displays API failures instead of simulated completion', () => {
    api.getLibraries.mockReturnValue(
      throwError(() => ({
        error: { error: { message: 'Drive unavailable' } },
      })),
    );
    const fixture = TestBed.createComponent(LibrariesPage);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent,
    ).toContain('Drive unavailable');
    expect(api.startScan).not.toHaveBeenCalled();
  });
  it('submits the selected root identifier and relative folder', () => {
    api.createLibrary.mockReturnValue(of({}));
    const fixture = TestBed.createComponent(LibrariesPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.add();
    page.form.name = 'My collection';
    page.form.relativePath = 'Technology';
    page.save();
    expect(api.createLibrary).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'My collection',
        rootId: 'vibes',
        relativePath: 'Technology',
      }),
    );
  });
});
