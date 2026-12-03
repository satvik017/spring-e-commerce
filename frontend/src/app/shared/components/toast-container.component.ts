import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-' + toast.type">
          <span class="toast-dot"></span>
          <span class="toast-text">{{ toast.text }}</span>
          <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 2000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 380px;
      width: calc(100vw - 40px);
    }
    .toast-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #0f172a;
      color: #fff;
      font-size: 13.5px;
      font-weight: 500;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.25);
      animation: slideIn 0.18s ease-out;
    }
    .toast-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .toast-success .toast-dot { background: #22c55e; }
    .toast-error .toast-dot { background: #ef4444; }
    .toast-info .toast-dot { background: #38bdf8; }
    .toast-text { flex: 1; line-height: 1.4; }
    .toast-close {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      padding: 0 4px;
    }
    .toast-close:hover { color: #fff; }
    @keyframes slideIn {
      from { transform: translateY(-8px); opacity: 0; }
      to   { transform: translateY(0); opacity: 1; }
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
