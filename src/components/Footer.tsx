import React, { useState } from 'react';
import { ShieldCheck, Truck, RefreshCw, Award, ArrowRight } from 'lucide-react';
import { useToast } from '../context/ToastContext.js';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const { success } = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail) {
      success('Welcome to the Kagzi Collection Gazette.');
      setNewsletterEmail('');
    }
  };

  return (
    <footer className="bg-zinc-950 text-white border-t border-zinc-800 mt-20">
      {/* Brand Value Pillars */}
      <div className="border-b border-zinc-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex items-start gap-4">
            <Award className="w-5 h-5 text-zinc-400 shrink-0 mt-1" />
            <div>
              <h4 className="font-serif text-base text-white mb-1">Authenticity Guaranteed</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Handcrafted leathers and micro-batch perfume formulations certified by our studio.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <Truck className="w-5 h-5 text-zinc-400 shrink-0 mt-1" />
            <div>
              <h4 className="font-serif text-base text-white mb-1">White-Glove Courier</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Complimentary tracked courier delivery on all acquisitions exceeding ₹5,000.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <RefreshCw className="w-5 h-5 text-zinc-400 shrink-0 mt-1" />
            <div>
              <h4 className="font-serif text-base text-white mb-1">Effortless Returns</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                30-day return privilege with pre-paid courier dispatch labels enclosed.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-zinc-400 shrink-0 mt-1" />
            <div>
              <h4 className="font-serif text-base text-white mb-1">Private & Encrypted</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Encrypted checkout architecture protecting client records and order privacy.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <span className="font-serif text-2xl sm:text-3xl font-normal tracking-[0.15em] text-white uppercase block">
                Kagzi Collection
              </span>
              <span className="text-[10px] tracking-[0.3em] text-zinc-400 uppercase block mt-1">
                Paris · New York · Architectural Luxury
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
              Curating minimalist essentials — from vegetable-tanned full-grain leather goods and niche extraits de parfum to dermatologically pure personal care.
            </p>

            <div className="pt-2">
              <span className="text-xs uppercase tracking-widest text-white block mb-2 font-medium">
                The Kagzi Gazette
              </span>
              <form onSubmit={handleSubscribe} className="flex max-w-md">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={e => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white"
                />
                <button
                  type="submit"
                  className="bg-white hover:bg-zinc-200 text-zinc-950 px-5 text-xs uppercase font-medium tracking-wider transition-colors shrink-0 flex items-center gap-1"
                >
                  <span>Join</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Collections */}
          <div className="space-y-4 text-xs">
            <h4 className="uppercase tracking-widest text-zinc-400 font-semibold">
              Collections
            </h4>
            <ul className="space-y-2.5 text-zinc-300">
              <li>
                <button onClick={() => onNavigate('subcategory', 'mens-wallets')} className="hover:text-white transition-colors">
                  Men's Wallets
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'mens-belts')} className="hover:text-white transition-colors">
                  Men's Belts
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'mens-perfumes')} className="hover:text-white transition-colors">
                  Men's Perfumes
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'ladies-perfumes')} className="hover:text-white transition-colors">
                  Ladies' Perfumes
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'mens-deodorants')} className="hover:text-white transition-colors">
                  Men's Deodorants
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'childrens-diapers')} className="hover:text-white transition-colors">
                  Children's Diapers
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('subcategory', 'adult-diapers')} className="hover:text-white transition-colors">
                  Adult Diapers
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Concierge */}
          <div className="space-y-4 text-xs">
            <h4 className="uppercase tracking-widest text-zinc-400 font-semibold">
              Customer Concierge
            </h4>
            <ul className="space-y-2.5 text-zinc-300">
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-white transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">
                  Contact Us
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('track')} className="hover:text-white transition-colors">
                  Track Order by ID
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('customer-care')} className="hover:text-white transition-colors">
                  Customer Care & Support
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('faq')} className="hover:text-white transition-colors">
                  FAQ & Ask Admins
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('privacy')} className="hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('terms')} className="hover:text-white transition-colors">
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Portals */}
          <div className="space-y-4 text-xs">
            <h4 className="uppercase tracking-widest text-zinc-400 font-semibold">
              Maison Portals
            </h4>
            <ul className="space-y-2.5 text-zinc-300">
              <li>
                <button onClick={() => onNavigate('account')} className="hover:text-white transition-colors">
                  Account
                </button>
              </li>
              <li>
                <span className="text-zinc-500">Paris: 14 Place Vendôme</span>
              </li>
              <li>
                <span className="text-zinc-500">New York: 720 Madison Ave</span>
              </li>
              <li>
                <span className="text-zinc-500">concierge@kagzicollection.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 mt-12 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-500 gap-4">
          <p className="text-center sm:text-left">&copy; {new Date().getFullYear()} Kagzi Collection. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <button onClick={() => onNavigate('about')} className="hover:text-white transition-colors">
              About Us
            </button>
            <button onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">
              Contact Us
            </button>
            <button onClick={() => onNavigate('privacy')} className="hover:text-white transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => onNavigate('terms')} className="hover:text-white transition-colors">
              Terms & Conditions
            </button>
            <button onClick={() => onNavigate('faq')} className="hover:text-white transition-colors">
              FAQ
            </button>
            <button onClick={() => onNavigate('customer-care')} className="hover:text-white transition-colors">
              Customer Care
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
