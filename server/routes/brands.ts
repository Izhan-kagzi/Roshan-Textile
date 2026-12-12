import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../auth.js';
import { Brand } from '../../src/types.js';

const router = Router();

// Get brands
router.get('/', (req, res) => {
  const store = db.getData();
  const includeInactive = req.query.includeInactive === 'true';
  const brands = includeInactive ? store.brands : store.brands.filter(b => b.isActive);
  res.json({ brands });
});

// Create brand (Admin only)
router.post('/', authenticate, requireAdmin, (req, res) => {
  const { name, description, logo, isActive } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Brand name is required.' });
  }

  const store = db.getData();
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const newBrand: Brand = {
    id: `brand-${crypto.randomUUID()}`,
    name: name.trim(),
    slug,
    description: description || '',
    logo: logo || '/src/assets/images/editorial_craftsmanship_1796668629133.jpg',
    isActive: isActive !== undefined ? !!isActive : true
  };

  store.brands.push(newBrand);
  db.save();

  res.status(201).json({ brand: newBrand, message: 'Brand created successfully.' });
});

// Update brand
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const brandIndex = store.brands.findIndex(b => b.id === id);

  if (brandIndex === -1) {
    return res.status(404).json({ error: 'Brand not found.' });
  }

  const current = store.brands[brandIndex];
  const updated: Brand = {
    ...current,
    ...req.body,
    id: current.id
  };

  store.brands[brandIndex] = updated;
  db.save();

  res.json({ brand: updated, message: 'Brand updated successfully.' });
});

// Delete brand
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();

  const brandIndex = store.brands.findIndex(b => b.id === id);
  if (brandIndex === -1) {
    return res.status(404).json({ error: 'Brand not found.' });
  }

  store.brands.splice(brandIndex, 1);
  db.save();

  res.json({ message: 'Brand deleted successfully.' });
});

export default router;
