import React, { useState, useEffect } from 'react';
import {
  Star,
  Heart,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RefreshCw,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Minus,
  Plus,
  Share2
} from 'lucide-react';
import { Product, Review, SaleCampaign } from '../types.js';
import { useCart } from '../context/CartContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { apiRequest } from '../lib/api.js';
import { ProductCard } from '../components/ProductCard.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface ProductDetailViewProps {
  product: Product;
  salesCampaigns?: SaleCampaign[];
  onNavigate: (view: string, param?: string) => void;
  onSelectProduct: (product: Product) => void;
  onInstantBuy: () => void;
}

function getActiveSalePercent(product: Product, salesCampaigns: SaleCampaign[]): number {
  let maxPercent = 0;
  for (const sale of salesCampaigns) {
    if (!sale.isActive) continue;
    const applies =
      sale.targetType === 'all' ||
      (sale.targetType === 'category' && sale.targetId === product.categoryId) ||
      (sale.targetType === 'product' && sale.targetId === product.id);
    if (applies && sale.discountPercent > maxPercent) {
      maxPercent = sale.discountPercent;
    }
  }
  return maxPercent;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  salesCampaigns = [],
  onNavigate,
  onSelectProduct,
  onInstantBuy,
}) => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { success, error: toastError } = useToast();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<{ [key: string]: string }>({});
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'specifications' | 'shipping' | 'reviews'>('description');

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [ratingDisplay, setRatingDisplay] = useState(product.rating);
  const [reviewCountDisplay, setReviewCountDisplay] = useState(product.reviewCount);

  // Review Form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const activeSalePercent = getActiveSalePercent(product, salesCampaigns);
  const campaignPrice =
    activeSalePercent > 0 ? Math.round(product.price * (1 - activeSalePercent / 100)) : undefined;
  const effectiveDiscountPrice =
    campaignPrice && (!product.discountPrice || campaignPrice < product.discountPrice)
      ? campaignPrice
      : product.discountPrice;
  const hasDiscount = !!effectiveDiscountPrice && effectiveDiscountPrice < product.price;

  const isWishlisted = isInWishlist(product.id);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 10;

  useEffect(() => {
    if (product.variants && product.variants.length > 0) {
      const initial: { [key: string]: string } = {};
      product.variants.forEach(v => {
        if (v.options && v.options.length > 0) {
          initial[v.name] = v.options[0];
        }
      });
      setSelectedVariants(initial);
    } else {
      setSelectedVariants({});
    }
    setActiveImageIndex(0);
    setQuantity(1);
    setRatingDisplay(product.rating);
    setReviewCountDisplay(product.reviewCount);
  }, [product]);

  useEffect(() => {
    async function loadData() {
      setIsLoadingReviews(true);
      try {
        const [revData, relData] = await Promise.all([
          apiRequest<{ reviews: Review[] }>(`/reviews?productId=${product.id}`),
          apiRequest<{ products: Product[] }>(`/products?category=${product.categoryId}&limit=5`),
        ]);
        setReviews(revData.reviews || []);
        setRelatedProducts((relData.products || []).filter(p => p.id !== product.id).slice(0, 4));
      } catch (err) {
        console.error('Failed to load product data:', err);
      } finally {
        setIsLoadingReviews(false);
      }
    }

    loadData();
  }, [product.id, product.categoryId]);

  const handleAddToCart = (openDrawer = true) => {
    if (isOutOfStock) return;
    const variantString = Object.entries(selectedVariants)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    const itemToAdd = hasDiscount ? { ...product, discountPrice: effectiveDiscountPrice } : product;
    addToCart(itemToAdd, quantity, variantString || undefined, openDrawer);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    handleAddToCart(false);
    onInstantBuy();
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toastError('Please sign in to submit your review.');
      return;
    }
    if (!reviewComment.trim()) {
      toastError('Please enter your review comment.');
      return;
    }

    setIsSubmittingReview(true);
    try {
      const res = await apiRequest<{ review: Review; productRating: number; reviewCount: number }>(
        '/reviews/product',
        {
          method: 'POST',
          body: JSON.stringify({
            productId: product.id,
            rating: reviewRating,
            title: reviewTitle.trim() || undefined,
            comment: reviewComment.trim(),
          }),
        }
      );

      setReviews(prev => [res.review, ...prev]);
      setRatingDisplay(res.productRating);
      setReviewCountDisplay(res.reviewCount);
      setReviewTitle('');
      setReviewComment('');
      success('Your review has been published.');
    } catch (err: any) {
      toastError(err.message || 'Failed to publish review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        success('Product link copied to clipboard.');
        return;
      }
    } catch {
      // Clipboard blocked in restricted iframe context
    }
    success(`Share piece: ${product.name}`);
  };

  const imagesList = product.images.length > 0 ? product.images : [''];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-zinc-500">
        <button onClick={() => onNavigate('home')} className="hover:text-zinc-950">
          Home
        </button>
        <ChevronRight className="w-3 h-3 text-zinc-400" />
        <button onClick={() => onNavigate('shop')} className="hover:text-zinc-950">
          Shop
        </button>
        <ChevronRight className="w-3 h-3 text-zinc-400" />
        <span className="text-zinc-950 font-medium truncate max-w-xs">{product.name}</span>
      </div>

      {/* Main Product Presentation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
          <div className="flex md:flex-col gap-3 overflow-x-auto md:w-20 shrink-0 pb-2 md:pb-0">
            {imagesList.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIndex(idx)}
                className={`relative w-16 h-20 md:w-20 md:h-24 bg-zinc-50 border transition-all overflow-hidden shrink-0 ${
                  activeImageIndex === idx
                    ? 'border-zinc-950 ring-1 ring-zinc-950'
                    : 'border-zinc-200 opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={resolveMediaUrl(img)}
                  alt={`${product.name} view ${idx + 1}`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </button>
            ))}
          </div>

          <div className="flex-1 relative aspect-[4/5] bg-zinc-50 border border-zinc-200 overflow-hidden group">
            <img
              src={resolveMediaUrl(imagesList[activeImageIndex] || imagesList[0])}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              referrerPolicy="no-referrer"
            />
            {hasDiscount && (
              <span className="absolute top-4 left-4 bg-zinc-950 text-white text-[11px] uppercase tracking-widest px-3 py-1">
                Privilege Price
              </span>
            )}
          </div>
        </div>

        {/* Purchase Details */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs uppercase tracking-[0.22em] text-zinc-500 font-medium block mb-1">
              {product.brand}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-3 tabular-nums">
              <div className="flex items-center text-zinc-950">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(ratingDisplay) ? 'fill-zinc-950' : 'stroke-zinc-400'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-zinc-950 font-medium">
                {ratingDisplay.toFixed(1)}
              </span>
              <span className="text-xs text-zinc-500">
                ({reviewCountDisplay} client {reviewCountDisplay === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          </div>

          <div className="py-4 border-y border-zinc-200 flex items-baseline gap-3 tabular-nums">
            {hasDiscount ? (
              <>
                <span className="font-sans text-2xl font-medium text-zinc-950">
                  {formatINR(effectiveDiscountPrice!)}
                </span>
                <span className="font-sans text-base text-zinc-400 line-through">
                  {formatINR(product.price)}
                </span>
                <span className="text-xs text-red-600 font-medium uppercase tracking-wider">
                  Save {formatINR(product.price - effectiveDiscountPrice!)}
                </span>
              </>
            ) : (
              <span className="font-sans text-2xl font-medium text-zinc-950">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          <div className="text-xs">
            {isOutOfStock ? (
              <div className="flex items-center gap-1.5 text-red-600">
                <AlertTriangle className="w-4 h-4" />
                <span>Currently out of stock.</span>
              </div>
            ) : isLowStock ? (
              <div className="flex items-center gap-1.5 text-amber-700">
                <AlertTriangle className="w-4 h-4" />
                <span>Only {product.stock} units remaining in archive.</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-zinc-700">
                <CheckCircle2 className="w-4 h-4 text-zinc-950" />
                <span>In Stock & ready for White-Glove dispatch ({product.stock} units)</span>
              </div>
            )}
          </div>

          {product.variants && product.variants.length > 0 && (
            <div className="space-y-4 pt-2">
              {product.variants.map(variant => (
                <div key={variant.name} className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="uppercase tracking-wider text-zinc-600 font-medium">
                      Select {variant.name}
                    </span>
                    <span className="text-zinc-950 font-semibold">
                      {selectedVariants[variant.name]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {variant.options.map(opt => (
                      <button
                        key={opt}
                        onClick={() => setSelectedVariants(prev => ({ ...prev, [variant.name]: opt }))}
                        className={`px-3.5 py-2 text-xs uppercase tracking-wider transition-all border ${
                          selectedVariants[variant.name] === opt
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-950 border-zinc-300 hover:border-zinc-950'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs uppercase tracking-wider text-zinc-600 font-medium">
                Quantity
              </span>
              <div className="flex items-center border border-zinc-300 bg-white">
                <button
                  disabled={quantity <= 1}
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="p-2 hover:bg-zinc-100 text-zinc-950 disabled:opacity-30"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 text-xs font-medium text-zinc-950 tabular-nums">
                  {quantity}
                </span>
                <button
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                  className="p-2 hover:bg-zinc-100 text-zinc-950 disabled:opacity-30"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                id="product-add-to-bag"
                disabled={isOutOfStock}
                onClick={() => handleAddToCart(true)}
                className="flex-1 min-h-[48px] py-4 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'Sold Out' : 'Add to Bag'}</span>
              </button>

              <button
                id="product-buy-now"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="py-4 px-6 bg-white hover:bg-zinc-100 text-zinc-950 border border-zinc-950 text-xs uppercase tracking-widest font-medium transition-colors disabled:opacity-50"
              >
                Buy Now
              </button>

              <button
                id="product-wishlist-toggle"
                onClick={() => toggleWishlist(product)}
                className="p-4 bg-white border border-zinc-300 hover:border-zinc-950 text-zinc-950 transition-colors flex items-center justify-center"
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'fill-zinc-950 text-zinc-950' : 'text-zinc-950'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="p-4 bg-zinc-50 border border-zinc-200 space-y-2.5 text-xs text-zinc-700">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-zinc-950 shrink-0" />
              <span>Complimentary insured courier delivery on orders over ₹5,000.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 text-zinc-950 shrink-0" />
              <span>30-day privilege for returns and exchanges.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-zinc-950 shrink-0" />
              <span>Certified authentic with Kagzi Collection provenance.</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-500 pt-2">
            <span className="font-mono">SKU: {product.id.toUpperCase()}</span>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 hover:text-zinc-950 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Piece</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Section */}
      <div className="border-t border-zinc-200 pt-10">
        <div className="flex overflow-x-auto flex-nowrap border-b border-zinc-200 text-xs uppercase tracking-widest gap-6 sm:gap-8">
          <button
            onClick={() => setActiveTab('description')}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'description'
                ? 'border-zinc-950 text-zinc-950 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Description
          </button>
          <button
            onClick={() => setActiveTab('specifications')}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'specifications'
                ? 'border-zinc-950 text-zinc-950 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Specifications
          </button>
          <button
            onClick={() => setActiveTab('shipping')}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'shipping'
                ? 'border-zinc-950 text-zinc-950 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Shipping & Returns
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'reviews'
                ? 'border-zinc-950 text-zinc-950 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Client Reviews ({reviewCountDisplay})
          </button>
        </div>

        <div className="py-8">
          {activeTab === 'description' && (
            <div className="max-w-3xl space-y-4">
              <h3 className="font-serif text-2xl text-zinc-950">Artisanal Heritage</h3>
              <p className="text-sm text-zinc-700 leading-relaxed">{product.description}</p>
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-zinc-50 border border-zinc-200">
                  <h4 className="font-serif text-base text-zinc-950 mb-1">Material Integrity</h4>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Ethically sourced raw materials engineered for durability and understated elegance.
                  </p>
                </div>
                <div className="p-4 bg-zinc-50 border border-zinc-200">
                  <h4 className="font-serif text-base text-zinc-950 mb-1">Noir Presentation</h4>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Delivered in Kagzi Collection matte obsidian archive packaging.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'specifications' && (
            <div className="max-w-2xl">
              <h3 className="font-serif text-xl text-zinc-950 mb-4">Technical Specifications</h3>
              <div className="divide-y divide-zinc-200 border border-zinc-200 bg-white text-xs">
                {product.specifications && Object.keys(product.specifications).length > 0 ? (
                  Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} className="p-3 flex justify-between">
                      <span className="text-zinc-500 uppercase tracking-wider">{k}</span>
                      <span className="font-medium text-zinc-950">{v}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-zinc-500">
                    Standard Kagzi Collection specifications apply.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="max-w-2xl space-y-4 text-xs text-zinc-700 leading-relaxed">
              <h3 className="font-serif text-xl text-zinc-950">White-Glove Courier Protocol</h3>
              <p>
                Every parcel is inspected prior to dispatch and assigned a unique Order ID (KC-YYYY-xxxxxx) for live milestone tracking.
              </p>
              <ul className="space-y-2 list-disc list-inside pt-2">
                <li>Complimentary courier delivery on all orders exceeding ₹5,000.</li>
                <li>Standard tracked delivery arrives within 3–5 business days.</li>
                <li>30-day return window for unopened and unworn pieces.</li>
              </ul>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-8">
              <div className="p-6 bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-6 max-w-3xl">
                <div className="text-center sm:text-left">
                  <span className="font-serif text-4xl text-zinc-950 font-medium block tabular-nums">
                    {ratingDisplay.toFixed(1)}
                  </span>
                  <div className="flex justify-center sm:justify-start text-zinc-950 my-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(ratingDisplay) ? 'fill-zinc-950' : 'stroke-zinc-400'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    Based on {reviewCountDisplay} client reviews
                  </span>
                </div>

                <div className="text-xs text-zinc-600 space-y-1 max-w-sm text-center sm:text-right">
                  <p className="font-medium text-zinc-950">Direct Client Dialogue</p>
                  <p className="text-[11px] text-zinc-500">
                    Verified purchases are highlighted automatically, and our concierge team replies directly below.
                  </p>
                </div>
              </div>

              {/* Reviews List */}
              <div className="max-w-3xl space-y-4">
                {isLoadingReviews ? (
                  <p className="text-xs text-zinc-500">Loading reviews...</p>
                ) : reviews.length === 0 ? (
                  <div className="p-12 text-center bg-zinc-50 border border-zinc-200">
                    <p className="font-serif text-lg text-zinc-950 mb-1">No Reviews Yet</p>
                    <p className="text-xs text-zinc-500">
                      Be the first patron to review this piece below.
                    </p>
                  </div>
                ) : (
                  reviews.map(rev => (
                    <div key={rev.id} className="p-5 bg-white border border-zinc-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex text-zinc-950">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-zinc-950" />
                            ))}
                          </div>
                          {rev.isVerifiedPurchase && (
                            <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-950 bg-zinc-100 px-2 py-0.5 border border-zinc-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-500">
                          {new Date(rev.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      {rev.title && (
                        <h4 className="font-serif text-base text-zinc-950 font-medium">
                          {rev.title}
                        </h4>
                      )}

                      <p className="text-xs text-zinc-700 leading-relaxed">{rev.comment}</p>

                      {rev.adminReply && (
                        <div className="p-3.5 bg-zinc-50 border border-zinc-200 text-xs space-y-1">
                          <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold block">
                            Reply from {rev.repliedBy || 'Kagzi Collection'}
                          </span>
                          <p className="text-zinc-950 leading-relaxed">{rev.adminReply}</p>
                        </div>
                      )}

                      <div className="pt-2 border-t border-zinc-100 text-[11px] text-zinc-500">
                        <span>Patron: </span>
                        <strong className="text-zinc-950">{rev.userName}</strong>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Submit Review Form */}
              <div className="max-w-3xl p-6 bg-zinc-50 border border-zinc-200 space-y-4">
                <h4 className="font-serif text-xl text-zinc-950">Write a Review</h4>

                {user ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5">
                        Your Rating
                      </label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(num => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setReviewRating(num)}
                            className={`w-10 h-9 border text-xs font-medium transition-colors tabular-nums ${
                              reviewRating >= num
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-500 border-zinc-300'
                            }`}
                          >
                            {num}★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                        Review Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={reviewTitle}
                        onChange={e => setReviewTitle(e.target.value)}
                        placeholder="e.g. Exceptional finish and presentation"
                        className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                        Your Review *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={reviewComment}
                        onChange={e => setReviewComment(e.target.value)}
                        placeholder="Share your experience with craftsmanship, scent longevity, or comfort..."
                        className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="px-6 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
                    >
                      {isSubmittingReview ? 'Publishing...' : 'Publish Review'}
                    </button>
                  </form>
                ) : (
                  <div className="p-4 bg-white border border-zinc-200 text-xs text-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span>Please sign in to publish a review for this piece.</span>
                    <button
                      onClick={() => onNavigate('login')}
                      className="text-xs uppercase tracking-wider text-zinc-950 hover:underline font-medium self-start sm:self-auto"
                    >
                      Sign In &rarr;
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="border-t border-zinc-200 pt-12 space-y-6">
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 block mb-1">
              Complementary Pieces
            </span>
            <h2 className="font-serif text-2xl text-zinc-950 font-normal">
              You May Also Consider
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map(rel => (
              <ProductCard
                key={rel.id}
                product={rel}
                onSelectProduct={onSelectProduct}
                activeSalePercent={getActiveSalePercent(rel, salesCampaigns)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
