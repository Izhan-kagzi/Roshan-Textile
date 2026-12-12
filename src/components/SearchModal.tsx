import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight, History } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (productSlugOrId: string) => void;
  onSelectCategory: (categorySlug: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
  onSelectCategory,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{
    products: any[];
    categories: any[];
    brands: any[];
  }>({ products: [], categories: [], brands: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('kagzi_recent_searches');
      return saved ? JSON.parse(saved) : ['Obsidienne', 'Leather Belt', 'Wallets', 'Diapers'];
    } catch {
      return ['Obsidienne', 'Leather Belt', 'Wallets', 'Diapers'];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ products: [], categories: [], brands: [] });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const handler = setTimeout(async () => {
      try {
        const data = await apiRequest(`/products/search/suggestions?q=${encodeURIComponent(query)}`);
        setResults(data);
      } catch (err) {
        console.error('Search suggestion error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 220);

    return () => clearTimeout(handler);
  }, [query]);

  const saveRecentSearch = (term: string) => {
    const updated = [term, ...recentSearches.filter(s => s.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    setRecentSearches(updated);
    localStorage.setItem('kagzi_recent_searches', JSON.stringify(updated));
  };

  const handleProductClick = (slugOrId: string) => {
    if (query.trim()) saveRecentSearch(query.trim());
    onClose();
    onSelectProduct(slugOrId);
  };

  const handleCategoryClick = (slug: string) => {
    if (query.trim()) saveRecentSearch(query.trim());
    onClose();
    onSelectCategory(slug);
  };

  if (!isOpen) return null;

  return (
    <div
      id="search-modal-backdrop"
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-start justify-center p-4 sm:p-6 md:p-12"
      onClick={onClose}
    >
      <div
        id="search-modal-container"
        className="w-full max-w-3xl bg-white border border-zinc-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="relative border-b border-zinc-200 px-6 py-4 flex items-center gap-4 bg-white">
          <Search className="w-5 h-5 text-zinc-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search perfumes, leather wallets, belts, baby & adult care..."
            className="w-full bg-transparent text-zinc-950 placeholder-zinc-400 focus:outline-none font-serif text-lg tracking-wide"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-zinc-400 hover:text-zinc-950 p-1">
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs uppercase tracking-widest text-zinc-500 hover:text-zinc-950 border border-zinc-200 px-2.5 py-1 transition-colors"
          >
            Esc
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {!query.trim() && (
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-3">
                <History className="w-3.5 h-3.5" />
                <span>Recent Searches</span>
              </div>
              <div className="flex flex-wrap gap-2 mb-6">
                {recentSearches.map((term, i) => (
                  <button
                    key={i}
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 bg-zinc-50 border border-zinc-200 hover:border-zinc-950 text-xs text-zinc-950 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>

              <div className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-3">
                Curated Departments
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { name: "Men's Wallets", slug: 'mens-wallets' },
                  { name: "Men's Belts", slug: 'mens-belts' },
                  { name: "Men's Perfumes", slug: 'mens-perfumes' },
                  { name: "Ladies' Perfumes", slug: 'ladies-perfumes' },
                  { name: "Children's Diapers", slug: 'childrens-diapers' },
                  { name: "Adult Diapers", slug: 'adult-diapers' },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleCategoryClick(item.slug)}
                    className="text-left p-3 bg-white border border-zinc-200 hover:border-zinc-950 transition-colors"
                  >
                    <span className="font-serif text-base text-zinc-950 block">{item.name}</span>
                    <span className="block text-[10px] text-zinc-500 uppercase tracking-wider mt-0.5">
                      Explore &rarr;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isLoading && (
            <div className="py-8 text-center text-zinc-500 text-sm">
              Searching Kagzi Collection archive...
            </div>
          )}

          {!isLoading && query.trim() && (
            <>
              {results.products.length === 0 && results.categories.length === 0 && (
                <div className="py-12 text-center">
                  <p className="font-serif text-lg text-zinc-950 mb-1">
                    No items matching "{query}"
                  </p>
                  <p className="text-xs text-zinc-500">
                    Try searching for "Obsidienne", "Belt", "Wallet", or "Diapers".
                  </p>
                </div>
              )}

              {results.products.length > 0 && (
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-3">
                    Products ({results.products.length})
                  </h4>
                  <div className="divide-y divide-zinc-200 border border-zinc-200">
                    {results.products.map(p => (
                      <div
                        key={p.id}
                        onClick={() => handleProductClick(p.slug || p.id)}
                        className="p-3 flex items-center justify-between hover:bg-zinc-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(p.image)}
                            alt={p.name}
                            className="w-12 h-14 object-cover border border-zinc-200 shrink-0"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                              {p.brand} · {p.categoryName}
                            </span>
                            <span className="font-serif text-base text-zinc-950 block font-medium">
                              {p.name}
                            </span>
                          </div>
                        </div>

                        <div className="text-right tabular-nums">
                          <span className="font-medium text-sm text-zinc-950 block">
                            {formatINR(p.discountPrice ?? p.price)}
                          </span>
                          {p.discountPrice && (
                            <span className="text-[10px] text-zinc-400 line-through block">
                              {formatINR(p.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {results.categories.length > 0 && (
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-3">
                    Categories
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {results.categories.map(c => (
                      <button
                        key={c.id}
                        onClick={() => handleCategoryClick(c.slug)}
                        className="px-3 py-2 bg-white border border-zinc-200 hover:border-zinc-950 text-xs text-zinc-950 flex items-center gap-2"
                      >
                        <span>{c.name}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
