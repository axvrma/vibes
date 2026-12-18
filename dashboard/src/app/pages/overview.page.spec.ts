import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { OverviewPage } from './overview.page';
import { Overview } from '../services/media.models';
import { MediaApiService } from '../services/media-api.service';

const summary: Overview = {
  totalVideos: 12,
  totalSizeBytes: 2 * 1024 ** 3,
  totalTags: 4,
  totalLikes: 0,
  totalWatchTime: 0,
  totalUsers: 1,
  indexedVideos: 9,
  uploadedVideos: 3,
  libraries: 2,
  failedScans: 0,
  processingQueue: 0,
  recentScans: [],
  recentAdditions: [],
  topWatched: [],
  topLiked: [],
};
describe('Collection overview', () => {
  let api: MockedObject<Pick<MediaApiService, 'getSummary'>>;
  beforeEach(() => {
    api = {
      getSummary: vi.fn().mockName('MediaApiService.getSummary'),
    };
    api.getSummary.mockReturnValue(of(summary));
    TestBed.configureTestingModule({
      imports: [OverviewPage],
      providers: [
        provideRouter([]),
        { provide: MediaApiService, useValue: api },
      ],
    });
  });
  it('calculates the source breakdown from real totals', () => {
    const fixture = TestBed.createComponent(OverviewPage);
    fixture.detectChanges();
    expect(fixture.componentInstance.indexedPercent).toBe(75);
    expect(
      fixture.nativeElement.querySelector('.indexed-bar').style.width,
    ).toBe('75%');
    expect(fixture.nativeElement.textContent).toContain('2 GB');
  });
  it('renders a useful empty state and a valid zero breakdown', () => {
    api.getSummary.mockReturnValue(
      of({ ...summary, totalVideos: 0, indexedVideos: 0, uploadedVideos: 0 }),
    );
    const fixture = TestBed.createComponent(OverviewPage);
    fixture.detectChanges();
    expect(fixture.componentInstance.indexedPercent).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Add your first video');
    expect(
      fixture.nativeElement
        .querySelector('[role="img"]')
        .getAttribute('aria-label'),
    ).toContain('0 indexed videos');
  });
  it('keeps the last successful summary when refreshing fails', () => {
    const fixture = TestBed.createComponent(OverviewPage);
    fixture.detectChanges();
    api.getSummary.mockReturnValue(throwError(() => new Error('Offline')));
    fixture.componentInstance.load();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent,
    ).toContain('Check your connection');
    expect(fixture.componentInstance.summary?.totalVideos).toBe(12);
    expect(fixture.componentInstance.loading).toBe(false);
  });
  it('cancels a pending request when leaving the page', () => {
    const response = new Subject<Overview>();
    api.getSummary.mockReturnValue(response);
    const fixture = TestBed.createComponent(OverviewPage);
    fixture.detectChanges();
    expect(response.observed).toBe(true);
    fixture.destroy();
    expect(response.observed).toBe(false);
  });
});
