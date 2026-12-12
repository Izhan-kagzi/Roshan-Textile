import { Router } from 'express';
import { db } from '../db.js';
import { authenticate, AuthenticatedRequest } from '../auth.js';

const router = Router();

// Get customer wishlist
router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const store = db.getData();
  const userId = req.user!.id;
  const productIds = store.wishlist[userId] || [];

  const items = productIds
    .map(id => {
      const product = store.products.find(p => p.id === id);
      if (!product) return null;
      return {
        productId: id,
        addedAt: new Date().toISOString(),
        product
      };
    })
    .filter(Boolean);

  res.json({ wishlist: items });
});

// Toggle or add item to wishlist
router.post('/', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId } = req.body;
  const store = db.getData();
  const userId = req.user!.id;

  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  if (!store.wishlist[userId]) {
    store.wishlist[userId] = [];
  }

  const index = store.wishlist[userId].indexOf(productId);
  let isSaved = false;

  if (index > -1) {
    store.wishlist[userId].splice(index, 1);
    isSaved = false;
  } else {
    store.wishlist[userId].push(productId);
    isSaved = true;
  }

  db.save();

  res.json({
    isSaved,
    message: isSaved ? 'Saved to your private wishlist.' : 'Removed from wishlist.',
    wishlist: store.wishlist[userId]
  });
});

// Remove item from wishlist
router.delete('/:productId', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId } = req.params;
  const store = db.getData();
  const userId = req.user!.id;

  if (store.wishlist[userId]) {
    store.wishlist[userId] = store.wishlist[userId].filter(id => id !== productId);
    db.save();
  }

  res.json({ message: 'Removed from wishlist.' });
});

export default router;
