import React, { useState, useEffect, useMemo } from 'react';
import {
  SlidersHorizontal,
  X,
  ChevronRight,
  RotateCcw,
  Check,
  Grid,
  Columns,
  Star
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.js';
import { Product, Category, Brand, SaleCampaign } from '../types.js';
import { apiRequest } from '../lib/api.js';

interface ProductListingViewProps {
  initialCategory?: string;
  initialSubcategory?: string;
  categories: Category[];
  brands: Brand[];
  salesCampaigns?: SaleCampaign[];
  onSelectProduct: (product: Product) => void;
  onNavigate: (view: string, param?: string) => void;
}

function getActiveSalePercent(product: Product, salesCampaigns: SaleCampaign[]): number {
  let maxPercent = 0;
  for (const sale of salesCampaigns) {
    if (!sale.isActive) continue;
    const applies =
      sale.targetType === 'all' ||
      (sale.targetType === 'category' && sale.targetId === product.categoryId) ||
      (sale.targetType === 'product' && sale.targetId === product.id);
    if (applies && sale.discountPercent > maxPercent) {
      maxPercent = sale.discountPercent;
    }
  }
  return maxPercent;
}

export const ProductListingView: React.FC<ProductListingViewProps> = ({
  initialCategory = 'all',
  initialSubcategory = 'all',
  categories,
  brands,
  salesCampaigns = [],
  onSelectProduct,
  onNavigate,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(initialSubcategory || 'all');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<string>('featured');

  // Layout state
  const [gridCols, setGridCols] = useState<3 | 4>(3);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Synchronize cleanly when navigation props change
  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
    setSelectedSubcategory(initialSubcategory || 'all');
  }, [initialCategory, initialSubcategory]);

  // Fetch products
  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (selectedCategory && selectedCategory !== 'all') {
          queryParams.append('category', selectedCategory);
        }
        if (selectedSubcategory && selectedSubcategory !== 'all') {
          queryParams.append('subcategory', selectedSubcategory);
        }
        if (selectedBrands.length > 0) {
          queryParams.append('brand', selectedBrands.join(','));
        }
        if (priceRange[0] > 0) {
          queryParams.append('minPrice', priceRange[0].toString());
        }
        if (priceRange[1] < 100000) {
          queryParams.append('maxPrice', priceRange[1].toString());
        }
        if (inStockOnly) {
          queryParams.append('inStock', 'true');
        }
        if (sortBy) {
          queryParams.append('sort', sortBy);
        }

        const data = await apiRequest<{ products: Product[] }>(`/products?${queryParams.toString()}`);
        setProducts(data.products || []);
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadProducts();
  }, [selectedCategory, selectedSubcategory, selectedBrands, priceRange, inStockOnly, sortBy]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (onSaleOnly) {
      result = result.filter(
        p =>
          (!!p.discountPrice && p.discountPrice < p.price) ||
          getActiveSalePercent(p, salesCampaigns) > 0
      );
    }

    if (ratingFilter !== null) {
      result = result.filter(p => p.rating >= ratingFilter);
    }

    return result;
  }, [products, onSaleOnly, ratingFilter, salesCampaigns]);

  const toggleBrand = (brandName: string) => {
    setSelectedBrands(prev =>
      prev.includes(brandName) ? prev.filter(b => b !== brandName) : [...prev, brandName]
    );
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedBrands([]);
    setPriceRange([0, 100000]);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setRatingFilter(null);
    setSortBy('featured');
  };

  const activeCategoryObj = categories.find(
    c =>
      c.slug === selectedCategory ||
      c.id === selectedCategory ||
      (selectedSubcategory !== 'all' &&
        c.subcategories?.some(s => s.slug === selectedSubcategory || s.id === selectedSubcategory))
  );
  const activeSubcategoryObj = activeCategoryObj?.subcategories?.find(
    s => s.slug === selectedSubcategory || s.id === selectedSubcategory
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumbs & Header */}
      <div className="border-b border-zinc-200 pb-6">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-3">
          <button onClick={() => onNavigate('home')} className="hover:text-zinc-950">
            Home
          </button>
          <ChevronRight className="w-3 h-3 text-zinc-400" />
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubcategory('all');
            }}
            className="hover:text-zinc-950"
          >
            Shop
          </button>
          {activeCategoryObj && (
            <>
              <ChevronRight className="w-3 h-3 text-zinc-400" />
              <span className="text-zinc-950 font-medium">{activeCategoryObj.name}</span>
            </>
          )}
          {activeSubcategoryObj && (
            <>
              <ChevronRight className="w-3 h-3 text-zinc-400" />
              <span className="text-zinc-950 font-medium">{activeSubcategoryObj.name}</span>
            </>
          )}
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
              {activeSubcategoryObj?.name || activeCategoryObj?.name || 'All Collections'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1 max-w-xl leading-relaxed">
              {activeSubcategoryObj?.description ||
                activeCategoryObj?.description ||
                'Explore handcrafted leather wallets, belts, niche extraits de parfum, and pure personal care essentials.'}
            </p>
          </div>

          <span className="text-xs text-zinc-500 tabular-nums">
            Showing <strong className="text-zinc-950 font-medium">{filteredProducts.length}</strong> pieces
          </span>
        </div>
      </div>

      {/* Subcategory Quick Bar */}
      {activeCategoryObj && activeCategoryObj.subcategories && activeCategoryObj.subcategories.length > 0 && (
        <div className="flex overflow-x-auto flex-nowrap sm:flex-wrap gap-2 pb-1">
          <button
            onClick={() => setSelectedSubcategory('all')}
            className={`px-4 py-2 min-h-[40px] shrink-0 text-xs uppercase tracking-wider transition-colors border ${
              selectedSubcategory === 'all'
                ? 'bg-zinc-950 text-white border-zinc-950'
                : 'bg-white text-zinc-950 border-zinc-200 hover:border-zinc-950'
            }`}
          >
            All {activeCategoryObj.name}
          </button>
          {activeCategoryObj.subcategories.map(sub => (
            <button
              key={sub.id}
              onClick={() => setSelectedSubcategory(sub.slug)}
              className={`px-4 py-2 min-h-[40px] shrink-0 text-xs uppercase tracking-wider transition-colors border ${
                selectedSubcategory === sub.slug || selectedSubcategory === sub.id
                  ? 'bg-zinc-950 text-white border-zinc-950'
                  : 'bg-white text-zinc-950 border-zinc-200 hover:border-zinc-950'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between gap-2 py-2.5 px-3 sm:px-4 border border-zinc-200 bg-zinc-50">
        <button
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden flex items-center gap-2 px-3.5 min-h-[44px] bg-white border border-zinc-300 text-xs uppercase tracking-wider text-zinc-950 shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filters</span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-600">
          <span>Refine Archive</span>
          {(selectedBrands.length > 0 || onSaleOnly || inStockOnly || ratingFilter) && (
            <button
              onClick={handleResetFilters}
              className="text-[11px] text-red-600 hover:underline flex items-center gap-1 ml-2"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 ml-auto">
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs uppercase tracking-wider text-zinc-500 hidden sm:inline">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-white border border-zinc-300 text-xs px-3 min-h-[44px] sm:min-h-0 sm:py-1.5 text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="featured">Featured Curations</option>
              <option value="newest">Newest Editions</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="best-selling">Best Sellers</option>
            </select>
          </div>

          <div className="hidden sm:flex items-center border border-zinc-300 bg-white">
            <button
              onClick={() => setGridCols(3)}
              className={`p-1.5 transition-colors ${
                gridCols === 3 ? 'bg-zinc-950 text-white' : 'text-zinc-500 hover:text-zinc-950'
              }`}
              aria-label="3 columns"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setGridCols(4)}
              className={`p-1.5 transition-colors ${
                gridCols === 4 ? 'bg-zinc-950 text-white' : 'text-zinc-500 hover:text-zinc-950'
              }`}
              aria-label="4 columns"
            >
              <Columns className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside className="hidden lg:block space-y-6 bg-white border border-zinc-200 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
            <h3 className="font-serif text-base text-zinc-950">Refine Selection</h3>
            <button
              onClick={handleResetFilters}
              className="text-[10px] uppercase tracking-wider text-zinc-500 hover:text-zinc-950"
            >
              Clear
            </button>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
              Departments
            </h4>
            <div className="space-y-1.5 text-xs">
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubcategory('all');
                }}
                className={`w-full text-left py-1 transition-colors ${
                  selectedCategory === 'all' ? 'font-semibold text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                All Departments
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setSelectedSubcategory('all');
                  }}
                  className={`w-full text-left py-1 transition-colors ${
                    selectedCategory === cat.slug || selectedCategory === cat.id
                      ? 'font-semibold text-zinc-950'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
              Atelier Houses
            </h4>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {brands.map(brand => {
                const checked = selectedBrands.includes(brand.name);
                return (
                  <label
                    key={brand.id}
                    className="flex items-center justify-between text-xs text-zinc-700 cursor-pointer hover:text-zinc-950"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBrand(brand.name)}
                        className="border-zinc-300 text-zinc-950 focus:ring-0"
                      />
                      <span>{brand.name}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
              Price Range (INR)
            </h4>
            <div className="flex items-center gap-2 tabular-nums">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">₹</span>
                <input
                  type="number"
                  min={0}
                  max={priceRange[1]}
                  value={priceRange[0]}
                  onChange={e => setPriceRange([Number(e.target.value), priceRange[1]])}
                  className="w-full pl-6 pr-2 py-1.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                />
              </div>
              <span className="text-xs text-zinc-400">to</span>
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">₹</span>
                <input
                  type="number"
                  min={priceRange[0]}
                  max={100000}
                  value={priceRange[1]}
                  onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])}
                  className="w-full pl-6 pr-2 py-1.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 space-y-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-zinc-800">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={e => setInStockOnly(e.target.checked)}
                className="border-zinc-300 text-zinc-950 focus:ring-0"
              />
              <span>In Stock Only</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-zinc-800">
              <input
                type="checkbox"
                checked={onSaleOnly}
                onChange={e => setOnSaleOnly(e.target.checked)}
                className="border-zinc-300 text-zinc-950 focus:ring-0"
              />
              <span>On Sale Only</span>
            </label>
          </div>

          <div className="pt-4 border-t border-zinc-200 space-y-2">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
              Client Rating
            </h4>
            <div className="space-y-1 text-xs">
              {[4, 3].map(stars => (
                <button
                  key={stars}
                  onClick={() => setRatingFilter(ratingFilter === stars ? null : stars)}
                  className={`w-full text-left py-1 flex items-center justify-between transition-colors ${
                    ratingFilter === stars ? 'text-zinc-950 font-semibold' : 'text-zinc-600'
                  }`}
                >
                  <span className="flex items-center gap-1 text-zinc-950">
                    {Array.from({ length: stars }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-zinc-950" />
                    ))}
                    <span className="text-zinc-600 ml-1 text-xs">& Up</span>
                  </span>
                  {ratingFilter === stars && <Check className="w-3.5 h-3.5 text-zinc-950" />}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="aspect-[4/5] bg-zinc-100 animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-16 text-center bg-zinc-50 border border-zinc-200">
              <h3 className="font-serif text-2xl text-zinc-950 mb-2">No Matching Pieces</h3>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto mb-6">
                Adjust your active filters or clear your constraints to view the complete Kagzi Collection archive.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-6 py-3 bg-zinc-950 text-white text-xs uppercase tracking-widest hover:bg-zinc-800"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid gap-6 ${
                gridCols === 4
                  ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {filteredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelectProduct={onSelectProduct}
                  activeSalePercent={getActiveSalePercent(product, salesCampaigns)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Slide-Over */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-lg text-zinc-950">Filter Catalog</h3>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
                Departments
              </h4>
              <div className="space-y-1.5 text-xs">
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedSubcategory('all');
                  }}
                  className={`w-full text-left py-1 ${selectedCategory === 'all' ? 'font-bold text-zinc-950' : 'text-zinc-600'}`}
                >
                  All
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setSelectedSubcategory('all');
                    }}
                    className={`w-full text-left py-1 ${selectedCategory === cat.slug ? 'font-bold text-zinc-950' : 'text-zinc-600'}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-zinc-200 pt-4">
              <label className="flex items-center gap-2 text-zinc-950">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={e => setInStockOnly(e.target.checked)}
                />
                <span>In Stock Only</span>
              </label>
              <label className="flex items-center gap-2 text-zinc-950">
                <input
                  type="checkbox"
                  checked={onSaleOnly}
                  onChange={e => setOnSaleOnly(e.target.checked)}
                />
                <span>On Sale Only</span>
              </label>
            </div>

            <div className="pt-4 border-t border-zinc-200">
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-3 min-h-[44px] bg-zinc-950 text-white text-xs uppercase tracking-widest"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
