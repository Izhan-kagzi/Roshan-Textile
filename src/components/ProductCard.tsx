import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types.js';
import { useWishlist } from '../context/WishlistContext.js';
import { useCart } from '../context/CartContext.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  activeSalePercent?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  onQuickView,
  activeSalePercent = 0,
}) => {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const isWishlisted = isInWishlist(product.id);

  const campaignPrice =
    activeSalePercent > 0
      ? Math.round(product.price * (1 - activeSalePercent / 100))
      : undefined;

  const effectiveDiscountPrice =
    campaignPrice && (!product.discountPrice || campaignPrice < product.discountPrice)
      ? campaignPrice
      : product.discountPrice;

  const hasDiscount = !!effectiveDiscountPrice && effectiveDiscountPrice < product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.price - effectiveDiscountPrice!) / product.price) * 100)
    : 0;

  const isOutOfStock = product.stock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    const defaultVariant = product.variants?.[0]?.options?.[0];
    const effectiveProduct = hasDiscount
      ? { ...product, discountPrice: effectiveDiscountPrice }
      : product;
    addToCart(effectiveProduct, 1, defaultVariant);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  const primaryImg = resolveMediaUrl(product.images[0]);
  const secondaryImg = product.images[1] ? resolveMediaUrl(product.images[1]) : undefined;

  return (
    <div
      id={`product-card-${product.id}`}
      onClick={() => onSelectProduct(product)}
      className="group relative flex flex-col bg-white border border-zinc-200 hover:border-zinc-950 transition-all duration-200 cursor-pointer overflow-hidden"
    >
      {/* Product Image Area */}
      <div className="relative w-full aspect-[4/5] bg-zinc-50 overflow-hidden">
        <img
          src={primaryImg}
          alt={product.name}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
          referrerPolicy="no-referrer"
        />

        {secondaryImg && (
          <img
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}

        {/* Single quiet status tag */}
        {(hasDiscount || product.isNewArrival) && (
          <div className="absolute top-3 left-3 z-10">
            <span className="bg-zinc-950 text-white text-[10px] tracking-widest uppercase px-2 py-0.5 tabular-nums">
              {hasDiscount ? `-${discountPercent}%` : 'New'}
            </span>
          </div>
        )}

        {/* Wishlist Button */}
        <button
          id={`wishlist-btn-${product.id}`}
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/90 hover:bg-white border border-zinc-200 transition-colors z-10"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-zinc-950 text-zinc-950' : 'text-zinc-950'
            }`}
          />
        </button>

        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
            <span className="bg-zinc-950 text-white text-xs uppercase tracking-widest px-3 py-1.5 font-medium">
              Sold Out
            </span>
          </div>
        )}

        {!isOutOfStock && (
          <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-1 group-hover:translate-y-0 hidden sm:flex gap-2 z-10">
            <button
              id={`quick-add-${product.id}`}
              onClick={handleQuickAdd}
              className="flex-1 bg-zinc-950 hover:bg-zinc-800 text-white text-[10px] tracking-[0.18em] uppercase py-2.5 px-3 flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Quick Add</span>
            </button>
            {onQuickView && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  onQuickView(product);
                }}
                className="bg-white hover:bg-zinc-100 text-zinc-950 text-[10px] uppercase tracking-wider py-2.5 px-3 border border-zinc-200 transition-colors"
              >
                View
              </button>
            )}
          </div>
        )}
      </div>

      {/* Product Metadata */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-[11px] tracking-[0.15em] text-zinc-500 uppercase mb-1">
            <span>{product.brand}</span>
            {product.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-zinc-950 tabular-nums">
                <Star className="w-3 h-3 fill-zinc-950 text-zinc-950" />
                <span>{product.rating.toFixed(1)}</span>
              </span>
            )}
          </div>

          <h3 className="font-serif text-lg font-medium text-zinc-950 line-clamp-1">
            {product.name}
          </h3>
        </div>

        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
          <div className="flex items-baseline gap-2 tabular-nums">
            {hasDiscount ? (
              <>
                <span className="font-sans font-semibold text-sm text-zinc-950">
                  {formatINR(effectiveDiscountPrice!)}
                </span>
                <span className="font-sans text-xs text-zinc-400 line-through">
                  {formatINR(product.price)}
                </span>
              </>
            ) : (
              <span className="font-sans font-semibold text-sm text-zinc-950">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          <span className="text-[11px] tracking-wider uppercase text-zinc-500 group-hover:text-zinc-950 transition-colors">
            Inspect &rarr;
          </span>
        </div>
      </div>
    </div>
  );
};
