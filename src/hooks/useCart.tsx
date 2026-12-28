import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { appConfig } from '../config/appConfig';
import type { CartItem, Product, Store } from '../types/database';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  addItem: (product: Product, store: Pick<Store, 'id' | 'name' | 'slug'>) => void;
  decrementItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getItemQty: (productId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(appConfig.cartStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart());

  useEffect(() => {
    try {
      localStorage.setItem(appConfig.cartStorageKey, JSON.stringify(items));
    } catch {
      // localStorage yopiq bo'lsa jim o'tish
    }
  }, [items]);

  const addItem = useCallback(
    (product: Product, store: Pick<Store, 'id' | 'name' | 'slug'>) => {
      if (!product.in_stock) return;
      setItems((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          if (existing.qty >= 99) return prev;
          return prev.map((item) =>
            item.productId === product.id ? { ...item, qty: item.qty + 1 } : item,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            storeId: store.id,
            storeName: store.name,
            storeSlug: store.slug,
            name: product.name,
            price: product.price,
            imageUrl: product.image_url,
            qty: 1,
          },
        ];
      });
    },
    [],
  );

  const decrementItem = useCallback((productId: string) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, qty: item.qty - 1 } : item,
        )
        .filter((item) => item.qty > 0),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getItemQty = useCallback(
    (productId: string) => items.find((item) => item.productId === productId)?.qty ?? 0,
    [items],
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalCount,
      subtotal,
      addItem,
      decrementItem,
      removeItem,
      clearCart,
      getItemQty,
    }),
    [items, totalCount, subtotal, addItem, decrementItem, removeItem, clearCart, getItemQty],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart faqat CartProvider ichida ishlatiladi.');
  }
  return ctx;
}
