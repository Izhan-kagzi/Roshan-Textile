import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { WishlistItem, Product } from '../types.js';
import { useAuth } from './AuthContext.js';
import { apiRequest } from '../lib/api.js';
import { useToast } from './ToastContext.js';

interface WishlistContextType {
  wishlist: WishlistItem[];
  wishlistCount: number;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  toggleWishlist: (product: Product) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  removeFromWishlist: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const { success, info } = useToast();
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    try {
      const saved = localStorage.getItem('kagzi_wishlist') || localStorage.getItem('atelier_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isWishlistOpen, setIsWishlistOpen] = useState<boolean>(false);

  const fetchServerWishlist = useCallback(async () => {
    if (!token || !user) return;
    try {
      const data = await apiRequest<{ wishlist: WishlistItem[] }>('/wishlist');
      if (Array.isArray(data.wishlist)) {
        setWishlist(data.wishlist);
      }
    } catch (err) {
      console.error('Failed to sync wishlist:', err);
    }
  }, [token, user]);

  useEffect(() => {
    fetchServerWishlist();
  }, [fetchServerWishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('kagzi_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  const isInWishlist = (productId: string): boolean => {
    return wishlist.some(it => it.productId === productId);
  };

  const toggleWishlist = async (product: Product) => {
    const exists = isInWishlist(product.id);

    if (token && user) {
      try {
        await apiRequest('/wishlist', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id }),
        });
      } catch (err) {
        console.error('Wishlist server sync error:', err);
      }
    }

    if (exists) {
      setWishlist(prev => prev.filter(it => it.productId !== product.id));
      info(`Removed "${product.name}" from your wishlist.`);
    } else {
      setWishlist(prev => [
        {
          productId: product.id,
          addedAt: new Date().toISOString(),
          product,
        },
        ...prev,
      ]);
      success(`Saved "${product.name}" to your wishlist.`);
    }
  };

  const removeFromWishlist = async (productId: string) => {
    if (token && user) {
      try {
        await apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });
      } catch (err) {
        console.error('Failed to delete from wishlist on server:', err);
      }
    }
    setWishlist(prev => prev.filter(it => it.productId !== productId));
    info('Item removed from wishlist.');
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        isWishlistOpen,
        setIsWishlistOpen,
        toggleWishlist,
        isInWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider');
  return context;
};
