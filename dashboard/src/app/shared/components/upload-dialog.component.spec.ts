import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpEvent, HttpEventType, HttpResponse } from '@angular/common/http';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { of, Subject, throwError } from 'rxjs';
import { MediaApiService } from '../../services/media-api.service';
import { UploadDialogComponent } from './upload-dialog.component';

describe('Video upload dialog', () => {
  let api: MockedObject<Pick<MediaApiService, 'uploadVideo'>>;
  let close: Mock;
  const video = (name = 'a-video-with-a-long-original-filename.mp4') =>
    new File(['test'], name, { type: 'video/mp4', lastModified: 1 });
  beforeEach(() => {
    api = {
      uploadVideo: vi.fn().mockName('MediaApiService.uploadVideo'),
    };
    close = vi.fn().mockName('close');
    TestBed.configureTestingModule({
      imports: [UploadDialogComponent],
      providers: [
        { provide: MediaApiService, useValue: api },
        { provide: BrnDialogRef, useValue: { close } },
      ],
    });
  });
  it('keeps filenames accessible and gives removal a separate named control', () => {
    const fixture = TestBed.createComponent(UploadDialogComponent);
    const file = video();
    fixture.componentInstance.addFiles([file]);
    fixture.detectChanges();
    const name = fixture.nativeElement.querySelector('.file-copy strong');
    expect(name.title).toBe(file.name);
    expect(
      fixture.nativeElement
        .querySelector('.file-row button')
        .getAttribute('aria-label'),
    ).toBe('Remove ' + file.name);
    expect(
      fixture.nativeElement.querySelector('.file-row').closest('.dropzone'),
    ).toBeNull();
  });
  it('selects multiple tags without modifier keys', () => {
    const fixture = TestBed.createComponent(UploadDialogComponent);
    const page = fixture.componentInstance;
    page.dialogContext.availableTags.push(
      { id: 'a', name: 'Ideas', color: '#7040ca' },
      { id: 'b', name: 'Favorites', color: '#b81956' },
    );
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.tag-option');
    buttons[0].click();
    buttons[1].click();
    fixture.detectChanges();
    expect(page.uploadForm.controls.tags.value).toEqual(['a', 'b']);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    buttons[0].click();
    fixture.detectChanges();
    expect(page.uploadForm.controls.tags.value).toEqual(['b']);
  });
  it('ignores duplicate selections and explains unsupported files', () => {
    const page = TestBed.createComponent(
      UploadDialogComponent,
    ).componentInstance;
    const file = video();
    page.addFiles([
      file,
      file,
      new File(['text'], 'notes.txt', { type: 'text/plain' }),
    ]);
    expect(page.selectedFiles).toEqual([file]);
    expect(page.message).toContain('MP4');
    page.removeFile(0);
    expect(page.selectedFiles.length).toBe(0);
  });
  it('locks the queue during an upload and preserves the selected metadata', async () => {
    const events = new Subject<HttpEvent<unknown>>();
    api.uploadVideo.mockReturnValue(events);
    const page = TestBed.createComponent(
      UploadDialogComponent,
    ).componentInstance;
    page.addFiles([video()]);
    page.uploadForm.setValue({
      title: 'My title',
      categoryId: 'creative',
      tags: ['ideas'],
    });
    const pending = page.onUpload();
    await page.onUpload();
    page.addFiles([video('another.mp4')]);
    page.removeFile(0);
    page.onEscape();
    expect(page.selectedFiles.length).toBe(1);
    expect(page.uploadForm.disabled).toBe(true);
    expect(close).not.toHaveBeenCalled();
    expect(api.uploadVideo).toHaveBeenCalledTimes(1);
    const data = api.uploadVideo.mock.lastCall![0];
    expect(data.get('title')).toBe('My title');
    expect(data.get('tags')).toBe('["ideas"]');
    events.next({ type: HttpEventType.UploadProgress, loaded: 2, total: 4 });
    expect(page.batchProgress).toBe(50);
    events.next(new HttpResponse({ body: {} }));
    await pending;
    expect(close).toHaveBeenCalledWith(true);
  });
  it('retains only failed files for retry and refreshes the collection after partial success', async () => {
    api.uploadVideo.mockImplementation((data) =>
      (data.get('video') as File).name === 'bad.mp4'
        ? throwError(() => ({
            error: { error: { message: 'Unsupported codec' } },
          }))
        : of(new HttpResponse({ body: {} })),
    );
    const page = TestBed.createComponent(
      UploadDialogComponent,
    ).componentInstance;
    page.addFiles([video('good.mp4'), video('bad.mp4')]);
    await page.onUpload();
    expect(page.selectedFiles.map((file) => file.name)).toEqual(['bad.mp4']);
    expect(page.message).toContain('Unsupported codec');
    expect(page.uploadForm.enabled).toBe(true);
    page.closeDialog();
    expect(close).toHaveBeenCalledWith(true);
  });
});
