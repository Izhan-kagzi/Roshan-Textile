export type UserRole = 'customer' | 'admin' | 'manager';

export interface Address {
  id?: string;
  fullName: string;
  phone: string;
  street?: string;
  addressLine1?: string;
  addressLine2?: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  addresses: Address[];
  createdAt: string;
  isActive: boolean;
  totalSpent?: number;
  orderCount?: number;
}

export interface ManagerPermissions {
  canViewProducts: boolean;
  canAddProducts: boolean;
  canEditProducts: boolean;
  canViewOrders: boolean;
  canUpdateOrderStatus: boolean;
  canViewInventory: boolean;
  canApproveCancellations: boolean;
  canDeleteReviews: boolean;
}

export interface Manager {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'manager';
  isActive: boolean;
  permissions: ManagerPermissions;
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  options: string[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  specifications: Record<string, string>;
  price: number;
  discountPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  images: string[];
  variants?: ProductVariant[];
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isActive: boolean;
  tags?: string[];
  createdAt: string;
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image: string;
  subcategories: Subcategory[];
  isActive: boolean;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo: string;
  isActive: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  selectedVariant?: string;
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
  product?: Product;
}

export interface OrderItem {
  id?: string;
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  selectedVariant?: string;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Paid' | 'Pending' | 'Failed';

export interface OrderTimelineEvent {
  status: OrderStatus;
  date: string;
  description: string;
}

export interface CancellationRequest {
  requestedAt: string;
  reason: string;
  remarks?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  decisionReason?: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  total: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
  timeline: OrderTimelineEvent[];
  cancellationRequest?: CancellationRequest;
  createdAt: string;
}

export interface Review {
  id: string;
  type: 'product' | 'store';
  productId?: string;
  productName?: string;
  userId: string;
  userName: string;
  userEmail?: string;
  rating: number;
  title?: string;
  authorTitle?: string;
  comment: string;
  isVerifiedPurchase: boolean;
  images?: string[];
  isHidden?: boolean;
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  type: 'image' | 'video';
  mediaUrl: string;
  posterUrl?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaRoute: string;
  ctaParam?: string;
  isActive: boolean;
  order: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  minOrderAmount: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  createdAt: string;
}

export interface SaleCampaign {
  id: string;
  name: string;
  description: string;
  discountPercent: number;
  targetType: 'all' | 'category' | 'product';
  targetId?: string;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  createdAt: string;
}

export interface CustomerCareTicket {
  id: string;
  ticketNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  orderNumber?: string;
  category?: string;
  subject: string;
  message: string;
  attachments?: { name: string; size: number; type: string }[];
  status: 'Open' | 'In Progress' | 'Resolved';
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer?: string;
  category: string;
  askedByName?: string;
  askedByEmail?: string;
  status: 'Answered' | 'Pending';
  repliedBy?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  endsAt: string | null;
  updatedAt: string;
}

export interface VisitorStats {
  totalVisits: number;
  todayVisits: number;
  todayDate: string;
  dailyHistory: { date: string; visits: number }[];
  uniqueSessions: string[];
}

export interface ProductPerformance {
  productId: string;
  name: string;
  brand: string;
  categoryName: string;
  price: number;
  stock: number;
  unitsSold: number;
  revenue: number;
  rating: number;
  reviewCount: number;
  image: string;
}

export interface SalesAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalVisitors?: number;
  todayVisitors?: number;
  chartData: {
    label: string;
    revenue: number;
    orders: number;
  }[];
}
