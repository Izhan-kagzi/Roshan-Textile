import React from 'react';
import { X, Heart, ShoppingBag } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext.js';
import { useCart } from '../context/CartContext.js';
import { Product } from '../types.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface WishlistDrawerProps {
  onSelectProduct: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({ onSelectProduct }) => {
  const { wishlist, wishlistCount, isWishlistOpen, setIsWishlistOpen, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!isWishlistOpen) return null;

  const handleMoveToCart = (product: Product) => {
    addToCart(product, 1, product.variants?.[0]?.options?.[0]);
    removeFromWishlist(product.id);
  };

  return (
    <div
      id="wishlist-drawer-backdrop"
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex justify-end"
      onClick={() => setIsWishlistOpen(false)}
    >
      <div
        id="wishlist-drawer-panel"
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-zinc-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-zinc-950" />
            <h2 className="font-serif text-lg text-zinc-950 tracking-wide">
              Saved Archive ({wishlistCount})
            </h2>
          </div>
          <button
            onClick={() => setIsWishlistOpen(false)}
            className="text-zinc-500 hover:text-zinc-950 p-1 transition-colors"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {wishlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-16 h-16 bg-zinc-50 border border-zinc-200 flex items-center justify-center mb-4 text-zinc-500">
                <Heart className="w-7 h-7 stroke-1" />
              </div>
              <p className="font-serif text-lg text-zinc-950 mb-1">Your wishlist is empty</p>
              <p className="text-xs text-zinc-500 max-w-xs mb-6">
                Save pieces to revisit anytime across your sessions.
              </p>
              <button
                onClick={() => setIsWishlistOpen(false)}
                className="bg-zinc-950 text-white text-xs uppercase tracking-widest px-6 py-3 hover:bg-zinc-800 transition-colors"
              >
                Browse Curations
              </button>
            </div>
          ) : (
            wishlist.map(item => {
              if (!item.product) return null;
              const product = item.product;
              const price = product.discountPrice ?? product.price;

              return (
                <div
                  key={item.productId}
                  className="flex gap-4 p-3 bg-white border border-zinc-200 hover:border-zinc-950 transition-colors cursor-pointer"
                  onClick={() => {
                    setIsWishlistOpen(false);
                    onSelectProduct(product);
                  }}
                >
                  <img
                    src={resolveMediaUrl(product.images[0])}
                    alt={product.name}
                    className="w-20 h-24 object-cover border border-zinc-200 shrink-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />

                  <div className="flex-1 flex flex-col justify-between" onClick={e => e.stopPropagation()}>
                    <div>
                      <div className="flex items-start justify-between">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                          {product.brand}
                        </span>
                        <button
                          onClick={() => removeFromWishlist(product.id)}
                          className="text-zinc-500 hover:text-red-600 text-xs transition-colors"
                        >
                          Remove
                        </button>
                      </div>

                      <h4 className="font-serif text-base text-zinc-950 leading-tight mt-0.5 line-clamp-1">
                        {product.name}
                      </h4>

                      <div className="flex items-center gap-2 mt-1 tabular-nums">
                        <span className="font-medium text-xs text-zinc-950">{formatINR(price)}</span>
                        {product.discountPrice && (
                          <span className="text-[10px] text-zinc-400 line-through">{formatINR(product.price)}</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-zinc-100">
                      {product.stock > 0 ? (
                        <button
                          onClick={() => handleMoveToCart(product)}
                          className="w-full py-1.5 bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Move to Bag</span>
                        </button>
                      ) : (
                        <span className="block text-center text-[10px] text-zinc-500 uppercase tracking-widest py-1 bg-zinc-50">
                          Sold Out
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
