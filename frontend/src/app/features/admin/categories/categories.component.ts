import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { Category } from '../../../core/models/ecommerce.models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Categories Management</h1>
        <p class="page-subtitle">Organize your product catalog into structured store categories.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">+ Add Category</button>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            class="form-control"
            placeholder="Search categories by name or description..."
            [(ngModel)]="searchTerm"
            (ngModelChange)="load()"
          />
        </div>
        <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Refresh</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Products</th>
              <th>Status</th>
              <th>Updated</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (cat of categories(); track cat.id) {
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:12px;">
                    <img
                      class="thumb-img"
                      [src]="cat.imageUrl || 'https://placehold.co/80x80/e2e8f0/475569?text=CAT'"
                      [alt]="cat.name"
                    />
                    <div>
                      <strong>{{ cat.name }}</strong>
                      <div style="font-size:12px; color:var(--text-muted);">ID #{{ cat.id }}</div>
                    </div>
                  </div>
                </td>
                <td style="max-width: 320px; color: var(--text-secondary);">
                  {{ cat.description || '—' }}
                </td>
                <td>
                  <span class="badge badge-primary">{{ cat.productCount ?? 0 }} products</span>
                </td>
                <td>
                  <button
                    type="button"
                    class="badge"
                    style="border:none; cursor:pointer;"
                    [class]="cat.active ? 'badge-success' : 'badge-neutral'"
                    (click)="toggleStatus(cat)"
                    title="Click to toggle active status"
                  >
                    {{ cat.active ? 'Active' : 'Inactive' }}
                  </button>
                </td>
                <td>{{ cat.updatedAt | date:'mediumDate' }}</td>
                <td style="text-align: right;">
                  <div style="display:inline-flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openEdit(cat)">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="askDelete(cat)">Delete</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="empty-state">
                  {{ loading() ? 'Loading categories...' : 'No categories found.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (modalOpen()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingId() ? 'Edit Category' : 'Create Category' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="closeModal()">✕</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Category Name *</label>
                <input type="text" class="form-control" formControlName="name" placeholder="e.g. Electronics" />
                @if (form.controls.name.touched && form.controls.name.invalid) {
                  <span class="form-error">Category name is required (max 100 chars).</span>
                }
              </div>

              <div class="form-group">
                <label class="form-label">Description</label>
                <textarea class="form-control" rows="3" formControlName="description" placeholder="Short description of this category..."></textarea>
              </div>

              <div class="form-group">
                <label class="form-label">Image URL</label>
                <input type="url" class="form-control" formControlName="imageUrl" placeholder="https://..." />
              </div>

              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:14px; font-weight:600;">
                <input type="checkbox" formControlName="active" />
                Category is active and visible in storefront
              </label>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Update Category' : 'Create Category') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Category"
      [message]="deleteMessage()"
      [loading]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `
})
export class CategoriesComponent implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly deleteTarget = signal<Category | null>(null);

  searchTerm = '';

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
    imageUrl: ['', [Validators.maxLength(500)]],
    active: [true]
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.categoryService.getAll(this.searchTerm).subscribe({
      next: (data) => {
        this.categories.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', description: '', imageUrl: '', active: true });
    this.modalOpen.set(true);
  }

  openEdit(cat: Category): void {
    this.editingId.set(cat.id ?? null);
    this.form.reset({
      name: cat.name,
      description: cat.description ?? '',
      imageUrl: cat.imageUrl ?? '',
      active: cat.active
    });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: Category = this.form.getRawValue();
    const id = this.editingId();
    this.saving.set(true);

    const req$ = id
      ? this.categoryService.update(id, payload)
      : this.categoryService.create(payload);

    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'Category updated successfully' : 'Category created successfully');
        this.saving.set(false);
        this.modalOpen.set(false);
        this.load();
      },
      error: () => this.saving.set(false)
    });
  }

  toggleStatus(cat: Category): void {
    if (!cat.id) return;
    this.categoryService.toggleStatus(cat.id).subscribe({
      next: (updated) => {
        this.toast.success(`Category "${updated.name}" is now ${updated.active ? 'Active' : 'Inactive'}`);
        this.load();
      }
    });
  }

  askDelete(cat: Category): void {
    this.deleteTarget.set(cat);
  }

  deleteMessage(): string {
    return `Delete category "${this.deleteTarget()?.name ?? ''}"? Categories with existing products cannot be deleted.`;
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.categoryService.delete(target.id).subscribe({
      next: () => {
        this.toast.success(`Category "${target.name}" deleted`);
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.load();
      },
      error: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
      }
    });
  }
}
