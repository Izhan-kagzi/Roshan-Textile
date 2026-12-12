import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  User,
  Manager,
  Product,
  Category,
  Brand,
  Order,
  Review,
  Address,
  HeroSlide,
  Coupon,
  SaleCampaign,
  CustomerCareTicket,
  FaqItem,
  MaintenanceConfig,
  VisitorStats
} from '../src/types.js';

export interface DatabaseSchema {
  users: (User & { passwordHash: string; salt: string })[];
  managers: (Manager & { passwordHash: string; salt: string })[];
  categories: Category[];
  brands: Brand[];
  products: Product[];
  orders: Order[];
  reviews: Review[];
  heroSlides: HeroSlide[];
  coupons: Coupon[];
  salesCampaigns: SaleCampaign[];
  complaints: CustomerCareTicket[];
  faqs: FaqItem[];
  currencyMigratedToInr?: boolean;
  storeReviewsSeeded?: boolean;
  maintenance: MaintenanceConfig;
  visitors: VisitorStats;
  cart: { [userId: string]: { productId: string; quantity: number; selectedVariant?: string }[] };
  wishlist: { [userId: string]: string[] };
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const IMG_HERO_LEATHER = '/src/assets/images/hero_leather_editorial_1796668629176.jpg';
const IMG_HERO_FRAGRANCE = '/src/assets/images/hero_fragrance_editorial_1796668629141.jpg';
const IMG_CAT_MENS = '/src/assets/images/cat_mens_accessories_1796668629331.jpg';
const IMG_CAT_FRAGRANCE = '/src/assets/images/cat_fragrance_1796668628678.jpg';
const IMG_CAT_PERSONAL = '/src/assets/images/cat_personal_care_1796668629476.jpg';
const IMG_CRAFT = '/src/assets/images/editorial_craftsmanship_1796668629133.jpg';

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const verify10k = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  if (hash === verify10k) return true;
  // Support legacy 1000-iteration hashes during migration
  const verify1k = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === verify1k;
}

function getDefaultHeroSlides(): HeroSlide[] {
  return [
    {
      id: 'hero-1',
      type: 'image',
      mediaUrl: IMG_HERO_LEATHER,
      eyebrow: 'Architectural Leather Edit · 2026',
      title: 'Refined Essentials',
      subtitle: 'Hand-burnished Tuscan calfskin wallets and tailored brass hardware crafted in silent proportion.',
      ctaLabel: 'Explore Collection',
      ctaRoute: 'shop',
      ctaParam: '',
      isActive: true,
      order: 1
    },
    {
      id: 'hero-2',
      type: 'image',
      mediaUrl: IMG_HERO_FRAGRANCE,
      eyebrow: 'Maison Haute Parfumerie',
      title: 'Eau Obsidienne',
      subtitle: 'Micro-batch extraits distilled in Grasse with aged Cambodian oud, smoked vetiver, and white amber.',
      ctaLabel: 'Discover Fragrance',
      ctaRoute: 'category',
      ctaParam: 'fragrance',
      isActive: true,
      order: 2
    },
    {
      id: 'hero-3',
      type: 'video',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      posterUrl: IMG_CRAFT,
      eyebrow: 'Atelier Film · Savoir-Faire',
      title: 'Architectural Silence',
      subtitle: 'Inside our Parisian studio where raw botanical essences and fine leather meet minimalist precision.',
      ctaLabel: 'Shop Men’s Accessories',
      ctaRoute: 'category',
      ctaParam: 'mens-accessories',
      isActive: true,
      order: 3
    }
  ];
}

function getDefaultCoupons(): Coupon[] {
  const now = new Date();
  const future = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  return [
    {
      id: 'coup-1',
      code: 'KAGZILUXE',
      description: 'Maison complimentary privilege reduction (10% off)',
      discountPercent: 10,
      minOrderAmount: 0,
      validFrom: past,
      validUntil: future,
      isActive: true,
      createdAt: now.toISOString()
    },
    {
      id: 'coup-2',
      code: 'WELCOME15',
      description: 'First acquisition privilege (15% off orders over ₹5,000)',
      discountPercent: 15,
      minOrderAmount: 5000,
      validFrom: past,
      validUntil: future,
      isActive: true,
      createdAt: now.toISOString()
    }
  ];
}

function getDefaultSalesCampaigns(): SaleCampaign[] {
  const now = new Date();
  const future = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const past = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return [
    {
      id: 'sale-1',
      name: 'Private Archive Seasonal Privilege',
      description: 'Limited seasonal privilege across select fragrances.',
      discountPercent: 10,
      targetType: 'category',
      targetId: 'cat-fragrance',
      validFrom: past,
      validUntil: future,
      isActive: false,
      createdAt: now.toISOString()
    }
  ];
}

function getDefaultComplaints(): CustomerCareTicket[] {
  return [
    {
      id: 'care-1',
      ticketNumber: 'KC-CARE-1001',
      customerName: 'Eleanor Vance',
      customerEmail: 'customer@kagzicollection.com',
      orderNumber: 'KC-2026-000189',
      subject: 'Gift wrapping request for courier dispatch',
      message: 'Could my upcoming shipment be enclosed in matte black architectural linen wrapping without a price invoice inside?',
      status: 'Resolved',
      adminReply: 'Certainly, Madam Vance. Our fulfillment atelier has enclosed your parcel in signature noir linen wrapping with a blind gift card.',
      repliedAt: new Date(Date.now() - 86400000).toISOString(),
      repliedBy: 'Kagzi Concierge Admin',
      createdAt: new Date(Date.now() - 172800000).toISOString()
    }
  ];
}

function getDefaultFaqs(): FaqItem[] {
  const baseTime = Date.now();
  return [
    {
      id: 'faq-1',
      question: 'How do I track my Kagzi Collection order live?',
      answer: 'Every acquisition receives a unique Order ID (for example, KC-2026-000189). Open the Track Order page from the top navigation bar and enter your Order ID to view live dispatch updates directly from our studio.',
      category: 'Orders & Delivery',
      askedByName: 'Kagzi Collection Concierge',
      status: 'Answered',
      repliedBy: 'Kagzi Collection Concierge',
      repliedAt: new Date(baseTime - 5 * 86400000).toISOString(),
      createdAt: new Date(baseTime - 6 * 86400000).toISOString()
    },
    {
      id: 'faq-2',
      question: 'What is the threshold for complimentary courier delivery in INR?',
      answer: 'All orders of ₹5,000 or more qualify for complimentary insured white-glove courier delivery across India and international destinations. Orders below ₹5,000 carry a flat ₹250 courier fee.',
      category: 'Orders & Delivery',
      askedByName: 'Kagzi Collection Concierge',
      status: 'Answered',
      repliedBy: 'Kagzi Collection Concierge',
      repliedAt: new Date(baseTime - 4 * 86400000).toISOString(),
      createdAt: new Date(baseTime - 5 * 86400000).toISOString()
    },
    {
      id: 'faq-3',
      question: 'How are fragrances packaged to protect oil concentration during transit?',
      answer: 'All extraits and eau de parfums are sealed inside cushioned matte-black architectural chambers with thermal insulation liners so temperature shifts never compromise top notes.',
      category: 'Fragrance & Care',
      askedByName: 'Aarav Mehta',
      status: 'Answered',
      repliedBy: 'Kagzi Maison Admin',
      repliedAt: new Date(baseTime - 3 * 86400000).toISOString(),
      createdAt: new Date(baseTime - 4 * 86400000).toISOString()
    },
    {
      id: 'faq-4',
      question: 'How do seasonal sales and privilege coupon codes work?',
      answer: 'Active promotional codes (such as KAGZILUXE or WELCOME15) can be entered inside your Shopping Bag drawer or during checkout. Active seasonal campaigns automatically appear on eligible pieces.',
      category: 'Promotions & Pricing',
      askedByName: 'Kagzi Collection Concierge',
      status: 'Answered',
      repliedBy: 'Kagzi Collection Concierge',
      repliedAt: new Date(baseTime - 2 * 86400000).toISOString(),
      createdAt: new Date(baseTime - 3 * 86400000).toISOString()
    },
    {
      id: 'faq-5',
      question: 'What is your return and order cancellation policy?',
      answer: 'Orders can be requested for cancellation prior to dispatch directly on the Track Order page. Unopened leather goods, fragrances, and sealed personal care packs are eligible for a 30-day return.',
      category: 'Returns & Exchanges',
      askedByName: 'Kagzi Collection Concierge',
      status: 'Answered',
      repliedBy: 'Kagzi Collection Concierge',
      repliedAt: new Date(baseTime - 86400000).toISOString(),
      createdAt: new Date(baseTime - 2 * 86400000).toISOString()
    }
  ];
}

function getDefaultMaintenance(): MaintenanceConfig {
  return {
    enabled: false,
    message: 'Kagzi Collection is currently curating the next seasonal archive. Our boutique will reopen shortly.',
    endsAt: null,
    updatedAt: new Date().toISOString()
  };
}

function getDefaultVisitors(): VisitorStats {
  const today = new Date().toISOString().split('T')[0];
  const history = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return {
      date: d.toISOString().split('T')[0],
      visits: 18 + ((i * 11) % 27)
    };
  });
  return {
    totalVisits: 148,
    todayVisits: history[history.length - 1].visits,
    todayDate: today,
    dailyHistory: history,
    uniqueSessions: []
  };
}

function replaceLegacyImage(url: string | undefined, categoryId?: string): string {
  if (!url || url.includes('unsplash.com') || url.includes('picsum.photos')) {
    if (categoryId === 'cat-fragrance' || categoryId === 'fragrance') return IMG_CAT_FRAGRANCE;
    if (categoryId === 'cat-personal-care' || categoryId === 'personal-care') return IMG_CAT_PERSONAL;
    return IMG_CAT_MENS;
  }
  return url;
}

function getInitialDatabase(): DatabaseSchema {
  const adminPassword = 'Admin@123';
  const adminAuth = hashPassword(adminPassword);
  const managerAuth = hashPassword('Manager@123');
  const customerAuth = hashPassword('Customer@123');

  const defaultCustomerAddress: Address = {
    id: 'addr-1',
    fullName: 'Eleanor Vance',
    phone: '+1 (555) 234-8901',
    street: '742 Evergreen Terrace',
    addressLine1: '742 Evergreen Terrace',
    apartment: 'Suite 400',
    addressLine2: 'Suite 400',
    city: 'Beverly Hills',
    state: 'CA',
    postalCode: '90210',
    country: 'United States',
    isDefault: true,
  };

  const categories: Category[] = [
    {
      id: 'cat-mens-accessories',
      name: "Men's Accessories",
      slug: 'mens-accessories',
      description: 'Handcrafted full-grain leather wallets and tailored Italian belts forged for timeless elegance.',
      image: IMG_CAT_MENS,
      isActive: true,
      subcategories: [
        { id: 'sub-mens-wallets', name: "Men's Wallets", slug: 'mens-wallets', description: 'Slim bifold and cardholders crafted from vegetable-tanned leather.' },
        { id: 'sub-mens-belts', name: "Men's Belts", slug: 'mens-belts', description: 'Reversible and formal full-grain leather belts with brushed hardware.' }
      ]
    },
    {
      id: 'cat-fragrance',
      name: 'Fragrance',
      slug: 'fragrance',
      description: 'Niche artisan extraits de parfum, eau de parfum, and botanical body deodorants.',
      image: IMG_CAT_FRAGRANCE,
      isActive: true,
      subcategories: [
        { id: 'sub-mens-perfumes', name: "Men's Perfumes", slug: 'mens-perfumes', description: 'Rich smoky oud, cedarwood, and vetiver blends.' },
        { id: 'sub-ladies-perfumes', name: "Ladies' Perfumes", slug: 'ladies-perfumes', description: 'Sensual tuberose, damask rose, and powdery amber notes.' },
        { id: 'sub-mens-deodorants', name: "Men's Deodorants", slug: 'mens-deodorants', description: 'Aluminum-free botanical mineral deodorants infused with noble woods.' }
      ]
    },
    {
      id: 'cat-personal-care',
      name: 'Personal Care',
      slug: 'personal-care',
      description: 'Dermatologically certified premium hygiene and diaper formulations for delicate comfort.',
      image: IMG_CAT_PERSONAL,
      isActive: true,
      subcategories: [
        { id: 'sub-childrens-diapers', name: "Children's Diapers", slug: 'childrens-diapers', description: 'Ultra-plush bamboo fiber diapers with 12-hour leak defense for infants and toddlers.' },
        { id: 'sub-adult-diapers', name: "Adult Diapers", slug: 'adult-diapers', description: 'Discreet, breathable high-absorbency protective briefs for active dignity and comfort.' }
      ]
    }
  ];

  const brands: Brand[] = [
    {
      id: 'brand-1',
      name: 'Kagzi Atelier',
      slug: 'kagzi-atelier',
      description: 'Parisian architectural leather studio.',
      logo: IMG_CAT_MENS,
      isActive: true,
    },
    {
      id: 'brand-2',
      name: "L'Artisan Cuir",
      slug: 'lartisan-cuir',
      description: 'Tuscan vegetable-tanned leather essentials.',
      logo: IMG_HERO_LEATHER,
      isActive: true,
    },
    {
      id: 'brand-3',
      name: 'Aura Botanica',
      slug: 'aura-botanica',
      description: 'Niche micro-batch perfumery distilling rare floral absolutes.',
      logo: IMG_CAT_FRAGRANCE,
      isActive: true,
    },
    {
      id: 'brand-4',
      name: 'Eau Obsidienne',
      slug: 'eau-obsidienne',
      description: 'High-concentration extraits de parfum crafted in Grasse.',
      logo: IMG_HERO_FRAGRANCE,
      isActive: true,
    },
    {
      id: 'brand-5',
      name: 'Nuage Pure Baby',
      slug: 'nuage-pure-baby',
      description: 'Pediatrician-developed hypoallergenic organic bamboo infant care.',
      logo: IMG_CAT_PERSONAL,
      isActive: true,
    },
    {
      id: 'brand-6',
      name: 'SereneCare Pure',
      slug: 'serenecare-pure',
      description: 'Dermatological wellness briefs with odor lock technology.',
      logo: IMG_CAT_PERSONAL,
      isActive: true,
    }
  ];

  const products: Product[] = [
    {
      id: 'prod-wallet-1',
      slug: 'mens-leather-wallet-vendome',
      name: 'Noir Bi-Fold Full-Grain Wallet',
      brand: 'Kagzi Atelier',
      categoryId: 'cat-mens-accessories',
      subcategoryId: 'sub-mens-wallets',
      description: 'Sculpted from hand-selected Tuscan calfskin with hand-burnished edges. Features 8 card slots, dual currency divider, and RFID-blocking woven silk lining.',
      specifications: {
        'Material': '100% Full-Grain Tuscan Calfskin',
        'Lining': 'RFID-shielded Moire Silk',
        'Dimensions': '11.5 cm x 9.5 cm x 1.2 cm',
        'Card Capacity': '8-12 Cards + Bills',
        'Origin': 'Handcrafted in Florence, Italy'
      },
      price: 21900,
      discountPrice: 18500,
      rating: 4.9,
      reviewCount: 1,
      stock: 24,
      images: [IMG_CAT_MENS, IMG_HERO_LEATHER],
      variants: [
        { id: 'color', name: 'Leather Tone', options: ['Obsidian Noir', 'Espresso Brown', 'Cognac'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['luxury leather', 'handcrafted', 'rfid'],
      createdAt: '2026-01-10T10:00:00.000Z'
    },
    {
      id: 'prod-wallet-2',
      slug: 'minimalist-alligator-cardholder',
      name: 'Architectural Cardholder in Noir',
      brand: "L'Artisan Cuir",
      categoryId: 'cat-mens-accessories',
      subcategoryId: 'sub-mens-wallets',
      description: 'Ultra-slim profile engineered for jacket pocket discretion. Four diagonal exterior slots and a central bill chamber with hand-waxed linen stitching.',
      specifications: {
        'Material': 'Vegetable-Tanned Buttero Leather',
        'Profile': 'Ultra-slim 4mm thickness',
        'Card Slots': '4 Exterior + 1 Central',
        'Origin': 'Milan, Italy'
      },
      price: 12500,
      rating: 4.8,
      reviewCount: 0,
      stock: 18,
      images: [IMG_HERO_LEATHER, IMG_CAT_MENS],
      variants: [
        { id: 'color', name: 'Color', options: ['Obsidian Noir', 'Saddle Tan'] }
      ],
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,
      tags: ['minimalist', 'leather', 'cardholder'],
      createdAt: '2026-02-01T10:00:00.000Z'
    },
    {
      id: 'prod-belt-1',
      slug: 'reversible-heritage-leather-belt',
      name: 'Reversible Architectural Dress Belt',
      brand: 'Kagzi Atelier',
      categoryId: 'cat-mens-accessories',
      subcategoryId: 'sub-mens-belts',
      description: 'A dual-sided belt rotating effortlessly between Deep Obsidian and Rich Espresso. Accented by a brushed palladium-finish solid steel buckle.',
      specifications: {
        'Width': '35 mm Formal Width',
        'Hardware': 'Brushed Palladium Steel',
        'Construction': 'Dual-layer saddle stitched leather',
        'Reversible': 'Yes (Noir / Espresso)'
      },
      price: 17900,
      discountPrice: 15500,
      rating: 4.9,
      reviewCount: 0,
      stock: 30,
      images: [IMG_HERO_LEATHER, IMG_CAT_MENS],
      variants: [
        { id: 'size', name: 'Waist Size', options: ['32 in / 80 cm', '34 in / 85 cm', '36 in / 90 cm', '38 in / 95 cm'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['belt', 'reversible', 'steel'],
      createdAt: '2026-01-15T12:00:00.000Z'
    },
    {
      id: 'prod-belt-2',
      slug: 'textured-nubuck-casual-belt',
      name: 'Matte Nubuck Artisan Belt',
      brand: "L'Artisan Cuir",
      categoryId: 'cat-mens-accessories',
      subcategoryId: 'sub-mens-belts',
      description: 'Velvety top-grain nubuck leather treated with natural oils for a supple hand-feel. Complemented by antiqued gunmetal hardware.',
      specifications: {
        'Width': '38 mm Smart Casual',
        'Leather': 'Tumbled Italian Nubuck',
        'Buckle': 'Antiqued Gunmetal Alloy',
        'Care': 'Specialist leather brush'
      },
      price: 14900,
      rating: 4.7,
      reviewCount: 0,
      stock: 15,
      images: [IMG_CAT_MENS],
      variants: [
        { id: 'size', name: 'Waist Size', options: ['32 in', '34 in', '36 in', '38 in'] }
      ],
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,
      tags: ['nubuck', 'casual luxury'],
      createdAt: '2026-02-14T09:00:00.000Z'
    },
    {
      id: 'prod-perf-men-1',
      slug: 'oud-santal-extrait-de-parfum',
      name: 'Eau Obsidienne Extrait de Parfum',
      brand: 'Eau Obsidienne',
      categoryId: 'cat-fragrance',
      subcategoryId: 'sub-mens-perfumes',
      description: 'A sovereign masculine signature opening with smoked cardamom and black pepper, evolving into an opulent heart of aged Cambodian oud, Mysore sandalwood, and mineral ambergris.',
      specifications: {
        'Concentration': 'Extrait de Parfum (30% Oil)',
        'Top Notes': 'Black Cardamom, Smoked Incense, Bergamot',
        'Heart Notes': 'Wild Oud, Mysore Sandalwood, Papyrus',
        'Base Notes': 'Ambergris, Smoked Vetiver, Tonka',
        'Sillage': 'Intimate to Enveloping, 14+ Hours'
      },
      price: 26900,
      discountPrice: 23500,
      rating: 5.0,
      reviewCount: 1,
      stock: 19,
      images: [IMG_HERO_FRAGRANCE, IMG_CAT_FRAGRANCE],
      variants: [
        { id: 'volume', name: 'Volume', options: ['50 ml / 1.7 fl oz', '100 ml / 3.4 fl oz'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['oud', 'perfume', 'niche'],
      createdAt: '2026-01-08T14:00:00.000Z'
    },
    {
      id: 'prod-perf-men-2',
      slug: 'vetiver-noir-eau-de-parfum',
      name: 'Architect Vetiver Eau de Parfum',
      brand: 'Aura Botanica',
      categoryId: 'cat-fragrance',
      subcategoryId: 'sub-mens-perfumes',
      description: 'Crisp Haitian vetiver electrified with sparkling grapefruit zest, pink peppercorn, and an earthy damp cedarwood accord.',
      specifications: {
        'Concentration': 'Eau de Parfum (22%)',
        'Top Notes': 'Grapefruit, Pink Pepper, Elemi',
        'Heart Notes': 'Haitian Vetiver, Geranium, Atlas Cedar',
        'Base Notes': 'Oakmoss, Benzoin, Patchouli'
      },
      price: 18200,
      rating: 4.8,
      reviewCount: 0,
      stock: 22,
      images: [IMG_CAT_FRAGRANCE, IMG_HERO_FRAGRANCE],
      variants: [
        { id: 'volume', name: 'Volume', options: ['50 ml', '100 ml'] }
      ],
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,
      tags: ['vetiver', 'fresh woody'],
      createdAt: '2026-02-10T16:00:00.000Z'
    },
    {
      id: 'prod-perf-women-1',
      slug: 'rose-damascena-doree-parfum',
      name: 'Iris & Damask Noir Extrait',
      brand: 'Eau Obsidienne',
      categoryId: 'cat-fragrance',
      subcategoryId: 'sub-ladies-perfumes',
      description: 'An intoxicating homage to nocturnal Grasse. Hand-harvested May rose infused with cold Florentine orris butter and soft white musk.',
      specifications: {
        'Concentration': 'Extrait de Parfum (28%)',
        'Top Notes': 'White Bergamot, Litchi, Mandarin',
        'Heart Notes': 'May Rose Absolute, Florentine Orris, Peony',
        'Base Notes': 'White Amber, Cashmere Musk, Cedar'
      },
      price: 28900,
      discountPrice: 24900,
      rating: 4.9,
      reviewCount: 0,
      stock: 14,
      images: [IMG_CAT_FRAGRANCE, IMG_HERO_FRAGRANCE],
      variants: [
        { id: 'volume', name: 'Volume', options: ['50 ml / 1.7 fl oz', '100 ml / 3.4 fl oz'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['rose', 'ladies perfume', 'luxury'],
      createdAt: '2026-01-20T11:00:00.000Z'
    },
    {
      id: 'prod-perf-women-2',
      slug: 'soleil-blanc-vanille-pure',
      name: 'Fleur Blanche & Ambre Mineral',
      brand: 'Aura Botanica',
      categoryId: 'cat-fragrance',
      subcategoryId: 'sub-ladies-perfumes',
      description: 'A luminous mineral floral capturing jasmine sambac, crisp neroli, and salted white amber.',
      specifications: {
        'Concentration': 'Eau de Parfum (20%)',
        'Top Notes': 'Bergamot, Neroli, Cardamom',
        'Heart Notes': 'Ylang-Ylang, Jasmine Sambac, Tuberose',
        'Base Notes': 'Mineral Amber, Tonka Bean, White Cedar'
      },
      price: 20900,
      rating: 4.9,
      reviewCount: 0,
      stock: 16,
      images: [IMG_HERO_FRAGRANCE],
      variants: [
        { id: 'volume', name: 'Volume', options: ['50 ml', '100 ml'] }
      ],
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,
      tags: ['floral', 'amber', 'mineral'],
      createdAt: '2026-02-12T15:00:00.000Z'
    },
    {
      id: 'prod-deo-1',
      slug: 'botanical-cedar-mineral-deodorant',
      name: 'Bergamot & Vetiver Botanical Deodorant',
      brand: 'Aura Botanica',
      categoryId: 'cat-fragrance',
      subcategoryId: 'sub-mens-deodorants',
      description: 'Aluminum-free and baking soda-free formula powered by bio-fermented enzymes and arrowroot. Glides cleanly with notes of bergamot, vetiver, and sage.',
      specifications: {
        'Formula': '100% Plant-Derived, Aluminum-Free',
        'Duration': '24-Hour Clean Odor Neutralization',
        'Finish': 'Clear, Non-Staining Stick',
        'Volume': '75 g / 2.6 oz'
      },
      price: 3990,
      discountPrice: 3490,
      rating: 4.8,
      reviewCount: 0,
      stock: 45,
      images: [IMG_CAT_FRAGRANCE],
      variants: [
        { id: 'pack', name: 'Quantity', options: ['Single Stick (75g)', 'Duo Pack (2 x 75g)'] }
      ],
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: false,
      isActive: true,
      tags: ['deodorant', 'botanical', 'aluminum-free'],
      createdAt: '2026-01-22T08:00:00.000Z'
    },
    {
      id: 'prod-diaper-child-1',
      slug: 'purecuddle-ultra-soft-bamboo-infant-diapers',
      name: 'Nuage Organic Bamboo Infant Diapers',
      brand: 'Nuage Pure Baby',
      categoryId: 'cat-personal-care',
      subcategoryId: 'sub-childrens-diapers',
      description: 'Crafted with 100% unbleached organic bamboo topsheet and super-absorbent plant core. Features wetness indicator, 3D contour leak barriers, and silky elastic waistband.',
      specifications: {
        'Materials': '100% Certified Organic Bamboo & FSC Fluff Pulp',
        'Certifications': 'OEKO-TEX Standard 100, Dermatest Excellent',
        'Protection': 'Up to 12 Hours Overnight Dryness',
        'Hypoallergenic': 'Zero chlorine, phthalates, parabens, or synthetic fragrance'
      },
      price: 5490,
      discountPrice: 4690,
      rating: 4.9,
      reviewCount: 0,
      stock: 80,
      images: [IMG_CAT_PERSONAL],
      variants: [
        { id: 'size', name: 'Diaper Size', options: ['Newborn (<10 lbs / 72ct)', 'Size 1 (8-14 lbs / 68ct)', 'Size 2 (12-18 lbs / 64ct)', 'Size 3 (16-28 lbs / 58ct)'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['baby diapers', 'organic bamboo', 'hypoallergenic'],
      createdAt: '2026-01-18T10:00:00.000Z'
    },
    {
      id: 'prod-diaper-adult-1',
      slug: 'serenecare-maximum-absorbency-briefs',
      name: 'SereneCare Discreet Protective Briefs',
      brand: 'SereneCare Pure',
      categoryId: 'cat-personal-care',
      subcategoryId: 'sub-adult-diapers',
      description: 'Elevated dignity and supreme security. Designed with whisper-quiet dermatological micro-breathable fabric and antimicrobial odor neutralizing barrier.',
      specifications: {
        'Absorbency Level': 'Maximum Overnight (Up to 2,800 ml)',
        'Fabric': 'Cotton-touch silent breathable backing',
        'Odor Defense': 'Bio-active odor trap technology',
        'Fastening': 'Refastenable wide micro-hook tabs'
      },
      price: 6590,
      discountPrice: 5790,
      rating: 4.9,
      reviewCount: 0,
      stock: 50,
      images: [IMG_CAT_PERSONAL],
      variants: [
        { id: 'size', name: 'Waist Size', options: ['Medium (32"-44" / 28ct)', 'Large (40"-58" / 26ct)', 'X-Large (52"-66" / 22ct)'] }
      ],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,
      tags: ['adult diapers', 'overnight briefs', 'wellness care'],
      createdAt: '2026-01-25T11:00:00.000Z'
    }
  ];

  const orders: Order[] = [
    {
      id: 'order-1',
      orderNumber: 'KC-2026-000124',
      customerId: 'user-customer',
      customerName: 'Eleanor Vance',
      customerEmail: 'customer@kagzicollection.com',
      customerPhone: '+1 (555) 234-8901',
      shippingAddress: defaultCustomerAddress,
      items: [
        {
          productId: 'prod-wallet-1',
          productName: 'Noir Bi-Fold Full-Grain Wallet',
          productImage: IMG_CAT_MENS,
          price: 18500,
          quantity: 1,
          selectedVariant: 'Obsidian Noir'
        },
        {
          productId: 'prod-perf-men-1',
          productName: 'Eau Obsidienne Extrait de Parfum',
          productImage: IMG_HERO_FRAGRANCE,
          price: 23500,
          quantity: 1,
          selectedVariant: '100 ml / 3.4 fl oz'
        }
      ],
      subtotal: 42000,
      discount: 4200,
      couponCode: 'KAGZILUXE',
      shippingCost: 0,
      total: 37800,
      paymentMethod: 'Private Client Card (Visa 4242)',
      paymentStatus: 'Paid',
      orderStatus: 'Delivered',
      trackingNumber: 'TRK-984210985',
      carrier: 'Kagzi White-Glove Express',
      timeline: [
        { status: 'Order Placed', date: '2026-02-10T14:30:00.000Z', description: 'Order confirmed and payment verified.' },
        { status: 'Confirmed', date: '2026-02-10T14:35:00.000Z', description: 'Routed to Kagzi Collection atelier.' },
        { status: 'Processing', date: '2026-02-11T09:00:00.000Z', description: 'Inspected and linen-wrapped.' },
        { status: 'Packed', date: '2026-02-11T16:00:00.000Z', description: 'Sealed in architectural noir presentation box.' },
        { status: 'Shipped', date: '2026-02-12T10:15:00.000Z', description: 'Dispatched via white-glove courier.' },
        { status: 'Out for Delivery', date: '2026-02-14T08:30:00.000Z', description: 'Out for final delivery in Beverly Hills.' },
        { status: 'Delivered', date: '2026-02-14T13:45:00.000Z', description: 'Delivered and signed by Eleanor Vance.' }
      ],
      createdAt: '2026-02-10T14:30:00.000Z'
    },
    {
      id: 'order-2',
      orderNumber: 'KC-2026-000189',
      customerId: 'user-customer',
      customerName: 'Eleanor Vance',
      customerEmail: 'customer@kagzicollection.com',
      customerPhone: '+1 (555) 234-8901',
      shippingAddress: defaultCustomerAddress,
      items: [
        {
          productId: 'prod-diaper-child-1',
          productName: 'Nuage Organic Bamboo Infant Diapers',
          productImage: IMG_CAT_PERSONAL,
          price: 4690,
          quantity: 1,
          selectedVariant: 'Size 1 (8-14 lbs / 68ct)'
        }
      ],
      subtotal: 4690,
      discount: 0,
      shippingCost: 250,
      total: 4940,
      paymentMethod: 'Apple Pay',
      paymentStatus: 'Paid',
      orderStatus: 'Shipped',
      trackingNumber: 'TRK-771890241',
      carrier: 'DHL Express Prestige',
      timeline: [
        { status: 'Order Placed', date: '2026-03-01T10:00:00.000Z', description: 'Order confirmed and payment verified.' },
        { status: 'Confirmed', date: '2026-03-01T10:05:00.000Z', description: 'Priority dispatch assigned.' },
        { status: 'Processing', date: '2026-03-01T11:00:00.000Z', description: 'Quality verification passed.' },
        { status: 'Packed', date: '2026-03-01T15:30:00.000Z', description: 'Package sealed in climate-controlled carton.' },
        { status: 'Shipped', date: '2026-03-02T08:00:00.000Z', description: 'Departed distribution center.' }
      ],
      createdAt: '2026-03-01T10:00:00.000Z'
    }
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      type: 'product',
      productId: 'prod-wallet-1',
      productName: 'Noir Bi-Fold Full-Grain Wallet',
      userId: 'user-customer',
      userName: 'Eleanor Vance',
      userEmail: 'customer@kagzicollection.com',
      rating: 5,
      title: 'Exquisite leather craftsmanship and architectural profile',
      comment: 'The grain of the Tuscan calfskin is extraordinary. It arrived in a matte obsidian presentation box with a linen dustbag.',
      isVerifiedPurchase: true,
      adminReply: 'Thank you for your patronage, Eleanor. We craft every Noir Bi-Fold in limited batches in Florence.',
      repliedAt: '2026-02-17T10:00:00.000Z',
      repliedBy: 'Kagzi Collection Concierge',
      createdAt: '2026-02-16T19:00:00.000Z'
    },
    {
      id: 'rev-2',
      type: 'product',
      productId: 'prod-perf-men-1',
      productName: 'Eau Obsidienne Extrait de Parfum',
      userId: 'user-customer',
      userName: 'Eleanor Vance',
      userEmail: 'customer@kagzicollection.com',
      rating: 5,
      title: 'Sublime sillage and quiet sophistication',
      comment: 'An extraordinary composition. The smoked cardamom opening transitions smoothly into sandalwood and aged oud.',
      isVerifiedPurchase: true,
      createdAt: '2026-02-17T11:20:00.000Z'
    },
    {
      id: 'rev-store-1',
      type: 'store',
      userId: 'user-customer',
      userName: 'Eleanor Vance',
      userEmail: 'customer@kagzicollection.com',
      authorTitle: 'Creative Director',
      rating: 5,
      title: 'Minimalist perfection from unboxing to concierge',
      comment: 'Flawless presentation, swift dispatch, and attentive client care. Kagzi Collection sets a remarkable standard.',
      isVerifiedPurchase: true,
      adminReply: 'We are honored by your words and look forward to welcoming you again.',
      repliedAt: '2026-02-19T09:30:00.000Z',
      repliedBy: 'Kagzi Collection Maison',
      createdAt: '2026-02-18T14:10:00.000Z'
    },
    {
      id: 'rev-store-2',
      type: 'store',
      userId: 'user-customer-2',
      userName: 'Aarav Mehta',
      authorTitle: 'Architect',
      rating: 5,
      title: 'Silent proportion in every detail',
      comment: 'From vegetable-tanned leather carry to Eau Obsidienne, every piece arrived in crisp gallery packaging with effortless polish.',
      isVerifiedPurchase: true,
      createdAt: '2026-02-22T11:45:00.000Z'
    },
    {
      id: 'rev-store-3',
      type: 'store',
      userId: 'user-customer-3',
      userName: 'Meera Kapoor',
      authorTitle: 'Verified Patron',
      rating: 5,
      title: 'Unmatched restraint and courier precision',
      comment: 'From daily leather essentials to gifting editions, Kagzi Collection transformed how I curate understated luxury.',
      isVerifiedPurchase: true,
      createdAt: '2026-02-25T16:20:00.000Z'
    }
  ];

  return {
    users: [
      {
        id: 'user-admin',
        name: 'Kagzi Collection Administrator',
        email: 'admin@kagzicollection.com',
        phone: '+1 (555) 100-0001',
        role: 'admin',
        addresses: [defaultCustomerAddress],
        createdAt: '2026-01-01T00:00:00.000Z',
        isActive: true,
        totalSpent: 0,
        orderCount: 0,
        passwordHash: adminAuth.hash,
        salt: adminAuth.salt
      },
      {
        id: 'user-customer',
        name: 'Eleanor Vance',
        email: 'customer@kagzicollection.com',
        phone: '+1 (555) 234-8901',
        role: 'customer',
        addresses: [defaultCustomerAddress],
        createdAt: '2026-01-10T00:00:00.000Z',
        isActive: true,
        totalSpent: 42740,
        orderCount: 2,
        passwordHash: customerAuth.hash,
        salt: customerAuth.salt
      }
    ],
    managers: [
      {
        id: 'manager-1',
        name: 'Jean-Luc Moreau',
        email: 'manager@kagzicollection.com',
        phone: '+1 (555) 789-0123',
        role: 'manager',
        isActive: true,
        permissions: {
          canViewProducts: true,
          canAddProducts: true,
          canEditProducts: true,
          canViewOrders: true,
          canUpdateOrderStatus: true,
          canViewInventory: true,
          canApproveCancellations: false,
          canDeleteReviews: false
        },
        createdAt: '2026-01-15T00:00:00.000Z',
        passwordHash: managerAuth.hash,
        salt: managerAuth.salt
      }
    ],
    categories,
    brands,
    products,
    orders,
    reviews,
    heroSlides: getDefaultHeroSlides(),
    coupons: getDefaultCoupons(),
    salesCampaigns: getDefaultSalesCampaigns(),
    complaints: getDefaultComplaints(),
    faqs: getDefaultFaqs(),
    currencyMigratedToInr: true,
    storeReviewsSeeded: true,
    maintenance: getDefaultMaintenance(),
    visitors: getDefaultVisitors(),
    cart: {
      'user-customer': []
    },
    wishlist: {
      'user-customer': ['prod-perf-women-1', 'prod-belt-1']
    }
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.loadDatabase();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private migrateDatabase(raw: any): DatabaseSchema {
    let changed = false;
    const data = raw as DatabaseSchema;

    // 1. Ensure requested admin@kagzicollection.com account exists with requested Admin@123 password
    const targetAdminPass = 'Admin@123';
    if (Array.isArray(data.managers)) {
      const beforeLen = data.managers.length;
      data.managers = data.managers.filter(
        m => m.email.toLowerCase() !== 'admin@kagzicollection.com'
      );
      if (data.managers.length !== beforeLen) {
        changed = true;
      }
    }

    const existingKagziAdmin = (data.users || []).find(
      u => u.email.toLowerCase() === 'admin@kagzicollection.com'
    );
    const legacyAdmin = (data.users || []).find(
      u => u.email.toLowerCase() === 'admin@atelier.com'
    );

    if (!existingKagziAdmin) {
      const creds = hashPassword(targetAdminPass);
      if (legacyAdmin) {
        legacyAdmin.email = 'admin@kagzicollection.com';
        legacyAdmin.name = 'Kagzi Collection Administrator';
        legacyAdmin.role = 'admin';
        legacyAdmin.isActive = true;
        legacyAdmin.passwordHash = creds.hash;
        legacyAdmin.salt = creds.salt;
      } else {
        data.users.unshift({
          id: 'user-admin',
          name: 'Kagzi Collection Administrator',
          email: 'admin@kagzicollection.com',
          phone: '+1 (555) 100-0001',
          role: 'admin',
          addresses: [],
          createdAt: new Date().toISOString(),
          isActive: true,
          totalSpent: 0,
          orderCount: 0,
          passwordHash: creds.hash,
          salt: creds.salt
        });
      }
      changed = true;
    } else {
      if (existingKagziAdmin.role !== 'admin') {
        existingKagziAdmin.role = 'admin';
        changed = true;
      }
      if (!existingKagziAdmin.isActive) {
        existingKagziAdmin.isActive = true;
        changed = true;
      }
      const passwordMatches =
        Boolean(existingKagziAdmin.passwordHash && existingKagziAdmin.salt) &&
        verifyPassword(targetAdminPass, existingKagziAdmin.passwordHash, existingKagziAdmin.salt);
      if (!passwordMatches) {
        const creds = hashPassword(targetAdminPass);
        existingKagziAdmin.passwordHash = creds.hash;
        existingKagziAdmin.salt = creds.salt;
        changed = true;
      }
    }

    // Upgrade legacy customer/manager emails from atelier.com to kagzicollection.com
    for (const user of data.users || []) {
      if (user.email.toLowerCase() === 'customer@atelier.com') {
        user.email = 'customer@kagzicollection.com';
        changed = true;
      }
    }
    for (const mgr of data.managers || []) {
      if (mgr.email.toLowerCase() === 'manager@atelier.com') {
        mgr.email = 'manager@kagzicollection.com';
        changed = true;
      }
    }
    for (const rev of data.reviews || []) {
      if (rev.userEmail?.toLowerCase() === 'customer@atelier.com') {
        rev.userEmail = 'customer@kagzicollection.com';
        changed = true;
      }
    }

    // 2. Replace legacy unsplash image URLs with local assets & normalize order numbers
    for (const cat of data.categories || []) {
      const nextImg = replaceLegacyImage(cat.image, cat.id);
      if (nextImg !== cat.image) {
        cat.image = nextImg;
        changed = true;
      }
    }
    for (const brand of data.brands || []) {
      const nextLogo = replaceLegacyImage(brand.logo);
      if (nextLogo !== brand.logo) {
        brand.logo = nextLogo;
        changed = true;
      }
    }
    for (const prod of data.products || []) {
      const nextImgs = (prod.images || []).map(img => replaceLegacyImage(img, prod.categoryId));
      if (JSON.stringify(nextImgs) !== JSON.stringify(prod.images)) {
        prod.images = nextImgs.length > 0 ? nextImgs : [replaceLegacyImage('', prod.categoryId)];
        changed = true;
      }
    }
    for (const ord of data.orders || []) {
      if (ord.orderNumber && ord.orderNumber.startsWith('ORB-')) {
        ord.orderNumber = ord.orderNumber.replace(/^ORB-/, 'KC-');
        changed = true;
      }
      if (ord.customerEmail?.toLowerCase() === 'customer@atelier.com') {
        ord.customerEmail = 'customer@kagzicollection.com';
        changed = true;
      }
      for (const it of ord.items || []) {
        const nextImg = replaceLegacyImage(it.productImage);
        if (nextImg !== it.productImage) {
          it.productImage = nextImg;
          changed = true;
        }
      }
    }

    // 3. Ensure new feature collections exist
    if (!Array.isArray(data.heroSlides) || data.heroSlides.length === 0) {
      data.heroSlides = getDefaultHeroSlides();
      changed = true;
    }
    if (!Array.isArray(data.coupons)) {
      data.coupons = getDefaultCoupons();
      changed = true;
    }
    if (!Array.isArray(data.salesCampaigns)) {
      data.salesCampaigns = getDefaultSalesCampaigns();
      changed = true;
    }
    if (!Array.isArray(data.complaints)) {
      data.complaints = getDefaultComplaints();
      changed = true;
    }
    if (!Array.isArray(data.faqs) || data.faqs.length === 0) {
      data.faqs = getDefaultFaqs();
      changed = true;
    }
    if (!data.maintenance) {
      data.maintenance = getDefaultMaintenance();
      changed = true;
    }
    if (!data.visitors) {
      data.visitors = getDefaultVisitors();
      changed = true;
    }

    // 4. One-time migration of all monetary amounts from USD to INR (₹)
    if (!data.currencyMigratedToInr) {
      const INR_RATE = 85;
      for (const prod of data.products || []) {
        prod.price = Math.round((Number(prod.price) || 0) * INR_RATE);
        if (prod.discountPrice !== undefined && prod.discountPrice !== null) {
          prod.discountPrice = Math.round((Number(prod.discountPrice) || 0) * INR_RATE);
        }
      }
      for (const ord of data.orders || []) {
        for (const it of ord.items || []) {
          it.price = Math.round((Number(it.price) || 0) * INR_RATE);
        }
        ord.subtotal = Math.round((Number(ord.subtotal) || 0) * INR_RATE);
        ord.discount = Math.round((Number(ord.discount) || 0) * INR_RATE);
        ord.shippingCost = Math.round((Number(ord.shippingCost) || 0) * INR_RATE);
        ord.total = Math.round((Number(ord.total) || 0) * INR_RATE);
      }
      for (const coup of data.coupons || []) {
        if (coup.minOrderAmount && coup.minOrderAmount > 0) {
          coup.minOrderAmount = coup.code === 'WELCOME15' ? 5000 : Math.round(coup.minOrderAmount * INR_RATE);
        }
        if (coup.code === 'WELCOME15') {
          coup.description = 'First acquisition privilege (15% off orders over ₹5,000)';
        }
      }
      for (const usr of data.users || []) {
        if (usr.totalSpent) {
          usr.totalSpent = Math.round(usr.totalSpent * INR_RATE);
        }
      }
      data.currencyMigratedToInr = true;
      changed = true;
    }

    // 5. One-time seed of multi-slide store reviews for testimonial carousel
    if (!data.storeReviewsSeeded) {
      const existingIds = new Set((data.reviews || []).map(r => r.id));
      const vanceRev = (data.reviews || []).find(r => r.id === 'rev-store-1');
      if (vanceRev && !vanceRev.authorTitle) {
        vanceRev.authorTitle = 'Creative Director';
      }
      const additionalStoreReviews: Review[] = [
        {
          id: 'rev-store-2',
          type: 'store',
          userId: 'user-customer-2',
          userName: 'Aarav Mehta',
          authorTitle: 'Architect',
          rating: 5,
          title: 'Silent proportion in every detail',
          comment: 'From vegetable-tanned leather carry to Eau Obsidienne, every piece arrived in crisp gallery packaging with effortless polish.',
          isVerifiedPurchase: true,
          createdAt: '2026-02-22T11:45:00.000Z'
        },
        {
          id: 'rev-store-3',
          type: 'store',
          userId: 'user-customer-3',
          userName: 'Meera Kapoor',
          authorTitle: 'Verified Patron',
          rating: 5,
          title: 'Unmatched restraint and courier precision',
          comment: 'From daily leather essentials to gifting editions, Kagzi Collection transformed how I curate understated luxury.',
          isVerifiedPurchase: true,
          createdAt: '2026-02-25T16:20:00.000Z'
        }
      ];
      if (!Array.isArray(data.reviews)) data.reviews = [];
      for (const extra of additionalStoreReviews) {
        if (!existingIds.has(extra.id)) {
          data.reviews.push(extra);
        }
      }
      data.storeReviewsSeeded = true;
      changed = true;
    }

    if (changed) {
      this.saveDatabase(data);
    }

    return data;
  }

  private loadDatabase(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return this.migrateDatabase(parsed);
      } catch (err) {
        console.error('Failed to read db.json, re-initializing seed data', err);
      }
    }
    const initial = getInitialDatabase();
    this.saveDatabase(initial);
    return initial;
  }

  public save() {
    this.saveDatabase(this.data);
  }

  private saveDatabase(data: DatabaseSchema) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  public getData(): DatabaseSchema {
    return this.data;
  }
}

export const db = new Database();
