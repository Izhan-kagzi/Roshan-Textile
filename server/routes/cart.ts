import { Router } from 'express';
import { db } from '../db.js';
import { authenticate, AuthenticatedRequest } from '../auth.js';

const router = Router();

// Get customer cart
router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const store = db.getData();
  const userId = req.user!.id;
  const userCart = store.cart[userId] || [];

  // Populate product details & check stock
  const populated = userCart
    .map(it => {
      const product = store.products.find(p => p.id === it.productId);
      if (!product) return null;
      return {
        id: `${it.productId}-${it.selectedVariant || 'default'}`,
        productId: it.productId,
        quantity: Math.min(it.quantity, Math.max(1, product.stock)),
        selectedVariant: it.selectedVariant,
        product
      };
    })
    .filter(Boolean);

  res.json({ cart: populated });
});

// Add or update cart item
router.post('/', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId, quantity, selectedVariant } = req.body;
  const store = db.getData();
  const userId = req.user!.id;

  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  const product = store.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  if (product.stock <= 0) {
    return res.status(400).json({ error: 'This item is currently out of stock.' });
  }

  if (!store.cart[userId]) {
    store.cart[userId] = [];
  }

  const existingIndex = store.cart[userId].findIndex(
    it => it.productId === productId && it.selectedVariant === selectedVariant
  );

  const addQty = Number(quantity) || 1;

  if (existingIndex > -1) {
    const newQty = store.cart[userId][existingIndex].quantity + addQty;
    if (newQty > product.stock) {
      return res.status(400).json({
        error: `Cannot add more than ${product.stock} units of ${product.name} (stock limit reached).`
      });
    }
    store.cart[userId][existingIndex].quantity = newQty;
  } else {
    if (addQty > product.stock) {
      return res.status(400).json({
        error: `Only ${product.stock} units available.`
      });
    }
    store.cart[userId].push({
      productId,
      quantity: addQty,
      selectedVariant
    });
  }

  db.save();

  res.json({ message: 'Added to your luxury selection.', cart: store.cart[userId] });
});

// Update quantity
router.put('/:productId', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId } = req.params;
  const { quantity, selectedVariant } = req.body;
  const store = db.getData();
  const userId = req.user!.id;

  if (!store.cart[userId]) store.cart[userId] = [];

  const itemIndex = store.cart[userId].findIndex(
    it => it.productId === productId && (selectedVariant ? it.selectedVariant === selectedVariant : true)
  );

  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not in cart.' });
  }

  const product = store.products.find(p => p.id === productId);
  const newQty = Number(quantity);

  if (newQty <= 0) {
    store.cart[userId].splice(itemIndex, 1);
  } else {
    if (product && newQty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} units in stock.` });
    }
    store.cart[userId][itemIndex].quantity = newQty;
  }

  db.save();
  res.json({ message: 'Cart updated.' });
});

// Remove item
router.delete('/:productId', authenticate, (req: AuthenticatedRequest, res) => {
  const { productId } = req.params;
  const { selectedVariant } = req.query;
  const store = db.getData();
  const userId = req.user!.id;

  if (store.cart[userId]) {
    store.cart[userId] = store.cart[userId].filter(
      it => !(it.productId === productId && (selectedVariant ? it.selectedVariant === selectedVariant : true))
    );
    db.save();
  }

  res.json({ message: 'Item removed from bag.' });
});

// Clear cart
router.delete('/', authenticate, (req: AuthenticatedRequest, res) => {
  const store = db.getData();
  const userId = req.user!.id;
  store.cart[userId] = [];
  db.save();
  res.json({ message: 'Cart cleared.' });
});

export default router;
