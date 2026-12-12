import React, { useState, useEffect } from 'react';
import { X, ArrowRight, CheckCircle2, Copy } from 'lucide-react';
import { MEDIA_ASSETS } from '../lib/media.js';
import { useToast } from '../context/ToastContext.js';

export const NewsletterModal: React.FC = () => {
  const { success } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Trigger newsletter modal smoothly on every initial visit or page refresh
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    try {
      localStorage.setItem('kagzi_newsletter_email', cleaned);
    } catch {
      // ignore storage errors
    }
    setIsSubscribed(true);
    success('Welcome to the Kagzi Collection Gazette.');
  };

  const handleCopyPrivilege = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText('WELCOME15');
      }
    } catch {
      // ignore clipboard restriction inside iframe
    }
    success('Privilege code WELCOME15 copied.');
  };

  if (!isOpen) return null;

  return (
    <div
      id="newsletter-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="newsletter-popup-title"
      className="fixed inset-0 z-50 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-noir-fade"
      onClick={() => setIsOpen(false)}
    >
      <div
        id="newsletter-popup-card"
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-zinc-200 shadow-2xl grid grid-cols-1 md:grid-cols-12 animate-noir-up relative"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close newsletter popup"
          className="absolute top-2.5 right-2.5 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center bg-white/95 text-zinc-600 hover:text-zinc-950 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Column: Multi-Image Editorial Gallery */}
        <div className="md:col-span-6 bg-zinc-50 border-b md:border-b-0 md:border-r border-zinc-200 p-3 sm:p-4 grid grid-cols-2 gap-2.5 content-center">
          <div className="col-span-2 aspect-[16/10] bg-zinc-100 border border-zinc-200 overflow-hidden">
            <img
              src={MEDIA_ASSETS.editorialCraftsmanship}
              alt="Kagzi Collection Craftsmanship Studio"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="aspect-[4/3] bg-zinc-100 border border-zinc-200 overflow-hidden">
            <img
              src={MEDIA_ASSETS.heroLeatherEditorial}
              alt="Tuscan Calfskin Leather Goods"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="aspect-[4/3] bg-zinc-100 border border-zinc-200 overflow-hidden">
            <img
              src={MEDIA_ASSETS.heroFragranceEditorial}
              alt="Grasse Haute Parfumerie"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Right Column: Gazette Subscription Form */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4 pt-2 md:pt-4">
            <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 block">
              The Kagzi Gazette · Maison Archive
            </span>

            {isSubscribed ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-zinc-950">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <h2 id="newsletter-popup-title" className="font-serif text-2xl sm:text-3xl leading-tight">
                    Invitation Confirmed
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  You are now subscribed to private releases and seasonal dispatches. Apply the code below at checkout for 15% privilege on orders above ₹5,000.
                </p>

                <div className="p-4 bg-zinc-50 border border-zinc-200 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500 block">
                      Welcome Code
                    </span>
                    <span className="font-mono text-base font-bold text-zinc-950 tracking-wider">
                      WELCOME15
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPrivilege}
                    className="min-h-[40px] px-3.5 py-2 border border-zinc-300 bg-white hover:border-zinc-950 text-[11px] uppercase tracking-wider text-zinc-950 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-full min-h-[44px] py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.18em] transition-colors flex items-center justify-center gap-2"
                >
                  <span>Continue Exploring</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <h2
                    id="newsletter-popup-title"
                    className="font-serif text-3xl text-zinc-950 leading-[1.08] text-balance"
                  >
                    Private Releases &amp; 15% Welcome Privilege
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    Receive early access to small-batch Grasse extraits, Tuscan leather editions, and seasonal atelier dispatches.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="newsletter-popup-email"
                      className="block text-[11px] uppercase tracking-wider text-zinc-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="newsletter-popup-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="client@example.com"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none focus:border-zinc-950"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[44px] py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.18em] transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Join The Gazette</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-full min-h-[40px] text-[11px] uppercase tracking-widest text-zinc-500 hover:text-zinc-950 transition-colors"
                >
                  No thanks, continue browsing
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 text-[10px] uppercase tracking-[0.18em] text-zinc-400">
            Paris · New York · Mumbai · Complimentary Delivery Above ₹5,000
          </div>
        </div>
      </div>
    </div>
  );
};
