import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { Category, Product } from '../../../core/models/ecommerce.models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, CurrencyPipe, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Products Management</h1>
        <p class="page-subtitle">Manage product SKUs, pricing, inventory stock, and category assignments.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">+ Add Product</button>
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
            placeholder="Search by product name, SKU, or description..."
            [(ngModel)]="searchTerm"
            (ngModelChange)="loadProducts()"
          />
        </div>

        <select class="form-control" style="width: 190px;" [(ngModel)]="selectedCategoryId" (ngModelChange)="loadProducts()">
          <option [ngValue]="null">All Categories</option>
          @for (cat of categories(); track cat.id) {
            <option [ngValue]="cat.id">{{ cat.name }}</option>
          }
        </select>

        <select class="form-control" style="width: 150px;" [(ngModel)]="selectedStatus" (ngModelChange)="loadProducts()">
          <option [ngValue]="null">All Statuses</option>
          <option [ngValue]="true">Active</option>
          <option [ngValue]="false">Inactive</option>
        </select>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (product of products(); track product.id) {
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:12px;">
                    <img
                      class="thumb-img"
                      [src]="product.imageUrl || 'https://placehold.co/80x80/e2e8f0/475569?text=ITEM'"
                      [alt]="product.name"
                    />
                    <div>
                      <strong>{{ product.name }}</strong>
                      <div style="font-size:12px; color:var(--text-muted); max-width:260px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        {{ product.description || 'No description' }}
                      </div>
                    </div>
                  </div>
                </td>
                <td><code>{{ product.sku }}</code></td>
                <td><span class="badge badge-primary">{{ product.categoryName }}</span></td>
                <td><strong>{{ product.price | currency }}</strong></td>
                <td>
                  <span class="badge" [class]="stockBadge(product.stockQuantity)">
                    {{ product.stockQuantity }} units
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    class="badge"
                    style="border:none; cursor:pointer;"
                    [class]="product.active ? 'badge-success' : 'badge-neutral'"
                    (click)="toggleStatus(product)"
                  >
                    {{ product.active ? 'Active' : 'Inactive' }}
                  </button>
                </td>
                <td style="text-align: right;">
                  <div style="display:inline-flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openEdit(product)">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="askDelete(product)">Delete</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="empty-state">
                  {{ loading() ? 'Loading products...' : 'No products matched your criteria.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (modalOpen()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingId() ? 'Edit Product' : 'Create Product' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="closeModal()">✕</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Product Name *</label>
                  <input type="text" class="form-control" formControlName="name" placeholder="e.g. Wireless Headphones" />
                  @if (form.controls.name.touched && form.controls.name.invalid) {
                    <span class="form-error">Product name is required.</span>
                  }
                </div>
                <div class="form-group">
                  <label class="form-label">SKU *</label>
                  <input type="text" class="form-control" formControlName="sku" placeholder="e.g. ELEC-1005" />
                  @if (form.controls.sku.touched && form.controls.sku.invalid) {
                    <span class="form-error">Unique SKU is required.</span>
                  }
                </div>
              </div>

              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Category *</label>
                  <select class="form-control" formControlName="categoryId">
                    <option [ngValue]="0" disabled>Select a category</option>
                    @for (cat of categories(); track cat.id) {
                      <option [ngValue]="cat.id">{{ cat.name }}</option>
                    }
                  </select>
                  @if (form.controls.categoryId.touched && form.controls.categoryId.value <= 0) {
                    <span class="form-error">Please select a category.</span>
                  }
                </div>

                <div class="grid-2">
                  <div class="form-group">
                    <label class="form-label">Price (USD) *</label>
                    <input type="number" step="0.01" min="0.01" class="form-control" formControlName="price" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Stock Quantity *</label>
                    <input type="number" min="0" class="form-control" formControlName="stockQuantity" />
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Image URL</label>
                <input type="url" class="form-control" formControlName="imageUrl" placeholder="https://..." />
              </div>

              <div class="form-group">
                <label class="form-label">Description</label>
                <textarea class="form-control" rows="3" formControlName="description" placeholder="Product features and specifications..."></textarea>
              </div>

              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:14px; font-weight:600;">
                <input type="checkbox" formControlName="active" />
                Product is active for purchase
              </label>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Update Product' : 'Create Product') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Product"
      [message]="deleteMessage()"
      [loading]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `
})
export class ProductsComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly deleteTarget = signal<Product | null>(null);

  searchTerm = '';
  selectedCategoryId: number | null = null;
  selectedStatus: boolean | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(160)]],
    sku: ['', [Validators.required, Validators.maxLength(60)]],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stockQuantity: [0, [Validators.required, Validators.min(0)]],
    imageUrl: ['', [Validators.maxLength(500)]],
    description: ['', [Validators.maxLength(1000)]],
    active: [true]
  });

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (data) => this.categories.set(data)
    });
  }

  loadProducts(): void {
    this.loading.set(true);
    this.productService.getAll(this.searchTerm, this.selectedCategoryId, this.selectedStatus).subscribe({
      next: (data) => {
        this.products.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    const defaultCatId = this.categories()[0]?.id ?? 0;
    this.form.reset({
      name: '',
      sku: '',
      categoryId: defaultCatId,
      price: 19.99,
      stockQuantity: 10,
      imageUrl: '',
      description: '',
      active: true
    });
    this.modalOpen.set(true);
  }

  openEdit(product: Product): void {
    this.editingId.set(product.id ?? null);
    this.form.reset({
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId,
      price: product.price,
      stockQuantity: product.stockQuantity,
      imageUrl: product.imageUrl ?? '',
      description: product.description ?? '',
      active: product.active
    });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid || this.form.controls.categoryId.value <= 0) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: Product = this.form.getRawValue();
    const id = this.editingId();
    this.saving.set(true);

    const req$ = id
      ? this.productService.update(id, payload)
      : this.productService.create(payload);

    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'Product updated successfully' : 'Product created successfully');
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadProducts();
      },
      error: () => this.saving.set(false)
    });
  }

  toggleStatus(product: Product): void {
    if (!product.id) return;
    this.productService.toggleStatus(product.id).subscribe({
      next: (updated) => {
        this.toast.success(`"${updated.name}" marked ${updated.active ? 'Active' : 'Inactive'}`);
        this.loadProducts();
      }
    });
  }

  askDelete(product: Product): void {
    this.deleteTarget.set(product);
  }

  deleteMessage(): string {
    return `Delete product "${this.deleteTarget()?.name ?? ''}"? Products already referenced in orders cannot be deleted.`;
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.productService.delete(target.id).subscribe({
      next: () => {
        this.toast.success(`Product "${target.name}" deleted`);
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.loadProducts();
      },
      error: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
      }
    });
  }

  stockBadge(stock: number): string {
    if (stock === 0) return 'badge-danger';
    if (stock <= 10) return 'badge-warning';
    return 'badge-success';
  }
}
