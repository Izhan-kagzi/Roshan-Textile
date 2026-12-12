import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product, CartItem } from '../types.js';
import { useAuth } from './AuthContext.js';
import { apiRequest } from '../lib/api.js';
import { useToast } from './ToastContext.js';

interface CartContextType {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  discount: number;
  couponCode: string;
  couponDiscountPercent: number;
  shippingCost: number;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, selectedVariant?: string, openDrawer?: boolean) => Promise<void>;
  updateQuantity: (productId: string, quantity: number, selectedVariant?: string) => Promise<void>;
  removeFromCart: (productId: string, selectedVariant?: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const { success, error: toastError } = useToast();
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('kagzi_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [couponCode, setCouponCode] = useState<string>('');
  const [couponDiscountPercent, setCouponDiscountPercent] = useState<number>(0);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const fetchServerCart = useCallback(async () => {
    if (!token || !user) return;
    try {
      const data = await apiRequest<{ cart: CartItem[] }>('/cart');
      if (Array.isArray(data.cart)) {
        setCart(data.cart);
      }
    } catch (err) {
      console.error('Failed to sync cart:', err);
    }
  }, [token, user]);

  useEffect(() => {
    fetchServerCart();
  }, [fetchServerCart]);

  useEffect(() => {
    localStorage.setItem('kagzi_cart', JSON.stringify(cart));
  }, [cart]);

  const cartCount = cart.reduce((acc, it) => acc + it.quantity, 0);
  const subtotal = cart.reduce((acc, it) => {
    const price = it.product.discountPrice ?? it.product.price;
    return acc + price * it.quantity;
  }, 0);

  const addToCart = async (product: Product, quantity = 1, selectedVariant?: string, openDrawer = true) => {
    if (product.stock <= 0) {
      toastError('This piece is currently sold out.');
      return;
    }

    const currentItem = cart.find(
      it => it.productId === product.id && it.selectedVariant === selectedVariant
    );
    const existingQty = currentItem ? currentItem.quantity : 0;
    const targetQty = existingQty + quantity;

    if (targetQty > product.stock) {
      toastError(`Only ${product.stock} units available in reserve.`);
      return;
    }

    if (token && user) {
      try {
        await apiRequest('/cart', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, quantity, selectedVariant }),
        });
      } catch (err: any) {
        toastError(err.message || 'Failed to add item to bag.');
        return;
      }
    }

    setCart(prev => {
      const index = prev.findIndex(
        it => it.productId === product.id && it.selectedVariant === selectedVariant
      );
      if (index > -1) {
        const copy = [...prev];
        copy[index] = { ...copy[index], quantity: targetQty };
        return copy;
      }
      return [
        ...prev,
        {
          id: `${product.id}-${selectedVariant || 'default'}`,
          productId: product.id,
          product,
          quantity,
          selectedVariant,
        },
      ];
    });

    success(`"${product.name}" added to your bag.`);
    if (openDrawer) {
      setIsCartOpen(true);
    }
  };

  const updateQuantity = async (productId: string, quantity: number, selectedVariant?: string) => {
    if (quantity <= 0) {
      return removeFromCart(productId, selectedVariant);
    }

    const item = cart.find(
      it => it.productId === productId && it.selectedVariant === selectedVariant
    );
    if (item && quantity > item.product.stock) {
      toastError(`Only ${item.product.stock} available.`);
      return;
    }

    if (token && user) {
      try {
        await apiRequest(`/cart/${productId}`, {
          method: 'PUT',
          body: JSON.stringify({ quantity, selectedVariant }),
        });
      } catch (err: any) {
        toastError(err.message || 'Failed to update bag.');
        return;
      }
    }

    setCart(prev =>
      prev.map(it =>
        it.productId === productId && it.selectedVariant === selectedVariant
          ? { ...it, quantity }
          : it
      )
    );
  };

  const removeFromCart = async (productId: string, selectedVariant?: string) => {
    if (token && user) {
      try {
        const query = selectedVariant ? `?selectedVariant=${encodeURIComponent(selectedVariant)}` : '';
        await apiRequest(`/cart/${productId}${query}`, { method: 'DELETE' });
      } catch (err: any) {
        console.error('Failed to remove from server cart:', err);
      }
    }

    setCart(prev =>
      prev.filter(
        it => !(it.productId === productId && it.selectedVariant === selectedVariant)
      )
    );
    success('Item removed from your bag.');
  };

  const applyCoupon = async (code: string): Promise<boolean> => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      toastError('Please enter a coupon code.');
      return false;
    }

    try {
      const res = await apiRequest<{
        valid: boolean;
        coupon: { code: string; discountPercent: number };
        message: string;
      }>('/storefront/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: clean, subtotal }),
      });

      setCouponCode(res.coupon.code);
      setCouponDiscountPercent(res.coupon.discountPercent);
      success(res.message);
      return true;
    } catch (err: any) {
      toastError(err.message || 'Invalid or expired coupon code.');
      return false;
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponDiscountPercent(0);
  };

  const clearCart = () => {
    setCart([]);
    setCouponCode('');
    setCouponDiscountPercent(0);
    localStorage.removeItem('kagzi_cart');
    if (token && user) {
      apiRequest('/cart', { method: 'DELETE' }).catch(() => {});
    }
  };

  const discount = couponDiscountPercent > 0 ? Math.round(subtotal * (couponDiscountPercent / 100)) : 0;
  const shippingCost = subtotal >= 5000 || subtotal === 0 ? 0 : 250;
  const total = Math.max(0, subtotal - discount + shippingCost);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        subtotal,
        discount,
        couponCode,
        couponDiscountPercent,
        shippingCost,
        total,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        applyCoupon,
        removeCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
