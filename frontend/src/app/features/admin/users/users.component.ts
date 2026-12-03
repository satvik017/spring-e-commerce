import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { OrderService } from '../../../core/services/order.service';
import { ToastService } from '../../../core/services/toast.service';
import { Order, User, UserRole, UserStatus } from '../../../core/models/ecommerce.models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, CurrencyPipe, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Users Management</h1>
        <p class="page-subtitle">Manage customers, store managers, administrators, account statuses, and order history.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">+ Add User</button>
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
            placeholder="Search users by name, email, or phone..."
            [(ngModel)]="searchTerm"
            (ngModelChange)="loadUsers()"
          />
        </div>

        <select class="form-control" style="width: 160px;" [(ngModel)]="roleFilter" (ngModelChange)="loadUsers()">
          <option value="">All Roles</option>
          @for (r of roles; track r) {
            <option [value]="r">{{ r }}</option>
          }
        </select>

        <select class="form-control" style="width: 160px;" [(ngModel)]="statusFilter" (ngModelChange)="loadUsers()">
          <option value="">All Statuses</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ s }}</option>
          }
        </select>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Contact</th>
              <th>Role</th>
              <th>Status</th>
              <th>Orders</th>
              <th>Total Spent</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:12px;">
                    <span class="avatar-circle">{{ initials(user.fullName) }}</span>
                    <div>
                      <strong>{{ user.fullName }}</strong>
                      <div style="font-size:12px; color:var(--text-muted);">
                        {{ user.city ? user.city + (user.country ? ', ' + user.country : '') : 'Location N/A' }}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <div>{{ user.email || 'Mobile-only account' }}</div>
                  <div style="font-size:12px; color:var(--text-muted);">{{ user.phone || '—' }}</div>
                </td>
                <td>
                  <span class="badge" [class]="roleBadge(user.role)">{{ user.role }}</span>
                </td>
                <td>
                  <span class="badge" [class]="statusBadge(user.status)">{{ user.status }}</span>
                </td>
                <td>{{ user.totalOrders ?? 0 }}</td>
                <td><strong>{{ (user.totalSpent ?? 0) | currency }}</strong></td>
                <td style="text-align: right;">
                  <div style="display:inline-flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openDetails(user)">Details</button>
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openEdit(user)">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="askDelete(user)">Delete</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="empty-state">
                  {{ loading() ? 'Loading users...' : 'No users found.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create / Edit User Modal -->
    @if (modalOpen()) {
      <div class="modal-backdrop" (click)="modalOpen.set(false)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingId() ? 'Edit User Details' : 'Create New User' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="modalOpen.set(false)">✕</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="modal-body">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Full Name *</label>
                  <input type="text" class="form-control" formControlName="fullName" placeholder="e.g. Priya Patel" />
                  @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
                    <span class="form-error">Full name is required.</span>
                  }
                </div>
                <div class="form-group">
                  <label class="form-label">Email Address (optional if mobile provided)</label>
                  <input type="email" class="form-control" formControlName="email" placeholder="user@example.com" />
                  @if (form.controls.email.touched && form.controls.email.invalid) {
                    <span class="form-error">Enter a valid email address.</span>
                  }
                </div>
              </div>

              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Phone</label>
                  <input type="text" class="form-control" formControlName="phone" placeholder="+1-555-0100" />
                </div>
                <div class="form-group">
                  <label class="form-label">
                    {{ editingId() ? 'New Password (leave blank to keep current)' : 'Password * (min 6 chars)' }}
                  </label>
                  <input type="password" class="form-control" formControlName="password" placeholder="••••••" />
                </div>
              </div>

              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Role *</label>
                  <select class="form-control" formControlName="role">
                    @for (r of roles; track r) {
                      <option [value]="r">{{ r }}</option>
                    }
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Status *</label>
                  <select class="form-control" formControlName="status">
                    @for (s of statuses; track s) {
                      <option [value]="s">{{ s }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Street Address</label>
                <input type="text" class="form-control" formControlName="address" placeholder="Street & Apt / Suite" />
              </div>

              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">City</label>
                  <input type="text" class="form-control" formControlName="city" placeholder="City" />
                </div>
                <div class="form-group">
                  <label class="form-label">Country</label>
                  <input type="text" class="form-control" formControlName="country" placeholder="Country" />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Update User' : 'Create User') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- User Profile & Order History Modal -->
    @if (detailUser(); as user) {
      <div class="modal-backdrop" (click)="detailUser.set(null)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div style="display:flex; align-items:center; gap:12px;">
              <span class="avatar-circle">{{ initials(user.fullName) }}</span>
              <div>
                <h3 style="margin:0;">{{ user.fullName }}</h3>
                <div style="font-size:12.5px; color:var(--text-muted);">{{ user.email || user.phone }}</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="detailUser.set(null)">✕</button>
          </div>
          <div class="modal-body">
            <div class="grid-2" style="margin-bottom: 18px;">
              <div style="background:var(--bg-subtle); padding:14px; border-radius:10px; font-size:13.5px;">
                <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">
                  Account Profile
                </div>
                <div>Role: <strong>{{ user.role }}</strong> &nbsp;|&nbsp; Status: <strong>{{ user.status }}</strong></div>
                <div style="margin-top:4px;">Phone: {{ user.phone || '—' }}</div>
                <div style="margin-top:4px;">Address: {{ user.address || '—' }}</div>
                <div style="margin-top:4px;">City/Country: {{ user.city || '—' }}, {{ user.country || '—' }}</div>
              </div>
              <div style="background:var(--bg-subtle); padding:14px; border-radius:10px; font-size:13.5px;">
                <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">
                  Purchase Summary
                </div>
                <div>Total Orders: <strong>{{ user.totalOrders ?? 0 }}</strong></div>
                <div style="margin-top:4px;">Total Spent: <strong>{{ (user.totalSpent ?? 0) | currency }}</strong></div>
                <div style="margin-top:4px;">Joined: {{ user.createdAt | date:'mediumDate' }}</div>
                <div style="margin-top:10px; display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="quickStatus(user, 'ACTIVE')">Set Active</button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="quickStatus(user, 'SUSPENDED')">Suspend</button>
                </div>
              </div>
            </div>

            <h4 style="margin:0 0 10px; font-size:14px;">User Order History</h4>
            <div class="table-wrap" style="border:1px solid var(--border-color); border-radius:10px;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Status</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ord of userOrders(); track ord.id) {
                    <tr>
                      <td><strong>{{ ord.orderNumber }}</strong></td>
                      <td><span class="badge badge-primary">{{ ord.status }}</span></td>
                      <td>{{ ord.items.length }} item(s)</td>
                      <td><strong>{{ ord.totalAmount | currency }}</strong></td>
                      <td>{{ ord.createdAt | date:'mediumDate' }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="empty-state">No orders placed by this user yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="detailUser.set(null)">Close</button>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete User"
      [message]="deleteMessage()"
      [loading]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly roles: UserRole[] = ['ADMIN', 'MANAGER', 'CUSTOMER'];
  readonly statuses: UserStatus[] = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];

  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly deleteTarget = signal<User | null>(null);
  readonly detailUser = signal<User | null>(null);
  readonly userOrders = signal<Order[]>([]);

  searchTerm = '';
  roleFilter: UserRole | '' = '';
  statusFilter: UserStatus | '' = '';

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    phone: ['', [Validators.maxLength(30)]],
    password: [''],
    role: ['CUSTOMER' as UserRole, [Validators.required]],
    status: ['ACTIVE' as UserStatus, [Validators.required]],
    address: ['', [Validators.maxLength(500)]],
    city: ['', [Validators.maxLength(100)]],
    country: ['', [Validators.maxLength(100)]]
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService.getAll(this.searchTerm, this.roleFilter, this.statusFilter).subscribe({
      next: (data) => {
        this.users.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      fullName: '',
      email: '',
      phone: '',
      password: '',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      address: '',
      city: '',
      country: ''
    });
    this.modalOpen.set(true);
  }

  openEdit(user: User): void {
    this.editingId.set(user.id ?? null);
    this.form.reset({
      fullName: user.fullName,
      email: user.email ?? '',
      phone: user.phone ?? '',
      password: '',
      role: user.role,
      status: user.status,
      address: user.address ?? '',
      city: user.city ?? '',
      country: user.country ?? ''
    });
    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const id = this.editingId();

    if (!id && (!raw.password || raw.password.length < 6)) {
      this.toast.error('Password of at least 6 characters is required for new users.');
      return;
    }

    const payload: User = {
      fullName: raw.fullName,
      email: raw.email.trim() || undefined,
      phone: raw.phone || undefined,
      password: raw.password ? raw.password : undefined,
      role: raw.role,
      status: raw.status,
      address: raw.address || undefined,
      city: raw.city || undefined,
      country: raw.country || undefined
    };

    this.saving.set(true);
    const req$ = id ? this.userService.update(id, payload) : this.userService.create(payload);

    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'User updated successfully' : 'User created successfully');
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadUsers();
      },
      error: () => this.saving.set(false)
    });
  }

  openDetails(user: User): void {
    this.detailUser.set(user);
    this.userOrders.set([]);
    if (user.id) {
      this.orderService.getAll('', '', user.id).subscribe({
        next: (orders) => this.userOrders.set(orders)
      });
    }
  }

  quickStatus(user: User, status: UserStatus): void {
    if (!user.id) return;
    this.userService.updateStatus(user.id, status).subscribe({
      next: (updated) => {
        this.toast.success(`${updated.fullName} status changed to ${updated.status}`);
        this.detailUser.set(updated);
        this.loadUsers();
      }
    });
  }

  askDelete(user: User): void {
    this.deleteTarget.set(user);
  }

  deleteMessage(): string {
    return `Delete user "${this.deleteTarget()?.fullName ?? ''}"? Users with existing orders cannot be deleted.`;
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.userService.delete(target.id).subscribe({
      next: () => {
        this.toast.success(`User "${target.fullName}" deleted`);
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.loadUsers();
      },
      error: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
      }
    });
  }

  initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  roleBadge(role: UserRole): string {
    switch (role) {
      case 'ADMIN': return 'badge-primary';
      case 'MANAGER': return 'badge-info';
      default: return 'badge-neutral';
    }
  }

  statusBadge(status: UserStatus): string {
    switch (status) {
      case 'ACTIVE': return 'badge-success';
      case 'SUSPENDED': return 'badge-danger';
      default: return 'badge-warning';
    }
  }
}
