import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../models/ecommerce.models';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<CartItem[]>([]);

  readonly itemCount = computed(() =>
    this.items().reduce((acc, item) => acc + item.quantity, 0)
  );

  readonly subtotal = computed(() =>
    this.items().reduce((acc, item) => acc + item.product.price * item.quantity, 0)
  );

  addItem(product: Product, quantity = 1): void {
    this.items.update((list) => {
      const existing = list.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, product.stockQuantity);
        return list.map((i) =>
          i.product.id === product.id ? { ...i, quantity: nextQty } : i
        );
      }
      return [...list, { product, quantity: Math.min(quantity, product.stockQuantity) }];
    });
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    this.items.update((list) =>
      list.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(quantity, i.product.stockQuantity) }
          : i
      )
    );
  }

  removeItem(productId: number): void {
    this.items.update((list) => list.filter((i) => i.product.id !== productId));
  }

  clear(): void {
    this.items.set([]);
  }
}
