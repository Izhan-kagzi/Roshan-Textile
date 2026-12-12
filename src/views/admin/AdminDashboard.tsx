import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Package,
  Layers,
  Users,
  ShoppingBag,
  ShieldCheck,
  Search,
  Plus,
  Trash2,
  Edit2,
  XCircle,
  TrendingUp,
  IndianRupee,
  Eye,
  Lock,
  MessageSquare,
  Download,
  Film,
  Tag,
  Percent,
  Headphones,
  HelpCircle,
  Wrench,
  Clock,
  Send,
  X,
  LogOut,
  Save
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useToast } from '../../context/ToastContext.js';
import { apiRequest, getAuthToken, API_BASE } from '../../lib/api.js';
import {
  Product,
  Category,
  Brand,
  Order,
  OrderStatus,
  Manager,
  ManagerPermissions,
  Review,
  HeroSlide,
  Coupon,
  SaleCampaign,
  CustomerCareTicket,
  FaqItem,
  MaintenanceConfig,
  ProductPerformance
} from '../../types.js';
import { MEDIA_ASSETS, resolveMediaUrl } from '../../lib/media.js';
import { formatINR } from '../../lib/currency.js';
import { MediaDropzone } from '../../components/MediaDropzone.js';

interface AdminDashboardProps {
  onBackToStore: () => void;
  onStorefrontRefresh?: () => void;
}

type AdminTab =
  | 'overview'
  | 'performance'
  | 'orders'
  | 'cancellations'
  | 'products'
  | 'categories'
  | 'hero'
  | 'promotions'
  | 'care'
  | 'faqs'
  | 'reviews'
  | 'maintenance'
  | 'inventory'
  | 'customers'
  | 'managers';

const STATUS_OPTIONS: OrderStatus[] = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStore,
  onStorefrontRefresh,
}) => {
  const { user, role, login, logout } = useAuth();
  const { success, error: toastError } = useToast();

  // Admin Sign-In Gate state
  const [loginEmail, setLoginEmail] = useState('admin@kagzicollection.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Overview & Sales Analytics
  const [metrics, setMetrics] = useState<any>(null);
  const [chartData, setChartData] = useState<{ label: string; revenue: number; orders: number }[]>([]);
  const [visitorHistory, setVisitorHistory] = useState<{ date: string; visits: number }[]>([]);
  const [salesPeriod, setSalesPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [isExporting, setIsExporting] = useState<string | null>(null);

  // Product Performance
  const [performance, setPerformance] = useState<ProductPerformance[]>([]);

  // Orders & Tracking Edits
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [editingTrackingOrderId, setEditingTrackingOrderId] = useState<string | null>(null);
  const [trackingForm, setTrackingForm] = useState<{ carrier: string; trackingNumber: string }>({
    carrier: '',
    trackingNumber: '',
  });

  // Catalog: Products, Categories, Brands
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [productSearch, setProductSearch] = useState('');

  // Product Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<Partial<Product>>({
    name: '',
    brand: 'Kagzi Collection Atelier',
    categoryId: 'cat-mens-accessories',
    subcategoryId: 'sub-mens-wallets',
    price: 12500,
    discountPrice: undefined,
    stock: 25,
    description: '',
    images: [],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
  });

  // Category Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');

  // Hero Slides
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [isHeroModalOpen, setIsHeroModalOpen] = useState(false);
  const [editingHero, setEditingHero] = useState<HeroSlide | null>(null);
  const [heroForm, setHeroForm] = useState<Partial<HeroSlide>>({
    type: 'image',
    mediaUrl: '',
    posterUrl: '',
    eyebrow: 'Kagzi Collection · 2026',
    title: '',
    subtitle: '',
    ctaLabel: 'Explore Collection',
    ctaRoute: 'shop',
    ctaParam: '',
    isActive: true,
  });

  // Sales Campaigns & Coupons
  const [salesCampaigns, setSalesCampaigns] = useState<SaleCampaign[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [saleForm, setSaleForm] = useState({
    name: '',
    description: '',
    discountPercent: 15,
    targetType: 'all' as 'all' | 'category' | 'product',
    targetId: '',
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    isActive: true,
  });

  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountPercent: 10,
    minOrderAmount: 0,
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    isActive: true,
  });

  // Customer Care Tickets
  const [careTickets, setCareTickets] = useState<CustomerCareTicket[]>([]);
  const [careFilter, setCareFilter] = useState<'all' | 'Open' | 'In Progress' | 'Resolved'>('all');
  const [careReplies, setCareReplies] = useState<Record<string, string>>({});
  const [careStatuses, setCareStatuses] = useState<Record<string, 'Open' | 'In Progress' | 'Resolved'>>({});

  // Interactive FAQs & Client Questions
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [faqFilter, setFaqFilter] = useState<'all' | 'Pending' | 'Answered'>('all');
  const [faqReplies, setFaqReplies] = useState<Record<string, string>>({});

  // Reviews & Admin Replies
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewReplies, setReviewReplies] = useState<Record<string, string>>({});

  // Maintenance Mode
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    message: 'Kagzi Collection is currently curating the next seasonal archive.',
    endsAt: null,
    updatedAt: new Date().toISOString(),
  });
  const [maintDurationMins, setMaintDurationMins] = useState<number>(60);
  const [maintCustomEndsAt, setMaintCustomEndsAt] = useState<string>('');
  const [maintMessage, setMaintMessage] = useState<string>('');
  const [maintCountdown, setMaintCountdown] = useState<string>('');

  // Customers & Managers
  const [customers, setCustomers] = useState<any[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [managerForm, setManagerForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    permissions: {
      canViewProducts: true,
      canAddProducts: true,
      canEditProducts: true,
      canViewOrders: true,
      canUpdateOrderStatus: true,
      canViewInventory: true,
      canApproveCancellations: false,
      canDeleteReviews: false,
    },
  });

  // Confirmation Modal State (replaces native confirm() blocked inside iframes)
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const isStaff = !!user && (role === 'admin' || role === 'manager');
  const isAdmin = role === 'admin';

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest(`/admin/dashboard?period=${salesPeriod}`);
      setMetrics(data.metrics);
      setChartData(data.chartData || []);
      setVisitorHistory(data.visitorHistory || []);
    } catch (err) {
      console.error('Failed to load admin overview:', err);
    }
  }, [salesPeriod]);

  const loadOrders = useCallback(async () => {
    try {
      const data = await apiRequest<{ orders: Order[] }>('/orders');
      setOrders(data.orders || []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [pData, cData, bData] = await Promise.all([
        apiRequest<{ products: Product[] }>('/products?limit=150&includeInactive=true'),
        apiRequest<{ categories: Category[] }>('/categories?includeInactive=true'),
        apiRequest<{ brands: Brand[] }>('/brands'),
      ]);
      setProducts(pData.products || []);
      setCategories(cData.categories || []);
      setBrands(bData.brands || []);
    } catch (err) {
      console.error('Failed to load catalog:', err);
    }
  }, []);

  const loadPerformance = async () => {
    try {
      const data = await apiRequest<{ performance: ProductPerformance[] }>('/admin/products/performance');
      setPerformance(data.performance || []);
    } catch (err) {
      console.error('Failed to load product performance:', err);
    }
  };

  const loadHeroSlides = async () => {
    try {
      const data = await apiRequest<{ heroSlides: HeroSlide[] }>('/admin/hero');
      setHeroSlides(data.heroSlides || []);
    } catch (err) {
      console.error('Failed to load hero slides:', err);
    }
  };

  const loadPromotions = async () => {
    try {
      const [sData, cData] = await Promise.all([
        apiRequest<{ salesCampaigns: SaleCampaign[] }>('/admin/sales'),
        apiRequest<{ coupons: Coupon[] }>('/admin/coupons'),
      ]);
      setSalesCampaigns(sData.salesCampaigns || []);
      setCoupons(cData.coupons || []);
    } catch (err) {
      console.error('Failed to load promotions:', err);
    }
  };

  const loadCareTickets = async () => {
    try {
      const data = await apiRequest<{ tickets: CustomerCareTicket[] }>('/admin/care');
      setCareTickets(data.tickets || []);
    } catch (err) {
      console.error('Failed to load customer care tickets:', err);
    }
  };

  const loadFaqs = useCallback(async () => {
    try {
      const data = await apiRequest<{ faqs: FaqItem[] }>('/faqs');
      setFaqs(data.faqs || []);
    } catch (err) {
      console.error('Failed to load FAQs:', err);
    }
  }, []);

  const loadReviews = async () => {
    try {
      const data = await apiRequest<{ reviews: Review[] }>('/reviews');
      setReviews(data.reviews || []);
    } catch (err) {
      console.error('Failed to load reviews:', err);
    }
  };

  const loadMaintenance = async () => {
    try {
      const data = await apiRequest<{ maintenance: MaintenanceConfig }>('/admin/maintenance');
      if (data.maintenance) {
        setMaintenance(data.maintenance);
        setMaintMessage(data.maintenance.message || '');
      }
    } catch (err) {
      console.error('Failed to load maintenance config:', err);
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await apiRequest('/admin/customers');
      setCustomers(data.customers || []);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const loadManagers = async () => {
    try {
      const data = await apiRequest('/admin/managers');
      setManagers(data.managers || []);
    } catch (err) {
      console.error('Failed to load managers:', err);
    }
  };

  useEffect(() => {
    if (!isStaff) return;
    loadOverview();
    loadOrders();
    loadCatalog();
    loadMaintenance();
    loadFaqs();
  }, [isStaff, loadOverview, loadOrders, loadCatalog, loadFaqs]);

  useEffect(() => {
    if (!isStaff) return;
    if (activeTab === 'performance') loadPerformance();
    if (activeTab === 'hero') loadHeroSlides();
    if (activeTab === 'promotions') loadPromotions();
    if (activeTab === 'care') loadCareTickets();
    if (activeTab === 'faqs') loadFaqs();
    if (activeTab === 'reviews') loadReviews();
    if (activeTab === 'maintenance') loadMaintenance();
    if (activeTab === 'customers') loadCustomers();
    if (activeTab === 'managers' && isAdmin) loadManagers();
  }, [activeTab, isStaff, isAdmin, loadFaqs]);

  // Maintenance live preview countdown
  useEffect(() => {
    if (!maintenance.enabled || !maintenance.endsAt) {
      setMaintCountdown('');
      return;
    }
    const tick = () => {
      const diff = Math.max(0, new Date(maintenance.endsAt!).getTime() - Date.now());
      if (diff === 0) {
        setMaintCountdown('Timer Elapsed');
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setMaintCountdown(
        `${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(2, '0')}m : ${String(secs).padStart(2, '0')}s`
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [maintenance.enabled, maintenance.endsAt]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      const signedInRole = await login(loginEmail, loginPassword);
      if (signedInRole !== 'admin' && signedInRole !== 'manager') {
        toastError('This portal requires administrator or manager privileges.');
      }
      setLoginPassword('');
    } catch {
      // handled in AuthContext
    } finally {
      setIsLoggingIn(false);
    }
  };

  // CSV Download with Bearer Token
  const handleDownloadSalesReport = async (period: 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    setIsExporting(period);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/admin/sales/export?period=${period}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to generate CSV report.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `kagzi-collection-sales-${period}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      success(`Downloaded ${period} sales CSV report.`);
    } catch (err: any) {
      toastError(err.message || 'Export failed.');
    } finally {
      setIsExporting(null);
    }
  };

  // Order Status & Live Tracking Updates
  const handleOrderStatusUpdate = async (
    orderId: string,
    newStatus: OrderStatus,
    carrier?: string,
    trackingNumber?: string
  ) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus, carrier, trackingNumber }),
      });
      success(`Order updated live to "${newStatus}".`);
      setEditingTrackingOrderId(null);
      loadOrders();
      loadOverview();
    } catch (err: any) {
      toastError(err.message || 'Failed to update order.');
    }
  };

  const handleCancellationDecision = async (orderId: string, decision: 'Approved' | 'Rejected') => {
    try {
      const res = await apiRequest(`/orders/${orderId}/cancellation-decision`, {
        method: 'PUT',
        body: JSON.stringify({
          decision,
          decisionReason: decision === 'Approved' ? 'Approved by administration' : 'Already prepared for dispatch',
        }),
      });
      success(res.message);
      loadOrders();
      loadOverview();
    } catch (err: any) {
      toastError(err.message || 'Action denied.');
    }
  };

  // Product CRUD
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.images || productForm.images.length === 0) {
      toastError('Please upload at least one product photo from your computer.');
      return;
    }
    try {
      if (editingProduct) {
        await apiRequest(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(productForm),
        });
        success(`Updated "${productForm.name}".`);
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(productForm),
        });
        success(`Created "${productForm.name}".`);
      }
      setIsProductModalOpen(false);
      setEditingProduct(null);
      loadCatalog();
      loadOverview();
    } catch (err: any) {
      toastError(err.message || 'Failed to save product.');
    }
  };

  const handleDeleteProduct = (id: string) => {
    setConfirmAction({
      title: 'Remove Product',
      message: 'Are you sure you want to permanently remove this piece from the Kagzi Collection catalog?',
      confirmLabel: 'Remove Product',
      onConfirm: async () => {
        try {
          await apiRequest(`/products/${id}`, { method: 'DELETE' });
          success('Product deleted.');
          loadCatalog();
          loadOverview();
        } catch (err: any) {
          toastError(err.message || 'Permission denied.');
        }
      },
    });
  };

  // Category CRUD
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catImage) {
      toastError('Please upload a category photo from your computer.');
      return;
    }
    try {
      if (editingCategory) {
        await apiRequest(`/categories/${editingCategory.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name: catName, description: catDesc, image: catImage }),
        });
        success(`Category "${catName}" updated.`);
      } else {
        await apiRequest('/categories', {
          method: 'POST',
          body: JSON.stringify({ name: catName, description: catDesc, image: catImage }),
        });
        success(`Category "${catName}" created.`);
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      setCatName('');
      setCatDesc('');
      loadCatalog();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to save category.');
    }
  };

  const handleDeleteCategory = (id: string) => {
    setConfirmAction({
      title: 'Delete Category',
      message: 'Are you sure you want to delete this department from the storefront?',
      confirmLabel: 'Delete Category',
      onConfirm: async () => {
        try {
          await apiRequest(`/categories/${id}`, { method: 'DELETE' });
          success('Category deleted.');
          loadCatalog();
          onStorefrontRefresh?.();
        } catch (err: any) {
          toastError(err.message || 'Failed to delete category.');
        }
      },
    });
  };

  // Hero Media CRUD
  const handleSaveHeroSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroForm.mediaUrl) {
      toastError(
        heroForm.type === 'video'
          ? 'Please upload a hero video file from your computer.'
          : 'Please upload a hero slide photo from your computer.'
      );
      return;
    }
    try {
      if (editingHero) {
        await apiRequest(`/admin/hero/${editingHero.id}`, {
          method: 'PUT',
          body: JSON.stringify(heroForm),
        });
        success('Hero slide updated.');
      } else {
        await apiRequest('/admin/hero', {
          method: 'POST',
          body: JSON.stringify(heroForm),
        });
        success('Hero slide added.');
      }
      setIsHeroModalOpen(false);
      setEditingHero(null);
      loadHeroSlides();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to save hero slide.');
    }
  };

  const handleToggleHeroActive = async (slide: HeroSlide) => {
    try {
      await apiRequest(`/admin/hero/${slide.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !slide.isActive }),
      });
      success(`Hero slide ${!slide.isActive ? 'activated' : 'paused'}.`);
      loadHeroSlides();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to toggle hero slide.');
    }
  };

  const handleDeleteHeroSlide = (id: string) => {
    setConfirmAction({
      title: 'Delete Hero Slide',
      message: 'Remove this image or video slide from the storefront hero carousel?',
      confirmLabel: 'Delete Slide',
      onConfirm: async () => {
        try {
          await apiRequest(`/admin/hero/${id}`, { method: 'DELETE' });
          success('Hero slide removed.');
          loadHeroSlides();
          onStorefrontRefresh?.();
        } catch (err: any) {
          toastError(err.message || 'Failed to remove hero slide.');
        }
      },
    });
  };

  // Sales Campaigns CRUD
  const handleSaveSale = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/sales', {
        method: 'POST',
        body: JSON.stringify(saleForm),
      });
      success(`Sale campaign "${saleForm.name}" created.`);
      setIsSaleModalOpen(false);
      loadPromotions();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to create sale campaign.');
    }
  };

  const handleToggleSale = async (sale: SaleCampaign) => {
    try {
      await apiRequest(`/admin/sales/${sale.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !sale.isActive }),
      });
      success(`Campaign "${sale.name}" ${!sale.isActive ? 'enabled' : 'disabled'}.`);
      loadPromotions();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to update campaign.');
    }
  };

  const handleDeleteSale = async (id: string) => {
    try {
      await apiRequest(`/admin/sales/${id}`, { method: 'DELETE' });
      success('Sale campaign deleted.');
      loadPromotions();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to delete sale campaign.');
    }
  };

  // Coupons CRUD
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCoupon) {
        await apiRequest(`/admin/coupons/${editingCoupon.id}`, {
          method: 'PUT',
          body: JSON.stringify(couponForm),
        });
        success(`Coupon ${couponForm.code.toUpperCase()} updated.`);
      } else {
        await apiRequest('/admin/coupons', {
          method: 'POST',
          body: JSON.stringify(couponForm),
        });
        success(`Coupon ${couponForm.code.toUpperCase()} created.`);
      }
      setIsCouponModalOpen(false);
      setEditingCoupon(null);
      loadPromotions();
    } catch (err: any) {
      toastError(err.message || 'Failed to save coupon.');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await apiRequest(`/admin/coupons/${id}`, { method: 'DELETE' });
      success('Coupon deleted.');
      loadPromotions();
    } catch (err: any) {
      toastError(err.message || 'Failed to delete coupon.');
    }
  };

  // Customer Care Reply
  const handleCareReplySubmit = async (ticket: CustomerCareTicket) => {
    const replyText = careReplies[ticket.id] ?? ticket.adminReply ?? '';
    if (!replyText.trim()) {
      toastError('Please write a response before sending.');
      return;
    }
    const nextStatus = careStatuses[ticket.id] || 'Resolved';
    try {
      const res = await apiRequest(`/admin/care/${ticket.id}/reply`, {
        method: 'PUT',
        body: JSON.stringify({ adminReply: replyText, status: nextStatus }),
      });
      success(res.message || 'Reply sent.');
      loadCareTickets();
      loadOverview();
    } catch (err: any) {
      toastError(err.message || 'Failed to send reply.');
    }
  };

  // FAQ Reply & Delete
  const handleFaqReplySubmit = async (faq: FaqItem) => {
    const answerText = faqReplies[faq.id] ?? faq.answer ?? '';
    if (!answerText.trim() || answerText.trim().length < 2) {
      toastError('Please write an answer before publishing.');
      return;
    }
    try {
      const res = await apiRequest<{ faq: FaqItem; message: string }>(`/faqs/${faq.id}/reply`, {
        method: 'PUT',
        body: JSON.stringify({ answer: answerText.trim() }),
      });
      success(res.message || 'FAQ answer published.');
      loadFaqs();
      loadOverview();
    } catch (err: any) {
      toastError(err.message || 'Failed to publish FAQ answer.');
    }
  };

  const handleDeleteFaq = (faqId: string) => {
    setConfirmAction({
      title: 'Delete FAQ Question',
      message: 'Remove this question and answer permanently from the FAQ knowledge base?',
      confirmLabel: 'Delete Question',
      onConfirm: async () => {
        try {
          await apiRequest(`/faqs/${faqId}`, { method: 'DELETE' });
          success('FAQ entry deleted.');
          loadFaqs();
          loadOverview();
        } catch (err: any) {
          toastError(err.message || 'Failed to delete FAQ entry.');
        }
      },
    });
  };

  // Review Admin Reply & Delete
  const handleReviewReplySubmit = async (rev: Review) => {
    const replyText = reviewReplies[rev.id] ?? rev.adminReply ?? '';
    if (!replyText.trim()) {
      toastError('Please enter a reply.');
      return;
    }
    try {
      await apiRequest(`/reviews/${rev.id}/reply`, {
        method: 'PUT',
        body: JSON.stringify({ adminReply: replyText }),
      });
      success('Admin reply published to review.');
      loadReviews();
    } catch (err: any) {
      toastError(err.message || 'Failed to reply to review.');
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    setConfirmAction({
      title: 'Delete Client Review',
      message: 'Permanently delete this customer review from the storefront?',
      confirmLabel: 'Delete Review',
      onConfirm: async () => {
        try {
          await apiRequest(`/reviews/${reviewId}`, { method: 'DELETE' });
          success('Review deleted.');
          loadReviews();
        } catch (err: any) {
          toastError(err.message || 'Permission denied.');
        }
      },
    });
  };

  // Maintenance Mode Update
  const handleSaveMaintenance = async (enabledState: boolean) => {
    try {
      const payload: any = {
        enabled: enabledState,
        message: maintMessage,
      };
      if (enabledState) {
        if (maintCustomEndsAt) {
          payload.endsAt = new Date(maintCustomEndsAt).toISOString();
        } else {
          payload.durationMinutes = maintDurationMins;
        }
      }
      const res = await apiRequest<{ maintenance: MaintenanceConfig; message: string }>(
        '/admin/maintenance',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      setMaintenance(res.maintenance);
      success(res.message);
      loadOverview();
      onStorefrontRefresh?.();
    } catch (err: any) {
      toastError(err.message || 'Failed to update maintenance mode.');
    }
  };

  // Quick Restock
  const handleQuickRestock = async (productId: string, addAmount: number) => {
    try {
      const prod = products.find(p => p.id === productId);
      if (!prod) return;
      await apiRequest(`/products/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ stock: prod.stock + addAmount }),
      });
      success(`Restocked +${addAmount} units for ${prod.name}.`);
      loadCatalog();
    } catch (err: any) {
      toastError(err.message || 'Failed to restock.');
    }
  };

  // Managers
  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/managers', {
        method: 'POST',
        body: JSON.stringify(managerForm),
      });
      success(`Manager ${managerForm.name} appointed.`);
      setIsManagerModalOpen(false);
      loadManagers();
    } catch (err: any) {
      toastError(err.message || 'Failed to appoint manager.');
    }
  };

  const handleTogglePermission = async (mgr: Manager, permKey: keyof ManagerPermissions) => {
    try {
      const updated = { ...mgr.permissions, [permKey]: !mgr.permissions[permKey] };
      await apiRequest(`/admin/managers/${mgr.id}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: updated }),
      });
      success(`Permission updated for ${mgr.name}.`);
      loadManagers();
    } catch (err: any) {
      toastError(err.message || 'Failed to update permissions.');
    }
  };

  // ============================
  // ADMIN AUTHENTICATION GATE
  // ============================
  if (!isStaff) {
    return (
      <div className="min-h-screen bg-white text-zinc-950 flex flex-col justify-between p-4 sm:p-12 overflow-x-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
          <span className="font-serif text-lg sm:text-2xl tracking-[0.14em] uppercase font-semibold">
            Kagzi Collection · Admin Portal
          </span>
          <button
            onClick={onBackToStore}
            className="text-xs uppercase tracking-widest border border-zinc-300 px-4 min-h-[44px] hover:border-zinc-950 transition-colors"
          >
            &larr; Return to Storefront
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-8 sm:my-12 p-6 sm:p-8 border border-zinc-200 bg-zinc-50 space-y-6">
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 block">
              Restricted Executive Access
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-zinc-950 font-normal">
              Administrator Sign In
            </h1>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Sign in with your authorized administrator credentials to manage orders, analytics, catalog, hero media, promotions, and customer care.
            </p>
          </div>

          {user && role === 'customer' && (
            <div className="p-3 bg-white border border-red-300 text-xs text-red-700 flex items-center justify-between gap-2">
              <span className="truncate">Signed in as customer ({user.email}).</span>
              <button onClick={logout} className="underline font-medium shrink-0">
                Sign out
              </button>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                Admin Username / Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="admin@kagzicollection.com"
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-9 pr-3 py-2.5 min-h-[44px] bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 min-h-[48px] bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
            >
              {isLoggingIn ? 'Authenticating...' : 'Access Admin Dashboard'}
            </button>
          </form>
        </div>

        <div className="border-t border-zinc-200 pt-5 text-xs text-zinc-500 flex flex-wrap justify-between gap-2">
          <span>Kagzi Collection · Modern Noir Executive Suite</span>
          <span>admin@kagzicollection.com</span>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter(o => {
    const q = orderSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q);
    const matchesStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const cancellationRequests = orders.filter(
    o => o.cancellationRequest?.status === 'Pending' && o.orderStatus !== 'Cancelled'
  );

  const filteredCareTickets = careTickets.filter(
    t => careFilter === 'all' || t.status === careFilter
  );

  const filteredFaqs = faqs.filter(
    f => faqFilter === 'all' || f.status === faqFilter
  );

  const pendingFaqCount = metrics?.pendingFaqs ?? faqs.filter(f => f.status === 'Pending').length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Sales & Visitors', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'performance', label: 'Product Performance', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'orders', label: 'Track & Orders', icon: <ShoppingBag className="w-4 h-4" />, badge: orders.length },
    {
      id: 'cancellations',
      label: 'Cancellations',
      icon: <XCircle className="w-4 h-4" />,
      badge: cancellationRequests.length || undefined,
    },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" /> },
    { id: 'hero', label: 'Hero Media', icon: <Film className="w-4 h-4" /> },
    { id: 'promotions', label: 'Sales & Coupons', icon: <Percent className="w-4 h-4" /> },
    {
      id: 'care',
      label: 'Customer Care',
      icon: <Headphones className="w-4 h-4" />,
      badge: metrics?.openCareTickets || undefined,
    },
    {
      id: 'faqs',
      label: 'FAQs & Q&A',
      icon: <HelpCircle className="w-4 h-4" />,
      badge: pendingFaqCount || undefined,
    },
    { id: 'reviews', label: 'Reviews & Replies', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'maintenance', label: 'Maintenance Timer', icon: <Wrench className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Tag className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    ...(isAdmin
      ? [{ id: 'managers' as AdminTab, label: 'Managers RBAC', icon: <ShieldCheck className="w-4 h-4" /> }]
      : []),
  ];

  const maxChartRevenue = Math.max(...chartData.map(c => c.revenue), 10000);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 flex flex-col overflow-x-hidden">
      {/* Admin Top Header */}
      <header className="bg-zinc-950 text-white px-4 sm:px-6 py-4 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
          <button
            onClick={onBackToStore}
            className="text-xs uppercase tracking-widest text-zinc-300 hover:text-white border border-zinc-700 px-3 min-h-[40px] transition-colors shrink-0"
          >
            &larr; Storefront
          </button>
          <div className="min-w-0">
            <span className="font-serif text-base sm:text-xl tracking-[0.1em] sm:tracking-[0.12em] uppercase block leading-tight truncate">
              Kagzi Collection · Executive Suite
            </span>
            <span className="text-[10px] tracking-[0.18em] text-zinc-400 uppercase block mt-1 truncate">
              {user.name} ({user.email}) · {role.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {maintenance.enabled && (
            <button
              onClick={() => setActiveTab('maintenance')}
              className="px-3 min-h-[40px] bg-red-700 text-white text-[10px] uppercase tracking-widest font-medium"
            >
              Maintenance Active {maintCountdown ? `(${maintCountdown})` : ''}
            </button>
          )}
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-300 hover:text-white border border-zinc-700 px-3 min-h-[40px] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content Layout: Horizontal Tabs on Mobile / Left Sidebar on Desktop + Right Panel */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Responsive Sidebar / Mobile Tab Bar */}
        <aside className="lg:col-span-3 xl:col-span-2 min-w-0 bg-white border border-zinc-200 p-2 flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1.5 lg:gap-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`shrink-0 lg:w-full whitespace-nowrap px-3 py-2.5 min-h-[44px] text-xs uppercase tracking-wider flex items-center justify-between gap-2 transition-colors ${
                activeTab === item.id
                  ? 'bg-zinc-950 text-white font-semibold'
                  : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 tabular-nums ${
                    activeTab === item.id ? 'bg-white text-zinc-950' : 'bg-zinc-100 text-zinc-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </aside>

        {/* Workspace */}
        <main className="lg:col-span-9 xl:col-span-10 min-w-0 space-y-6 sm:space-y-8">
          {/* ==================== TAB: OVERVIEW & SALES GRAPH ==================== */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
                <div className="p-6 bg-white border border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between text-zinc-500 text-xs uppercase tracking-wider">
                    <span>Gross Revenue</span>
                    <IndianRupee className="w-4 h-4 text-zinc-950" />
                  </div>
                  <span className="font-serif text-3xl text-zinc-950 block font-medium">
                    {formatINR(metrics?.totalRevenue ?? 0)}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Across {metrics?.totalOrders ?? 0} total orders
                  </span>
                </div>

                <div className="p-6 bg-white border border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between text-zinc-500 text-xs uppercase tracking-wider">
                    <span>Storefront Visitors</span>
                    <Eye className="w-4 h-4 text-zinc-950" />
                  </div>
                  <span className="font-serif text-3xl text-zinc-950 block font-medium">
                    {(metrics?.totalVisitors ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {metrics?.todayVisitors ?? 0} visitors today
                  </span>
                </div>

                <div className="p-6 bg-white border border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between text-zinc-500 text-xs uppercase tracking-wider">
                    <span>Active Clients</span>
                    <Users className="w-4 h-4 text-zinc-950" />
                  </div>
                  <span className="font-serif text-3xl text-zinc-950 block font-medium">
                    {metrics?.totalCustomers ?? 0}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {metrics?.pendingOrders ?? 0} orders awaiting dispatch
                  </span>
                </div>

                <div className="p-6 bg-white border border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between text-zinc-500 text-xs uppercase tracking-wider">
                    <span>Customer Care</span>
                    <Headphones className="w-4 h-4 text-zinc-950" />
                  </div>
                  <span className="font-serif text-3xl text-zinc-950 block font-medium">
                    {metrics?.openCareTickets ?? 0}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Open inquiries needing reply
                  </span>
                </div>
              </div>

              {/* Sales Statistics Graph & CSV Exports */}
              <div className="p-6 bg-white border border-zinc-200 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold block">
                      Sales Analytics
                    </span>
                    <h2 className="font-serif text-2xl text-zinc-950">
                      Revenue & Order Graph ({salesPeriod.toUpperCase()})
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex border border-zinc-300 bg-zinc-50 p-1 text-xs">
                      {(['daily', 'weekly', 'monthly', 'yearly'] as const).map(p => (
                        <button
                          key={p}
                          onClick={() => setSalesPeriod(p)}
                          className={`px-3 py-1 uppercase tracking-wider transition-colors ${
                            salesPeriod === p
                              ? 'bg-zinc-950 text-white font-semibold'
                              : 'text-zinc-600 hover:text-zinc-950'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Download Reports Bar */}
                <div className="p-4 bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs uppercase tracking-wider text-zinc-700 font-medium">
                    Download Sales Reports (CSV):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(['daily', 'weekly', 'monthly', 'yearly'] as const).map(p => (
                      <button
                        key={p}
                        disabled={isExporting !== null}
                        onClick={() => handleDownloadSalesReport(p)}
                        className="px-3 py-1.5 bg-white hover:bg-zinc-950 hover:text-white border border-zinc-300 text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <Download className="w-3 h-3" />
                        <span>{isExporting === p ? 'Exporting...' : `${p} CSV`}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* SVG Bar + Line Graph */}
                <div className="pt-4">
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-12 gap-3 items-end h-64 pt-6 px-3 border-b border-zinc-200 bg-white">
                    {chartData.map((item, idx) => {
                      const heightPct = Math.max(8, Math.round((item.revenue / maxChartRevenue) * 100));
                      return (
                        <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                          <span className="text-[10px] font-mono text-zinc-950 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                            {formatINR(item.revenue)}
                          </span>
                          <div className="w-full flex flex-col items-center justify-end flex-1">
                            <div
                              className="w-full max-w-[36px] bg-zinc-950 group-hover:bg-zinc-600 transition-all"
                              style={{ height: `${heightPct}%` }}
                              title={`${item.label}: ${formatINR(item.revenue)} (${item.orders} orders)`}
                            />
                          </div>
                          <span className="text-[10px] uppercase tracking-wider text-zinc-500 truncate w-full text-center">
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-3">
                    <span>Hover any bar for revenue value</span>
                    <span>Currency: INR (₹)</span>
                  </div>
                </div>
              </div>

              {/* Visitor Daily Traffic Chart */}
              {visitorHistory.length > 0 && (
                <div className="p-6 bg-white border border-zinc-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl text-zinc-950">7-Day Storefront Visitor Traffic</h3>
                    <span className="text-xs text-zinc-500 tabular-nums">
                      Total: {(metrics?.totalVisitors ?? 0).toLocaleString()} visits
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4 border-b border-zinc-200">
                    {visitorHistory.map(day => {
                      const maxV = Math.max(...visitorHistory.map(v => v.visits), 10);
                      const pct = Math.max(12, Math.round((day.visits / maxV) * 100));
                      return (
                        <div key={day.date} className="flex flex-col items-center justify-end h-full gap-1">
                          <span className="text-[10px] font-mono text-zinc-700 tabular-nums">
                            {day.visits}
                          </span>
                          <div className="w-full max-w-[32px] bg-zinc-400" style={{ height: `${pct}%` }} />
                          <span className="text-[10px] text-zinc-500">{day.date.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB: PRODUCT PERFORMANCE ==================== */}
          {activeTab === 'performance' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="pb-4 border-b border-zinc-200">
                <h2 className="font-serif text-2xl text-zinc-950">Product Performance Ledger</h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Ranked by generated revenue, unit volume, remaining stock, and client ratings.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Units Sold</th>
                      <th className="p-3">Revenue</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {performance.map(item => (
                      <tr key={item.productId} className="hover:bg-zinc-50">
                        <td className="p-3 flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(item.image)}
                            alt={item.name}
                            className="w-10 h-12 object-cover border border-zinc-200"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <span className="font-serif text-sm text-zinc-950 block font-medium">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-zinc-500">{item.brand}</span>
                          </div>
                        </td>
                        <td className="p-3 text-zinc-600">{item.categoryName}</td>
                        <td className="p-3 text-zinc-950">{formatINR(item.price)}</td>
                        <td className="p-3 font-semibold text-zinc-950">{item.unitsSold}</td>
                        <td className="p-3 font-semibold text-zinc-950">{formatINR(item.revenue)}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold ${
                              item.stock <= 10 ? 'bg-red-100 text-red-700' : 'bg-zinc-100 text-zinc-800'
                            }`}
                          >
                            {item.stock} units
                          </span>
                        </td>
                        <td className="p-3 text-zinc-950">
                          {item.rating.toFixed(1)} ★ ({item.reviewCount})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB: ORDERS & LIVE TRACKING ==================== */}
          {activeTab === 'orders' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">
                    Track Orders & Live Fulfillment Updates
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Look up any Order ID (KC-YYYY-xxxxxx) and update live status, courier carrier, and tracking code.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={e => setOrderSearch(e.target.value)}
                      placeholder="Track Order ID (KC-...) or Client"
                      className="pl-8 pr-3 py-2 min-h-[44px] bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 w-full"
                    />
                  </div>

                  <select
                    value={orderStatusFilter}
                    onChange={e => setOrderStatusFilter(e.target.value)}
                    className="px-3 py-2 min-h-[44px] bg-white border border-zinc-300 text-xs text-zinc-950"
                  >
                    <option value="all">All Statuses</option>
                    {STATUS_OPTIONS.map(st => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Client</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Carrier / Tracking</th>
                      <th className="p-3">Live Status</th>
                      <th className="p-3">Update Tracking</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {filteredOrders.map(o => (
                      <React.Fragment key={o.id}>
                        <tr className="hover:bg-zinc-50">
                          <td className="p-3 font-mono font-bold text-zinc-950">{o.orderNumber}</td>
                          <td className="p-3">
                            <span className="font-medium text-zinc-950 block">{o.customerName}</span>
                            <span className="text-zinc-500 text-[11px]">{o.customerEmail}</span>
                          </td>
                          <td className="p-3 font-medium text-zinc-950">{formatINR(o.total)}</td>
                          <td className="p-3">
                            <span className="block text-zinc-950">{o.carrier || 'Kagzi Courier'}</span>
                            <span className="font-mono text-[10px] text-zinc-500">
                              {o.trackingNumber || 'Pending'}
                            </span>
                          </td>
                          <td className="p-3">
                            <select
                              value={o.orderStatus}
                              onChange={e =>
                                handleOrderStatusUpdate(
                                  o.id,
                                  e.target.value as OrderStatus,
                                  o.carrier,
                                  o.trackingNumber
                                )
                              }
                              className="px-2 py-1.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                            >
                              {STATUS_OPTIONS.map(st => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => {
                                if (editingTrackingOrderId === o.id) {
                                  setEditingTrackingOrderId(null);
                                } else {
                                  setEditingTrackingOrderId(o.id);
                                  setTrackingForm({
                                    carrier: o.carrier || 'Kagzi White-Glove Courier',
                                    trackingNumber: o.trackingNumber || '',
                                  });
                                }
                              }}
                              className="px-2.5 py-1.5 border border-zinc-300 hover:border-zinc-950 text-[11px] uppercase tracking-wider"
                            >
                              Edit Courier
                            </button>
                          </td>
                        </tr>

                        {editingTrackingOrderId === o.id && (
                          <tr className="bg-zinc-50">
                            <td colSpan={6} className="p-4">
                              <div className="flex flex-col sm:flex-row items-end gap-3">
                                <div className="flex-1 w-full">
                                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                                    Courier Name
                                  </label>
                                  <input
                                    type="text"
                                    value={trackingForm.carrier}
                                    onChange={e =>
                                      setTrackingForm({ ...trackingForm, carrier: e.target.value })
                                    }
                                    className="w-full px-3 py-2 bg-white border border-zinc-300 text-xs"
                                  />
                                </div>
                                <div className="flex-1 w-full">
                                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                                    Tracking Number
                                  </label>
                                  <input
                                    type="text"
                                    value={trackingForm.trackingNumber}
                                    onChange={e =>
                                      setTrackingForm({
                                        ...trackingForm,
                                        trackingNumber: e.target.value,
                                      })
                                    }
                                    className="w-full px-3 py-2 bg-white border border-zinc-300 text-xs font-mono"
                                  />
                                </div>
                                <button
                                  onClick={() =>
                                    handleOrderStatusUpdate(
                                      o.id,
                                      o.orderStatus,
                                      trackingForm.carrier,
                                      trackingForm.trackingNumber
                                    )
                                  }
                                  className="px-5 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider"
                                >
                                  Save Live
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB: CANCELLATIONS ==================== */}
          {activeTab === 'cancellations' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="pb-4 border-b border-zinc-200">
                <h2 className="font-serif text-2xl text-zinc-950">Order Cancellation Petitions</h2>
                <p className="text-xs text-zinc-500">
                  Approve or decline pending client cancellation requests.
                </p>
              </div>

              {cancellationRequests.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No pending cancellation requests.
                </div>
              ) : (
                <div className="space-y-4">
                  {cancellationRequests.map(reqOrder => (
                    <div
                      key={reqOrder.id}
                      className="p-5 bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold text-zinc-950">
                            {reqOrder.orderNumber}
                          </span>
                          <span className="text-xs text-zinc-600">
                            {reqOrder.customerName} ({reqOrder.customerEmail})
                          </span>
                          <span className="text-xs font-medium text-zinc-950 tabular-nums">
                            {formatINR(reqOrder.total)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-700 pt-1">
                          Reason: "{reqOrder.cancellationRequest?.reason}"
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          onClick={() => handleCancellationDecision(reqOrder.id, 'Rejected')}
                          className="px-4 py-2 bg-white border border-zinc-300 text-xs uppercase tracking-wider text-zinc-950 hover:border-zinc-950"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => handleCancellationDecision(reqOrder.id, 'Approved')}
                          className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs uppercase tracking-wider"
                        >
                          Approve Cancellation
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB: PRODUCTS ==================== */}
          {activeTab === 'products' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Catalog Products</h2>
                  <p className="text-xs text-zinc-500">Add, edit, or delete store products.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={e => setProductSearch(e.target.value)}
                      placeholder="Search products..."
                      className="w-full pl-8 pr-3 py-2 min-h-[44px] bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setEditingProduct(null);
                      setProductForm({
                        name: '',
                        brand: brands[0]?.name || 'Kagzi Collection Atelier',
                        categoryId: categories[0]?.id || 'cat-mens-accessories',
                        subcategoryId: categories[0]?.subcategories?.[0]?.id || '',
                        price: 12500,
                        discountPrice: undefined,
                        stock: 20,
                        description: '',
                        images: [],
                        isFeatured: false,
                        isNewArrival: true,
                      });
                      setIsProductModalOpen(true);
                    }}
                    className="px-4 py-2 min-h-[44px] bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {products
                      .filter(
                        p =>
                          p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                          p.brand.toLowerCase().includes(productSearch.toLowerCase())
                      )
                      .map(prod => (
                        <tr key={prod.id} className="hover:bg-zinc-50">
                          <td className="p-3 flex items-center gap-3">
                            <img
                              src={resolveMediaUrl(prod.images[0])}
                              alt={prod.name}
                              className="w-10 h-12 object-cover border border-zinc-200"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <span className="font-serif text-sm text-zinc-950 block font-medium">
                                {prod.name}
                              </span>
                              <span className="text-[10px] text-zinc-500">{prod.brand}</span>
                            </div>
                          </td>
                          <td className="p-3 text-zinc-600">
                            {categories.find(c => c.id === prod.categoryId)?.name || prod.categoryId}
                          </td>
                          <td className="p-3 font-medium text-zinc-950">
                            {formatINR(prod.discountPrice ?? prod.price)}
                            {prod.discountPrice && (
                              <span className="text-[10px] text-zinc-400 line-through ml-1.5">
                                {formatINR(prod.price)}
                              </span>
                            )}
                          </td>
                          <td className="p-3">{prod.stock} units</td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingProduct(prod);
                                setProductForm(prod);
                                setIsProductModalOpen(true);
                              }}
                              className="p-1.5 border border-zinc-200 hover:border-zinc-950 text-zinc-700"
                              aria-label="Edit product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="p-1.5 border border-zinc-200 hover:border-red-600 text-red-600"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB: CATEGORIES ==================== */}
          {activeTab === 'categories' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Store Categories</h2>
                  <p className="text-xs text-zinc-500">Add, edit, or delete store departments.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCategory(null);
                    setCatName('');
                    setCatDesc('');
                    setCatImage('');
                    setIsCategoryModalOpen(true);
                  }}
                  className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {categories.map(cat => (
                  <div key={cat.id} className="border border-zinc-200 bg-zinc-50 overflow-hidden flex flex-col justify-between">
                    <div className="aspect-[16/9] bg-zinc-200 overflow-hidden">
                      <img
                        src={resolveMediaUrl(cat.image)}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="p-5 space-y-2 flex-1">
                      <span className="text-[10px] font-mono uppercase text-zinc-500">
                        /{cat.slug}
                      </span>
                      <h4 className="font-serif text-xl text-zinc-950">{cat.name}</h4>
                      <p className="text-xs text-zinc-600 leading-relaxed">{cat.description}</p>
                    </div>
                    <div className="px-5 py-3 border-t border-zinc-200 bg-white flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingCategory(cat);
                          setCatName(cat.name);
                          setCatDesc(cat.description || '');
                          setCatImage(cat.image);
                          setIsCategoryModalOpen(true);
                        }}
                        className="px-3 py-1 border border-zinc-300 text-xs hover:border-zinc-950"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="px-3 py-1 border border-red-200 text-xs text-red-600 hover:border-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB: HERO IMAGES & VIDEOS ==================== */}
          {activeTab === 'hero' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Hero Images & Videos</h2>
                  <p className="text-xs text-zinc-500">
                    Manage the storefront hero slider. Upload photos or videos from your PC and edit headlines live.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingHero(null);
                    setHeroForm({
                      type: 'image',
                      mediaUrl: '',
                      posterUrl: '',
                      eyebrow: 'Kagzi Collection · 2026',
                      title: '',
                      subtitle: '',
                      ctaLabel: 'Explore Collection',
                      ctaRoute: 'shop',
                      ctaParam: '',
                      isActive: true,
                    });
                    setIsHeroModalOpen(true);
                  }}
                  className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Hero Slide</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {heroSlides.map(slide => (
                  <div key={slide.id} className="border border-zinc-200 bg-zinc-50 overflow-hidden">
                    <div className="aspect-[16/9] bg-zinc-950 relative overflow-hidden">
                      {slide.type === 'video' ? (
                        <video
                          src={slide.mediaUrl}
                          poster={resolveMediaUrl(slide.posterUrl || MEDIA_ASSETS.editorialCraftsmanship)}
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={resolveMediaUrl(slide.mediaUrl)}
                          alt={slide.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <span className="absolute top-3 left-3 bg-zinc-950 text-white text-[10px] uppercase tracking-widest px-2.5 py-1">
                        {slide.type.toUpperCase()} · {slide.isActive ? 'ACTIVE' : 'HIDDEN'}
                      </span>
                    </div>
                    <div className="p-5 space-y-2">
                      <span className="text-[10px] uppercase tracking-widest text-zinc-500 block">
                        {slide.eyebrow}
                      </span>
                      <h4 className="font-serif text-xl text-zinc-950">{slide.title}</h4>
                      <p className="text-xs text-zinc-600 line-clamp-2">{slide.subtitle}</p>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-zinc-200">
                        <button
                          onClick={() => {
                            setEditingHero(slide);
                            setHeroForm(slide);
                            setIsHeroModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-white border border-zinc-300 text-xs hover:border-zinc-950"
                        >
                          Edit Slide
                        </button>
                        <button
                          onClick={() => handleToggleHeroActive(slide)}
                          className="px-3 py-1.5 bg-white border border-zinc-300 text-xs hover:border-zinc-950"
                        >
                          {slide.isActive ? 'Hide' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteHeroSlide(slide.id)}
                          className="px-3 py-1.5 bg-white border border-red-200 text-xs text-red-600 hover:border-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB: SALES CAMPAIGNS & COUPONS ==================== */}
          {activeTab === 'promotions' && (
            <div className="space-y-8">
              {/* Sales Campaigns */}
              <div className="p-6 bg-white border border-zinc-200 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                  <div>
                    <h2 className="font-serif text-2xl text-zinc-950">Storewide & Targeted Sales</h2>
                    <p className="text-xs text-zinc-500">
                      Create percentage sales campaigns with active start/end dates.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsSaleModalOpen(true)}
                    className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Sale Campaign</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {salesCampaigns.map(sale => (
                    <div
                      key={sale.id}
                      className="p-4 border border-zinc-200 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-serif text-lg text-zinc-950">{sale.name}</span>
                          <span className="px-2 py-0.5 bg-zinc-950 text-white text-[10px] uppercase tabular-nums">
                            -{sale.discountPercent}%
                          </span>
                          <span
                            className={`text-[10px] uppercase tracking-wider px-2 py-0.5 border ${
                              sale.isActive
                                ? 'border-zinc-950 text-zinc-950 bg-white'
                                : 'border-zinc-300 text-zinc-500'
                            }`}
                          >
                            {sale.isActive ? 'Live' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600">
                          Scope: {sale.targetType} {sale.targetId ? `(${sale.targetId})` : ''} ·{' '}
                          {sale.validFrom} to {sale.validUntil}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleSale(sale)}
                          className="px-3 py-1.5 bg-white border border-zinc-300 text-xs hover:border-zinc-950"
                        >
                          {sale.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteSale(sale.id)}
                          className="px-3 py-1.5 bg-white border border-red-200 text-xs text-red-600 hover:border-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coupons */}
              <div className="p-6 bg-white border border-zinc-200 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                  <div>
                    <h2 className="font-serif text-2xl text-zinc-950">Coupon Codes & Time Periods</h2>
                    <p className="text-xs text-zinc-500">
                      Add, edit, or delete privilege coupon codes with strict start/expiration dates.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingCoupon(null);
                      setCouponForm({
                        code: '',
                        description: '',
                        discountPercent: 15,
                        minOrderAmount: 0,
                        validFrom: new Date().toISOString().split('T')[0],
                        validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
                        isActive: true,
                      });
                      setIsCouponModalOpen(true);
                    }}
                    className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Coupon</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                      <tr>
                        <th className="p-3">Code</th>
                        <th className="p-3">Discount</th>
                        <th className="p-3">Min Order</th>
                        <th className="p-3">Time Period</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {coupons.map(c => (
                        <tr key={c.id} className="hover:bg-zinc-50">
                          <td className="p-3 font-mono font-bold text-zinc-950">{c.code}</td>
                          <td className="p-3 font-semibold">{c.discountPercent}% OFF</td>
                          <td className="p-3">{formatINR(c.minOrderAmount)}</td>
                          <td className="p-3 font-mono text-[11px]">
                            {c.validFrom} &rarr; {c.validUntil}
                          </td>
                          <td className="p-3">{c.isActive ? 'Active' : 'Inactive'}</td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingCoupon(c);
                                setCouponForm({
                                  code: c.code,
                                  description: c.description,
                                  discountPercent: c.discountPercent,
                                  minOrderAmount: c.minOrderAmount,
                                  validFrom: c.validFrom,
                                  validUntil: c.validUntil,
                                  isActive: c.isActive,
                                });
                                setIsCouponModalOpen(true);
                              }}
                              className="px-2.5 py-1 border border-zinc-300 hover:border-zinc-950"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteCoupon(c.id)}
                              className="px-2.5 py-1 border border-red-200 text-red-600 hover:border-red-600"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB: CUSTOMER CARE COMPLAINTS & REPLIES ==================== */}
          {activeTab === 'care' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Customer Care Concierge</h2>
                  <p className="text-xs text-zinc-500">
                    Read submitted customer complaints and respond directly. Replies appear live on the Customer Care page.
                  </p>
                </div>

                <select
                  value={careFilter}
                  onChange={e => setCareFilter(e.target.value as any)}
                  className="px-3 py-2 bg-white border border-zinc-300 text-xs"
                >
                  <option value="all">All Tickets ({careTickets.length})</option>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              {filteredCareTickets.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No customer care tickets in this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredCareTickets.map(ticket => (
                    <div key={ticket.id} className="p-5 bg-zinc-50 border border-zinc-200 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200">
                        <div>
                          <span className="font-mono text-xs font-bold text-zinc-950 mr-2">
                            {ticket.ticketNumber}
                          </span>
                          <span className="text-xs text-zinc-700 font-medium">
                            {ticket.customerName} ({ticket.customerEmail})
                          </span>
                          {ticket.orderNumber && (
                            <span className="ml-2 text-[11px] font-mono text-zinc-500">
                              Order: {ticket.orderNumber}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] uppercase tracking-widest px-2.5 py-0.5 bg-zinc-950 text-white">
                          {ticket.status}
                        </span>
                      </div>

                      <div>
                        {ticket.category && (
                          <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 block mb-1">
                            Category: {ticket.category}
                          </span>
                        )}
                        <h4 className="font-serif text-lg text-zinc-950">{ticket.subject}</h4>
                        <p className="text-xs text-zinc-700 mt-1 leading-relaxed">{ticket.message}</p>
                        {ticket.attachments && ticket.attachments.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-zinc-600">
                            {ticket.attachments.map((file, idx) => (
                              <span key={`${file.name}-${idx}`} className="border border-zinc-200 bg-white px-2.5 py-1 font-mono">
                                {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 pt-2">
                        <label className="block text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                          Administrator Reply
                        </label>
                        <textarea
                          rows={2}
                          value={careReplies[ticket.id] ?? ticket.adminReply ?? ''}
                          onChange={e =>
                            setCareReplies(prev => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                          placeholder="Write your official concierge response..."
                          className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={careStatuses[ticket.id] || ticket.status}
                            onChange={e =>
                              setCareStatuses(prev => ({
                                ...prev,
                                [ticket.id]: e.target.value as any,
                              }))
                            }
                            className="px-3 py-1.5 bg-white border border-zinc-300 text-xs"
                          >
                            <option value="Open">Status: Open</option>
                            <option value="In Progress">Status: In Progress</option>
                            <option value="Resolved">Status: Resolved</option>
                          </select>

                          <button
                            onClick={() => handleCareReplySubmit(ticket)}
                            className="px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Reply</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB: INTERACTIVE FAQS & CLIENT QUESTIONS ==================== */}
          {activeTab === 'faqs' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Client FAQs & Q&A Replies</h2>
                  <p className="text-xs text-zinc-500">
                    Read questions asked by clients on the FAQ page and publish official answers live.
                  </p>
                </div>

                <select
                  value={faqFilter}
                  onChange={e => setFaqFilter(e.target.value as any)}
                  className="px-3 py-2 bg-white border border-zinc-300 text-xs"
                >
                  <option value="all">All Questions ({faqs.length})</option>
                  <option value="Pending">Pending Reply</option>
                  <option value="Answered">Answered</option>
                </select>
              </div>

              {filteredFaqs.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No FAQ questions found in this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredFaqs.map(faq => (
                    <div key={faq.id} className="p-5 bg-zinc-50 border border-zinc-200 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200">
                        <div className="text-xs text-zinc-600">
                          <span className="font-semibold text-zinc-950 uppercase tracking-wider text-[10px]">
                            {faq.category}
                          </span>
                          {' · '}
                          <span>Asked by {faq.askedByName || 'Storefront Client'}</span>
                          {faq.askedByEmail ? ` (${faq.askedByEmail})` : ''}
                          {' · '}
                          <span>{new Date(faq.createdAt).toLocaleDateString('en-IN')}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-[10px] uppercase tracking-widest px-2.5 py-0.5 ${
                              faq.status === 'Answered'
                                ? 'bg-zinc-950 text-white'
                                : 'bg-white border border-zinc-950 text-zinc-950 font-semibold'
                            }`}
                          >
                            {faq.status}
                          </span>
                          <button
                            onClick={() => handleDeleteFaq(faq.id)}
                            className="text-xs text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <h4 className="font-serif text-xl text-zinc-950">{faq.question}</h4>

                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                          Official Administrator Answer
                        </label>
                        <textarea
                          rows={3}
                          value={faqReplies[faq.id] ?? faq.answer ?? ''}
                          onChange={e =>
                            setFaqReplies(prev => ({ ...prev, [faq.id]: e.target.value }))
                          }
                          placeholder="Write your official answer to publish on the FAQ page..."
                          className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                        />
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[11px] text-zinc-500">
                            {faq.repliedBy && faq.repliedAt
                              ? `Last answered by ${faq.repliedBy} on ${new Date(faq.repliedAt).toLocaleDateString('en-IN')}`
                              : 'Pending public publication'}
                          </span>
                          <button
                            onClick={() => handleFaqReplySubmit(faq)}
                            className="px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{faq.answer ? 'Update Answer' : 'Publish Answer'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB: REVIEWS & ADMIN REPLIES ==================== */}
          {activeTab === 'reviews' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="pb-4 border-b border-zinc-200">
                <h2 className="font-serif text-2xl text-zinc-950">Client Reviews & Replies</h2>
                <p className="text-xs text-zinc-500">
                  Reply publicly to customer reviews across products and store feedback.
                </p>
              </div>

              <div className="space-y-4">
                {reviews.map(rev => (
                  <div key={rev.id} className="p-5 bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-semibold text-zinc-950 mr-2">{rev.userName}</span>
                        <span className="text-zinc-500">
                          {rev.type === 'store' ? 'Store Experience' : rev.productName || 'Product'} ·{' '}
                          {rev.rating}★
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteReview(rev.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete Review
                      </button>
                    </div>

                    {rev.title && <h4 className="font-serif text-base text-zinc-950">{rev.title}</h4>}
                    <p className="text-xs text-zinc-700 leading-relaxed">"{rev.comment}"</p>

                    <div className="pt-2 space-y-2">
                      <textarea
                        rows={2}
                        value={reviewReplies[rev.id] ?? rev.adminReply ?? ''}
                        onChange={e =>
                          setReviewReplies(prev => ({ ...prev, [rev.id]: e.target.value }))
                        }
                        placeholder="Write an official Kagzi Collection reply to this review..."
                        className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                      />
                      <button
                        onClick={() => handleReviewReplySubmit(rev)}
                        className="px-4 py-1.5 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{rev.adminReply ? 'Update Reply' : 'Publish Reply'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB: MAINTENANCE MODE WITH TIMER ==================== */}
          {activeTab === 'maintenance' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6 max-w-2xl">
              <div className="pb-4 border-b border-zinc-200 flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Maintenance Mode & Countdown</h2>
                  <p className="text-xs text-zinc-500">
                    Temporarily close public storefront access with a live reopening countdown timer.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 text-xs uppercase tracking-widest font-semibold ${
                    maintenance.enabled ? 'bg-red-700 text-white' : 'bg-zinc-100 text-zinc-800'
                  }`}
                >
                  {maintenance.enabled ? 'ACTIVE' : 'STORE LIVE'}
                </span>
              </div>

              {maintenance.enabled && maintenance.endsAt && (
                <div className="p-4 bg-zinc-950 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest">
                    <Clock className="w-4 h-4" />
                    <span>Remaining Countdown</span>
                  </div>
                  <span className="font-mono text-lg font-semibold tabular-nums">
                    {maintCountdown}
                  </span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5">
                    Maintenance Message Displayed to Visitors
                  </label>
                  <textarea
                    rows={3}
                    value={maintMessage}
                    onChange={e => setMaintMessage(e.target.value)}
                    className="w-full p-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5">
                    Countdown Duration (Minutes)
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {[15, 30, 60, 240, 1440].map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setMaintDurationMins(mins);
                          setMaintCustomEndsAt('');
                        }}
                        className={`px-3 py-1.5 border text-xs ${
                          maintDurationMins === mins && !maintCustomEndsAt
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-300'
                        }`}
                      >
                        {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={maintDurationMins}
                    onChange={e => {
                      setMaintDurationMins(Number(e.target.value));
                      setMaintCustomEndsAt('');
                    }}
                    className="w-40 px-3 py-2 bg-white border border-zinc-300 text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Or Exact Reopening Date & Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={maintCustomEndsAt}
                    onChange={e => setMaintCustomEndsAt(e.target.value)}
                    className="px-3 py-2 bg-white border border-zinc-300 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-zinc-200">
                  <button
                    onClick={() => handleSaveMaintenance(true)}
                    className="px-6 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest"
                  >
                    Enable Maintenance With Timer
                  </button>
                  <button
                    onClick={() => handleSaveMaintenance(false)}
                    className="px-6 py-3 bg-white border border-zinc-300 hover:border-zinc-950 text-zinc-950 text-xs uppercase tracking-widest"
                  >
                    Disable Maintenance (Go Live)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB: INVENTORY ==================== */}
          {activeTab === 'inventory' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="pb-4 border-b border-zinc-200">
                <h2 className="font-serif text-2xl text-zinc-950">Inventory & Quick Restock</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Current Stock</th>
                      <th className="p-3 text-right">Quick Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {products.map(p => (
                      <tr key={p.id}>
                        <td className="p-3 font-serif text-sm text-zinc-950">{p.name}</td>
                        <td className="p-3 font-medium">{p.stock} units</td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => handleQuickRestock(p.id, 10)}
                            className="px-3 py-1 border border-zinc-300 hover:border-zinc-950"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => handleQuickRestock(p.id, 25)}
                            className="px-3 py-1 bg-zinc-950 text-white"
                          >
                            +25
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB: CUSTOMERS ==================== */}
          {activeTab === 'customers' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="pb-4 border-b border-zinc-200">
                <h2 className="font-serif text-2xl text-zinc-950">Registered Clients</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider border-b border-zinc-200">
                    <tr>
                      <th className="p-3">Client</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Orders</th>
                      <th className="p-3">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {customers.map(c => (
                      <tr key={c.id}>
                        <td className="p-3 font-medium text-zinc-950">{c.name}</td>
                        <td className="p-3 text-zinc-600">{c.email}</td>
                        <td className="p-3">{c.orderCount || 0}</td>
                        <td className="p-3 font-medium">{formatINR(c.totalSpent || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB: MANAGERS RBAC ==================== */}
          {activeTab === 'managers' && isAdmin && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                <div>
                  <h2 className="font-serif text-2xl text-zinc-950">Managers & Permissions</h2>
                  <p className="text-xs text-zinc-500">Appoint store managers and toggle permissions.</p>
                </div>
                <button
                  onClick={() => setIsManagerModalOpen(true)}
                  className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Appoint Manager</span>
                </button>
              </div>

              <div className="space-y-4">
                {managers.map(mgr => (
                  <div key={mgr.id} className="p-5 bg-zinc-50 border border-zinc-200 space-y-3">
                    <div>
                      <h4 className="font-serif text-lg text-zinc-950">{mgr.name}</h4>
                      <span className="text-xs text-zinc-500">{mgr.email}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {(Object.keys(mgr.permissions) as (keyof ManagerPermissions)[]).map(key => (
                        <label key={key} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={mgr.permissions[key]}
                            onChange={() => handleTogglePermission(mgr, key)}
                          />
                          <span className="text-zinc-700">{key.replace('can', '')}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== MODAL: PRODUCT CREATE / EDIT ==================== */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-zinc-200 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button onClick={() => setIsProductModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name || ''}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.brand || ''}
                    onChange={e => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Category *
                  </label>
                  <select
                    value={productForm.categoryId || ''}
                    onChange={e => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300 bg-white"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.price || 0}
                    onChange={e => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Sale Price (₹)
                  </label>
                  <input
                    type="number"
                    value={productForm.discountPrice ?? ''}
                    onChange={e =>
                      setProductForm({
                        ...productForm,
                        discountPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Stock *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.stock ?? 0}
                    onChange={e => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
              </div>

              <MediaDropzone
                label="Product Photos *"
                acceptType="image"
                multiple
                values={productForm.images || []}
                onChangeMultiple={urls => setProductForm({ ...productForm, images: urls })}
                helperText="Drop one or more photos from your computer. The first photo appears as the primary storefront card."
              />

              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description || ''}
                  onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>

              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={!!productForm.isFeatured}
                    onChange={e => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={!!productForm.isNewArrival}
                    onChange={e => setProductForm({ ...productForm, isNewArrival: e.target.checked })}
                  />
                  <span>New Arrival</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-zinc-950 text-white uppercase tracking-widest mt-2"
              >
                {editingProduct ? 'Save Product Updates' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CATEGORY CREATE / EDIT ==================== */}
      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsCategoryModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h3>
              <button onClick={() => setIsCategoryModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={e => setCatName(e.target.value)}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={e => setCatDesc(e.target.value)}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <MediaDropzone
                label="Category Photo *"
                acceptType="image"
                value={catImage}
                onChange={setCatImage}
                helperText="Drop a cover image from your computer or click to browse."
              />
              <button
                type="submit"
                className="w-full py-3 bg-zinc-950 text-white uppercase tracking-widest"
              >
                Save Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: HERO SLIDE (IMAGE / VIDEO) ==================== */}
      {isHeroModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsHeroModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-zinc-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">
                {editingHero ? 'Edit Hero Slide' : 'Add Hero Image or Video'}
              </h3>
              <button onClick={() => setIsHeroModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <form onSubmit={handleSaveHeroSlide} className="space-y-3 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Media Type
                </label>
                <select
                  value={heroForm.type || 'image'}
                  onChange={e => {
                    const nextType = e.target.value as 'image' | 'video';
                    setHeroForm({
                      ...heroForm,
                      type: nextType,
                      mediaUrl: nextType !== heroForm.type ? '' : heroForm.mediaUrl,
                    });
                  }}
                  className="w-full p-2.5 border border-zinc-300 bg-white"
                >
                  <option value="image">Image Slide</option>
                  <option value="video">Video Slide (.mp4 / .webm / .mov)</option>
                </select>
              </div>
              <MediaDropzone
                label={heroForm.type === 'video' ? 'Hero Slide Video *' : 'Hero Slide Photo *'}
                acceptType={heroForm.type === 'video' ? 'video' : 'image'}
                value={heroForm.mediaUrl || ''}
                onChange={url => setHeroForm({ ...heroForm, mediaUrl: url })}
                helperText={
                  heroForm.type === 'video'
                    ? 'Drop an MP4, WebM, or MOV video file from your computer.'
                    : 'Drop a widescreen hero photo from your computer.'
                }
              />
              {heroForm.type === 'video' && (
                <MediaDropzone
                  label="Video Poster Image (Optional)"
                  acceptType="image"
                  value={heroForm.posterUrl || ''}
                  onChange={url => setHeroForm({ ...heroForm, posterUrl: url })}
                  helperText="Displayed briefly while the hero video loads."
                />
              )}
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Eyebrow Label
                </label>
                <input
                  type="text"
                  value={heroForm.eyebrow || ''}
                  onChange={e => setHeroForm({ ...heroForm, eyebrow: e.target.value })}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Headline Title *
                </label>
                <input
                  type="text"
                  required
                  value={heroForm.title || ''}
                  onChange={e => setHeroForm({ ...heroForm, title: e.target.value })}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Subtitle Copy
                </label>
                <textarea
                  rows={2}
                  value={heroForm.subtitle || ''}
                  onChange={e => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={heroForm.ctaLabel || ''}
                    onChange={e => setHeroForm({ ...heroForm, ctaLabel: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    CTA Route
                  </label>
                  <select
                    value={heroForm.ctaRoute || 'shop'}
                    onChange={e => setHeroForm({ ...heroForm, ctaRoute: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300 bg-white"
                  >
                    <option value="shop">All Products</option>
                    <option value="category">Category</option>
                    <option value="track">Track Order</option>
                    <option value="customer-care">Customer Care</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-zinc-950 text-white uppercase tracking-widest"
              >
                Save Hero Slide
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: SALE CAMPAIGN ==================== */}
      {isSaleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsSaleModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">Create Sale Campaign</h3>
              <button onClick={() => setIsSaleModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <form onSubmit={handleSaveSale} className="space-y-3 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Campaign Name *
                </label>
                <input
                  type="text"
                  required
                  value={saleForm.name}
                  onChange={e => setSaleForm({ ...saleForm, name: e.target.value })}
                  placeholder="e.g. Winter Private Archive Sale"
                  className="w-full p-2.5 border border-zinc-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Discount (%) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={85}
                    required
                    value={saleForm.discountPercent}
                    onChange={e => setSaleForm({ ...saleForm, discountPercent: Number(e.target.value) })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Applies To
                  </label>
                  <select
                    value={saleForm.targetType}
                    onChange={e => setSaleForm({ ...saleForm, targetType: e.target.value as any })}
                    className="w-full p-2.5 border border-zinc-300 bg-white"
                  >
                    <option value="all">Entire Store</option>
                    <option value="category">Specific Category</option>
                  </select>
                </div>
              </div>
              {saleForm.targetType === 'category' && (
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Category
                  </label>
                  <select
                    value={saleForm.targetId}
                    onChange={e => setSaleForm({ ...saleForm, targetId: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300 bg-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Valid From *
                  </label>
                  <input
                    type="date"
                    required
                    value={saleForm.validFrom}
                    onChange={e => setSaleForm({ ...saleForm, validFrom: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Valid Until *
                  </label>
                  <input
                    type="date"
                    required
                    value={saleForm.validUntil}
                    onChange={e => setSaleForm({ ...saleForm, validUntil: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-zinc-950 text-white uppercase tracking-widest"
              >
                Launch Sale Campaign
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: COUPON CREATE / EDIT ==================== */}
      {isCouponModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsCouponModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">
                {editingCoupon ? 'Edit Coupon' : 'Create Coupon With Time Period'}
              </h3>
              <button onClick={() => setIsCouponModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <form onSubmit={handleSaveCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. NOIR20"
                  className="w-full p-2.5 border border-zinc-300 font-mono uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Discount (%) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={couponForm.discountPercent}
                    onChange={e =>
                      setCouponForm({ ...couponForm, discountPercent: Number(e.target.value) })
                    }
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Min Subtotal (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.minOrderAmount}
                    onChange={e =>
                      setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })
                    }
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Valid From *
                  </label>
                  <input
                    type="date"
                    required
                    value={couponForm.validFrom}
                    onChange={e => setCouponForm({ ...couponForm, validFrom: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-zinc-600 mb-1">
                    Valid Until *
                  </label>
                  <input
                    type="date"
                    required
                    value={couponForm.validUntil}
                    onChange={e => setCouponForm({ ...couponForm, validUntil: e.target.value })}
                    className="w-full p-2.5 border border-zinc-300"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={couponForm.isActive}
                  onChange={e => setCouponForm({ ...couponForm, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
              <button
                type="submit"
                className="w-full py-3 bg-zinc-950 text-white uppercase tracking-widest"
              >
                {editingCoupon ? 'Save Coupon Updates' : 'Create Coupon'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: APPOINT MANAGER ==================== */}
      {isManagerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsManagerModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">Appoint Manager</h3>
              <button onClick={() => setIsManagerModalOpen(false)}>
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <form onSubmit={handleCreateManager} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={managerForm.name}
                onChange={e => setManagerForm({ ...managerForm, name: e.target.value })}
                className="w-full p-2.5 border border-zinc-300"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={managerForm.email}
                onChange={e => setManagerForm({ ...managerForm, email: e.target.value })}
                className="w-full p-2.5 border border-zinc-300"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Temporary Password"
                value={managerForm.password}
                onChange={e => setManagerForm({ ...managerForm, password: e.target.value })}
                className="w-full p-2.5 border border-zinc-300"
              />
              <button
                type="submit"
                className="w-full py-3 min-h-[44px] bg-zinc-950 text-white uppercase tracking-widest"
              >
                Create Manager Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRMATION DIALOG ==================== */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isConfirming && setConfirmAction(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 shadow-2xl p-6 space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">{confirmAction.title}</h3>
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmAction(null)}
                className="p-1 text-zinc-500 hover:text-zinc-950"
                aria-label="Close confirmation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">{confirmAction.message}</p>
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 min-h-[44px] bg-white border border-zinc-300 text-xs uppercase tracking-wider text-zinc-950 hover:border-zinc-950 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={async () => {
                  setIsConfirming(true);
                  try {
                    await confirmAction.onConfirm();
                  } finally {
                    setIsConfirming(false);
                    setConfirmAction(null);
                  }
                }}
                className="flex-1 py-2.5 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                {isConfirming ? 'Processing...' : confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
