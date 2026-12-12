import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR, FREE_SHIPPING_THRESHOLD_INR } from '../lib/currency.js';

interface CartDrawerProps {
  onCheckout: () => void;
  onViewBag?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onCheckout, onViewBag }) => {
  const {
    cart,
    cartCount,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    discount,
    couponCode,
    applyCoupon,
    removeCoupon,
    shippingCost,
    total,
  } = useCart();

  const [inputCoupon, setInputCoupon] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const freeShippingThreshold = FREE_SHIPPING_THRESHOLD_INR;
  const progressToFreeShipping = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  if (!isCartOpen) return null;

  const handleApplyCoupon = async () => {
    if (!inputCoupon.trim()) return;
    setIsApplying(true);
    await applyCoupon(inputCoupon);
    setIsApplying(false);
  };

  return (
    <div
      id="cart-drawer-backdrop"
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex justify-end"
      onClick={() => setIsCartOpen(false)}
    >
      <div
        id="cart-drawer-panel"
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-zinc-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-zinc-950" />
            <h2 className="font-serif text-lg text-zinc-950 tracking-wide">
              Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="text-zinc-500 hover:text-zinc-950 p-1 transition-colors"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-zinc-50 border-b border-zinc-200 text-xs">
          {amountToFreeShipping > 0 ? (
            <p className="text-zinc-600 mb-1.5">
              Add <strong className="text-zinc-950 tabular-nums">{formatINR(amountToFreeShipping)}</strong> more for complimentary courier delivery.
            </p>
          ) : (
            <p className="text-zinc-950 flex items-center gap-1.5 font-medium mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Complimentary white-glove delivery unlocked.
            </p>
          )}
          <div className="w-full h-1 bg-zinc-200 overflow-hidden">
            <div
              className="h-full bg-zinc-950 transition-all duration-300"
              style={{ width: `${progressToFreeShipping}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-16 h-16 bg-zinc-50 border border-zinc-200 flex items-center justify-center mb-4 text-zinc-500">
                <ShoppingBag className="w-7 h-7 stroke-1" />
              </div>
              <p className="font-serif text-lg text-zinc-950 mb-1">Your bag is empty</p>
              <p className="text-xs text-zinc-500 max-w-xs mb-6">
                Explore handcrafted leather goods, fine fragrances, and elevated personal care.
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="bg-zinc-950 text-white text-xs uppercase tracking-widest px-6 py-3 hover:bg-zinc-800 transition-colors"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map(item => {
              const itemPrice = item.product.discountPrice ?? item.product.price;
              return (
                <div
                  key={`${item.productId}-${item.selectedVariant || 'def'}`}
                  className="flex gap-4 p-3 bg-white border border-zinc-200 hover:border-zinc-950 transition-colors"
                >
                  <img
                    src={resolveMediaUrl(item.product.images[0])}
                    alt={item.product.name}
                    className="w-20 h-24 object-cover border border-zinc-200 shrink-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                          {item.product.brand}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.productId, item.selectedVariant)}
                          className="text-zinc-400 hover:text-red-600 p-0.5 transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <h4 className="font-serif text-base text-zinc-950 leading-tight mt-0.5 line-clamp-1">
                        {item.product.name}
                      </h4>

                      {item.selectedVariant && (
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {item.selectedVariant}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-100">
                      <div className="flex items-center border border-zinc-200 bg-white">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1, item.selectedVariant)}
                          className="p-1.5 hover:bg-zinc-100 text-zinc-950 transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium text-zinc-950 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1, item.selectedVariant)}
                          className="p-1.5 hover:bg-zinc-100 text-zinc-950 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        <span className="font-medium text-sm text-zinc-950">
                          {formatINR(itemPrice * item.quantity)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="block text-[10px] text-zinc-500">
                            ({formatINR(itemPrice)} each)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-zinc-50 border-t border-zinc-200 space-y-4">
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={inputCoupon}
                    onChange={e => setInputCoupon(e.target.value)}
                    placeholder="Coupon Code (e.g. KAGZILUXE)"
                    className="w-full pl-8 pr-3 py-2 bg-white border border-zinc-300 text-xs uppercase tracking-wider text-zinc-950 placeholder-zinc-400 focus:outline-none focus:border-zinc-950"
                  />
                </div>
                <button
                  onClick={handleApplyCoupon}
                  disabled={isApplying}
                  className="bg-zinc-950 text-white px-4 py-2 text-xs uppercase tracking-wider hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
              {couponCode && (
                <div className="flex items-center justify-between text-xs text-zinc-950 bg-white border border-zinc-200 px-2.5 py-1.5">
                  <span>
                    Code Applied: <strong>{couponCode}</strong>
                  </span>
                  <button onClick={removeCoupon} className="text-red-600 hover:underline text-[10px] uppercase">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5 text-xs text-zinc-600 tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-zinc-950">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-zinc-950 font-medium">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Courier Delivery</span>
                <span>{shippingCost === 0 ? 'Complimentary' : formatINR(shippingCost)}</span>
              </div>
              <div className="pt-2 border-t border-zinc-200 flex justify-between text-sm font-medium text-zinc-950">
                <span className="font-serif text-base">Total</span>
                <span className="text-base">{formatINR(total)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                id="drawer-checkout-btn"
                onClick={() => {
                  setIsCartOpen(false);
                  onCheckout();
                }}
                className="w-full py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {onViewBag && (
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    onViewBag();
                  }}
                  className="w-full py-2.5 bg-white hover:bg-zinc-100 text-zinc-950 text-xs uppercase tracking-wider text-center border border-zinc-300 transition-colors"
                >
                  Review Bag
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
