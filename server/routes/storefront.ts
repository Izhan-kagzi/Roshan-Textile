import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { optionalAuthenticate, AuthenticatedRequest } from '../auth.js';
import { CustomerCareTicket } from '../../src/types.js';

const router = Router();

// Public storefront configuration: Hero slides, active sales campaigns, maintenance status
router.get('/config', (req, res) => {
  const store = db.getData();

  // Auto-expire maintenance if timer elapsed
  if (store.maintenance.enabled && store.maintenance.endsAt) {
    const endTime = new Date(store.maintenance.endsAt).getTime();
    if (!isNaN(endTime) && Date.now() >= endTime) {
      store.maintenance.enabled = false;
      store.maintenance.endsAt = null;
      store.maintenance.updatedAt = new Date().toISOString();
      db.save();
    }
  }

  const todayStr = new Date().toISOString().split('T')[0];

  const activeSlides = [...store.heroSlides]
    .filter(s => s.isActive)
    .sort((a, b) => a.order - b.order);

  const activeSales = store.salesCampaigns.filter(s => {
    if (!s.isActive) return false;
    if (s.validFrom && todayStr < s.validFrom) return false;
    if (s.validUntil && todayStr > s.validUntil) return false;
    return true;
  });

  const activeCoupons = store.coupons
    .filter(c => {
      if (!c.isActive) return false;
      if (c.validFrom && todayStr < c.validFrom) return false;
      if (c.validUntil && todayStr > c.validUntil) return false;
      return true;
    })
    .map(c => ({
      code: c.code,
      description: c.description,
      discountPercent: c.discountPercent,
      minOrderAmount: c.minOrderAmount,
      validUntil: c.validUntil
    }));

  res.json({
    heroSlides: activeSlides,
    salesCampaigns: activeSales,
    activeCoupons,
    maintenance: store.maintenance,
    visitors: {
      totalVisits: store.visitors.totalVisits,
      todayVisits: store.visitors.todayVisits
    }
  });
});

// Track Storefront Visitor
router.post('/visit', (req, res) => {
  const { sessionId } = req.body || {};
  const store = db.getData();
  const todayStr = new Date().toISOString().split('T')[0];

  if (store.visitors.todayDate !== todayStr) {
    store.visitors.todayDate = todayStr;
    store.visitors.todayVisits = 0;
    store.visitors.uniqueSessions = [];
  }

  const sid = typeof sessionId === 'string' && sessionId.trim()
    ? sessionId.trim()
    : `anon-${crypto.randomUUID()}`;

  if (!store.visitors.uniqueSessions.includes(sid)) {
    store.visitors.uniqueSessions.push(sid);
    // Keep uniqueSessions bounded
    if (store.visitors.uniqueSessions.length > 5000) {
      store.visitors.uniqueSessions = store.visitors.uniqueSessions.slice(-2000);
    }
    store.visitors.totalVisits += 1;
    store.visitors.todayVisits += 1;

    const historyEntry = store.visitors.dailyHistory.find(h => h.date === todayStr);
    if (historyEntry) {
      historyEntry.visits += 1;
    } else {
      store.visitors.dailyHistory.push({ date: todayStr, visits: 1 });
      if (store.visitors.dailyHistory.length > 30) {
        store.visitors.dailyHistory = store.visitors.dailyHistory.slice(-30);
      }
    }

    db.save();
  }

  res.json({
    totalVisits: store.visitors.totalVisits,
    todayVisits: store.visitors.todayVisits
  });
});

// Validate Coupon Code with Time Period Enforcement
router.post('/coupons/validate', (req, res) => {
  const { code, subtotal = 0 } = req.body;
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Please enter a coupon code.' });
  }

  const cleanCode = code.trim().toUpperCase();
  const store = db.getData();
  const coupon = store.coupons.find(c => c.code.toUpperCase() === cleanCode);

  if (!coupon || !coupon.isActive) {
    return res.status(404).json({ error: `Coupon "${cleanCode}" is not valid or inactive.` });
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (coupon.validFrom && todayStr < coupon.validFrom) {
    return res.status(400).json({ error: `Coupon "${cleanCode}" becomes active on ${coupon.validFrom}.` });
  }
  if (coupon.validUntil && todayStr > coupon.validUntil) {
    return res.status(400).json({ error: `Coupon "${cleanCode}" expired on ${coupon.validUntil}.` });
  }

  const numericSubtotal = Number(subtotal) || 0;
  if (coupon.minOrderAmount && numericSubtotal < coupon.minOrderAmount) {
    return res.status(400).json({
      error: `Coupon "${cleanCode}" requires a minimum subtotal of ₹${coupon.minOrderAmount.toLocaleString('en-IN')}.`
    });
  }

  const discountAmount = Math.round(numericSubtotal * (coupon.discountPercent / 100));

  res.json({
    valid: true,
    coupon,
    discountAmount,
    message: `Privilege code "${coupon.code}" applied (${coupon.discountPercent}% off).`
  });
});

// Submit Customer Care Complaint / Inquiry
router.post('/care', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const { customerName, customerEmail, orderNumber, category, subject, message, attachments } = req.body;

  if (!customerName || !customerEmail || !subject || !message) {
    return res.status(400).json({
      error: 'Name, email, subject, and message are required.'
    });
  }

  const sanitizedAttachments = Array.isArray(attachments)
    ? attachments
        .slice(0, 5)
        .filter((f: any) => f && typeof f.name === 'string')
        .map((f: any) => ({
          name: String(f.name).slice(0, 140),
          size: Number(f.size) || 0,
          type: String(f.type || '').slice(0, 80)
        }))
    : undefined;

  const store = db.getData();
  const ticketNumber = `KC-CARE-${1001 + store.complaints.length}`;

  const newTicket: CustomerCareTicket = {
    id: `care-${crypto.randomUUID()}`,
    ticketNumber,
    userId: req.user?.id,
    customerName: String(customerName).trim(),
    customerEmail: String(customerEmail).trim().toLowerCase(),
    orderNumber: orderNumber ? String(orderNumber).trim().toUpperCase() : undefined,
    category: category ? String(category).trim() : undefined,
    subject: String(subject).trim(),
    message: String(message).trim(),
    attachments: sanitizedAttachments && sanitizedAttachments.length > 0 ? sanitizedAttachments : undefined,
    status: 'Open',
    createdAt: new Date().toISOString()
  };

  store.complaints.unshift(newTicket);
  db.save();

  res.status(201).json({
    ticket: newTicket,
    message: `Your inquiry (${ticketNumber}) has been received by Kagzi Collection Concierge.`
  });
});

// Lookup Customer Care Tickets (for signed-in user or by email/ticketNumber)
router.get('/care', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const { email, ticketNumber } = req.query;
  const store = db.getData();

  if (ticketNumber && typeof ticketNumber === 'string') {
    const cleanTicket = ticketNumber.trim().toUpperCase();
    const ticket = store.complaints.find(t => t.ticketNumber.toUpperCase() === cleanTicket);
    if (!ticket) {
      return res.status(404).json({ error: `Ticket "${cleanTicket}" not found.` });
    }
    return res.json({ tickets: [ticket] });
  }

  if (req.user) {
    const userTickets = store.complaints.filter(
      t => t.userId === req.user?.id || t.customerEmail.toLowerCase() === req.user?.email.toLowerCase()
    );
    return res.json({ tickets: userTickets });
  }

  if (email && typeof email === 'string') {
    const cleanEmail = email.trim().toLowerCase();
    const emailTickets = store.complaints.filter(
      t => t.customerEmail.toLowerCase() === cleanEmail
    );
    return res.json({ tickets: emailTickets });
  }

  return res.json({ tickets: [] });
});

export default router;
