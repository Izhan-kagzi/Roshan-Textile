import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCircle2,
  Pause,
  Play,
  Instagram,
  X
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.js';
import { Reveal } from '../components/Reveal.js';
import { HeroSlide, Product, Review, SaleCampaign } from '../types.js';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { MEDIA_ASSETS, resolveMediaUrl } from '../lib/media.js';

interface HomeViewProps {
  heroSlides: HeroSlide[];
  salesCampaigns: SaleCampaign[];
  onNavigate: (view: string, param?: string) => void;
  onSelectProduct: (product: Product) => void;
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

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    id: 'fallback-1',
    type: 'image',
    mediaUrl: MEDIA_ASSETS.heroLeatherEditorial,
    eyebrow: 'Architectural Leather Edit · 2026',
    title: 'Refined Essentials',
    subtitle: 'Hand-burnished Tuscan calfskin wallets and tailored brass hardware crafted in silent proportion.',
    ctaLabel: 'Explore Collection',
    ctaRoute: 'shop',
    ctaParam: '',
    isActive: true,
    order: 1,
  },
  {
    id: 'fallback-2',
    type: 'image',
    mediaUrl: MEDIA_ASSETS.heroFragranceEditorial,
    eyebrow: 'Maison Haute Parfumerie',
    title: 'Eau Obsidienne',
    subtitle: 'Micro-batch extraits distilled in Grasse with aged Cambodian oud, smoked vetiver, and white amber.',
    ctaLabel: 'Discover Fragrance',
    ctaRoute: 'category',
    ctaParam: 'fragrance',
    isActive: true,
    order: 2,
  },
];

interface InstagramPost {
  id: string;
  image: string;
  caption: string;
  location: string;
  route: string;
  param: string;
  ctaLabel: string;
}

const INSTAGRAM_POSTS: InstagramPost[] = [
  {
    id: 'ig-1',
    image: MEDIA_ASSETS.heroLeatherEditorial,
    caption: 'Hand-burnished Tuscan calfskin cardholders and tailored brass buckles staged in morning studio light.',
    location: '14 Place Vendôme · Paris',
    route: 'category',
    param: 'mens-accessories',
    ctaLabel: 'Explore Leather Goods',
  },
  {
    id: 'ig-2',
    image: MEDIA_ASSETS.catFragrance,
    caption: 'Eau Obsidienne Extrait de Parfum — cold-macerated aged oud and white amber in architectural flacons.',
    location: 'Grasse · Distillation Atelier',
    route: 'category',
    param: 'fragrance',
    ctaLabel: 'Explore Fragrance',
  },
  {
    id: 'ig-3',
    image: MEDIA_ASSETS.editorialCraftsmanship,
    caption: 'Precision saddle-stitching and raw material inspection before final maison numbering.',
    location: 'Kagzi Workshop · Florence',
    route: 'shop',
    param: '',
    ctaLabel: 'View Full Archive',
  },
  {
    id: 'ig-4',
    image: MEDIA_ASSETS.catMensAccessories,
    caption: 'Monolith belts and slim bifold silhouettes engineered for understated daily carry.',
    location: '720 Madison Ave · New York',
    route: 'category',
    param: 'mens-accessories',
    ctaLabel: 'Shop Accessories',
  },
  {
    id: 'ig-5',
    image: MEDIA_ASSETS.heroFragranceEditorial,
    caption: 'Botanical notes of smoked vetiver, bergamot rind, and crisp cedarwood resin.',
    location: 'Maison Parfumerie · Paris',
    route: 'category',
    param: 'fragrance',
    ctaLabel: 'Discover Perfumes',
  },
  {
    id: 'ig-6',
    image: MEDIA_ASSETS.catPersonalCare,
    caption: 'Dermatologically pure organic bamboo essentials designed around calm minimalist rituals.',
    location: 'Pure Care Studio · Geneva',
    route: 'category',
    param: 'personal-care',
    ctaLabel: 'Explore Personal Care',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  heroSlides,
  salesCampaigns,
  onNavigate,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [storeReviews, setStoreReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Hero Slider state
  const slides = heroSlides.length > 0 ? heroSlides : FALLBACK_SLIDES;
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  const [videoErrored, setVideoErrored] = useState<Record<string, boolean>>({});

  // Store experience feedback & carousel state
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const [isReviewPaused, setIsReviewPaused] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [storeRating, setStoreRating] = useState(5);
  const [storeFeedback, setStoreFeedback] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [activeIgPost, setActiveIgPost] = useState<InstagramPost | null>(null);

  useEffect(() => {
    setActiveReviewIndex(0);
  }, [storeReviews.length]);

  useEffect(() => {
    if (storeReviews.length <= 1 || isReviewPaused || showReviewForm) return;
    const timer = setInterval(() => {
      setActiveReviewIndex(prev => (prev + 1) % storeReviews.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [storeReviews.length, isReviewPaused, showReviewForm]);

  useEffect(() => {
    setCurrentSlideIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isAutoplayPaused) return;
    const timer = setInterval(() => {
      setCurrentSlideIndex(prev => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length, isAutoplayPaused]);

  useEffect(() => {
    async function loadData() {
      try {
        const [prodData, revData] = await Promise.all([
          apiRequest<{ products: Product[] }>('/products?limit=24'),
          apiRequest<{ reviews: Review[] }>('/reviews?type=store'),
        ]);

        const all = prodData.products || [];
        setFeaturedProducts(all.filter(p => p.isFeatured).slice(0, 4));
        setNewArrivals(all.filter(p => p.isNewArrival).slice(0, 4));
        setStoreReviews(revData.reviews || []);
      } catch (err) {
        console.error('Home view fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  const handleStoreFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toastError('Please sign in to submit your client review.');
      return;
    }
    if (!storeFeedback.trim()) {
      toastError('Please provide your experience remarks.');
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      const res = await apiRequest<{ review: Review }>('/reviews/store', {
        method: 'POST',
        body: JSON.stringify({
          rating: storeRating,
          comment: storeFeedback.trim(),
        }),
      });
      setStoreReviews(prev => [res.review, ...prev]);
      setActiveReviewIndex(0);
      setFeedbackSubmitted(true);
      setStoreFeedback('');
      success('Thank you for sharing your Kagzi Collection experience.');
    } catch (err: any) {
      toastError(err.message || 'Failed to submit review.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'KC';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  const safeReviewIndex =
    storeReviews.length > 0 ? activeReviewIndex % storeReviews.length : 0;
  const activeReview = storeReviews[safeReviewIndex] || null;

  const activeSlide = slides[currentSlideIndex] || slides[0];
  const isVideoSlide = activeSlide.type === 'video' && !videoErrored[activeSlide.id];

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* FULL-BLEED ARCHITECTURAL HERO SLIDER (IMAGES & VIDEOS) */}
      <section className="relative w-full h-[540px] sm:h-[600px] lg:h-[640px] overflow-hidden bg-zinc-950 border-b border-zinc-200">
        {slides.map((slide, idx) => {
          const isActive = idx === currentSlideIndex;
          const showVideo = slide.type === 'video' && !videoErrored[slide.id];

          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {showVideo ? (
                <video
                  src={slide.mediaUrl}
                  poster={resolveMediaUrl(slide.posterUrl || MEDIA_ASSETS.editorialCraftsmanship)}
                  autoPlay
                  muted
                  loop
                  playsInline
                  onError={() =>
                    setVideoErrored(prev => ({ ...prev, [slide.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={resolveMediaUrl(
                    slide.type === 'video'
                      ? slide.posterUrl || MEDIA_ASSETS.editorialCraftsmanship
                      : slide.mediaUrl
                  )}
                  alt={slide.title}
                  className={`w-full h-full object-cover ${isActive ? 'animate-hero-zoom' : ''}`}
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/85 via-zinc-950/50 to-zinc-950/20" />
            </div>
          );
        })}

        {/* Hero Typography & Primary CTA Overlay */}
        <div className="relative z-20 max-w-7xl mx-auto h-full px-5 sm:px-10 lg:px-12 flex flex-col justify-end pb-20 sm:pb-20">
          <div key={activeSlide.id} className="max-w-2xl space-y-3 sm:space-y-4 animate-noir-up">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-zinc-300 block">
              {activeSlide.eyebrow}
            </span>
            <h1 className="font-serif text-3xl sm:text-6xl lg:text-7xl font-normal text-white leading-[0.98] tracking-tight text-balance">
              {activeSlide.title}
            </h1>
            {activeSlide.subtitle && (
              <p className="text-xs sm:text-base text-zinc-200 max-w-lg leading-relaxed font-light line-clamp-3 sm:line-clamp-none">
                {activeSlide.subtitle}
              </p>
            )}
            <div className="pt-2 sm:pt-3 flex flex-wrap gap-3 sm:gap-4">
              <button
                id="hero-primary-cta"
                onClick={() => onNavigate(activeSlide.ctaRoute || 'shop', activeSlide.ctaParam || '')}
                className="min-h-[44px] bg-white text-zinc-950 hover:bg-zinc-200 px-5 sm:px-8 py-3 text-[11px] sm:text-xs uppercase tracking-[0.18em] font-medium transition-all duration-200 hover:translate-y-[-1px] flex items-center gap-2 whitespace-nowrap"
              >
                <span>{activeSlide.ctaLabel || 'Explore Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('shop')}
                className="min-h-[44px] border border-white/50 text-white hover:bg-white hover:text-zinc-950 px-5 sm:px-7 py-3 text-[11px] sm:text-xs uppercase tracking-[0.18em] transition-all duration-200 whitespace-nowrap"
              >
                Shop Archive
              </button>
            </div>
          </div>

          {/* Slider Controls */}
          {slides.length > 1 && (
            <div className="absolute bottom-5 left-5 right-5 sm:left-auto sm:bottom-6 sm:right-12 flex items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-2 sm:mr-2">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setCurrentSlideIndex(idx)}
                    aria-label={`View slide ${idx + 1}`}
                    className={`h-1.5 transition-all ${
                      idx === currentSlideIndex ? 'w-8 bg-white' : 'w-3 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAutoplayPaused(p => !p)}
                  aria-label={isAutoplayPaused ? 'Play slideshow' : 'Pause slideshow'}
                  className="w-9 h-9 border border-white/30 bg-zinc-950/60 text-white hover:bg-white hover:text-zinc-950 flex items-center justify-center transition-colors"
                >
                  {isAutoplayPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() =>
                    setCurrentSlideIndex(prev => (prev - 1 + slides.length) % slides.length)
                  }
                  aria-label="Previous slide"
                  className="w-9 h-9 border border-white/30 bg-zinc-950/60 text-white hover:bg-white hover:text-zinc-950 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentSlideIndex(prev => (prev + 1) % slides.length)}
                  aria-label="Next slide"
                  className="w-9 h-9 border border-white/30 bg-zinc-950/60 text-white hover:bg-white hover:text-zinc-950 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {isVideoSlide && (
            <div className="absolute top-6 right-5 sm:right-12 text-[10px] uppercase tracking-[0.22em] text-zinc-200 border border-white/30 bg-zinc-950/60 px-3 py-1">
              Maison Film
            </div>
          )}
        </div>
      </section>

      {/* Active Sale Campaign Strip (if any active) */}
      {salesCampaigns.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border border-zinc-950 bg-zinc-50 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 block">
                Seasonal Privilege Active
              </span>
              <p className="font-serif text-lg text-zinc-950">
                {salesCampaigns[0].name} — Up to {salesCampaigns[0].discountPercent}% Reduction
              </p>
            </div>
            <button
              onClick={() => onNavigate('shop')}
              className="px-5 py-2.5 bg-zinc-950 text-white text-xs uppercase tracking-widest hover:bg-zinc-800 transition-colors self-start sm:self-auto"
            >
              Shop Sale Archive &rarr;
            </button>
          </div>
        </section>
      )}

      {/* 4-COLUMN ARCHITECTURAL SPECIALTY GRID */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-zinc-200 bg-white">
          <div
            onClick={() => onNavigate('category', 'mens-accessories')}
            className="border-b sm:border-b-0 lg:border-r border-zinc-200 p-7 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50 transition-colors"
          >
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-1.5">
                Leather Goods
              </p>
              <h3 className="text-xl font-serif text-zinc-950">Men's Accessories</h3>
            </div>
            <div className="w-full aspect-[4/5] bg-zinc-100 my-5 overflow-hidden border border-zinc-200">
              <img
                src={MEDIA_ASSETS.catMensAccessories}
                alt="Men's Leather Accessories"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-between items-center text-zinc-950">
              <span className="text-xs uppercase tracking-widest font-medium">Wallets & Belts</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          <div
            onClick={() => onNavigate('category', 'fragrance')}
            className="border-b sm:border-b-0 lg:border-r border-zinc-200 p-7 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50 transition-colors"
          >
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-1.5">
                Haute Parfumerie
              </p>
              <h3 className="text-xl font-serif text-zinc-950">Men's & Ladies' Parfum</h3>
            </div>
            <div className="w-full aspect-[4/5] bg-zinc-100 my-5 overflow-hidden border border-zinc-200">
              <img
                src={MEDIA_ASSETS.catFragrance}
                alt="Fine Fragrance"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-between items-center text-zinc-950">
              <span className="text-xs uppercase tracking-widest font-medium">Extraits & Deodorants</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          <div
            onClick={() => onNavigate('category', 'personal-care')}
            className="border-b sm:border-b-0 lg:border-r border-zinc-200 p-7 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50 transition-colors"
          >
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-1.5">
                Pure Care
              </p>
              <h3 className="text-xl font-serif text-zinc-950">Child & Adult Care</h3>
            </div>
            <div className="w-full aspect-[4/5] bg-zinc-100 my-5 overflow-hidden border border-zinc-200">
              <img
                src={MEDIA_ASSETS.catPersonalCare}
                alt="Personal Care"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-between items-center text-zinc-950">
              <span className="text-xs uppercase tracking-widest font-medium">Hypoallergenic Diapers</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          <div className="p-8 sm:p-10 flex flex-col justify-between bg-zinc-950 text-white">
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-400 block">
                Maison Standard
              </span>
              <h4 className="font-serif text-2xl sm:text-3xl leading-snug font-normal">
                Curated for Silent Architecture.
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed font-light">
                Every creation is selected for raw material purity, balanced proportions, and daily longevity across leather, fragrance, and care.
              </p>
            </div>
            <div className="pt-8 border-t border-zinc-800 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                Complimentary Dispatch
              </p>
              <p className="text-xs text-zinc-200">
                Insured white-glove courier on orders above ₹5,000.
              </p>
            </div>
          </div>
          </div>
        </section>
      </Reveal>

      {/* FEATURED CREATIONS */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 pb-4 border-b border-zinc-200">
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 block mb-1.5">
              Permanent Collection
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
              Atelier Highlights
            </h2>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="text-xs uppercase tracking-widest text-zinc-950 hover:underline mt-3 sm:mt-0 flex items-center gap-1.5 font-medium"
          >
            <span>View Full Archive</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="aspect-[4/5] bg-zinc-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                activeSalePercent={getActiveSalePercent(product, salesCampaigns)}
              />
            ))}
          </div>
        )}
        </section>
      </Reveal>

      {/* EDITORIAL CRAFTSMANSHIP BANNER */}
      <Reveal>
        <section className="bg-zinc-50 border-y border-zinc-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative aspect-[4/3] bg-zinc-200 overflow-hidden border border-zinc-200">
              <img
                src={MEDIA_ASSETS.editorialCraftsmanship}
                alt="Kagzi Collection Craftsmanship"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-4 left-4 bg-zinc-950/95 p-5 text-white max-w-xs border border-zinc-800">
                <p className="font-serif text-base italic">
                  "True luxury lives in disciplined restraint and uncompromised raw materials."
                </p>
                <span className="text-[10px] text-zinc-400 block mt-2 uppercase tracking-widest">
                  — Kagzi Collection Studio
                </span>
              </div>
            </div>

            <div className="space-y-6">
              <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 font-semibold block">
                Maison Philosophy
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950 leading-tight font-normal">
                No Compromise on Materials, Proportion, or Purity.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                From vegetable-tanned Tuscan calfskin wallets to micro-batch extraits distilled in Grasse and dermatologically pure organic bamboo diapers, every discipline shares the same exacting standard.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  'Full Traceability: Direct sourcing from European tanneries and botanical distillers.',
                  'Clinical Purity: Dermatologically certified care and IFRA-compliant perfumery.',
                  'Live Order Tracking: Unique KC order IDs with instant fulfillment milestone updates.',
                ].map((line, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span className="text-xs text-zinc-700 leading-relaxed">{line}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                <button
                  onClick={() => onNavigate('shop')}
                  className="px-8 py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors"
                >
                  Explore All Collections
                </button>
              </div>
            </div>
          </div>
          </div>
        </section>
      </Reveal>

      {/* NEW ARRIVALS */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-zinc-200">
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 block mb-1">
              Latest Releases
            </span>
            <h2 className="font-serif text-3xl text-zinc-950 font-normal">New Arrivals</h2>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="text-xs uppercase tracking-widest text-zinc-950 hover:underline mt-2 sm:mt-0 flex items-center gap-1 font-medium"
          >
            <span>Shop New Editions</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {newArrivals.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
              activeSalePercent={getActiveSalePercent(product, salesCampaigns)}
            />
          ))}
        </div>
        </section>
      </Reveal>

      {/* CLIENT REVIEWS & ADMIN REPLIES — ARCHITECTURAL TESTIMONIAL SHOWCASE */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 block mb-2 font-medium">
              Client Impressions
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal mb-2">
              Verified Reviews
            </h2>
            <p className="text-xs text-zinc-500">
              Authentic impressions shared by Kagzi Collection patrons.
            </p>
          </div>

          {!activeReview ? (
            <div className="p-12 text-center bg-zinc-50 border border-zinc-200 max-w-lg mx-auto">
              <Star className="w-8 h-8 text-zinc-400 stroke-1 mx-auto mb-3" />
              <h3 className="font-serif text-lg text-zinc-950 mb-1">No Client Reviews Yet</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Be the first patron to share your experience below.
              </p>
            </div>
          ) : (
            <div
              className="max-w-5xl mx-auto"
              onMouseEnter={() => setIsReviewPaused(true)}
              onMouseLeave={() => setIsReviewPaused(false)}
              onKeyDown={e => {
                if (storeReviews.length <= 1) return;
                if (e.key === 'ArrowLeft') {
                  setActiveReviewIndex(prev => (prev - 1 + storeReviews.length) % storeReviews.length);
                } else if (e.key === 'ArrowRight') {
                  setActiveReviewIndex(prev => (prev + 1) % storeReviews.length);
                }
              }}
              tabIndex={0}
              aria-label="Client testimonials showcase"
            >
              {/* Double Architectural Frame */}
              <div className="border border-zinc-200 bg-white p-2 sm:p-3.5">
                <div className="relative border border-zinc-200 bg-zinc-50/40 px-5 sm:px-20 lg:px-28 py-10 sm:py-16 text-center">
                  {/* Side Circular Arrows (Tablet & Desktop) */}
                  {storeReviews.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReviewIndex(
                            prev => (prev - 1 + storeReviews.length) % storeReviews.length
                          )
                        }
                        aria-label="Previous review"
                        className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setActiveReviewIndex(prev => (prev + 1) % storeReviews.length)
                        }
                        aria-label="Next review"
                        className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <div key={activeReview.id} className="animate-noir-fade">
                    {/* Top Centered Circular Emblem */}
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-zinc-400/80 bg-white mx-auto flex items-center justify-center">
                      <span className="font-serif text-lg sm:text-xl tracking-widest text-zinc-950">
                        {getInitials(activeReview.userName)}
                      </span>
                    </div>

                    {/* Centered Outlined Double Quote Mark */}
                    <div className="mt-5 mb-4 flex justify-center text-zinc-400" aria-hidden="true">
                      <svg
                        width="28"
                        height="22"
                        viewBox="0 0 28 22"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M11.5 1.5H3.5C2.39543 1.5 1.5 2.39543 1.5 3.5V10.5C1.5 11.6046 2.39543 12.5 3.5 12.5H7.5V15.5C7.5 17.5 6.2 19 4 20L4.8 21.5C9.2 20 11.5 17 11.5 12.5V1.5ZM26.5 1.5H18.5C17.3954 1.5 16.5 2.39543 16.5 3.5V10.5C16.5 11.6046 17.3954 12.5 18.5 12.5H22.5V15.5C22.5 17.5 21.2 19 19 20L19.8 21.5C24.2 20 26.5 17 26.5 12.5V1.5Z"
                          stroke="currentColor"
                          strokeWidth="1.25"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    {/* Italic Editorial Serif Quote */}
                    <blockquote className="font-serif italic text-xl sm:text-3xl lg:text-[2rem] text-zinc-950 leading-snug max-w-2xl mx-auto text-balance">
                      “{activeReview.comment}”
                    </blockquote>

                    {/* 5 Centered Stars */}
                    <div
                      className="mt-7 flex items-center justify-center gap-1.5"
                      aria-label={`${activeReview.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < activeReview.rating
                              ? 'fill-zinc-950 text-zinc-950'
                              : 'text-zinc-300'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Patron Name & Uppercase Subtitle */}
                    <div className="mt-3 space-y-1">
                      <p className="font-serif text-lg sm:text-xl font-semibold text-zinc-950">
                        {activeReview.userName}
                      </p>
                      <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-zinc-500 font-medium">
                        {activeReview.authorTitle ||
                          (activeReview.isVerifiedPurchase ? 'Verified Patron' : 'Kagzi Client')}
                      </p>
                    </div>

                    {/* Studio Admin Reply (if present) */}
                    {activeReview.adminReply && (
                      <div className="mt-6 pt-5 border-t border-zinc-200 max-w-lg mx-auto text-xs space-y-1">
                        <span className="uppercase tracking-[0.2em] text-[10px] text-zinc-500 font-semibold block">
                          Reply from {activeReview.repliedBy || 'Kagzi Collection'}
                        </span>
                        <p className="text-zinc-700 leading-relaxed">{activeReview.adminReply}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Pagination Dots & Mobile Controls */}
              {storeReviews.length > 1 && (
                <div className="mt-6 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveReviewIndex(
                        prev => (prev - 1 + storeReviews.length) % storeReviews.length
                      )
                    }
                    aria-label="Previous review"
                    className="sm:hidden w-10 h-10 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center gap-2.5" role="tablist" aria-label="Select testimonial">
                    {storeReviews.map((rev, idx) => {
                      const isActive = idx === safeReviewIndex;
                      return (
                        <button
                          key={rev.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`View review by ${rev.userName}`}
                          onClick={() => setActiveReviewIndex(idx)}
                          className="py-2 px-0.5 flex items-center justify-center focus-visible:outline-none"
                        >
                          <span
                            className={`block h-2 rounded-full transition-all duration-300 ${
                              isActive
                                ? 'w-9 bg-zinc-950'
                                : 'w-2 bg-zinc-300 hover:bg-zinc-500'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveReviewIndex(prev => (prev + 1) % storeReviews.length)
                    }
                    aria-label="Next review"
                    className="sm:hidden w-10 h-10 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Toggle / Inline Customer Review Submission */}
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowReviewForm(prev => !prev)}
              className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-xs uppercase tracking-[0.18em] transition-colors"
            >
              {showReviewForm ? 'Close Review Form' : 'Write a Client Review'}
            </button>
          </div>

          {showReviewForm && (
            <div className="mt-8 p-8 bg-zinc-50 border border-zinc-200 max-w-2xl mx-auto animate-noir-up">
              <div className="text-center mb-6">
                <h3 className="font-serif text-2xl text-zinc-950 mb-1">
                  Share Your Kagzi Collection Review
                </h3>
                <p className="text-xs text-zinc-500">
                  Your feedback helps refine our products, presentation, and client concierge.
                </p>
              </div>

              {feedbackSubmitted ? (
                <div className="p-4 bg-white border border-zinc-950 text-xs text-zinc-950 text-center">
                  Thank you. Your review has been published to the showcase above.
                </div>
              ) : user ? (
                <form onSubmit={handleStoreFeedbackSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5">
                      Rating
                    </label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setStoreRating(num)}
                          className={`w-10 h-9 border text-xs font-medium transition-colors tabular-nums ${
                            storeRating >= num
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
                    <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5">
                      Your Review
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={storeFeedback}
                      onChange={e => setStoreFeedback(e.target.value)}
                      placeholder="Share your experience with our collection, packaging, or delivery..."
                      className="w-full p-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingFeedback}
                    className="min-h-[44px] px-6 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
                  >
                    {isSubmittingFeedback ? 'Publishing...' : 'Publish Review'}
                  </button>
                </form>
              ) : (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="min-h-[44px] px-6 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors"
                  >
                    Sign In To Write a Review
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </Reveal>

      {/* INSTAGRAM SECTION AFTER REVIEWS */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-zinc-200 gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500 block mb-1.5 font-medium">
                Social Archive · @kagzicollection
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
                Seen in Silent Proportion
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setActiveIgPost(INSTAGRAM_POSTS[0])}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-xs uppercase tracking-[0.18em] transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>@kagzicollection</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {INSTAGRAM_POSTS.map((post, idx) => (
              <button
                key={post.id}
                type="button"
                onClick={() => setActiveIgPost(post)}
                className="group relative aspect-[4/5] bg-zinc-100 border border-zinc-200 hover:border-zinc-950 overflow-hidden text-left transition-colors"
                aria-label={`Inspect Instagram look ${idx + 1}: ${post.location}`}
              >
                <img
                  src={post.image}
                  alt={post.caption}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-zinc-950/0 group-hover:bg-zinc-950/55 transition-colors duration-300 flex flex-col justify-between p-3 sm:p-4">
                  <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <span className="w-8 h-8 bg-white/95 text-zinc-950 flex items-center justify-center">
                      <Instagram className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 space-y-1">
                    <span className="text-[9px] uppercase tracking-[0.2em] text-zinc-300 block">
                      {post.location}
                    </span>
                    <p className="text-[11px] text-white line-clamp-2 leading-snug font-light">
                      {post.caption}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Instagram Lookbook Lightbox Modal */}
      {activeIgPost && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-noir-fade"
          onClick={() => setActiveIgPost(null)}
        >
          <div
            className="w-full max-w-3xl bg-white border border-zinc-200 shadow-2xl grid grid-cols-1 md:grid-cols-2 overflow-hidden animate-noir-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="aspect-[4/5] bg-zinc-100 overflow-hidden">
              <img
                src={activeIgPost.image}
                alt={activeIgPost.caption}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-950">
                    <Instagram className="w-4 h-4" />
                    <span>@kagzicollection</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveIgPost(null)}
                    className="p-1 text-zinc-500 hover:text-zinc-950 transition-colors"
                    aria-label="Close Instagram view"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 block">
                  {activeIgPost.location}
                </span>

                <p className="font-serif text-xl sm:text-2xl text-zinc-950 leading-relaxed">
                  {activeIgPost.caption}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => {
                    const targetRoute = activeIgPost.route;
                    const targetParam = activeIgPost.param;
                    setActiveIgPost(null);
                    onNavigate(targetRoute, targetParam);
                  }}
                  className="w-full min-h-[44px] py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.18em] transition-colors flex items-center justify-center gap-2"
                >
                  <span>{activeIgPost.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
