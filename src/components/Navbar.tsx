import React, { useState, useEffect } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  User as UserIcon,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  ArrowRight,
  PackageCheck,
  Headphones,
  FileText,
  HelpCircle,
  Scale,
  Info,
  Mail
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useCart } from '../context/CartContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { Category } from '../types.js';
import { MEDIA_ASSETS, resolveMediaUrl } from '../lib/media.js';

interface NavbarProps {
  categories: Category[];
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
}

type MegaMenuKey = 'shop' | 'mens-accessories' | 'fragrance' | 'personal-care' | 'others' | null;

export const Navbar: React.FC<NavbarProps> = ({
  categories,
  currentView,
  onNavigate,
  onOpenSearch,
  onOpenAuth,
}) => {
  const { user, role, logout } = useAuth();
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount, setIsWishlistOpen } = useWishlist();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<MegaMenuKey>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isStaff = role === 'admin' || role === 'manager';

  const handleNavClick = (view: string, param: string = '') => {
    setActiveMegaMenu(null);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    onNavigate(view, param);
  };

  const getCategoryBySlug = (slug: string) =>
    categories.find(c => c.slug === slug);

  return (
    <div
      className="sticky top-0 z-40 w-full"
      onMouseLeave={() => setActiveMegaMenu(null)}
    >
      {/* Top Announcement Bar */}
      <div className="bg-zinc-950 text-white text-[10px] sm:text-[11px] tracking-[0.14em] uppercase py-1.5 sm:py-2 px-4 sm:px-8 border-b border-zinc-800 flex items-center justify-center">
        <span className="text-center whitespace-nowrap truncate">
          Complimentary Delivery Over ₹5,000 · Code: KAGZILUXE
        </span>
      </div>

      {/* Main Architectural Navigation Header */}
      <header
        className={`bg-white/95 backdrop-blur-md border-b transition-all duration-300 ${
          isScrolled ? 'border-zinc-300 shadow-sm' : 'border-zinc-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-2 sm:gap-4 lg:gap-8">
            {/* LEFT ZONE: Mobile Hamburger (Left on mobile) + Brand Wordmark */}
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden min-h-[44px] min-w-[40px] -ml-1.5 flex items-center justify-center text-zinc-950 hover:bg-zinc-100 transition-colors shrink-0"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('home')}
                aria-label="Kagzi Collection Home"
                className="text-left focus:outline-none whitespace-nowrap shrink-0"
              >
                <span className="font-serif text-lg sm:text-2xl lg:text-[26px] font-semibold tracking-[0.18em] sm:tracking-[0.22em] text-zinc-950 uppercase block leading-none">
                  Kagzi
                </span>
              </button>
            </div>

            {/* CENTER ZONE: Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-medium uppercase tracking-[0.15em] text-zinc-700">
              <div className="py-6" onMouseEnter={() => setActiveMegaMenu(null)}>
                <button
                  type="button"
                  onClick={() => handleNavClick('home')}
                  className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    currentView === 'home' && !activeMegaMenu
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  Home
                </button>
              </div>

              <div
                className="py-6"
                onMouseEnter={() => setActiveMegaMenu('shop')}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick('shop')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    currentView === 'shop' || activeMegaMenu === 'shop'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  <span>Shop</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>

              <div
                className="py-6"
                onMouseEnter={() => setActiveMegaMenu('mens-accessories')}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick('category', 'mens-accessories')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    activeMegaMenu === 'mens-accessories'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  <span>Leather Goods</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>

              <div
                className="py-6"
                onMouseEnter={() => setActiveMegaMenu('fragrance')}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick('category', 'fragrance')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    activeMegaMenu === 'fragrance'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  <span>Fragrance</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>

              <div
                className="py-6"
                onMouseEnter={() => setActiveMegaMenu('personal-care')}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick('category', 'personal-care')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    activeMegaMenu === 'personal-care'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  <span>Personal Care</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>

              <div className="py-6" onMouseEnter={() => setActiveMegaMenu(null)}>
                <button
                  type="button"
                  onClick={() => handleNavClick('track')}
                  className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    currentView === 'track'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  Track Order
                </button>
              </div>

              <div
                className="py-6"
                onMouseEnter={() => setActiveMegaMenu('others')}
              >
                <button
                  type="button"
                  onClick={() => setActiveMegaMenu(activeMegaMenu === 'others' ? null : 'others')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    ['about', 'contact', 'privacy', 'terms', 'faq', 'customer-care'].includes(currentView) || activeMegaMenu === 'others'
                      ? 'text-zinc-950 border-zinc-950'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-950'
                  }`}
                >
                  <span>Others</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>
            </nav>

            {/* RIGHT ZONE: Search, Wishlist, Account, Bag */}
            <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => handleNavClick('admin')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950 text-white hover:bg-zinc-800 text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 mr-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{role === 'admin' ? 'Admin' : 'Manager'}</span>
                </button>
              )}

              <button
                id="navbar-search-btn"
                type="button"
                onClick={onOpenSearch}
                className="min-h-[40px] min-w-[34px] sm:min-w-[40px] flex items-center justify-center text-zinc-950 hover:bg-zinc-100 transition-colors"
                aria-label="Search catalog"
              >
                <Search className="w-[18px] h-[18px]" />
              </button>

              <button
                id="navbar-wishlist-btn"
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                className="min-h-[40px] min-w-[34px] sm:min-w-[40px] flex items-center justify-center text-zinc-950 hover:bg-zinc-100 transition-colors relative"
                aria-label="View wishlist"
              >
                <Heart className="w-[18px] h-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-0.5 sm:right-1 bg-zinc-950 text-white text-[10px] w-4 h-4 flex items-center justify-center font-medium tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </button>

              {/* Account */}
              <div className="relative">
                <button
                  id="navbar-account-btn"
                  type="button"
                  onClick={() => {
                    if (user) {
                      setUserDropdownOpen(!userDropdownOpen);
                    } else {
                      handleNavClick('login');
                    }
                  }}
                  className="min-h-[40px] min-w-[34px] sm:min-w-[40px] px-1 sm:px-2 flex items-center justify-center gap-1.5 text-zinc-950 hover:bg-zinc-100 transition-colors"
                  aria-label="Account"
                >
                  <UserIcon className="w-[18px] h-[18px]" />
                  {user && (
                    <span className="hidden xl:inline text-xs font-medium tracking-wide whitespace-nowrap">
                      {user.name.split(' ')[0]}
                    </span>
                  )}
                </button>

                {user && userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-60 bg-white border border-zinc-200 shadow-lg p-2 space-y-1 z-50 animate-noir-dropdown"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-3 py-2 border-b border-zinc-100">
                      <span className="text-[10px] uppercase tracking-widest text-zinc-500 block">
                        Signed in ({role})
                      </span>
                      <span className="font-serif text-base text-zinc-950 font-medium block truncate">
                        {user.name}
                      </span>
                      <span className="text-[11px] text-zinc-500 block truncate">
                        {user.email}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavClick('account')}
                      className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider text-zinc-900 hover:bg-zinc-50 transition-colors"
                    >
                      My Profile & Orders
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNavClick('track')}
                      className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider text-zinc-900 hover:bg-zinc-50 transition-colors"
                    >
                      Track Shipment
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNavClick('customer-care')}
                      className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider text-zinc-900 hover:bg-zinc-50 transition-colors"
                    >
                      Customer Care
                    </button>

                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => handleNavClick('admin')}
                        className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider bg-zinc-950 text-white hover:bg-zinc-800 transition-colors font-medium"
                      >
                        Admin Dashboard
                      </button>
                    )}

                    <div className="border-t border-zinc-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider text-red-600 hover:bg-zinc-50 transition-colors"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Shopping Bag */}
              <button
                id="navbar-cart-btn"
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="min-h-[40px] min-w-[34px] sm:min-w-[40px] flex items-center justify-center text-zinc-950 hover:bg-zinc-100 transition-colors relative"
                aria-label="View shopping bag"
              >
                <ShoppingBag className="w-[18px] h-[18px]" />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-0.5 sm:right-1 bg-zinc-950 text-white text-[10px] w-4 h-4 flex items-center justify-center font-medium tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* DESKTOP ARCHITECTURAL MEGA MENU WITH IMAGES */}
        {activeMegaMenu && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-zinc-200 shadow-lg z-50 animate-noir-dropdown">
            <div className="max-w-7xl mx-auto px-8 py-8">
              {activeMegaMenu === 'shop' && (
                <div className="grid grid-cols-12 gap-8">
                  <div className="col-span-3 space-y-4 border-r border-zinc-200 pr-6">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 block">
                      Maison Departments
                    </span>
                    <ul className="space-y-2.5 text-sm">
                      <li>
                        <button
                          onClick={() => handleNavClick('shop')}
                          className="font-medium text-zinc-950 hover:underline flex items-center gap-2"
                        >
                          <span>View Complete Archive</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </li>
                      {categories.map(cat => (
                        <li key={cat.id}>
                          <button
                            onClick={() => handleNavClick('category', cat.slug)}
                            className="text-zinc-600 hover:text-zinc-950 transition-colors"
                          >
                            {cat.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="col-span-9 grid grid-cols-3 gap-6">
                    {[
                      {
                        title: "Men's Accessories",
                        sub: 'Tuscan Calfskin Wallets & Belts',
                        slug: 'mens-accessories',
                        img: MEDIA_ASSETS.catMensAccessories,
                      },
                      {
                        title: 'Haute Fragrance',
                        sub: 'Extraits de Parfum & Botanicals',
                        slug: 'fragrance',
                        img: MEDIA_ASSETS.catFragrance,
                      },
                      {
                        title: 'Pure Personal Care',
                        sub: 'Organic Bamboo & Wellness',
                        slug: 'personal-care',
                        img: MEDIA_ASSETS.catPersonalCare,
                      },
                    ].map(card => (
                      <button
                        key={card.slug}
                        onClick={() => handleNavClick('category', card.slug)}
                        className="group text-left border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors overflow-hidden"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                          <img
                            src={card.img}
                            alt={card.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="p-4">
                          <span className="font-serif text-lg text-zinc-950 block">
                            {card.title}
                          </span>
                          <span className="text-xs text-zinc-500 block mt-0.5">
                            {card.sub}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(activeMegaMenu === 'mens-accessories' ||
                activeMegaMenu === 'fragrance' ||
                activeMegaMenu === 'personal-care') && (
                <div className="grid grid-cols-12 gap-8 items-center">
                  {(() => {
                    const cat = getCategoryBySlug(activeMegaMenu);
                    const fallbackImg =
                      activeMegaMenu === 'fragrance'
                        ? MEDIA_ASSETS.catFragrance
                        : activeMegaMenu === 'personal-care'
                        ? MEDIA_ASSETS.catPersonalCare
                        : MEDIA_ASSETS.catMensAccessories;
                    const subList = cat?.subcategories || [];

                    return (
                      <>
                        <div className="col-span-4 space-y-4 border-r border-zinc-200 pr-8">
                          <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 block">
                            {cat?.name || activeMegaMenu}
                          </span>
                          <p className="text-xs text-zinc-600 leading-relaxed">
                            {cat?.description || 'Curated architectural essentials from Kagzi Collection.'}
                          </p>
                          <div className="space-y-2 pt-2">
                            <button
                              onClick={() => handleNavClick('category', activeMegaMenu)}
                              className="block text-sm font-medium text-zinc-950 hover:underline"
                            >
                              Shop All {cat?.name} &rarr;
                            </button>
                            {subList.map(sub => (
                              <button
                                key={sub.id}
                                onClick={() => handleNavClick('subcategory', sub.slug)}
                                className="block text-sm text-zinc-600 hover:text-zinc-950 transition-colors"
                              >
                                {sub.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="col-span-8 grid grid-cols-2 gap-6">
                          <button
                            onClick={() => handleNavClick('category', activeMegaMenu)}
                            className="group text-left border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors overflow-hidden"
                          >
                            <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                              <img
                                src={resolveMediaUrl(cat?.image || fallbackImg)}
                                alt={cat?.name || 'Collection'}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="p-4 flex items-center justify-between">
                              <div>
                                <span className="font-serif text-lg text-zinc-950 block">
                                  Signature {cat?.name}
                                </span>
                                <span className="text-xs text-zinc-500">
                                  Permanent Collection
                                </span>
                              </div>
                              <ArrowRight className="w-4 h-4 text-zinc-950" />
                            </div>
                          </button>

                          <button
                            onClick={() => handleNavClick('shop')}
                            className="group text-left border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors overflow-hidden"
                          >
                            <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                              <img
                                src={
                                  activeMegaMenu === 'fragrance'
                                    ? MEDIA_ASSETS.heroFragranceEditorial
                                    : activeMegaMenu === 'mens-accessories'
                                    ? MEDIA_ASSETS.heroLeatherEditorial
                                    : MEDIA_ASSETS.editorialCraftsmanship
                                }
                                alt="Atelier Edit"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="p-4 flex items-center justify-between">
                              <div>
                                <span className="font-serif text-lg text-zinc-950 block">
                                  Atelier Seasonal Edit
                                </span>
                                <span className="text-xs text-zinc-500">
                                  Explore New Arrivals
                                </span>
                              </div>
                              <ArrowRight className="w-4 h-4 text-zinc-950" />
                            </div>
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {activeMegaMenu === 'others' && (
                <div className="grid grid-cols-12 gap-8 items-center">
                  <div className="col-span-7 grid grid-cols-2 gap-3.5">
                    <button
                      onClick={() => handleNavClick('about')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <Info className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        About Us
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        Maison heritage, ateliers, and craftsmanship standards.
                      </span>
                    </button>

                    <button
                      onClick={() => handleNavClick('contact')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <Mail className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        Contact Us
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        Boutique salons, direct phone, and concierge inquiry form.
                      </span>
                    </button>

                    <button
                      onClick={() => handleNavClick('customer-care')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <Headphones className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        Customer Care
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        Submit an inquiry or complaint and view concierge replies.
                      </span>
                    </button>

                    <button
                      onClick={() => handleNavClick('faq')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <HelpCircle className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        FAQ & Ask Admins
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        Read answers or ask a question directly to our admins.
                      </span>
                    </button>

                    <button
                      onClick={() => handleNavClick('privacy')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <FileText className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        Privacy Policy
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        Client record stewardship and transaction confidentiality.
                      </span>
                    </button>

                    <button
                      onClick={() => handleNavClick('terms')}
                      className="text-left p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-950 transition-colors space-y-1.5"
                    >
                      <Scale className="w-4 h-4 text-zinc-950" />
                      <span className="font-serif text-lg text-zinc-950 block">
                        Terms & Conditions
                      </span>
                      <span className="text-xs text-zinc-600 block">
                        INR pricing, 30-day returns, and authenticity guarantees.
                      </span>
                    </button>
                  </div>

                  <div className="col-span-5 border border-zinc-200 bg-zinc-50 overflow-hidden">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={MEDIA_ASSETS.editorialCraftsmanship}
                        alt="Kagzi Collection Concierge"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="p-5 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                          Kagzi Concierge Desk
                        </span>
                        <span className="font-serif text-lg text-zinc-950 block">
                          Private Client Assistance
                        </span>
                      </div>
                      <button
                        onClick={() => handleNavClick('contact')}
                        className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider hover:bg-zinc-800 transition-colors"
                      >
                        Contact Us
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MOBILE DRAWER MENU */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-zinc-200 px-5 py-6 space-y-6 max-h-[80vh] overflow-y-auto animate-noir-dropdown">
            {isStaff && (
              <button
                onClick={() => handleNavClick('admin')}
                className="w-full p-3 bg-zinc-950 text-white flex items-center justify-between text-xs uppercase tracking-wider"
              >
                <span>Open {role === 'admin' ? 'Admin' : 'Manager'} Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-semibold block mb-2">
                Navigation
              </span>
              <button
                onClick={() => handleNavClick('home')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200"
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick('shop')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200"
              >
                Shop All Archive
              </button>
              <button
                onClick={() => handleNavClick('category', 'mens-accessories')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200"
              >
                Leather Goods
              </button>
              <button
                onClick={() => handleNavClick('category', 'fragrance')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200"
              >
                Fragrance
              </button>
              <button
                onClick={() => handleNavClick('category', 'personal-care')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200"
              >
                Personal Care
              </button>
              <button
                onClick={() => handleNavClick('track')}
                className="w-full text-left py-2.5 font-serif text-lg text-zinc-950 border-b border-zinc-200 flex items-center justify-between"
              >
                <span>Track Order</span>
                <PackageCheck className="w-4 h-4 text-zinc-500" />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-semibold block mb-2">
                Others
              </span>
              <button
                onClick={() => handleNavClick('about')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                About Us
              </button>
              <button
                onClick={() => handleNavClick('contact')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                Contact Us
              </button>
              <button
                onClick={() => handleNavClick('customer-care')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                Customer Care
              </button>
              <button
                onClick={() => handleNavClick('faq')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                FAQ
              </button>
              <button
                onClick={() => handleNavClick('privacy')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                Privacy Policy
              </button>
              <button
                onClick={() => handleNavClick('terms')}
                className="w-full text-left py-2 text-xs uppercase tracking-wider text-zinc-800 border-b border-zinc-100"
              >
                Terms & Conditions
              </button>
            </div>

            <div className="pt-2 space-y-2">
              {user ? (
                <button
                  onClick={() => handleNavClick('account')}
                  className="w-full min-h-[44px] py-3 bg-zinc-950 text-white text-xs uppercase tracking-widest"
                >
                  Account ({user.name})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleNavClick('login')}
                    className="w-full min-h-[44px] py-3 bg-zinc-950 text-white text-xs uppercase tracking-widest"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => handleNavClick('register')}
                    className="w-full min-h-[44px] py-3 border border-zinc-950 text-zinc-950 text-xs uppercase tracking-widest"
                  >
                    Create Account
                  </button>
                </div>
              )}
              <button
                onClick={() => handleNavClick('admin')}
                className="w-full min-h-[44px] py-2.5 border border-zinc-300 text-zinc-950 text-xs uppercase tracking-widest"
              >
                Admin Portal
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
};
