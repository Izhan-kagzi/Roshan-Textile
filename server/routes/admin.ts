import express, { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { db, hashPassword } from '../db.js';
import { authenticate, requireAdmin, requireStaff, AuthenticatedRequest } from '../auth.js';
import {
  Manager,
  ManagerPermissions,
  HeroSlide,
  Coupon,
  SaleCampaign,
  ProductPerformance
} from '../../src/types.js';

const router = Router();

const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

router.post(
  '/upload',
  authenticate,
  requireStaff,
  express.raw({ type: ['image/*', 'video/*'], limit: '30mb' }),
  async (req, res) => {
    const rawContentType = String(req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const ext = ALLOWED_MIME_EXTENSIONS[rawContentType];

    if (!ext) {
      return res.status(400).json({
        error: 'Unsupported file format. Please upload JPG, PNG, WebP, GIF, AVIF, MP4, WebM, or MOV files.',
      });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: 'Uploaded file is empty.' });
    }

    if (req.body.length > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ error: 'File exceeds the 25 MB maximum size.' });
    }

    try {
      await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
      const safeFilename = `${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload destination.' });
      }
      await fs.promises.writeFile(targetPath, req.body);

      return res.status(201).json({
        url: `/uploads/${safeFilename}`,
        filename: safeFilename,
        mimeType: rawContentType,
        size: req.body.length,
      });
    } catch (err) {
      console.error('Media upload failed:', err);
      return res.status(500).json({ error: 'Failed to save uploaded media.' });
    }
  }
);

function buildSalesData(period: string) {
  const store = db.getData();
  const nonCancelledOrders = store.orders.filter(o => o.orderStatus !== 'Cancelled');
  const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = store.orders.length;

  let chartData: { label: string; revenue: number; orders: number }[] = [];

  if (period === 'daily') {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    chartData = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const dayLabel = `${days[d.getDay()]} (${dateStr.slice(5)})`;
      const ordersOnDay = nonCancelledOrders.filter(o => o.createdAt.startsWith(dateStr));
      const rev = ordersOnDay.reduce((sum, o) => sum + o.total, 0);
      return {
        label: dayLabel,
        revenue: rev,
        orders: ordersOnDay.length
      };
    });
  } else if (period === 'weekly') {
    const now = new Date();
    chartData = Array.from({ length: 6 }, (_, i) => {
      const end = new Date(now);
      end.setDate(end.getDate() - (5 - i) * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const ordersInWeek = nonCancelledOrders.filter(o => {
        const t = new Date(o.createdAt).getTime();
        return t >= start.getTime() && t <= end.getTime();
      });
      return {
        label: `Week ${i + 1}`,
        revenue: ordersInWeek.reduce((sum, o) => sum + o.total, 0),
        orders: ordersInWeek.length
      };
    });
  } else if (period === 'yearly') {
    const currentYear = new Date().getFullYear();
    const years = [currentYear - 2, currentYear - 1, currentYear];
    chartData = years.map(yr => {
      const yrStr = String(yr);
      const ordersInYear = nonCancelledOrders.filter(o => o.createdAt.startsWith(yrStr));
      return {
        label: yrStr,
        revenue: ordersInYear.reduce((sum, o) => sum + o.total, 0),
        orders: ordersInYear.length
      };
    });
  } else {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    chartData = months.map((m, idx) => {
      const monthStr = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      const ordersInMonth = nonCancelledOrders.filter(o => o.createdAt.startsWith(monthStr));
      return {
        label: m,
        revenue: ordersInMonth.reduce((sum, o) => sum + o.total, 0),
        orders: ordersInMonth.length
      };
    });
  }

  return { totalRevenue, totalOrders, chartData };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

// Sales & Metrics Overview
router.get('/dashboard', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  const period = String(req.query.period || 'monthly');

  const { totalRevenue, totalOrders, chartData } = buildSalesData(period);
  const totalCustomers = store.users.filter(u => u.role === 'customer').length;
  const totalProducts = store.products.length;

  const pendingOrders = store.orders.filter(o =>
    ['Order Placed', 'Confirmed', 'Processing', 'Packed'].includes(o.orderStatus)
  ).length;
  const deliveredOrders = store.orders.filter(o => o.orderStatus === 'Delivered').length;
  const cancelledOrders = store.orders.filter(o => o.orderStatus === 'Cancelled').length;
  const openCareTickets = store.complaints.filter(c => c.status !== 'Resolved').length;
  const pendingFaqs = (store.faqs || []).filter(f => f.status === 'Pending').length;

  res.json({
    metrics: {
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalVisitors: store.visitors.totalVisits,
      todayVisitors: store.visitors.todayVisits,
      openCareTickets,
      pendingFaqs,
      maintenanceEnabled: store.maintenance.enabled
    },
    chartData,
    visitorHistory: store.visitors.dailyHistory,
    recentOrders: store.orders.slice(0, 6)
  });
});

// Download Sales Report CSV (daily | weekly | monthly | yearly)
router.get('/sales/export', authenticate, requireStaff, (req, res) => {
  const period = String(req.query.period || 'monthly');
  const validPeriods = ['daily', 'weekly', 'monthly', 'yearly'];
  const safePeriod = validPeriods.includes(period) ? period : 'monthly';

  const store = db.getData();
  const { chartData, totalRevenue, totalOrders } = buildSalesData(safePeriod);

  const lines: string[] = [];
  lines.push(['Kagzi Collection Sales Report', `Period: ${safePeriod.toUpperCase()}`, `Generated: ${new Date().toISOString()}`].map(escapeCsvCell).join(','));
  lines.push('');
  lines.push(['Time Bucket', 'Orders Count', 'Revenue (INR)'].map(escapeCsvCell).join(','));
  for (const row of chartData) {
    lines.push([row.label, row.orders, Math.round(row.revenue)].map(escapeCsvCell).join(','));
  }
  lines.push('');
  lines.push(['Total Storefront Orders', totalOrders, Math.round(totalRevenue)].map(escapeCsvCell).join(','));
  lines.push('');
  lines.push(['Order Number', 'Date', 'Customer', 'Status', 'Payment', 'Discount (INR)', 'Total (INR)'].map(escapeCsvCell).join(','));
  for (const o of store.orders) {
    lines.push([
      o.orderNumber,
      o.createdAt.split('T')[0],
      o.customerName,
      o.orderStatus,
      o.paymentStatus,
      Math.round(o.discount),
      Math.round(o.total)
    ].map(escapeCsvCell).join(','));
  }

  const csvContent = lines.join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="kagzi-sales-${safePeriod}.csv"`);
  res.send(csvContent);
});

// Product Performance Analytics
router.get('/products/performance', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  const nonCancelledOrders = store.orders.filter(o => o.orderStatus !== 'Cancelled');

  const performance: ProductPerformance[] = store.products.map(p => {
    let unitsSold = 0;
    let revenue = 0;
    for (const order of nonCancelledOrders) {
      for (const item of order.items) {
        if (item.productId === p.id) {
          unitsSold += item.quantity;
          revenue += item.price * item.quantity;
        }
      }
    }
    const categoryName = store.categories.find(c => c.id === p.categoryId)?.name || 'General';
    return {
      productId: p.id,
      name: p.name,
      brand: p.brand,
      categoryName,
      price: p.discountPrice ?? p.price,
      stock: p.stock,
      unitsSold,
      revenue,
      rating: p.rating,
      reviewCount: p.reviewCount,
      image: p.images[0] || ''
    };
  }).sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold);

  res.json({ performance });
});

// ======================
// HERO MEDIA SLIDER (Images & Videos)
// ======================
router.get('/hero', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  const slides = [...store.heroSlides].sort((a, b) => a.order - b.order);
  res.json({ heroSlides: slides });
});

router.post('/hero', authenticate, requireAdmin, (req, res) => {
  const { type, mediaUrl, posterUrl, eyebrow, title, subtitle, ctaLabel, ctaRoute, ctaParam, isActive } = req.body;
  if (!mediaUrl || !title) {
    return res.status(400).json({ error: 'Uploaded media and slide title are required.' });
  }

  const store = db.getData();
  const newSlide: HeroSlide = {
    id: `hero-${crypto.randomUUID()}`,
    type: type === 'video' ? 'video' : 'image',
    mediaUrl: String(mediaUrl).trim(),
    posterUrl: posterUrl ? String(posterUrl).trim() : undefined,
    eyebrow: String(eyebrow || 'Kagzi Collection').trim(),
    title: String(title).trim(),
    subtitle: String(subtitle || '').trim(),
    ctaLabel: String(ctaLabel || 'Explore Collection').trim(),
    ctaRoute: String(ctaRoute || 'shop').trim(),
    ctaParam: ctaParam ? String(ctaParam).trim() : '',
    isActive: isActive !== undefined ? !!isActive : true,
    order: store.heroSlides.length + 1
  };

  store.heroSlides.push(newSlide);
  db.save();
  res.status(201).json({ slide: newSlide, message: 'Hero media slide added.' });
});

router.put('/hero/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.heroSlides.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Hero slide not found.' });

  const current = store.heroSlides[idx];
  store.heroSlides[idx] = {
    ...current,
    ...req.body,
    id: current.id,
    type: req.body.type === 'video' ? 'video' : req.body.type === 'image' ? 'image' : current.type
  };
  db.save();
  res.json({ slide: store.heroSlides[idx], message: 'Hero media slide updated.' });
});

router.delete('/hero/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.heroSlides.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Hero slide not found.' });

  store.heroSlides.splice(idx, 1);
  db.save();
  res.json({ message: 'Hero slide removed.' });
});

// ======================
// COUPONS (with Time Period)
// ======================
router.get('/coupons', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  res.json({ coupons: store.coupons });
});

router.post('/coupons', authenticate, requireAdmin, (req, res) => {
  const { code, description, discountPercent, minOrderAmount, validFrom, validUntil, isActive } = req.body;
  if (!code || discountPercent === undefined || !validFrom || !validUntil) {
    return res.status(400).json({ error: 'Code, discount percentage, and validity dates are required.' });
  }

  const store = db.getData();
  const cleanCode = String(code).trim().toUpperCase();
  if (store.coupons.some(c => c.code.toUpperCase() === cleanCode)) {
    return res.status(400).json({ error: `Coupon "${cleanCode}" already exists.` });
  }

  const newCoupon: Coupon = {
    id: `coup-${crypto.randomUUID()}`,
    code: cleanCode,
    description: String(description || `${discountPercent}% privilege reduction`).trim(),
    discountPercent: Math.min(90, Math.max(1, Number(discountPercent))),
    minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
    validFrom: String(validFrom),
    validUntil: String(validUntil),
    isActive: isActive !== undefined ? !!isActive : true,
    createdAt: new Date().toISOString()
  };

  store.coupons.unshift(newCoupon);
  db.save();
  res.status(201).json({ coupon: newCoupon, message: `Coupon ${cleanCode} created.` });
});

router.put('/coupons/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.coupons.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Coupon not found.' });

  const current = store.coupons[idx];
  store.coupons[idx] = {
    ...current,
    ...req.body,
    id: current.id,
    code: req.body.code ? String(req.body.code).trim().toUpperCase() : current.code,
    discountPercent: req.body.discountPercent !== undefined
      ? Math.min(90, Math.max(1, Number(req.body.discountPercent)))
      : current.discountPercent,
    minOrderAmount: req.body.minOrderAmount !== undefined
      ? Math.max(0, Number(req.body.minOrderAmount))
      : current.minOrderAmount
  };

  db.save();
  res.json({ coupon: store.coupons[idx], message: 'Coupon updated.' });
});

router.delete('/coupons/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.coupons.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Coupon not found.' });

  store.coupons.splice(idx, 1);
  db.save();
  res.json({ message: 'Coupon deleted.' });
});

// ======================
// SALES CAMPAIGNS
// ======================
router.get('/sales', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  res.json({ salesCampaigns: store.salesCampaigns });
});

router.post('/sales', authenticate, requireAdmin, (req, res) => {
  const { name, description, discountPercent, targetType, targetId, validFrom, validUntil, isActive } = req.body;
  if (!name || discountPercent === undefined || !validFrom || !validUntil) {
    return res.status(400).json({ error: 'Campaign name, discount percentage, and dates are required.' });
  }

  const store = db.getData();
  const newSale: SaleCampaign = {
    id: `sale-${crypto.randomUUID()}`,
    name: String(name).trim(),
    description: String(description || '').trim(),
    discountPercent: Math.min(85, Math.max(1, Number(discountPercent))),
    targetType: targetType === 'category' || targetType === 'product' ? targetType : 'all',
    targetId: targetId ? String(targetId).trim() : undefined,
    validFrom: String(validFrom),
    validUntil: String(validUntil),
    isActive: isActive !== undefined ? !!isActive : true,
    createdAt: new Date().toISOString()
  };

  store.salesCampaigns.unshift(newSale);
  db.save();
  res.status(201).json({ sale: newSale, message: `Sale campaign "${newSale.name}" created.` });
});

router.put('/sales/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.salesCampaigns.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Sale campaign not found.' });

  const current = store.salesCampaigns[idx];
  store.salesCampaigns[idx] = {
    ...current,
    ...req.body,
    id: current.id,
    discountPercent: req.body.discountPercent !== undefined
      ? Math.min(85, Math.max(1, Number(req.body.discountPercent)))
      : current.discountPercent
  };

  db.save();
  res.json({ sale: store.salesCampaigns[idx], message: 'Sale campaign updated.' });
});

router.delete('/sales/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.salesCampaigns.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Sale campaign not found.' });

  store.salesCampaigns.splice(idx, 1);
  db.save();
  res.json({ message: 'Sale campaign deleted.' });
});

// ======================
// CUSTOMER CARE TICKETS & ADMIN REPLY
// ======================
router.get('/care', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  res.json({ tickets: store.complaints });
});

router.put('/care/:id/reply', authenticate, requireStaff, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { adminReply, status } = req.body;

  if (!adminReply || !String(adminReply).trim()) {
    return res.status(400).json({ error: 'A reply message is required.' });
  }

  const store = db.getData();
  const ticket = store.complaints.find(t => t.id === id || t.ticketNumber === id);
  if (!ticket) {
    return res.status(404).json({ error: 'Customer care ticket not found.' });
  }

  ticket.adminReply = String(adminReply).trim();
  ticket.repliedAt = new Date().toISOString();
  ticket.repliedBy = req.user?.name || 'Kagzi Concierge Admin';
  if (status && ['Open', 'In Progress', 'Resolved'].includes(status)) {
    ticket.status = status;
  } else {
    ticket.status = 'Resolved';
  }

  db.save();
  res.json({ ticket, message: `Reply transmitted for ticket ${ticket.ticketNumber}.` });
});

// ======================
// MAINTENANCE MODE WITH TIMER
// ======================
router.get('/maintenance', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  res.json({ maintenance: store.maintenance });
});

router.put('/maintenance', authenticate, requireAdmin, (req, res) => {
  const { enabled, message, durationMinutes, endsAt } = req.body;
  const store = db.getData();

  let computedEndsAt: string | null = store.maintenance.endsAt;
  if (enabled === false) {
    computedEndsAt = null;
  } else if (endsAt) {
    computedEndsAt = new Date(endsAt).toISOString();
  } else if (durationMinutes && Number(durationMinutes) > 0) {
    computedEndsAt = new Date(Date.now() + Number(durationMinutes) * 60 * 1000).toISOString();
  }

  store.maintenance = {
    enabled: enabled !== undefined ? !!enabled : store.maintenance.enabled,
    message: message !== undefined ? String(message).trim() : store.maintenance.message,
    endsAt: computedEndsAt,
    updatedAt: new Date().toISOString()
  };

  db.save();
  res.json({
    maintenance: store.maintenance,
    message: store.maintenance.enabled ? 'Maintenance mode enabled.' : 'Maintenance mode disabled.'
  });
});

// Customers list
router.get('/customers', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  const customers = store.users
    .filter(u => u.role === 'customer')
    .map(u => {
      const { passwordHash: _, salt: __, ...safe } = u;
      const userOrders = store.orders.filter(
        o => o.customerId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
      );
      return {
        ...safe,
        orderCount: userOrders.length,
        totalSpent: userOrders.filter(o => o.orderStatus !== 'Cancelled').reduce((sum, o) => sum + o.total, 0),
        recentOrderDate: userOrders[0]?.createdAt
      };
    });

  res.json({ customers });
});

// Toggle customer active status (Admin only)
router.put('/customers/:id/status', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;
  const store = db.getData();

  const user = store.users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  user.isActive = !!isActive;
  db.save();

  res.json({ message: `Customer account ${user.isActive ? 'activated' : 'deactivated'}.` });
});

// ======================
// MANAGER MANAGEMENT (Admin Only)
// ======================
router.get('/managers', authenticate, requireAdmin, (req, res) => {
  const store = db.getData();
  const safeManagers = store.managers.map(m => {
    const { passwordHash: _, salt: __, ...safe } = m;
    return safe;
  });
  res.json({ managers: safeManagers });
});

router.post('/managers', authenticate, requireAdmin, (req, res) => {
  const { name, email, phone, password, permissions } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const store = db.getData();
  const normalizedEmail = email.trim().toLowerCase();

  const exists =
    store.users.some(u => u.email.toLowerCase() === normalizedEmail) ||
    store.managers.some(m => m.email.toLowerCase() === normalizedEmail);

  if (exists) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  const { hash, salt } = hashPassword(password);

  const defaultPermissions: ManagerPermissions = {
    canViewProducts: true,
    canAddProducts: true,
    canEditProducts: true,
    canViewOrders: true,
    canUpdateOrderStatus: true,
    canViewInventory: true,
    canApproveCancellations: false,
    canDeleteReviews: false,
    ...permissions
  };

  const newManager: Manager & { passwordHash: string; salt: string } = {
    id: `mgr-${crypto.randomUUID()}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone ? phone.trim() : '',
    role: 'manager',
    isActive: true,
    permissions: defaultPermissions,
    createdAt: new Date().toISOString(),
    passwordHash: hash,
    salt
  };

  store.managers.push(newManager);
  db.save();

  const { passwordHash: _, salt: __, ...safe } = newManager;
  res.status(201).json({ manager: safe, message: 'Manager appointed successfully.' });
});

router.put('/managers/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, phone, isActive, permissions, newPassword } = req.body;
  const store = db.getData();

  const manager = store.managers.find(m => m.id === id);
  if (!manager) {
    return res.status(404).json({ error: 'Manager not found.' });
  }

  if (name) manager.name = name.trim();
  if (phone) manager.phone = phone.trim();
  if (isActive !== undefined) manager.isActive = !!isActive;
  if (permissions) {
    manager.permissions = {
      ...manager.permissions,
      ...permissions
    };
  }
  if (newPassword && newPassword.length >= 6) {
    const { hash, salt } = hashPassword(newPassword);
    manager.passwordHash = hash;
    manager.salt = salt;
  }

  db.save();

  const { passwordHash: _, salt: __, ...safe } = manager;
  res.json({ manager: safe, message: 'Manager updated successfully.' });
});

router.delete('/managers/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();

  const idx = store.managers.findIndex(m => m.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Manager not found.' });
  }

  store.managers.splice(idx, 1);
  db.save();

  res.json({ message: 'Manager account removed.' });
});

// Inventory
router.get('/inventory', authenticate, requireStaff, (req, res) => {
  const store = db.getData();
  const inventory = store.products.map(p => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    categoryName: store.categories.find(c => c.id === p.categoryId)?.name || 'General',
    price: p.price,
    stock: p.stock,
    isLowStock: p.stock > 0 && p.stock <= 10,
    isOutOfStock: p.stock <= 0,
    image: p.images[0] || ''
  }));

  res.json({ inventory });
});

export default router;
