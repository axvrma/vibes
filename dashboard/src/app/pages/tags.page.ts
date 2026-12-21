import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import { lucidePencil, lucidePlus, lucideSearch, lucideTag, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { finalize } from 'rxjs';
import { MediaApiService } from '../services/media-api.service';
import { MediaTag } from '../services/media.models';
import { FeedbackService } from '../shared/components/confirmation-dialog.component';

@Component({
  selector: 'app-tags-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmButtonImports,
    HlmDialogImports,
    HlmIconImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideIcons({ lucidePencil, lucidePlus, lucideSearch, lucideTag, lucideTrash2 })],
  templateUrl: './tags.page.html',
  styleUrl: './collection-management.scss',
})
export class TagsPage implements OnInit {
  private readonly api = inject(MediaApiService);
  private readonly feedback = inject(FeedbackService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly editor = viewChild.required<HlmDialog>('editor');

  readonly tags = signal<MediaTag[]>([]);
  readonly query = signal('');
  readonly visibleTags = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.tags().filter(tag => tag.name.toLowerCase().includes(query));
  });
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly formError = signal('');
  editingId: string | null = null;

  readonly tagForm = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    color: ['#22c55e'],
  });

  ngOnInit() {
    this.loadTags();
  }

  loadTags() {
    this.loading.set(!this.tags().length);
    this.loadError.set(false);
    this.api.getTags().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: tags => {
        this.tags.set(tags);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  openEditor(tag?: MediaTag) {
    this.editingId = tag?.id ?? null;
    this.tagForm.reset(tag ?? {});
    this.formError.set('');
    this.editor().open();
  }

  onSubmit() {
    if (this.tagForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.formError.set('');
    const { name, color } = this.tagForm.getRawValue();
    const payload = { name: name.trim(), color };
    const request = this.editingId
      ? this.api.updateTag(this.editingId, payload)
      : this.api.createTag(payload);

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.editor().close();
        this.loadTags();
      },
      error: err => this.formError.set(err.error?.error?.message || 'Couldn’t save the tag.'),
    });
  }

  async deleteTag(tag: MediaTag) {
    const confirmed = await this.feedback.confirm(
      `Delete tag “${tag.name}”? This will remove it from all videos and categories.`,
    );
    if (!confirmed || this.destroyRef.destroyed) return;

    this.api.deleteTag(tag.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.loadTags(),
      error: err => this.feedback.alert(err.error?.error?.message || 'Couldn’t delete the tag.'),
    });
  }
}
