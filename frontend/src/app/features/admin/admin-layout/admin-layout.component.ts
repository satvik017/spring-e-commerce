import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-shell">
      <aside class="sidebar" [class.sidebar-open]="mobileMenuOpen()">
        <div class="sidebar-brand">
          <div class="brand-logo">S</div>
          <div>
            <div class="brand-name">ShopEase</div>
            <div class="brand-tag">Admin Console</div>
          </div>
          <button type="button" class="close-mobile" (click)="mobileMenuOpen.set(false)">✕</button>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-section">OVERVIEW</div>
          <a routerLink="/admin/dashboard" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/>
              <rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>
            </svg>
            <span>Dashboard</span>
          </a>

          <div class="nav-section">CATALOG & SALES</div>
          <a routerLink="/admin/products" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
              <path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>
            </svg>
            <span>Products</span>
          </a>

          <a routerLink="/admin/categories" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/>
              <path d="M7 7h.01"/>
            </svg>
            <span>Categories</span>
          </a>

          <a routerLink="/admin/orders" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
            </svg>
            <span>Orders</span>
          </a>

          <div class="nav-section">CUSTOMERS & ACCESS</div>
          <a routerLink="/admin/users" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span>Users</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <a routerLink="/shop" class="storefront-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <span>View Storefront</span>
          </a>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <button type="button" class="menu-toggle" (click)="mobileMenuOpen.set(true)">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <div class="topbar-info">
            <span class="status-pill"><span class="pulse-dot"></span> Spring Boot + MySQL API</span>
          </div>
          <div class="topbar-actions" style="display:flex; align-items:center; gap:10px;">
            @if (auth.currentUser(); as user) {
              <span class="badge badge-primary">{{ user.fullName }} ({{ user.role }})</span>
            }
            <a routerLink="/shop" class="btn btn-secondary btn-sm">Open Storefront</a>
            <button type="button" class="btn btn-danger btn-sm" (click)="auth.logout('/login?portal=admin')">Logout</button>
          </div>
        </header>

        <main class="content-wrap">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .admin-shell {
      display: flex;
      min-height: 100vh;
    }
    .sidebar {
      width: 260px;
      background: var(--bg-sidebar);
      color: #cbd5e1;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      position: sticky;
      top: 0;
      height: 100vh;
      z-index: 50;
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6366f1, #4f46e5);
      color: #fff;
      font-weight: 800;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-name { color: #fff; font-weight: 700; font-size: 16px; }
    .brand-tag { color: #94a3b8; font-size: 12px; }
    .close-mobile {
      display: none;
      margin-left: auto;
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 18px;
      cursor: pointer;
    }
    .sidebar-nav {
      padding: 16px 12px;
      flex: 1;
      overflow-y: auto;
    }
    .nav-section {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #64748b;
      padding: 14px 12px 6px;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      color: #cbd5e1;
      margin-bottom: 4px;
      transition: all 0.15s;
    }
    .nav-item:hover {
      background: var(--bg-sidebar-hover);
      color: #fff;
    }
    .nav-item.active {
      background: var(--primary);
      color: #fff;
      font-weight: 600;
    }
    .sidebar-footer {
      padding: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .storefront-link {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.07);
      color: #f8fafc;
      font-size: 13px;
      font-weight: 600;
    }
    .storefront-link:hover {
      background: rgba(255, 255, 255, 0.14);
    }
    .main-area {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      height: 64px;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-color);
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 30;
    }
    .menu-toggle {
      display: none;
      background: transparent;
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 6px 8px;
      cursor: pointer;
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-secondary);
      background: var(--bg-subtle);
      padding: 6px 12px;
      border-radius: 999px;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #22c55e;
    }
    .content-wrap {
      padding: 24px;
      max-width: 1360px;
      width: 100%;
      margin: 0 auto;
    }
    @media (max-width: 900px) {
      .sidebar {
        position: fixed;
        left: -270px;
        transition: left 0.2s ease;
      }
      .sidebar.sidebar-open {
        left: 0;
      }
      .close-mobile, .menu-toggle {
        display: inline-flex;
      }
      .content-wrap {
        padding: 16px;
      }
    }
  `]
})
export class AdminLayoutComponent {
  readonly auth = inject(AuthService);
  readonly mobileMenuOpen = signal(false);
}
