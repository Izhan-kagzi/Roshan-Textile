import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import {
  authenticate,
  optionalAuthenticate,
  requireManagerPermission,
  AuthenticatedRequest
} from '../auth.js';
import { Order, OrderItem, OrderStatus } from '../../src/types.js';

const router = Router();

// Generate unique Order Number like KC-2026-000125
function generateOrderNumber(storeOrders: Order[]): string {
  const currentYear = new Date().getFullYear();
  const count = storeOrders.length + 125;
  const padded = String(count).padStart(6, '0');
  const candidate = `KC-${currentYear}-${padded}`;
  const exists = storeOrders.some(o => o.orderNumber === candidate);
  if (exists) {
    return `KC-${currentYear}-${padded}-${Math.floor(100 + Math.random() * 900)}`;
  }
  return candidate;
}

// Track Order publicly by orderNumber
router.get('/track/:orderNumber', (req, res) => {
  const { orderNumber } = req.params;
  const store = db.getData();

  const cleanNumber = orderNumber.trim().toUpperCase();
  const order = store.orders.find(o => o.orderNumber.toUpperCase() === cleanNumber);

  if (!order) {
    return res.status(404).json({
      error: `No order found with number "${orderNumber}". Please verify your receipt.`
    });
  }

  res.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      customerName: order.customerName,
      items: order.items,
      total: order.total,
      subtotal: order.subtotal,
      discount: order.discount,
      couponCode: order.couponCode,
      shippingCost: order.shippingCost,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      orderStatus: order.orderStatus,
      shippingAddress: {
        fullName: order.shippingAddress.fullName,
        phone: order.shippingAddress.phone,
        street: order.shippingAddress.street || order.shippingAddress.addressLine1,
        addressLine1: order.shippingAddress.addressLine1 || order.shippingAddress.street,
        addressLine2: order.shippingAddress.addressLine2 || order.shippingAddress.apartment,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        country: order.shippingAddress.country,
        postalCode: order.shippingAddress.postalCode
      },
      carrier: order.carrier,
      trackingNumber: order.trackingNumber,
      estimatedDelivery: order.estimatedDelivery,
      timeline: order.timeline,
      cancellationRequest: order.cancellationRequest
    }
  });
});

// List Orders (Customer gets own orders; Admin/Manager gets all)
router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const store = db.getData();

  if (req.role === 'customer') {
    const userOrders = store.orders
      .filter(o => o.customerId === req.user?.id || o.customerEmail.toLowerCase() === req.user?.email.toLowerCase())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({ orders: userOrders });
  }

  if (req.role === 'admin' || (req.role === 'manager' && (req.user as any).permissions?.canViewOrders)) {
    const allOrders = [...store.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return res.json({ orders: allOrders });
  }

  return res.status(403).json({ error: 'Unauthorized to view orders.' });
});

// Get Single Order details
router.get('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const store = db.getData();

  const order = store.orders.find(o => o.id === id || o.orderNumber === id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  if (
    req.role === 'customer' &&
    order.customerId !== req.user?.id &&
    order.customerEmail.toLowerCase() !== req.user?.email.toLowerCase()
  ) {
    return res.status(403).json({ error: 'You do not have permission to view this order.' });
  }

  res.json({ order });
});

// Place Order (Supports authenticated customers and guest checkout with email)
router.post('/', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const { items, shippingAddress, paymentMethod, couponCode, customerEmail } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  const streetVal = shippingAddress?.street || shippingAddress?.addressLine1;
  if (!shippingAddress || !shippingAddress.fullName || !streetVal || !shippingAddress.city) {
    return res.status(400).json({ error: 'Complete shipping address is required.' });
  }

  const store = db.getData();
  const todayStr = new Date().toISOString().split('T')[0];

  // Active sale campaigns
  const activeSales = store.salesCampaigns.filter(s => {
    if (!s.isActive) return false;
    if (s.validFrom && todayStr < s.validFrom) return false;
    if (s.validUntil && todayStr > s.validUntil) return false;
    return true;
  });

  // 1. Stock validation & calculation
  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const it of items) {
    const product = store.products.find(p => p.id === it.productId);
    if (!product) {
      return res.status(400).json({ error: `Product not found: ${it.productId}` });
    }

    if (!product.isActive) {
      return res.status(400).json({ error: `"${product.name}" is currently unavailable.` });
    }

    const requestedQty = Number(it.quantity) || 1;
    if (product.stock < requestedQty) {
      return res.status(400).json({
        error: `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${requestedQty}.`
      });
    }

    let unitPrice = product.discountPrice ?? product.price;
    // Check if an active sale campaign gives an even better price
    for (const sale of activeSales) {
      const applies =
        sale.targetType === 'all' ||
        (sale.targetType === 'category' && sale.targetId === product.categoryId) ||
        (sale.targetType === 'product' && sale.targetId === product.id);
      if (applies) {
        const campaignPrice = Math.round(product.price * (1 - sale.discountPercent / 100));
        if (campaignPrice < unitPrice) {
          unitPrice = campaignPrice;
        }
      }
    }

    subtotal += unitPrice * requestedQty;

    orderItems.push({
      id: `item-${crypto.randomUUID()}`,
      productId: product.id,
      productName: product.name,
      productImage: product.images[0] || '',
      price: unitPrice,
      quantity: requestedQty,
      selectedVariant: it.selectedVariant
    });
  }

  // 2. Deduct stock
  for (const it of items) {
    const product = store.products.find(p => p.id === it.productId);
    if (product) {
      product.stock = Math.max(0, product.stock - (Number(it.quantity) || 1));
    }
  }

  // 3. Dynamic coupon discount calculation
  let discount = 0;
  let appliedCode: string | undefined;
  if (couponCode && typeof couponCode === 'string') {
    const cleanCode = couponCode.trim().toUpperCase();
    const coupon = store.coupons.find(c => c.code.toUpperCase() === cleanCode && c.isActive);
    if (coupon) {
      const inRange =
        (!coupon.validFrom || todayStr >= coupon.validFrom) &&
        (!coupon.validUntil || todayStr <= coupon.validUntil);
      if (inRange && subtotal >= (coupon.minOrderAmount || 0)) {
        discount = Math.round(subtotal * (coupon.discountPercent / 100));
        appliedCode = coupon.code;
      }
    }
  }

  const shippingCost = subtotal >= 5000 ? 0 : 250;
  const grandTotal = Math.max(0, subtotal - discount + shippingCost);

  const orderNumber = generateOrderNumber(store.orders);
  const now = new Date().toISOString();
  const estDelivery = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();

  const newOrder: Order = {
    id: `order-${crypto.randomUUID()}`,
    orderNumber,
    customerId: req.user?.id,
    customerName: shippingAddress.fullName || req.user?.name || 'Valued Client',
    customerEmail: req.user?.email || customerEmail || 'guest@kagzicollection.com',
    customerPhone: shippingAddress.phone || (req.user as any)?.phone || '',
    shippingAddress: {
      ...shippingAddress,
      street: streetVal,
      addressLine1: streetVal
    },
    items: orderItems,
    subtotal,
    discount,
    couponCode: appliedCode,
    shippingCost,
    total: grandTotal,
    paymentMethod: paymentMethod || 'Private Client Card',
    paymentStatus: 'Paid',
    orderStatus: 'Order Placed',
    trackingNumber: `TRK-${Math.floor(100000000 + Math.random() * 900000000)}`,
    carrier: 'Kagzi White-Glove Courier',
    estimatedDelivery: estDelivery,
    timeline: [
      {
        status: 'Order Placed',
        date: now,
        description: 'Order placed successfully and payment verified.'
      },
      {
        status: 'Confirmed',
        date: now,
        description: 'Order assigned unique tracking ID and queued at Kagzi Collection.'
      }
    ],
    createdAt: now
  };

  store.orders.unshift(newOrder);

  if (req.user && req.role === 'customer') {
    const userInDb = store.users.find(u => u.id === req.user?.id);
    if (userInDb) {
      userInDb.totalSpent = (userInDb.totalSpent || 0) + grandTotal;
      userInDb.orderCount = (userInDb.orderCount || 0) + 1;
    }
    store.cart[req.user.id] = [];
  }

  db.save();

  res.status(201).json({
    order: newOrder,
    orderNumber: newOrder.orderNumber,
    message: `Order ${newOrder.orderNumber} confirmed.`
  });
});

// Request Order Cancellation
router.post('/:id/cancellation', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { reason, remarks } = req.body;

  if (!reason || reason.trim().length === 0) {
    return res.status(400).json({ error: 'A cancellation reason is required.' });
  }

  const store = db.getData();
  const order = store.orders.find(o => o.id === id || o.orderNumber === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  if (
    req.user &&
    req.role === 'customer' &&
    order.customerId &&
    order.customerId !== req.user.id &&
    order.customerEmail.toLowerCase() !== req.user.email.toLowerCase()
  ) {
    return res.status(403).json({ error: 'You are not authorized to cancel this order.' });
  }

  if (order.orderStatus === 'Delivered' || order.orderStatus === 'Cancelled') {
    return res.status(400).json({
      error: `Cannot request cancellation for an order that is already ${order.orderStatus.toLowerCase()}.`
    });
  }

  if (order.cancellationRequest && order.cancellationRequest.status === 'Pending') {
    return res.status(400).json({ error: 'A cancellation request is already pending review.' });
  }

  order.cancellationRequest = {
    requestedAt: new Date().toISOString(),
    reason: reason.trim(),
    remarks: remarks ? String(remarks).trim() : undefined,
    status: 'Pending'
  };

  db.save();

  res.json({
    order,
    message: 'Cancellation request received. Our concierge team will review your request promptly.'
  });
});

// Admin / Permitted Manager: Decide on Cancellation
router.put('/:id/cancellation-decision', authenticate, requireManagerPermission('canApproveCancellations'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { decision, decisionReason } = req.body;

  if (decision !== 'Approved' && decision !== 'Rejected') {
    return res.status(400).json({ error: 'Decision must be "Approved" or "Rejected".' });
  }

  const store = db.getData();
  const order = store.orders.find(o => o.id === id || o.orderNumber === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  if (!order.cancellationRequest) {
    return res.status(400).json({ error: 'No cancellation request exists for this order.' });
  }

  const now = new Date().toISOString();
  order.cancellationRequest.status = decision;
  order.cancellationRequest.decisionReason = decisionReason || '';
  order.cancellationRequest.decidedAt = now;
  order.cancellationRequest.decidedBy = req.user?.name || 'Administrator';

  if (decision === 'Approved') {
    order.orderStatus = 'Cancelled';
    order.timeline.push({
      status: 'Cancelled',
      date: now,
      description: `Order cancelled upon customer request. Reason: ${decisionReason || 'Approved by management'}`
    });

    for (const it of order.items) {
      const prod = store.products.find(p => p.id === it.productId);
      if (prod) {
        prod.stock += it.quantity;
      }
    }
  }

  db.save();

  res.json({
    order,
    message: `Cancellation request ${decision.toLowerCase()} successfully.`
  });
});

// Staff: Live Update Order Status, Carrier & Tracking Number
router.put('/:id/status', authenticate, requireManagerPermission('canUpdateOrderStatus'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { status, description, carrier, trackingNumber } = req.body;

  const validStatuses: OrderStatus[] = [
    'Order Placed',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Invalid status: ${status}` });
  }

  const store = db.getData();
  const order = store.orders.find(o => o.id === id || o.orderNumber === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  order.orderStatus = status;
  if (carrier) order.carrier = String(carrier).trim();
  if (trackingNumber) order.trackingNumber = String(trackingNumber).trim();

  const now = new Date().toISOString();
  order.timeline.push({
    status,
    date: now,
    description: description || `Live status updated to ${status} by ${req.user?.name || 'Admin'}.`
  });

  db.save();

  res.json({ order, message: `Order ${order.orderNumber} updated to "${status}".` });
});

export default router;
