import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../core/services/order.service';
import { UserService } from '../../../core/services/user.service';
import { ProductService } from '../../../core/services/product.service';
import { ToastService } from '../../../core/services/toast.service';
import { Order, OrderStatus, Product, User } from '../../../core/models/ecommerce.models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog.component';

interface DraftOrderItem {
  productId: number;
  quantity: number;
}

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Orders Management</h1>
        <p class="page-subtitle">Track customer orders, inspect line items, update fulfillment status, or create manual orders.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Create Order</button>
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
            placeholder="Search by order number, customer name, or email..."
            [(ngModel)]="searchTerm"
            (ngModelChange)="loadOrders()"
          />
        </div>

        <select class="form-control" style="width: 180px;" [(ngModel)]="statusFilter" (ngModelChange)="loadOrders()">
          <option value="">All Statuses</option>
          @for (st of statuses; track st) {
            <option [value]="st">{{ st }}</option>
          }
        </select>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Placed On</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (order of orders(); track order.id) {
              <tr>
                <td><strong>{{ order.orderNumber }}</strong></td>
                <td>
                  <div><strong>{{ order.customerName }}</strong></div>
                  <div style="font-size:12px; color:var(--text-muted);">{{ order.customerEmail }}</div>
                </td>
                <td>{{ order.items.length }} item(s)</td>
                <td><strong>{{ order.totalAmount | currency }}</strong></td>
                <td><span class="badge badge-neutral">{{ order.paymentMethod }}</span></td>
                <td>
                  <span class="badge" [class]="statusBadge(order.status)">{{ order.status }}</span>
                </td>
                <td>{{ order.createdAt | date:'medium' }}</td>
                <td style="text-align: right;">
                  <div style="display:inline-flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openDetails(order)">Details</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="askDelete(order)">Delete</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8" class="empty-state">
                  {{ loading() ? 'Loading orders...' : 'No orders found.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Order Details & Status Modal -->
    @if (selectedOrder(); as order) {
      <div class="modal-backdrop" (click)="selectedOrder.set(null)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>Order {{ order.orderNumber }}</h3>
              <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">
                Placed on {{ order.createdAt | date:'medium' }}
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="selectedOrder.set(null)">✕</button>
          </div>
          <div class="modal-body">
            <div class="grid-2" style="margin-bottom: 18px;">
              <div class="info-box">
                <div class="info-title">Customer Information</div>
                <div><strong>{{ order.customerName }}</strong></div>
                <div class="info-sub">{{ order.customerEmail }}</div>
                <div class="info-sub">{{ order.customerPhone || 'No phone provided' }}</div>
              </div>
              <div class="info-box">
                <div class="info-title">Shipping & Payment</div>
                <div>{{ order.shippingAddress }}</div>
                <div class="info-sub" style="margin-top:4px;">Method: <strong>{{ order.paymentMethod }}</strong></div>
                @if (order.notes) {
                  <div class="info-sub">Note: {{ order.notes }}</div>
                }
              </div>
            </div>

            <div class="table-wrap" style="border: 1px solid var(--border-color); border-radius: 10px; margin-bottom: 18px;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th style="text-align:right;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of order.items; track item.id) {
                    <tr>
                      <td><strong>{{ item.productName }}</strong></td>
                      <td><code>{{ item.productSku }}</code></td>
                      <td>{{ item.unitPrice | currency }}</td>
                      <td>{{ item.quantity }}</td>
                      <td style="text-align:right;"><strong>{{ item.subtotal | currency }}</strong></td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="4" style="text-align:right; font-weight:700; padding:12px 16px;">Order Total</td>
                    <td style="text-align:right; font-weight:800; font-size:16px; padding:12px 16px; color:var(--primary);">
                      {{ order.totalAmount | currency }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div class="status-update-panel">
              <div class="grid-2" style="align-items: end;">
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label">Update Fulfillment Status</label>
                  <select class="form-control" [(ngModel)]="editStatus">
                    @for (st of statuses; track st) {
                      <option [value]="st">{{ st }}</option>
                    }
                  </select>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label">Order Notes</label>
                  <input type="text" class="form-control" [(ngModel)]="editNotes" placeholder="Optional tracking or admin note" />
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="selectedOrder.set(null)">Close</button>
            <button type="button" class="btn btn-primary" [disabled]="updatingStatus()" (click)="saveStatus()">
              {{ updatingStatus() ? 'Updating...' : 'Save Order Status' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Create Order Modal -->
    @if (createModalOpen()) {
      <div class="modal-backdrop" (click)="createModalOpen.set(false)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Create New Order</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="createModalOpen.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">Customer *</label>
                <select class="form-control" [(ngModel)]="draftUserId" (ngModelChange)="onDraftUserChange($event)">
                  <option [ngValue]="0" disabled>Select customer</option>
                  @for (user of activeUsers(); track user.id) {
                    <option [ngValue]="user.id">{{ user.fullName }} ({{ user.email }})</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Payment Method *</label>
                <select class="form-control" [(ngModel)]="draftPaymentMethod">
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="UPI">UPI / Instant Pay</option>
                  <option value="NET_BANKING">Net Banking</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Shipping Address *</label>
              <input type="text" class="form-control" [(ngModel)]="draftShippingAddress" placeholder="Full delivery address" />
            </div>

            <div class="form-group">
              <label class="form-label">Notes</label>
              <input type="text" class="form-control" [(ngModel)]="draftNotes" placeholder="Optional delivery instructions" />
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin: 16px 0 8px;">
              <strong style="font-size:14px;">Order Items</strong>
              <button type="button" class="btn btn-secondary btn-sm" (click)="addDraftItem()">+ Add Item</button>
            </div>

            @for (item of draftItems; track $index) {
              <div class="draft-item-row">
                <select class="form-control" [(ngModel)]="item.productId">
                  <option [ngValue]="0" disabled>Select active product</option>
                  @for (prod of activeProducts(); track prod.id) {
                    <option [ngValue]="prod.id">
                      {{ prod.name }} — {{ prod.price | currency }} (Stock: {{ prod.stockQuantity }})
                    </option>
                  }
                </select>
                <input type="number" min="1" class="form-control" style="width: 100px;" [(ngModel)]="item.quantity" />
                <button type="button" class="btn btn-ghost btn-sm" (click)="removeDraftItem($index)" [disabled]="draftItems.length === 1">✕</button>
              </div>
            }

            <div style="text-align:right; margin-top: 14px; font-size: 16px; font-weight: 800;">
              Estimated Total: <span style="color:var(--primary);">{{ calculateDraftTotal() | currency }}</span>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="createModalOpen.set(false)">Cancel</button>
            <button type="button" class="btn btn-primary" [disabled]="creatingOrder()" (click)="submitCreateOrder()">
              {{ creatingOrder() ? 'Placing Order...' : 'Place Order' }}
            </button>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Order"
      [message]="'Delete order ' + (deleteTarget()?.orderNumber || '') + '? Stock for uncancelled orders will be restored automatically.'"
      [loading]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `,
  styles: [`
    .info-box {
      background: var(--bg-subtle);
      border-radius: 10px;
      padding: 14px;
      font-size: 13.5px;
    }
    .info-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 6px;
    }
    .info-sub { color: var(--text-secondary); font-size: 13px; }
    .status-update-panel {
      background: #f8fafc;
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 14px;
    }
    .draft-item-row {
      display: flex;
      gap: 10px;
      align-items: center;
      margin-bottom: 10px;
    }
  `]
})
export class OrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly userService = inject(UserService);
  private readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);

  readonly statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  readonly orders = signal<Order[]>([]);
  readonly activeUsers = signal<User[]>([]);
  readonly activeProducts = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly selectedOrder = signal<Order | null>(null);
  readonly updatingStatus = signal(false);
  readonly createModalOpen = signal(false);
  readonly creatingOrder = signal(false);
  readonly deleteTarget = signal<Order | null>(null);
  readonly deleting = signal(false);

  searchTerm = '';
  statusFilter: OrderStatus | '' = '';
  editStatus: OrderStatus = 'PENDING';
  editNotes = '';

  draftUserId = 0;
  draftPaymentMethod = 'CARD';
  draftShippingAddress = '';
  draftNotes = '';
  draftItems: DraftOrderItem[] = [{ productId: 0, quantity: 1 }];

  ngOnInit(): void {
    this.loadOrders();
    this.loadLookups();
  }

  loadLookups(): void {
    this.userService.getAll('', '', 'ACTIVE').subscribe({
      next: (users) => this.activeUsers.set(users)
    });
    this.productService.getAll('', null, true).subscribe({
      next: (products) => this.activeProducts.set(products.filter((p) => p.stockQuantity > 0))
    });
  }

  loadOrders(): void {
    this.loading.set(true);
    this.orderService.getAll(this.searchTerm, this.statusFilter).subscribe({
      next: (data) => {
        this.orders.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openDetails(order: Order): void {
    this.selectedOrder.set(order);
    this.editStatus = order.status;
    this.editNotes = order.notes ?? '';
  }

  saveStatus(): void {
    const order = this.selectedOrder();
    if (!order) return;
    this.updatingStatus.set(true);
    this.orderService.updateStatus(order.id, this.editStatus, this.editNotes).subscribe({
      next: (updated) => {
        this.toast.success(`Order ${updated.orderNumber} updated to ${updated.status}`);
        this.updatingStatus.set(false);
        this.selectedOrder.set(updated);
        this.loadOrders();
      },
      error: () => this.updatingStatus.set(false)
    });
  }

  openCreateModal(): void {
    this.loadLookups();
    const firstUser = this.activeUsers()[0];
    const firstProd = this.activeProducts()[0];
    this.draftUserId = firstUser?.id ?? 0;
    this.draftShippingAddress = this.formatUserAddress(firstUser);
    this.draftPaymentMethod = 'CARD';
    this.draftNotes = '';
    this.draftItems = [{ productId: firstProd?.id ?? 0, quantity: 1 }];
    this.createModalOpen.set(true);
  }

  onDraftUserChange(userId: number): void {
    const user = this.activeUsers().find((u) => u.id === userId);
    if (user) {
      this.draftShippingAddress = this.formatUserAddress(user);
    }
  }

  private formatUserAddress(user?: User): string {
    if (!user) return '';
    return [user.address, user.city, user.country].filter(Boolean).join(', ');
  }

  addDraftItem(): void {
    const firstProd = this.activeProducts()[0];
    this.draftItems.push({ productId: firstProd?.id ?? 0, quantity: 1 });
  }

  removeDraftItem(index: number): void {
    if (this.draftItems.length > 1) {
      this.draftItems.splice(index, 1);
    }
  }

  calculateDraftTotal(): number {
    return this.draftItems.reduce((sum, item) => {
      const prod = this.activeProducts().find((p) => p.id === item.productId);
      return sum + (prod ? prod.price * (item.quantity || 0) : 0);
    }, 0);
  }

  submitCreateOrder(): void {
    if (!this.draftUserId || !this.draftShippingAddress.trim()) {
      this.toast.error('Please select a customer and provide a shipping address.');
      return;
    }
    const validItems = this.draftItems.filter((i) => i.productId > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      this.toast.error('Please add at least one valid product item.');
      return;
    }

    this.creatingOrder.set(true);
    this.orderService.create({
      userId: this.draftUserId,
      shippingAddress: this.draftShippingAddress.trim(),
      paymentMethod: this.draftPaymentMethod,
      notes: this.draftNotes.trim() || undefined,
      items: validItems
    }).subscribe({
      next: (created) => {
        this.toast.success(`Order ${created.orderNumber} placed successfully`);
        this.creatingOrder.set(false);
        this.createModalOpen.set(false);
        this.loadOrders();
      },
      error: () => this.creatingOrder.set(false)
    });
  }

  askDelete(order: Order): void {
    this.deleteTarget.set(order);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.orderService.delete(target.id).subscribe({
      next: () => {
        this.toast.success(`Order ${target.orderNumber} deleted`);
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.loadOrders();
      },
      error: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
      }
    });
  }

  statusBadge(status: OrderStatus): string {
    switch (status) {
      case 'DELIVERED': return 'badge-success';
      case 'SHIPPED':
      case 'CONFIRMED': return 'badge-info';
      case 'PROCESSING': return 'badge-primary';
      case 'CANCELLED': return 'badge-danger';
      default: return 'badge-warning';
    }
  }
}
