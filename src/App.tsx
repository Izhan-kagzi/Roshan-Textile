import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './context/ThemeContext.js';
import { ToastProvider } from './context/ToastContext.js';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { CartProvider } from './context/CartContext.js';
import { WishlistProvider } from './context/WishlistContext.js';

import { Navbar } from './components/Navbar.js';
import { Footer } from './components/Footer.js';
import { CartDrawer } from './components/CartDrawer.js';
import { WishlistDrawer } from './components/WishlistDrawer.js';
import { SearchModal } from './components/SearchModal.js';
import { MaintenanceScreen } from './components/MaintenanceScreen.js';
import { NewsletterModal } from './components/NewsletterModal.js';

import { HomeView } from './views/HomeView.js';
import { ProductListingView } from './views/ProductListingView.js';
import { ProductDetailView } from './views/ProductDetailView.js';
import { OrderTrackingView } from './views/OrderTrackingView.js';
import { CheckoutView } from './views/CheckoutView.js';
import { AccountView } from './views/AccountView.js';
import { InfoPagesView, InfoPageType } from './views/InfoPagesView.js';
import { AuthPageView } from './views/AuthPageView.js';
import { AdminDashboard } from './views/admin/AdminDashboard.js';

import {
  Product,
  Category,
  Brand,
  HeroSlide,
  SaleCampaign,
  MaintenanceConfig
} from './types.js';
import { apiRequest } from './lib/api.js';

function MainApp() {
  const [currentView, setCurrentView] = useState<string>('home');
  const [routeParam, setRouteParam] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [salesCampaigns, setSalesCampaigns] = useState<SaleCampaign[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    message: '',
    endsAt: null,
    updatedAt: '',
  });

  const { role } = useAuth();

  const loadStorefrontMetadata = useCallback(async () => {
    try {
      const [catData, brandData, configData] = await Promise.all([
        apiRequest<{ categories: Category[] }>('/categories'),
        apiRequest<{ brands: Brand[] }>('/brands'),
        apiRequest<{
          heroSlides: HeroSlide[];
          salesCampaigns: SaleCampaign[];
          maintenance: MaintenanceConfig;
        }>('/storefront/config'),
      ]);
      setCategories(catData.categories || []);
      setBrands(brandData.brands || []);
      setHeroSlides(configData.heroSlides || []);
      setSalesCampaigns(configData.salesCampaigns || []);
      if (configData.maintenance) {
        setMaintenance(configData.maintenance);
      }
    } catch (err) {
      console.error('Failed to load storefront config:', err);
    }
  }, []);

  // Load initial catalog & storefront configuration
  useEffect(() => {
    loadStorefrontMetadata();
  }, [loadStorefrontMetadata]);

  // Register unique visitor ping once per browser session
  useEffect(() => {
    try {
      let sid = sessionStorage.getItem('kagzi_visitor_sid');
      if (!sid) {
        sid = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('kagzi_visitor_sid', sid);
      }
      apiRequest('/storefront/visit', {
        method: 'POST',
        body: JSON.stringify({ sessionId: sid }),
      }).catch(() => {});
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Automatically clear maintenance mode when countdown expires
  useEffect(() => {
    if (!maintenance.enabled || !maintenance.endsAt) return;
    const msUntilEnd = new Date(maintenance.endsAt).getTime() - Date.now();
    if (msUntilEnd <= 0) {
      loadStorefrontMetadata();
      return;
    }
    const timer = setTimeout(() => {
      loadStorefrontMetadata();
    }, Math.min(msUntilEnd + 500, 2147483647));
    return () => clearTimeout(timer);
  }, [maintenance.enabled, maintenance.endsAt, loadStorefrontMetadata]);

  const navigateTo = (view: string, param: string = '') => {
    setCurrentView(view);
    setRouteParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProductBySlug = async (slugOrId: string) => {
    try {
      const data = await apiRequest<{ product: Product }>(
        `/products/${encodeURIComponent(slugOrId)}`
      );
      if (data.product) {
        handleSelectProduct(data.product);
      }
    } catch (err) {
      console.error('Failed to fetch searched product:', err);
    }
  };

  const handleInstantBuy = () => {
    setCurrentView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated Login & Create Account pages (no Navbar, no Footer)
  if (currentView === 'login' || currentView === 'register') {
    return (
      <AuthPageView
        initialMode={currentView}
        onBackToStore={() => navigateTo('home')}
        onAuthSuccess={signedInRole => {
          if (signedInRole === 'admin' || signedInRole === 'manager') {
            navigateTo('admin');
          } else {
            navigateTo('account');
          }
        }}
      />
    );
  }

  // Admin / Manager Dashboard route
  if (currentView === 'admin') {
    return (
      <AdminDashboard
        onBackToStore={() => {
          loadStorefrontMetadata();
          navigateTo('home');
        }}
        onStorefrontRefresh={loadStorefrontMetadata}
      />
    );
  }

  // Maintenance Gate for public visitors when enabled
  if (maintenance.enabled && role !== 'admin') {
    return (
      <MaintenanceScreen
        config={maintenance}
        onAdminLoginClick={() => navigateTo('admin')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-950 font-sans overflow-x-clip selection:bg-zinc-950 selection:text-white">
      <Navbar
        categories={categories}
        currentView={currentView}
        onNavigate={navigateTo}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAuth={() => navigateTo('login')}
      />

      <main key={`${currentView}-${routeParam}`} className="flex-grow animate-noir-fade">
        {currentView === 'home' && (
          <HomeView
            heroSlides={heroSlides}
            salesCampaigns={salesCampaigns}
            onNavigate={navigateTo}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {(currentView === 'shop' ||
          currentView === 'category' ||
          currentView === 'subcategory' ||
          (currentView === 'product-detail' && !selectedProduct)) && (
          <ProductListingView
            initialCategory={currentView === 'category' ? routeParam : 'all'}
            initialSubcategory={currentView === 'subcategory' ? routeParam : 'all'}
            categories={categories}
            brands={brands}
            salesCampaigns={salesCampaigns}
            onSelectProduct={handleSelectProduct}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'product-detail' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            salesCampaigns={salesCampaigns}
            onNavigate={navigateTo}
            onSelectProduct={handleSelectProduct}
            onInstantBuy={handleInstantBuy}
          />
        )}

        {currentView === 'track' && (
          <OrderTrackingView
            initialOrderNumber={routeParam}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'checkout' && <CheckoutView onNavigate={navigateTo} />}

        {currentView === 'account' && (
          <AccountView
            onNavigate={navigateTo}
            onOpenAuth={() => navigateTo('login')}
          />
        )}

        {(currentView === 'about' ||
          currentView === 'contact' ||
          currentView === 'privacy' ||
          currentView === 'terms' ||
          currentView === 'faq' ||
          currentView === 'customer-care') && (
          <InfoPagesView
            page={currentView as InfoPageType}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} />

      <CartDrawer onCheckout={() => navigateTo('checkout')} />

      <WishlistDrawer onSelectProduct={handleSelectProduct} />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={handleSelectProductBySlug}
        onSelectCategory={catSlug => {
          const isTopCategory = categories.some(c => c.slug === catSlug);
          navigateTo(isTopCategory ? 'category' : 'subcategory', catSlug);
        }}
      />

      <NewsletterModal />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <MainApp />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
