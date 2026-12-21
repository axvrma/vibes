import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { MediaApiService } from '../../services/media-api.service';
import { MediaCategory, MediaTag } from '../../services/media.models';
import { provideIcons } from '@ng-icons/core';
import {
  lucideUpload,
  lucideFileVideo,
  lucideCheck,
  lucidePlus,
  lucideX,
} from '@ng-icons/lucide';

const MAX_IN_MEMORY_RETRY_BYTES = 16 * 1024 * 1024;

@Component({
  selector: 'app-upload-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HlmButtonImports,
    HlmIconImports,
    HlmInputImports,
    HlmSpinnerImports,
  ],
  providers: [
    provideIcons({
      lucideUpload,
      lucideFileVideo,
      lucideCheck,
      lucidePlus,
      lucideX,
    }),
  ],
  templateUrl: './upload-dialog.component.html',
  styleUrl: './upload-dialog.component.scss',
})
export class UploadDialogComponent {
  private readonly api = inject(MediaApiService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dialogRef = inject(BrnDialogRef, { optional: true });
  readonly dialogContext = injectBrnDialogContext<{
    availableTags: MediaTag[];
    categories: MediaCategory[];
  }>({ optional: true }) || { availableTags: [], categories: [] };
  readonly uploadForm = this.fb.group({
    title: [''],
    categoryId: [''],
    tags: [[] as string[]],
  });
  selectedFiles: File[] = [];
  isUploading = false;
  isDragging = false;
  currentUploadIndex = 0;
  uploadProgress = 0;
  message = '';
  completedCount = 0;

  get totalBytes() {
    return this.selectedFiles.reduce((total, file) => total + file.size, 0);
  }
  get batchProgress() {
    return this.selectedFiles.length
      ? Math.round(
          (this.currentUploadIndex * 100 + this.uploadProgress) /
            this.selectedFiles.length,
        )
      : 0;
  }
  isTagSelected(id: string) {
    return this.uploadForm.controls.tags.value?.includes(id) || false;
  }
  toggleTag(id: string) {
    if (this.isUploading) return;
    const tags = this.uploadForm.controls.tags.value || [];
    this.uploadForm.controls.tags.setValue(
      tags.includes(id) ? tags.filter((tag) => tag !== id) : [...tags, id],
    );
  }
  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeDialog();
  }

  closeDialog(result = this.completedCount > 0) {
    if (!this.isUploading) this.dialogRef?.close(result);
  }
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.addFiles(Array.from(input.files));
    input.value = '';
  }
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.isUploading) this.isDragging = true;
  }
  onDragLeave(event: DragEvent) {
    event.preventDefault();
    if (
      !(event.relatedTarget instanceof Node) ||
      !(event.currentTarget as HTMLElement).contains(event.relatedTarget)
    )
      this.isDragging = false;
  }
  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    if (event.dataTransfer?.files.length)
      this.addFiles(Array.from(event.dataTransfer.files));
  }
  addFiles(files: File[]) {
    if (this.isUploading) return;
    this.message = '';
    let invalid = false;
    for (const file of files) {
      if (file.type !== 'video/mp4' && !/\.mp4$/i.test(file.name)) {
        invalid = true;
        continue;
      }
      if (
        !this.selectedFiles.some(
          (selected) =>
            selected.name === file.name &&
            selected.size === file.size &&
            selected.lastModified === file.lastModified,
        )
      )
        this.selectedFiles.push(file);
    }
    if (invalid)
      this.message =
        'Some files were skipped. Choose MP4 files with H.264 video.';
  }
  removeFile(index: number) {
    if (!this.isUploading) this.selectedFiles.splice(index, 1);
  }
  async onUpload() {
    if (
      this.isUploading ||
      !this.selectedFiles.length ||
      this.uploadForm.invalid
    )
      return;
    this.isUploading = true;
    this.message = '';
    this.uploadForm.disable();
    const files = [...this.selectedFiles];
    const failed: File[] = [];
    const messages: string[] = [];
    for (let i = 0; i < files.length; i++) {
      this.currentUploadIndex = i;
      this.uploadProgress = 0;
      this.cdr.markForCheck();
      try {
        await this.uploadSingleFile(files[i]);
        this.completedCount++;
      } catch (error) {
        failed.push(files[i]);
        messages.push(String(error));
      }
    }
    this.isUploading = false;
    this.uploadForm.enable();
    if (failed.length) {
      this.selectedFiles = failed;
      this.message = messages.join(' ');
    } else this.closeDialog(true);
    this.cdr.markForCheck();
  }
  async uploadSingleFile(file: File): Promise<void> {
    try {
      await this.sendFile(file);
    } catch (error) {
      let failure = error as HttpErrorResponse;
      if (failure?.error?.error?.code === 'UPLOAD_INCOMPLETE') {
        try {
          // WebKit can drop disk-backed files from multipart requests. Copy small
          // files into memory and wrap larger files without reading them all at once.
          const contents =
            file.size <= MAX_IN_MEMORY_RETRY_BYTES ? await file.arrayBuffer() : file;
          const retryFile = new File([contents], file.name, { type: file.type });
          this.uploadProgress = 0;
          this.cdr.markForCheck();
          await this.sendFile(retryFile);
          return;
        } catch (retryError) {
          if (retryError instanceof HttpErrorResponse) failure = retryError;
        }
      }
      const message =
        failure?.error?.error?.message || 'Check your connection and try again.';
      throw `Could not upload ${file.name}: ${message} Only unsuccessful files remain for retry.`;
    }
  }
  private sendFile(file: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const data = new FormData();
      data.append('video', file);
      const values = this.uploadForm.getRawValue();
      if (this.selectedFiles.length === 1 && values.title?.trim())
        data.append('title', values.title.trim());
      if (values.categoryId) data.append('categoryId', values.categoryId);
      if (values.tags?.length) data.append('tags', JSON.stringify(values.tags));
      this.api.uploadVideo(data).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress) {
            this.uploadProgress = Math.min(
              100,
              Math.round(
                (100 * event.loaded) / (event.total || file.size || 1),
              ),
            );
            this.cdr.markForCheck();
          } else if (event.type === HttpEventType.Response) resolve();
        },
        error: reject,
      });
    });
  }
  formatBytes(bytes: number) {
    if (!bytes) return '0 B';
    const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 4);
    return `${parseFloat((bytes / 1024 ** unit).toFixed(2))} ${['B', 'KB', 'MB', 'GB', 'TB'][unit]}`;
  }
}
