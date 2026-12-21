import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import {
  lucideClapperboard, lucideFolder, lucidePencil, lucidePlus, lucideSearch,
  lucideTag, lucideTrash2, lucideX,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { Observable, finalize } from 'rxjs';
import { MediaApiService } from '../services/media-api.service';
import { MediaCategory, MediaTag } from '../services/media.models';
import { FeedbackService } from '../shared/components/confirmation-dialog.component';

interface ManagedCategory extends MediaCategory {
  sort_order: number;
  video_count?: number;
  tags?: MediaTag[];
}

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmButtonImports,
    HlmDialogImports,
    HlmIconImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideIcons({
    lucideClapperboard, lucideFolder, lucidePencil, lucidePlus, lucideSearch,
    lucideTag, lucideTrash2, lucideX,
  })],
  templateUrl: './categories.page.html',
  styleUrl: './collection-management.scss',
})
export class CategoriesPage implements OnInit {
  private readonly api = inject(MediaApiService);
  private readonly feedback = inject(FeedbackService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly editor = viewChild.required<HlmDialog>('editor');
  private readonly tags = signal<MediaTag[]>([]);

  readonly categories = signal<ManagedCategory[]>([]);
  readonly query = signal('');
  readonly visibleCategories = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.categories().filter(category => category.name.toLowerCase().includes(query));
  });
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly loadingTags = signal(false);
  readonly tagsLoadError = signal(false);
  readonly updatingTags = signal(false);
  readonly currentTags = signal<MediaTag[]>([]);
  readonly availableTags = computed(() => {
    const assignedIds = new Set(this.currentTags().map(tag => tag.id));
    return this.tags().filter(tag => !assignedIds.has(tag.id));
  });
  editingId: string | null = null;

  readonly categoryForm = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    color: ['#3f51b5'],
    sort_order: [0],
    is_active: [true],
  });

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.loading.set(!this.categories().length);
    this.loadError.set(false);
    this.api.getCategories(true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: categories => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  loadAvailableTags() {
    if (this.loadingTags()) return;

    this.loadingTags.set(true);
    this.tagsLoadError.set(false);
    this.api.getTags().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loadingTags.set(false)),
    ).subscribe({
      next: tags => this.tags.set(tags),
      error: () => this.tagsLoadError.set(true),
    });
  }

  generateSlug() {
    if (this.editingId) return;

    const name = this.categoryForm.controls.name.value;
    this.categoryForm.controls.slug.setValue(
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    );
  }

  openEditor(category?: ManagedCategory) {
    this.editingId = category?.id ?? null;
    this.currentTags.set(category?.tags ?? []);
    this.categoryForm.reset(category ? {
      name: category.name,
      slug: category.slug,
      color: category.color,
      sort_order: category.sort_order ?? 0,
      is_active: !!category.is_active,
    } : {});
    this.formError.set('');
    this.editor().open();

    if (category) this.loadAvailableTags();
  }

  onSubmit() {
    if (this.categoryForm.invalid || this.saving() || this.updatingTags()) return;

    this.saving.set(true);
    this.formError.set('');
    const form = this.categoryForm.getRawValue();
    const payload = {
      ...form,
      name: form.name.trim(),
      sort_order: form.sort_order ?? 0,
      is_active: form.is_active ? 1 : 0,
    };
    const request = this.editingId
      ? this.api.updateCategory(this.editingId, payload)
      : this.api.createCategory(payload);

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.editor().close();
        this.loadCategories();
      },
      error: err => this.formError.set(err.error?.error?.message || 'Couldn’t save the category.'),
    });
  }

  async deleteCategory(category: ManagedCategory) {
    if ((category.video_count ?? 0) > 0) return;

    const confirmed = await this.feedback.confirm(`Delete category “${category.name}”?`);
    if (!confirmed || this.destroyRef.destroyed) return;

    this.api.deleteCategory(category.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.loadCategories(),
      error: err => this.feedback.alert(err.error?.error?.message || 'Couldn’t delete the category.'),
    });
  }

  addTagToCategory(tagId: string) {
    const tag = this.availableTags().find(option => option.id === tagId);
    if (!this.editingId || !tag) return;

    this.updateCategoryTags(this.api.assignTagToCategory(this.editingId, tagId), [...this.currentTags(), tag]);
  }

  removeTagFromCategory(tagId: string) {
    if (!this.editingId) return;

    this.updateCategoryTags(
      this.api.removeTagFromCategory(this.editingId, tagId),
      this.currentTags().filter(tag => tag.id !== tagId),
    );
  }

  private updateCategoryTags(request: Observable<unknown>, tags: MediaTag[]) {
    if (this.saving() || this.updatingTags()) return;

    this.updatingTags.set(true);
    this.formError.set('');
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.updatingTags.set(false)),
    ).subscribe({
      next: () => {
        this.currentTags.set(tags);
        this.loadCategories();
      },
      error: err => this.formError.set(err.error?.error?.message || 'Couldn’t update the allowed tags.'),
    });
  }
}
