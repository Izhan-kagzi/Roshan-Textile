import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import {
  authenticate,
  requireStaff,
  requireManagerPermission,
  AuthenticatedRequest
} from '../auth.js';
import { Review } from '../../src/types.js';

const router = Router();

// Get reviews (filter by productId or type='store')
router.get('/', (req, res) => {
  const { productId, type } = req.query;
  const store = db.getData();

  let list = store.reviews.filter(r => !r.isHidden);

  if (type === 'store') {
    list = list.filter(r => r.type === 'store');
  } else if (productId && typeof productId === 'string') {
    list = list.filter(r => r.type === 'product' && r.productId === productId);
  }

  res.json({ reviews: list });
});

// Submit Product Review (Any signed-in customer; marks isVerifiedPurchase automatically)
router.post('/product', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId, rating, title, comment, images } = req.body;

  if (!productId || !rating || !comment) {
    return res.status(400).json({ error: 'Product ID, rating (1-5), and written comment are required.' });
  }

  const numRating = Number(rating);
  if (numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
  }

  const store = db.getData();
  const product = store.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const userOrders = store.orders.filter(
    o =>
      (o.customerId === req.user?.id || o.customerEmail.toLowerCase() === req.user?.email.toLowerCase()) &&
      o.orderStatus !== 'Cancelled'
  );

  const hasPurchased = userOrders.some(order =>
    order.items.some(it => it.productId === productId)
  );

  const newReview: Review = {
    id: `rev-${crypto.randomUUID()}`,
    type: 'product',
    productId,
    productName: product.name,
    userId: req.user!.id,
    userName: req.user!.name,
    userEmail: req.user!.email,
    rating: numRating,
    title: title ? String(title).trim() : undefined,
    comment: String(comment).trim(),
    images: Array.isArray(images) ? images : [],
    isVerifiedPurchase: hasPurchased,
    createdAt: new Date().toISOString()
  };

  store.reviews.unshift(newReview);

  // Recalculate product rating and review count
  const allProductReviews = store.reviews.filter(
    r => r.type === 'product' && r.productId === productId && !r.isHidden
  );
  const totalStars = allProductReviews.reduce((sum, r) => sum + r.rating, 0);
  product.reviewCount = allProductReviews.length;
  product.rating = Number((totalStars / product.reviewCount).toFixed(1));

  db.save();

  res.status(201).json({
    review: newReview,
    productRating: product.rating,
    reviewCount: product.reviewCount,
    message: 'Thank you for sharing your review.'
  });
});

// Submit Store Experience Review
router.post('/store', authenticate, (req: AuthenticatedRequest, res) => {
  const { rating, title, comment } = req.body;

  if (!rating || !comment) {
    return res.status(400).json({ error: 'Rating and feedback comments are required.' });
  }

  const numRating = Number(rating);
  if (numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
  }

  const store = db.getData();

  const hasOrder = store.orders.some(
    o =>
      (o.customerId === req.user?.id || o.customerEmail.toLowerCase() === req.user?.email.toLowerCase()) &&
      o.orderStatus !== 'Cancelled'
  );

  const newReview: Review = {
    id: `rev-${crypto.randomUUID()}`,
    type: 'store',
    userId: req.user!.id,
    userName: req.user!.name,
    userEmail: req.user!.email,
    rating: numRating,
    title: title ? String(title).trim() : undefined,
    comment: String(comment).trim(),
    isVerifiedPurchase: hasOrder,
    createdAt: new Date().toISOString()
  };

  store.reviews.unshift(newReview);
  db.save();

  res.status(201).json({
    review: newReview,
    message: 'Thank you for sharing your experience with Kagzi Collection.'
  });
});

// Admin / Staff: Reply to Customer Review
router.put('/:id/reply', authenticate, requireStaff, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { adminReply } = req.body;

  if (!adminReply || !String(adminReply).trim()) {
    return res.status(400).json({ error: 'Reply text is required.' });
  }

  const store = db.getData();
  const review = store.reviews.find(r => r.id === id);
  if (!review) {
    return res.status(404).json({ error: 'Review not found.' });
  }

  review.adminReply = String(adminReply).trim();
  review.repliedAt = new Date().toISOString();
  review.repliedBy = req.user?.name || 'Kagzi Collection Concierge';

  db.save();

  res.json({ review, message: 'Admin reply published to review.' });
});

// Admin or permitted Manager: Delete review
router.delete('/:id', authenticate, requireManagerPermission('canDeleteReviews'), (req, res) => {
  const { id } = req.params;
  const store = db.getData();

  const idx = store.reviews.findIndex(r => r.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Review not found.' });
  }

  const deleted = store.reviews.splice(idx, 1)[0];

  if (deleted.productId) {
    const prod = store.products.find(p => p.id === deleted.productId);
    if (prod) {
      const remaining = store.reviews.filter(
        r => r.type === 'product' && r.productId === prod.id && !r.isHidden
      );
      prod.reviewCount = remaining.length;
      prod.rating =
        remaining.length > 0
          ? Number((remaining.reduce((sum, r) => sum + r.rating, 0) / remaining.length).toFixed(1))
          : 5.0;
    }
  }

  db.save();

  res.json({ message: 'Review has been removed.' });
});

export default router;
