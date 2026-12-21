import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MediaApiService } from './media-api.service';

describe('Media page resilience', () => {
  let api: MediaApiService, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
    api=TestBed.inject(MediaApiService);http=TestBed.inject(HttpTestingController);
  });
  afterEach(()=>http.verify());
  it('lets the browser send a multipart upload without the service worker', () => {
    const data = new FormData();
    data.append('video', new File(['video'], 'clip.mp4', { type: 'video/mp4' }));
    api.uploadVideo(data).subscribe();
    const upload = http.expectOne('/api/upload');
    const { request } = upload;
    expect(request.method).toBe('POST');
    expect(request.headers.has('ngsw-bypass')).toBe(true);
    expect(request.headers.has('Content-Type')).toBe(false);
    expect(request.reportProgress).toBe(true);
    expect(request.body).toBe(data);
    upload.flush({});
  });
  it('keeps the page usable when one thumbnail cannot be authorized', () => {
    let result:any;
    api.getVideos().subscribe(page=>result=page);
    http.expectOne('/api/videos').flush({videos:[{id:'a',title:'A'},{id:'b',title:'B'}],pagination:{total:2,hasMore:false}});
    http.expectOne('/api/videos/a/media-ticket').flush({url:'/a.jpg'});
    http.expectOne('/api/videos/b/media-ticket').flush({}, {status:503,statusText:'Unavailable'});
    expect(result.videos.length).toBe(2);
    expect(result.videos[0].thumbnailUrl).toBe('/a.jpg');
    expect(result.videos[1].thumbnailUrl).toBe('');
  });
  it('patches only the bookmark field', () => {
    api.setSaved('a',true).subscribe();
    const req=http.expectOne('/api/videos/a/state');
    expect(req.request.method).toBe('PUT');expect(req.request.body).toEqual({saved:true});req.flush({});
  });
});
