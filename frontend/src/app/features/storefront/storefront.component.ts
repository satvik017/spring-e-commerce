import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { OrderService } from '../../core/services/order.service';
import { CartService } from '../../core/services/cart.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Category, Order, Product } from '../../core/models/ecommerce.models';

@Component({
  selector: 'app-storefront',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  template: `
    <div class="shop-shell">
      <header class="shop-header">
        <div class="shop-header-inner">
          <div class="brand">
            <span class="brand-badge">S</span>
            <div>
              <strong>ShopEase</strong>
              <span class="brand-sub">Spring Boot + Angular Store</span>
            </div>
          </div>

          <div class="header-search">
            <input
              type="text"
              class="form-control"
              placeholder="Search products..."
              [(ngModel)]="searchTerm"
              (ngModelChange)="loadProducts()"
            />
          </div>

          <div class="header-actions">
            @if (auth.isAuthenticated()) {
              <span class="user-chip">
                {{ auth.currentUser()?.fullName }}
                @if (auth.currentUser()?.phone) {
                  <small>({{ auth.currentUser()?.phone }})</small>
                }
              </span>
              <button type="button" class="btn btn-secondary btn-sm" (click)="openMyOrders()">My Orders</button>
              @if (auth.isAdmin()) {
                <a routerLink="/admin/dashboard" class="btn btn-secondary btn-sm">Admin Panel</a>
              }
              <button type="button" class="btn btn-ghost btn-sm" (click)="auth.logout('/shop')">Logout</button>
            } @else {
              <a routerLink="/login" class="btn btn-secondary btn-sm">Customer Login</a>
              <a routerLink="/login" [queryParams]="{ mode: 'signup' }" class="btn btn-secondary btn-sm">Sign Up</a>
              <a routerLink="/login" [queryParams]="{ portal: 'admin' }" class="btn btn-ghost btn-sm">Admin Login</a>
            }
            <button type="button" class="btn btn-primary btn-sm" (click)="cartOpen.set(true)">
              Cart ({{ cart.itemCount() }})
            </button>
          </div>
        </div>
      </header>

      <section class="hero-banner">
        <div class="hero-inner">
          <div>
            <span class="hero-pill">Full-Stack Spring Boot • MySQL • Angular</span>
            <h1>Curated Tech, Apparel & Living Essentials</h1>
            <p>Browse live inventory from MySQL, place orders through Spring REST APIs, and manage everything from the Admin Console.</p>
          </div>
          @if (auth.isAdmin()) {
            <a routerLink="/admin/dashboard" class="btn btn-primary">Open Admin Console →</a>
          } @else if (!auth.isAuthenticated()) {
            <a routerLink="/login" [queryParams]="{ mode: 'signup' }" class="btn btn-primary">Sign Up with Mobile →</a>
          }
        </div>
      </section>

      <main class="shop-main">
        <div class="category-pills">
          <button
            type="button"
            class="cat-pill"
            [class.active]="selectedCategoryId === null"
            (click)="selectCategory(null)"
          >
            All Categories
          </button>
          @for (cat of categories(); track cat.id) {
            <button
              type="button"
              class="cat-pill"
              [class.active]="selectedCategoryId === cat.id"
              (click)="selectCategory(cat.id ?? null)"
            >
              {{ cat.name }}
            </button>
          }
        </div>

        <div class="product-grid">
          @for (product of products(); track product.id) {
            <article class="card product-card">
              <div class="product-img-wrap">
                <img
                  [src]="product.imageUrl || 'https://placehold.co/600x400/e2e8f0/475569?text=Product'"
                  [alt]="product.name"
                />
                <span class="cat-tag">{{ product.categoryName }}</span>
              </div>
              <div class="product-body">
                <div class="product-sku">{{ product.sku }}</div>
                <h3 class="product-title">{{ product.name }}</h3>
                <p class="product-desc">{{ product.description || 'Quality catalog item.' }}</p>
                <div class="product-foot">
                  <div>
                    <div class="product-price">{{ product.price | currency }}</div>
                    <div class="product-stock" [class.out]="product.stockQuantity === 0">
                      {{ product.stockQuantity > 0 ? product.stockQuantity + ' in stock' : 'Out of stock' }}
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    [disabled]="product.stockQuantity <= 0"
                    (click)="addToCart(product)"
                  >
                    {{ product.stockQuantity > 0 ? 'Add to Cart' : 'Sold Out' }}
                  </button>
                </div>
              </div>
            </article>
          } @empty {
            <div class="card empty-state" style="grid-column: 1 / -1;">
              {{ loading() ? 'Loading catalog...' : 'No active products found in this category.' }}
            </div>
          }
        </div>
      </main>

      @if (cartOpen()) {
        <div class="modal-backdrop" style="justify-content:flex-end; padding:0;" (click)="cartOpen.set(false)">
          <aside class="cart-drawer" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Shopping Cart ({{ cart.itemCount() }})</h3>
              <button type="button" class="btn btn-ghost btn-sm" (click)="cartOpen.set(false)">✕</button>
            </div>

            <div class="cart-body">
              @for (item of cart.items(); track item.product.id) {
                <div class="cart-row">
                  <img
                    class="thumb-img"
                    [src]="item.product.imageUrl || 'https://placehold.co/80x80/e2e8f0/475569?text=ITEM'"
                    [alt]="item.product.name"
                  />
                  <div style="flex:1; min-width:0;">
                    <div style="font-weight:600; font-size:14px;">{{ item.product.name }}</div>
                    <div style="font-size:12.5px; color:var(--text-muted);">{{ item.product.price | currency }} each</div>
                    <div style="display:flex; align-items:center; gap:8px; margin-top:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" (click)="cart.updateQuantity(item.product.id!, item.quantity - 1)">-</button>
                      <span style="font-weight:600; font-size:13px;">{{ item.quantity }}</span>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="cart.updateQuantity(item.product.id!, item.quantity + 1)">+</button>
                      <button type="button" class="btn btn-ghost btn-sm" style="margin-left:auto; color:var(--danger);" (click)="cart.removeItem(item.product.id!)">Remove</button>
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="empty-state">Your cart is empty. Add products from the catalog!</div>
              }

              @if (cart.items().length > 0) {
                <div class="checkout-box">
                  <h4 style="margin:0 0 12px; font-size:15px;">Checkout Details</h4>
                  @if (auth.currentUser(); as user) {
                    <div style="font-size:13px; color:var(--text-secondary); margin-bottom:12px; padding:8px 10px; background:#fff; border-radius:8px; border:1px solid var(--border-color);">
                      Ordering as <strong>{{ user.fullName }}</strong> ({{ user.phone || user.email }})
                    </div>
                    <div class="form-group">
                      <label class="form-label">Shipping Address *</label>
                      <input type="text" class="form-control" [(ngModel)]="shippingAddress" placeholder="Delivery street, city, country" />
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label">Payment Method</label>
                      <select class="form-control" [(ngModel)]="paymentMethod">
                        <option value="CARD">Card</option>
                        <option value="UPI">UPI</option>
                        <option value="COD">Cash on Delivery</option>
                      </select>
                    </div>
                  } @else {
                    <p style="margin:0 0 12px; font-size:13.5px; color:var(--text-secondary);">
                      Please sign in or sign up with your mobile number to place your order.
                    </p>
                    <div style="display:flex; gap:8px;">
                      <a routerLink="/login" [queryParams]="{ returnUrl: '/shop' }" class="btn btn-primary btn-sm" style="flex:1;">Customer Login</a>
                      <a routerLink="/login" [queryParams]="{ mode: 'signup', returnUrl: '/shop' }" class="btn btn-secondary btn-sm" style="flex:1;">Mobile Sign Up</a>
                    </div>
                  }
                </div>
              }
            </div>

            @if (cart.items().length > 0 && auth.isAuthenticated()) {
              <div class="cart-footer">
                <div style="display:flex; justify-content:space-between; font-size:16px; font-weight:800; margin-bottom:12px;">
                  <span>Total</span>
                  <span style="color:var(--primary);">{{ cart.subtotal() | currency }}</span>
                </div>
                <button type="button" class="btn btn-primary" style="width:100%;" [disabled]="placingOrder()" (click)="placeOrder()">
                  {{ placingOrder() ? 'Placing Order...' : 'Place Order Now' }}
                </button>
              </div>
            }
          </aside>
        </div>
      }

      @if (myOrdersOpen()) {
        <div class="modal-backdrop" (click)="myOrdersOpen.set(false)">
          <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>My Orders</h3>
              <button type="button" class="btn btn-ghost btn-sm" (click)="myOrdersOpen.set(false)">✕</button>
            </div>
            <div class="modal-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Items</th>
                      <th>Status</th>
                      <th>Total</th>
                      <th>Placed On</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (ord of myOrders(); track ord.id) {
                      <tr>
                        <td><strong>{{ ord.orderNumber }}</strong></td>
                        <td>{{ ord.items.length }} item(s)</td>
                        <td><span class="badge badge-primary">{{ ord.status }}</span></td>
                        <td><strong>{{ ord.totalAmount | currency }}</strong></td>
                        <td>{{ ord.createdAt | date:'medium' }}</td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="5" class="empty-state">
                          {{ loadingOrders() ? 'Loading your orders...' : 'You have not placed any orders yet.' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="myOrdersOpen.set(false)">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-shell { min-height: 100vh; display: flex; flex-direction: column; }
    .shop-header {
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-color);
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .shop-header-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-badge {
      width: 36px; height: 36px; border-radius: 10px;
      background: var(--primary); color: #fff;
      font-weight: 800; display: flex; align-items: center; justify-content: center;
    }
    .brand-sub { display: block; font-size: 11.5px; color: var(--text-muted); }
    .header-search { flex: 1; max-width: 420px; margin-left: auto; }
    .header-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .user-chip {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
      background: var(--bg-subtle);
      padding: 6px 10px;
      border-radius: 999px;
    }
    .user-chip small { color: var(--text-muted); font-weight: 500; }

    .hero-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      color: #fff;
      padding: 40px 24px;
    }
    .hero-inner {
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .hero-pill {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      background: rgba(99, 102, 241, 0.25);
      color: #c7d2fe;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    .hero-inner h1 { margin: 0 0 8px; font-size: 30px; font-weight: 800; letter-spacing: -0.02em; }
    .hero-inner p { margin: 0; color: #cbd5e1; max-width: 620px; font-size: 15px; }

    .shop-main {
      max-width: 1280px;
      width: 100%;
      margin: 0 auto;
      padding: 26px 24px 48px;
    }
    .category-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 22px;
    }
    .cat-pill {
      padding: 8px 15px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .cat-pill.active {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
      gap: 20px;
    }
    .product-card {
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .product-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }
    .product-img-wrap {
      position: relative;
      height: 190px;
      background: var(--bg-subtle);
    }
    .product-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cat-tag {
      position: absolute;
      top: 10px;
      left: 10px;
      background: rgba(15, 23, 42, 0.78);
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 999px;
    }
    .product-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .product-sku { font-size: 11px; font-weight: 700; color: var(--text-muted); }
    .product-title { margin: 4px 0 6px; font-size: 16px; font-weight: 700; }
    .product-desc {
      margin: 0 0 16px;
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.45;
      flex: 1;
    }
    .product-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border-color);
    }
    .product-price { font-size: 18px; font-weight: 800; }
    .product-stock { font-size: 12px; color: var(--success); font-weight: 600; }
    .product-stock.out { color: var(--danger); }

    .cart-drawer {
      width: 100%;
      max-width: 420px;
      height: 100vh;
      background: var(--bg-surface);
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-lg);
    }
    .cart-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px;
    }
    .cart-row {
      display: flex;
      gap: 12px;
      padding: 12px 0;
      border-bottom: 1px solid var(--border-color);
    }
    .checkout-box {
      margin-top: 18px;
      padding: 14px;
      background: var(--bg-subtle);
      border-radius: 12px;
    }
    .cart-footer {
      padding: 16px 20px;
      border-top: 1px solid var(--border-color);
      background: #f8fafc;
    }
    @media (max-width: 680px) {
      .shop-header-inner { flex-wrap: wrap; }
      .header-search { order: 3; max-width: 100%; flex-basis: 100%; }
    }
  `]
})
export class StorefrontComponent implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly myOrders = signal<Order[]>([]);
  readonly loading = signal(false);
  readonly loadingOrders = signal(false);
  readonly cartOpen = signal(false);
  readonly myOrdersOpen = signal(false);
  readonly placingOrder = signal(false);

  searchTerm = '';
  selectedCategoryId: number | null = null;
  shippingAddress = '';
  paymentMethod = 'CARD';

  ngOnInit(): void {
    this.categoryService.getAll('', true).subscribe({
      next: (data) => this.categories.set(data)
    });
    const user = this.auth.currentUser();
    if (user) {
      this.shippingAddress = [user.address, user.city, user.country].filter(Boolean).join(', ');
    }
    this.loadProducts();
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId = categoryId;
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.productService.getAll(this.searchTerm, this.selectedCategoryId, true).subscribe({
      next: (data) => {
        this.products.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  addToCart(product: Product): void {
    this.cart.addItem(product, 1);
    this.toast.success(`Added "${product.name}" to cart`);
  }

  openMyOrders(): void {
    this.myOrdersOpen.set(true);
    this.loadingOrders.set(true);
    this.orderService.getMyOrders().subscribe({
      next: (orders) => {
        this.myOrders.set(orders);
        this.loadingOrders.set(false);
      },
      error: () => this.loadingOrders.set(false)
    });
  }

  placeOrder(): void {
    const currentUser = this.auth.currentUser();
    if (!currentUser?.id) {
      this.router.navigateByUrl('/login?returnUrl=/shop');
      return;
    }
    if (!this.shippingAddress.trim()) {
      this.toast.error('Please enter a shipping address.');
      return;
    }

    const items = this.cart.items()
      .filter((i) => i.product.id)
      .map((i) => ({ productId: i.product.id!, quantity: i.quantity }));

    if (items.length === 0) return;

    this.placingOrder.set(true);
    this.orderService.create({
      userId: currentUser.id,
      shippingAddress: this.shippingAddress.trim(),
      paymentMethod: this.paymentMethod,
      items
    }).subscribe({
      next: (order) => {
        this.toast.success(`Order ${order.orderNumber} placed!`);
        this.cart.clear();
        this.cartOpen.set(false);
        this.placingOrder.set(false);
        this.loadProducts();
      },
      error: () => this.placingOrder.set(false)
    });
  }
}
