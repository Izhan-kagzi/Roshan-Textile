import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import {
  authenticate,
  requireAdmin,
  requireManagerPermission,
  AuthenticatedRequest
} from '../auth.js';
import { Product } from '../../src/types.js';

const router = Router();

// Global product listing with advanced search, filtering, and sorting
router.get('/', (req, res) => {
  const store = db.getData();
  let items = [...store.products];

  // If not staff, only return active products
  const isStaff = req.query.includeInactive === 'true';
  if (!isStaff) {
    items = items.filter(p => p.isActive);
  }

  const {
    search,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    rating,
    inStock,
    discountOnly,
    isFeatured,
    isBestSeller,
    isNewArrival,
    sort,
    page = '1',
    limit = '50'
  } = req.query;

  // Search keyword across name, brand, category name, description, and tags
  if (search && typeof search === 'string') {
    const q = search.toLowerCase().trim();
    items = items.filter(p => {
      const cat = store.categories.find(c => c.id === p.categoryId);
      const catName = cat ? cat.name.toLowerCase() : '';
      const tags = (p.tags || []).join(' ').toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        catName.includes(q) ||
        p.description.toLowerCase().includes(q) ||
        tags.includes(q)
      );
    });
  }

  // Category filter (by ID or Slug)
  if (category && typeof category === 'string' && category !== 'all') {
    const matchedCategory = store.categories.find(c => c.id === category || c.slug === category);
    if (matchedCategory) {
      items = items.filter(p => p.categoryId === matchedCategory.id);
    }
  }

  // Subcategory filter (by ID or Slug)
  if (subcategory && typeof subcategory === 'string' && subcategory !== 'all') {
    items = items.filter(p => p.subcategoryId === subcategory || p.subcategoryId.includes(subcategory));
  }

  // Brand filter
  if (brand && typeof brand === 'string' && brand !== 'all') {
    const brandsList = brand.split(',');
    items = items.filter(p => brandsList.includes(p.brand));
  }

  // Price range filter
  if (minPrice) {
    const min = parseFloat(minPrice as string);
    if (!isNaN(min)) {
      items = items.filter(p => (p.discountPrice ?? p.price) >= min);
    }
  }
  if (maxPrice) {
    const max = parseFloat(maxPrice as string);
    if (!isNaN(max)) {
      items = items.filter(p => (p.discountPrice ?? p.price) <= max);
    }
  }

  // Rating filter
  if (rating) {
    const minRating = parseFloat(rating as string);
    if (!isNaN(minRating)) {
      items = items.filter(p => p.rating >= minRating);
    }
  }

  // In Stock filter
  if (inStock === 'true') {
    items = items.filter(p => p.stock > 0);
  }

  // Discount only filter
  if (discountOnly === 'true') {
    items = items.filter(p => p.discountPrice && p.discountPrice < p.price);
  }

  // Flags
  if (isFeatured === 'true') items = items.filter(p => p.isFeatured);
  if (isBestSeller === 'true') items = items.filter(p => p.isBestSeller);
  if (isNewArrival === 'true') items = items.filter(p => p.isNewArrival);

  // Sorting
  switch (sort) {
    case 'price-low':
      items.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
      break;
    case 'price-high':
      items.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
      break;
    case 'rating':
      items.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'newest':
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'best-selling':
      items.sort((a, b) => (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));
      break;
    case 'featured':
    default:
      items.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
      break;
  }

  // Pagination
  const pageNum = parseInt(page as string, 10) || 1;
  const pageSize = parseInt(limit as string, 10) || 50;
  const total = items.length;
  const paginated = items.slice((pageNum - 1) * pageSize, pageNum * pageSize);

  res.json({
    products: paginated,
    pagination: {
      total,
      page: pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  });
});

// Fast debounced search suggestions endpoint
router.get('/search/suggestions', (req, res) => {
  const { q } = req.query;
  if (!q || typeof q !== 'string' || q.trim().length === 0) {
    return res.json({ products: [], categories: [], brands: [] });
  }

  const query = q.toLowerCase().trim();
  const store = db.getData();

  const matchedProducts = store.products
    .filter(p => p.isActive && (p.name.toLowerCase().includes(query) || p.brand.toLowerCase().includes(query)))
    .slice(0, 6)
    .map(p => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      price: p.price,
      discountPrice: p.discountPrice,
      image: p.images[0] || '',
      categoryName: store.categories.find(c => c.id === p.categoryId)?.name || ''
    }));

  const matchedCategories = store.categories
    .filter(c => c.isActive && c.name.toLowerCase().includes(query))
    .slice(0, 3)
    .map(c => ({ id: c.id, name: c.name, slug: c.slug }));

  const matchedBrands = store.brands
    .filter(b => b.isActive && b.name.toLowerCase().includes(query))
    .slice(0, 3)
    .map(b => ({ id: b.id, name: b.name, slug: b.slug }));

  res.json({
    products: matchedProducts,
    categories: matchedCategories,
    brands: matchedBrands
  });
});

// Get product by slug or id
router.get('/:identifier', (req, res) => {
  const { identifier } = req.params;
  const store = db.getData();

  const product = store.products.find(p => p.id === identifier || p.slug === identifier);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // Also gather related products in same category
  const relatedProducts = store.products
    .filter(p => p.isActive && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);

  // Return product's verified reviews
  const productReviews = store.reviews.filter(r => r.productId === product.id && !r.isHidden);

  res.json({
    product,
    relatedProducts,
    reviews: productReviews
  });
});

// Create product (Admin or Manager with canAddProducts)
router.post('/', authenticate, requireManagerPermission('canAddProducts'), (req: AuthenticatedRequest, res) => {
  const {
    name,
    brand,
    categoryId,
    subcategoryId,
    description,
    specifications,
    price,
    discountPrice,
    stock,
    images,
    variants,
    isFeatured,
    isBestSeller,
    isNewArrival,
    tags
  } = req.body;

  if (!name || !brand || !categoryId || price === undefined) {
    return res.status(400).json({ error: 'Name, brand, category, and price are required.' });
  }

  const store = db.getData();
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + `-${Date.now().toString().slice(-4)}`;

  const newProduct: Product = {
    id: `prod-${crypto.randomUUID()}`,
    slug,
    name: name.trim(),
    brand: brand.trim(),
    categoryId,
    subcategoryId: subcategoryId || '',
    description: description || '',
    specifications: specifications || {},
    price: Number(price),
    discountPrice: discountPrice ? Number(discountPrice) : undefined,
    rating: 5.0,
    reviewCount: 0,
    stock: Number(stock) || 0,
    images: Array.isArray(images) && images.length > 0 ? images : ['/src/assets/images/cat_mens_accessories_1796668629331.jpg'],
    variants: variants || [],
    isFeatured: !!isFeatured,
    isBestSeller: !!isBestSeller,
    isNewArrival: !!isNewArrival,
    isActive: true,
    tags: tags || [],
    createdAt: new Date().toISOString()
  };

  store.products.unshift(newProduct);
  db.save();

  res.status(201).json({ product: newProduct, message: 'Product created successfully.' });
});

// Update product (Admin or Manager with canEditProducts)
router.put('/:id', authenticate, requireManagerPermission('canEditProducts'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const store = db.getData();
  const productIndex = store.products.findIndex(p => p.id === id);

  if (productIndex === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const current = store.products[productIndex];
  const updated: Product = {
    ...current,
    ...req.body,
    id: current.id, // Immutable ID
    price: req.body.price !== undefined ? Number(req.body.price) : current.price,
    discountPrice: req.body.discountPrice !== undefined ? (req.body.discountPrice ? Number(req.body.discountPrice) : undefined) : current.discountPrice,
    stock: req.body.stock !== undefined ? Number(req.body.stock) : current.stock,
  };

  store.products[productIndex] = updated;
  db.save();

  res.json({ product: updated, message: 'Product updated successfully.' });
});

// Delete product (ADMIN ONLY! Historical orders remain preserved)
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const store = db.getData();

  const productIndex = store.products.findIndex(p => p.id === id);
  if (productIndex === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // Remove from product catalog. Existing orders store snapshot of item so history remains preserved!
  store.products.splice(productIndex, 1);
  db.save();

  res.json({ message: 'Product removed from catalog.' });
});

export default router;
