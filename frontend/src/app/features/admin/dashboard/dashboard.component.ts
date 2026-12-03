import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, KeyValuePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';
import { DashboardSummary } from '../../../core/models/ecommerce.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, KeyValuePipe, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Admin Dashboard</h1>
        <p class="page-subtitle">Real-time overview of catalog, orders, revenue, and customer accounts.</p>
      </div>
      <button type="button" class="btn btn-secondary" (click)="load()" [disabled]="loading()">
        {{ loading() ? 'Refreshing...' : 'Refresh Data' }}
      </button>
    </div>

    @if (summary(); as s) {
      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Total Revenue</div>
          <div class="kpi-value">{{ s.totalRevenue | currency }}</div>
          <div class="kpi-meta">Excluding cancelled orders</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Total Orders</div>
          <div class="kpi-value">{{ s.totalOrders }}</div>
          <div class="kpi-meta">{{ s.pendingOrders }} pending fulfillment</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Catalog Products</div>
          <div class="kpi-value">{{ s.totalProducts }}</div>
          <div class="kpi-meta">Across {{ s.totalCategories }} categories</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Registered Users</div>
          <div class="kpi-value">{{ s.totalUsers }}</div>
          <div class="kpi-meta">{{ s.lowStockProductsCount }} low-stock items (≤10)</div>
        </div>
      </div>

      <div class="card status-strip">
        <div class="strip-title">Order Pipeline Breakdown</div>
        <div class="status-chips">
          @for (entry of s.ordersByStatus | keyvalue; track entry.key) {
            <div class="status-chip">
              <span class="chip-label">{{ entry.key }}</span>
              <span class="chip-count">{{ entry.value }}</span>
            </div>
          }
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="panel-head">
            <h3>Recent Orders</h3>
            <a routerLink="/admin/orders" class="link-action">Manage All →</a>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                @for (order of s.recentOrders; track order.id) {
                  <tr>
                    <td><strong>{{ order.orderNumber }}</strong></td>
                    <td>{{ order.customerName }}</td>
                    <td>
                      <span class="badge" [class]="statusBadge(order.status)">{{ order.status }}</span>
                    </td>
                    <td><strong>{{ order.totalAmount | currency }}</strong></td>
                    <td>{{ order.createdAt | date:'mediumDate' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="empty-state">No orders recorded yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="panel-head">
            <h3>Low Stock Alerts (≤ 10)</h3>
            <a routerLink="/admin/products" class="link-action">Inventory →</a>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                @for (product of s.lowStockProducts; track product.id) {
                  <tr>
                    <td>{{ product.name }}</td>
                    <td><code>{{ product.sku }}</code></td>
                    <td>
                      <span class="badge" [class]="product.stockQuantity === 0 ? 'badge-danger' : 'badge-warning'">
                        {{ product.stockQuantity }} left
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="3" class="empty-state">All products are well stocked.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else if (loading()) {
      <div class="card empty-state">Loading dashboard metrics from Spring Boot API...</div>
    } @else {
      <div class="card empty-state">
        Could not load dashboard metrics. Ensure the Spring Boot backend is running on <code>http://localhost:8080</code> and MySQL is active.
      </div>
    }
  `,
  styles: [`
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 18px;
    }
    .kpi-card { padding: 18px 20px; }
    .kpi-label { font-size: 13px; font-weight: 600; color: var(--text-muted); }
    .kpi-value { font-size: 28px; font-weight: 800; margin: 6px 0 4px; letter-spacing: -0.02em; }
    .kpi-meta { font-size: 12.5px; color: var(--text-secondary); }
    .status-strip {
      padding: 16px 20px;
      margin-bottom: 18px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .strip-title { font-size: 14px; font-weight: 700; }
    .status-chips { display: flex; flex-wrap: wrap; gap: 10px; }
    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--bg-subtle);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .chip-count {
      background: var(--bg-surface);
      padding: 2px 8px;
      border-radius: 999px;
      color: var(--primary);
      font-weight: 700;
    }
    .dash-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 18px;
    }
    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-color);
    }
    .panel-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
    .link-action { font-size: 13px; font-weight: 600; color: var(--primary); }
    @media (max-width: 1024px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .dash-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 540px) {
      .kpi-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  statusBadge(status: string): string {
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
