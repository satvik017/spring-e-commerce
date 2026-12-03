import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

type AuthTab = 'customer-login' | 'customer-signup' | 'admin-login';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card">
        <div class="auth-header">
          <a routerLink="/shop" class="brand-link">
            <span class="brand-badge">S</span>
            <div>
              <div class="brand-title">ShopEase</div>
              <div class="brand-sub">E-Commerce Platform</div>
            </div>
          </a>
          <a routerLink="/shop" class="btn btn-ghost btn-sm">← Back to Shop</a>
        </div>

        <div class="tab-bar">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'customer-login'"
            (click)="switchTab('customer-login')"
          >
            Customer Login
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'customer-signup'"
            (click)="switchTab('customer-signup')"
          >
            Customer Sign Up
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'admin-login'"
            (click)="switchTab('admin-login')"
          >
            Admin Login
          </button>
        </div>

        @if (activeTab() === 'customer-login') {
          <form [formGroup]="loginForm" (ngSubmit)="submitLogin('CUSTOMER')" class="auth-form">
            <h2>Welcome Back, Shopper</h2>
            <p class="form-hint">Sign in with your registered mobile number (or email) and password.</p>

            <div class="form-group">
              <label class="form-label">Mobile Number or Email *</label>
              <input
                type="text"
                class="form-control"
                formControlName="identifier"
                placeholder="e.g. +15550142 or priya.patel@example.com"
              />
              @if (loginForm.controls.identifier.touched && loginForm.controls.identifier.invalid) {
                <span class="form-error">Mobile number or email is required.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label">Password *</label>
              <input type="password" class="form-control" formControlName="password" placeholder="Enter your password" />
              @if (loginForm.controls.password.touched && loginForm.controls.password.invalid) {
                <span class="form-error">Password is required.</span>
              }
            </div>

            <button type="submit" class="btn btn-primary submit-btn" [disabled]="submitting()">
              {{ submitting() ? 'Signing In...' : 'Sign In as Customer' }}
            </button>

            <div class="demo-box">
              <div><strong>Demo Customer:</strong> <code>+15550142</code> / <code>Password&#64;123</code></div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('+15550142', 'Password@123')">
                Use Demo
              </button>
            </div>
          </form>
        }

        @if (activeTab() === 'customer-signup') {
          <form [formGroup]="signupForm" (ngSubmit)="submitSignup()" class="auth-form">
            <h2>Create Customer Account</h2>
            <p class="form-hint">
              Customer registration only — sign up quickly using your <strong>mobile number</strong>.
            </p>

            <div class="form-group">
              <label class="form-label">Mobile Number *</label>
              <input
                type="tel"
                class="form-control"
                formControlName="mobileNumber"
                placeholder="e.g. +919876543210 or 9876543210"
              />
              @if (signupForm.controls.mobileNumber.touched && signupForm.controls.mobileNumber.invalid) {
                <span class="form-error">Enter a valid mobile number (7–20 digits).</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label">Create Password * (min 6 characters)</label>
              <input
                type="password"
                class="form-control"
                formControlName="password"
                placeholder="Minimum 6 characters"
              />
              @if (signupForm.controls.password.touched && signupForm.controls.password.invalid) {
                <span class="form-error">Password must be at least 6 characters.</span>
              }
            </div>

            <button type="submit" class="btn btn-primary submit-btn" [disabled]="submitting()">
              {{ submitting() ? 'Creating Account...' : 'Sign Up with Mobile Number' }}
            </button>

            <p class="signup-note">
              Note: Self-registration is exclusively for Customer accounts. Admin accounts are managed internally.
            </p>
          </form>
        }

        @if (activeTab() === 'admin-login') {
          <form [formGroup]="loginForm" (ngSubmit)="submitLogin('ADMIN')" class="auth-form">
            <h2>Admin Console Sign In</h2>
            <p class="form-hint">Restricted to Administrator and Manager accounts.</p>

            <div class="form-group">
              <label class="form-label">Admin Email or Mobile *</label>
              <input
                type="text"
                class="form-control"
                formControlName="identifier"
                placeholder="e.g. admin@shopease.com"
              />
              @if (loginForm.controls.identifier.touched && loginForm.controls.identifier.invalid) {
                <span class="form-error">Admin email or mobile is required.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label">Password *</label>
              <input type="password" class="form-control" formControlName="password" placeholder="Enter admin password" />
              @if (loginForm.controls.password.touched && loginForm.controls.password.invalid) {
                <span class="form-error">Password is required.</span>
              }
            </div>

            <button type="submit" class="btn btn-primary submit-btn" [disabled]="submitting()">
              {{ submitting() ? 'Authenticating...' : 'Sign In to Admin Console' }}
            </button>

            <div class="demo-box">
              <div><strong>Demo Admin:</strong> <code>admin&#64;shopease.com</code> / <code>Password&#64;123</code></div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('admin@shopease.com', 'Password@123')">
                Use Demo
              </button>
            </div>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%);
    }
    .auth-card {
      width: 100%;
      max-width: 470px;
      padding: 26px;
      border-radius: 18px;
      box-shadow: var(--shadow-lg);
    }
    .auth-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    .brand-link {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-badge {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--primary);
      color: #fff;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-title { font-weight: 800; font-size: 17px; }
    .brand-sub { font-size: 12px; color: var(--text-muted); }
    .tab-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      background: var(--bg-subtle);
      padding: 5px;
      border-radius: 10px;
      margin-bottom: 22px;
    }
    .tab-btn {
      border: none;
      background: transparent;
      padding: 8px 6px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.15s;
    }
    .tab-btn.active {
      background: var(--bg-surface);
      color: var(--primary);
      box-shadow: var(--shadow-sm);
    }
    .auth-form h2 {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 800;
    }
    .form-hint {
      margin: 0 0 18px;
      font-size: 13.5px;
      color: var(--text-muted);
      line-height: 1.45;
    }
    .submit-btn {
      width: 100%;
      padding: 11px 16px;
      margin-top: 4px;
    }
    .demo-box {
      margin-top: 18px;
      padding: 12px;
      background: var(--bg-subtle);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      color: var(--text-secondary);
    }
    .signup-note {
      margin: 14px 0 0;
      font-size: 12px;
      color: var(--text-muted);
      text-align: center;
      line-height: 1.45;
    }
  `]
})
export class AuthComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly activeTab = signal<AuthTab>('customer-login');
  readonly submitting = signal(false);
  private returnUrl = '';

  readonly loginForm = this.fb.nonNullable.group({
    identifier: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  readonly signupForm = this.fb.nonNullable.group({
    mobileNumber: ['', [Validators.required, Validators.pattern(/^[+]?[0-9\-\s()]{7,20}$/)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]]
  });

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    const portal = query.get('portal');
    const mode = query.get('mode');
    this.returnUrl = query.get('returnUrl') || '';

    if (portal === 'admin') {
      this.activeTab.set('admin-login');
    } else if (mode === 'signup') {
      this.activeTab.set('customer-signup');
    }

    if (this.authService.isAuthenticated()) {
      this.router.navigateByUrl(this.authService.isAdmin() ? '/admin/dashboard' : '/shop');
    }
  }

  switchTab(tab: AuthTab): void {
    this.activeTab.set(tab);
    this.loginForm.reset({ identifier: '', password: '' });
    this.signupForm.reset({ mobileNumber: '', password: '' });
  }

  fillDemo(identifier: string, password: string): void {
    this.loginForm.setValue({ identifier, password });
  }

  submitLogin(portal: 'CUSTOMER' | 'ADMIN'): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const { identifier, password } = this.loginForm.getRawValue();
    this.submitting.set(true);

    this.authService.login({ identifier, password, portal }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.toast.success(`Welcome back, ${res.user.fullName}`);
        const defaultTarget =
          res.user.role === 'ADMIN' || res.user.role === 'MANAGER'
            ? '/admin/dashboard'
            : '/shop';
        this.router.navigateByUrl(this.returnUrl || defaultTarget);
      },
      error: () => this.submitting.set(false)
    });
  }

  submitSignup(): void {
    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }
    const payload = this.signupForm.getRawValue();
    this.submitting.set(true);

    this.authService.signupCustomer(payload).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.toast.success(`Welcome! Registered with ${res.user.phone}`);
        this.router.navigateByUrl(this.returnUrl || '/shop');
      },
      error: () => this.submitting.set(false)
    });
  }
}
