import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { authenticate, requireAdmin, AuthenticatedRequest } from '../auth.js';
import { Category } from '../../src/types.js';

const router = Router();

// List categories
router.get('/', (req, res) => {
  const store = db.getData();
  const includeInactive = req.query.includeInactive === 'true';
  const categories = includeInactive
    ? store.categories
    : store.categories.filter(c => c.isActive);

  res.json({ categories });
});

// Create category (Admin only)
router.post('/', authenticate, requireAdmin, (req: AuthenticatedRequest, res) => {
  const { name, description, image, subcategories, isActive } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  const store = db.getData();
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const newCategory: Category = {
    id: `cat-${crypto.randomUUID()}`,
    name: name.trim(),
    slug,
    description: description || '',
    image: image || '/src/assets/images/cat_mens_accessories_1796668629331.jpg',
    subcategories: Array.isArray(subcategories) ? subcategories : [],
    isActive: isActive !== undefined ? !!isActive : true
  };

  store.categories.push(newCategory);
  db.save();

  res.status(201).json({ category: newCategory, message: 'Category created successfully.' });
});

// Update category (Admin only)
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();
  const categoryIndex = store.categories.findIndex(c => c.id === id);

  if (categoryIndex === -1) {
    return res.status(404).json({ error: 'Category not found.' });
  }

  const current = store.categories[categoryIndex];
  const updated: Category = {
    ...current,
    ...req.body,
    id: current.id
  };

  store.categories[categoryIndex] = updated;
  db.save();

  res.json({ category: updated, message: 'Category updated successfully.' });
});

// Delete category (Admin only)
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();

  const categoryIndex = store.categories.findIndex(c => c.id === id);
  if (categoryIndex === -1) {
    return res.status(404).json({ error: 'Category not found.' });
  }

  store.categories.splice(categoryIndex, 1);
  db.save();

  res.json({ message: 'Category deleted successfully.' });
});

export default router;
