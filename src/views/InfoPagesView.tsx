import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  Send,
  Search,
  CheckCircle2,
  MessageSquare,
  Clock,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  ArrowUpRight,
  HelpCircle,
  FileText,
  Package,
  ShoppingBag,
  CreditCard,
  Truck,
  User as UserIcon,
  ShieldCheck,
  UploadCloud,
  Image as ImageIcon,
  X,
  Lock,
  Scale,
} from 'lucide-react';
import { CustomerCareTicket, FaqItem } from '../types.js';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { MEDIA_ASSETS } from '../lib/media.js';

export type InfoPageType = 'about' | 'contact' | 'privacy' | 'terms' | 'faq' | 'customer-care';

interface InfoPagesViewProps {
  page: InfoPageType;
  onNavigate: (view: string, param?: string) => void;
}

const FAQ_CATEGORIES = [
  'Orders & Delivery',
  'Fragrance & Care',
  'Leather Goods',
  'Personal Care',
  'Promotions & Pricing',
  'General Concierge',
];

const CARE_CATEGORIES = [
  {
    id: 'Order Issue',
    label: 'Order Issue',
    description: 'Order status, cancellation or tracking',
    icon: Package,
  },
  {
    id: 'Product Issue',
    label: 'Product Issue',
    description: 'Damaged, missing or incorrect pieces',
    icon: ShoppingBag,
  },
  {
    id: 'Payment & INR Billing',
    label: 'Payment Issue',
    description: 'Payments, refunds or INR billing',
    icon: CreditCard,
  },
  {
    id: 'Delivery Issue',
    label: 'Delivery Issue',
    description: 'Delayed or unsuccessful courier dispatch',
    icon: Truck,
  },
  {
    id: 'Account Issue',
    label: 'Account Issue',
    description: 'Sign-in or client profile assistance',
    icon: UserIcon,
  },
  {
    id: 'Other',
    label: 'Other',
    description: 'Bespoke concierge request or feedback',
    icon: MessageSquare,
  },
];

const CARE_INLINE_FAQS = [
  {
    question: 'How long does it take to resolve a complaint?',
    answer:
      'Our concierge team reviews every submitted complaint within one business day. Resolution time depends on courier coordination or atelier inspection, and administrator updates appear live on your ticket reference.',
  },
  {
    question: 'How can I check my complaint status and admin reply?',
    answer:
      'Keep your KC-CARE ticket reference after submission. Enter your ticket reference or email address in the Concierge Ticket Lookup panel on this page to view live status changes and replies.',
  },
  {
    question: 'What should I include in my complaint?',
    answer:
      'Describe the concern clearly and include your KC Order ID when applicable. Attaching unboxing photographs, packaging labels, or payment receipts helps our studio team respond faster.',
  },
  {
    question: 'Can I report a damaged or incorrect Kagzi Collection item?',
    answer:
      'Yes. Select Product Issue above, explain what happened, include your KC Order ID, and attach clear photographs of the piece or presentation box so we can arrange an immediate replacement.',
  },
];

export const InfoPagesView: React.FC<InfoPagesViewProps> = ({ page, onNavigate }) => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  // Live FAQ state
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [isLoadingFaqs, setIsLoadingFaqs] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [faqSearch, setFaqSearch] = useState('');
  const [selectedFaqCategory, setSelectedFaqCategory] = useState('all');

  // Ask an Admin FAQ Form
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqCategory, setFaqCategory] = useState('General Concierge');
  const [faqAskerName, setFaqAskerName] = useState(user?.name || '');
  const [faqAskerEmail, setFaqAskerEmail] = useState(user?.email || '');
  const [isSubmittingFaq, setIsSubmittingFaq] = useState(false);
  const [submittedFaqSuccess, setSubmittedFaqSuccess] = useState(false);

  // Customer Care & Contact Form shared state
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [orderNumber, setOrderNumber] = useState('');
  const [careCategory, setCareCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [careFiles, setCareFiles] = useState<File[]>([]);
  const [careError, setCareError] = useState('');
  const [careFaqOpenIndex, setCareFaqOpenIndex] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<CustomerCareTicket | null>(null);
  const [careSubmittedTicket, setCareSubmittedTicket] = useState<CustomerCareTicket | null>(null);

  // Ticket lookup / history
  const [lookupQuery, setLookupQuery] = useState('');
  const [tickets, setTickets] = useState<CustomerCareTicket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName(prev => prev || user.name);
      setCustomerEmail(prev => prev || user.email);
      setFaqAskerName(prev => prev || user.name);
      setFaqAskerEmail(prev => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    if (page === 'customer-care' && user) {
      fetchUserTickets();
    }
  }, [page, user]);

  useEffect(() => {
    if (page === 'faq') {
      fetchFaqs();
    }
  }, [page]);

  const fetchFaqs = async () => {
    setIsLoadingFaqs(true);
    try {
      const data = await apiRequest<{ faqs: FaqItem[] }>('/faqs');
      const loaded = data.faqs || [];
      setFaqs(loaded);
      const firstAnswered = loaded.find(f => f.status === 'Answered' && f.answer);
      if (firstAnswered) {
        setOpenFaqId(prev => prev || firstAnswered.id);
      }
    } catch {
      toastError('Unable to load frequently asked questions.');
    } finally {
      setIsLoadingFaqs(false);
    }
  };

  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (faqQuestion.trim().length < 5) {
      toastError('Please enter a complete question (at least 5 characters).');
      return;
    }
    setIsSubmittingFaq(true);
    setSubmittedFaqSuccess(false);
    try {
      const res = await apiRequest<{ faq: FaqItem; message: string }>('/faqs', {
        method: 'POST',
        body: JSON.stringify({
          question: faqQuestion.trim(),
          category: faqCategory,
          askedByName: faqAskerName.trim() || 'Storefront Client',
          askedByEmail: faqAskerEmail.trim() || undefined,
        }),
      });
      setFaqs(prev => [res.faq, ...prev]);
      setFaqQuestion('');
      setSubmittedFaqSuccess(true);
      success(res.message || 'Your question has been sent to our administrators.');
    } catch (err: any) {
      toastError(err.message || 'Failed to submit your question.');
    } finally {
      setIsSubmittingFaq(false);
    }
  };

  const fetchUserTickets = async () => {
    setIsLoadingTickets(true);
    try {
      const data = await apiRequest<{ tickets: CustomerCareTicket[] }>('/storefront/care');
      setTickets(data.tickets || []);
    } catch {
      // ignore
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const handleTicketLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setIsLoadingTickets(true);
    try {
      const q = lookupQuery.trim();
      const param = q.includes('@')
        ? `email=${encodeURIComponent(q)}`
        : `ticketNumber=${encodeURIComponent(q)}`;
      const data = await apiRequest<{ tickets: CustomerCareTicket[] }>(`/storefront/care?${param}`);
      setTickets(data.tickets || []);
      if (!data.tickets || data.tickets.length === 0) {
        toastError('No customer care tickets found matching that reference.');
      }
    } catch (err: any) {
      toastError(err.message || 'Ticket lookup failed.');
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const handleCareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await apiRequest<{ ticket: CustomerCareTicket; message: string }>('/storefront/care', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          orderNumber: orderNumber.trim() || undefined,
          subject,
          message,
        }),
      });
      setSubmittedTicket(res.ticket);
      setTickets(prev => [res.ticket, ...prev]);
      setSubject('');
      setMessage('');
      setOrderNumber('');
      success(res.message);
    } catch (err: any) {
      toastError(err.message || 'Unable to submit inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCareFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles: File[] = event.target.files ? Array.from(event.target.files) : [];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

    const validFiles = selectedFiles.filter(
      (file: File) => allowedTypes.includes(file.type) && file.size <= 5 * 1024 * 1024
    );

    if (validFiles.length !== selectedFiles.length) {
      setCareError('Only JPG, PNG, WEBP, and PDF files up to 5 MB each are allowed.');
    } else {
      setCareError('');
    }

    setCareFiles(previous => {
      const combined = [...previous, ...validFiles];
      return combined
        .filter(
          (file, index, array) =>
            array.findIndex(
              item =>
                item.name === file.name &&
                item.size === file.size &&
                item.lastModified === file.lastModified
            ) === index
        )
        .slice(0, 5);
    });

    event.target.value = '';
  };

  const removeCareFile = (indexToRemove: number) => {
    setCareFiles(previous => previous.filter((_, idx) => idx !== indexToRemove));
  };

  const handleCareComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCareError('');

    if (!careCategory) {
      setCareError('Please select a complaint category.');
      return;
    }

    if (message.trim().length < 15) {
      setCareError('Please describe your issue in at least 15 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest<{ ticket: CustomerCareTicket; message: string }>('/storefront/care', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          orderNumber: orderNumber.trim() || undefined,
          category: careCategory,
          subject,
          message,
          attachments: careFiles.map(f => ({
            name: f.name,
            size: f.size,
            type: f.type,
          })),
        }),
      });
      setCareSubmittedTicket(res.ticket);
      setTickets(prev => [res.ticket, ...prev]);
      setCareCategory('');
      setSubject('');
      setMessage('');
      setOrderNumber('');
      setCareFiles([]);
      success(res.message);
    } catch (err: any) {
      const msg = err.message || 'Unable to submit your complaint.';
      setCareError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetCareForm = () => {
    setCareSubmittedTicket(null);
    setCareCategory('');
    setSubject('');
    setMessage('');
    setOrderNumber('');
    setCareFiles([]);
    setCareError('');
  };

  const availableFaqCategories = useMemo(() => {
    const unique = new Set<string>();
    faqs.forEach(f => {
      if (f.category) unique.add(f.category);
    });
    return ['all', ...Array.from(unique)];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return faqs.filter(item => {
      if (selectedFaqCategory !== 'all' && item.category !== selectedFaqCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        (item.answer && item.answer.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, faqSearch, selectedFaqCategory]);

  const answeredFaqs = useMemo(
    () => filteredFaqs.filter(f => f.status === 'Answered' && f.answer),
    [filteredFaqs]
  );

  const pendingFaqs = useMemo(
    () => filteredFaqs.filter(f => f.status !== 'Answered' || !f.answer),
    [filteredFaqs]
  );

  // =========================================================================
  // ABOUT US PAGE
  // =========================================================================
  if (page === 'about') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
              <div className="space-y-5">
                <span className="text-[11px] uppercase tracking-[0.22em] text-zinc-500 block">
                  Maison Kagzi Collection · Est. 2019
                </span>
                <h1 className="font-serif text-4xl sm:text-5xl text-zinc-950 leading-[1.08]">
                  Architectural Restraint & Enduring Craft
                </h1>
                <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                  Founded between Paris, New York, and Mumbai, Kagzi Collection is dedicated to quiet everyday objects elevated through disciplined materiality. Every piece balances structural clarity with tactile permanence—rejecting fleeting ornament in favour of honest provenance.
                </p>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  From full-grain Tuscan calfskin slates and micro-batch extraits compounded in Grasse to dermatologically pure botanical hygiene, each department adheres to an uncompromising studio standard.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="min-h-[44px] px-7 py-3 bg-zinc-950 text-white hover:bg-zinc-800 text-xs uppercase tracking-widest inline-flex items-center gap-2 transition-colors"
                >
                  <span>Explore the Archive</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="min-h-[44px] px-7 py-3 border border-zinc-950 text-zinc-950 hover:bg-zinc-50 text-xs uppercase tracking-widest transition-colors"
                >
                  Contact Concierge
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 border border-zinc-200 bg-zinc-100 overflow-hidden min-h-[340px]">
              <img
                src={MEDIA_ASSETS.editorialCraftsmanship}
                alt="Kagzi Collection Atelier Craftsmanship"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>

        {/* Atelier Standards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-zinc-200 py-10">
          <div>
            <span className="font-serif text-3xl text-zinc-950 block">100%</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mt-1 block">
              Vegetable-Tanned Full-Grain Leather
            </span>
          </div>
          <div>
            <span className="font-serif text-3xl text-zinc-950 block">72 Hr</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mt-1 block">
              Small-Batch Fragrance Maceration
            </span>
          </div>
          <div>
            <span className="font-serif text-3xl text-zinc-950 block">₹5,000+</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mt-1 block">
              Complimentary Insured Courier
            </span>
          </div>
          <div>
            <span className="font-serif text-3xl text-zinc-950 block">30 Days</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mt-1 block">
              Unopened Studio Return Privilege
            </span>
          </div>
        </div>

        {/* Three Craftsmanship Pillars */}
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 block mb-2">
                Material Disciplines
              </span>
              <h2 className="font-serif text-3xl text-zinc-950">Three Pillars of the Maison</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className="text-xs uppercase tracking-widest text-zinc-950 underline hover:text-zinc-600 self-start sm:self-auto"
            >
              Read Client Q&A &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Tuscan Calfskin Leatherwork',
                subtitle: 'Men’s Wallets & Belts',
                description:
                  'Cut from drum-dyed European hides with hand-burnished edges and solid brushed brass hardware designed to deepen in patina over decades.',
                image: MEDIA_ASSETS.heroLeatherEditorial,
                slug: 'mens-accessories',
              },
              {
                title: 'Grasse Haute Parfumerie',
                subtitle: 'Men’s & Ladies’ Extraits',
                description:
                  'Cold-filtered, alcohol-balanced botanicals featuring smoky Calabrian bergamot, aged vetiver, Damascus rose, and rare mineral ambergris.',
                image: MEDIA_ASSETS.heroFragranceEditorial,
                slug: 'fragrance',
              },
              {
                title: 'Dermatological Pure Care',
                subtitle: 'Deodorants & Sensitive Care',
                description:
                  'Hypoallergenic bamboo pulp essentials and aluminum-free mineral deodorants formulated for all-day breathability and clinical gentleness.',
                image: MEDIA_ASSETS.catPersonalCare,
                slug: 'personal-care',
              },
            ].map(pillar => (
              <div
                key={pillar.title}
                className="border border-zinc-200 bg-white flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                    <img
                      src={pillar.image}
                      alt={pillar.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                      {pillar.subtitle}
                    </span>
                    <h3 className="font-serif text-2xl text-zinc-950">{pillar.title}</h3>
                    <p className="text-xs text-zinc-600 leading-relaxed">{pillar.description}</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('category', pillar.slug)}
                    className="text-xs uppercase tracking-widest text-zinc-950 underline hover:text-zinc-600"
                  >
                    View Collection &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // CONTACT US PAGE — PRIVATE CLIENT ADVISORY & ATELIER SALONS
  // =========================================================================
  if (page === 'contact') {
    const contactTopics = [
      'Bespoke Leather Gifting',
      'Fragrance & Extrait Consultation',
      'Sizing & Strap Tailoring',
      'Order & Courier Assistance',
      'Editorial & Press Desk',
    ];

    return (
      <main className="min-h-screen bg-zinc-50 text-zinc-950">
        {/* ARCHITECTURAL HERO */}
        <section className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.75) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl mx-auto text-center">
              <div className="mb-5 inline-flex items-center gap-3">
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-zinc-300">
                  Private Client Advisory
                </span>
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] text-white text-balance">
                In conversation with <span className="italic text-zinc-300">our studio.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-300 font-light">
                Speak directly with Kagzi Collection advisors across Mumbai, Paris, and New York for private appointments, bespoke gifting, fragrance consultation, or dispatch coordination.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <a
                  href="#contact-inquiry"
                  className="min-h-[44px] inline-flex items-center gap-2.5 bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium transition-colors"
                >
                  <span>Compose Inquiry</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href="#contact-salons"
                  className="min-h-[44px] inline-flex items-center gap-2 border border-white/30 text-white hover:bg-white hover:text-zinc-950 px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Atelier Salons</span>
                </a>
              </div>

              <div className="mt-10 pt-8 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-300">
                <span className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-white" />
                  Response Within 1 Business Day
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-white" />
                  Mumbai · Paris · New York
                </span>
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                  Confidential Client Records
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* MAIN SPLIT CONTENT */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
            {/* LEFT: DIRECT INQUIRY FORM */}
            <div id="contact-inquiry" className="scroll-mt-24 border border-zinc-200 bg-white">
              <div className="border-b border-zinc-200 px-5 py-6 sm:px-8 sm:py-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-zinc-950 text-white">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                      Studio Correspondence
                    </span>
                    <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl text-zinc-950">
                      Send a direct message
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-zinc-500 leading-relaxed">
                      Every correspondence receives a unique reference number and personal review by our concierge team.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-8 space-y-7">
                {submittedTicket && (
                  <div className="p-5 bg-zinc-50 border border-zinc-950 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                      <span className="flex items-center gap-2 font-semibold text-zinc-950">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Correspondence Logged</span>
                      </span>
                      <span className="font-mono font-bold text-zinc-950">
                        {submittedTicket.ticketNumber}
                      </span>
                    </div>
                    <p className="text-zinc-600 leading-relaxed">
                      Our studio concierge has recorded your inquiry. Live administrator replies appear on the Customer Care portal using your reference ID.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('customer-care')}
                      className="text-xs uppercase tracking-wider font-medium text-zinc-950 underline hover:text-zinc-600"
                    >
                      View Live Reply Status &rarr;
                    </button>
                  </div>
                )}

                {/* Quick Inquiry Topic Selector */}
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-semibold block mb-3">
                    Select Advisory Subject (Optional Preset)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {contactTopics.map(topic => {
                      const active = subject === topic;
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => setSubject(topic)}
                          className={`px-3.5 py-2 text-[11px] uppercase tracking-wider border transition-colors ${
                            active
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-950'
                          }`}
                        >
                          {topic}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form onSubmit={handleCareSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-full-name"
                        className="block text-xs uppercase tracking-wider text-zinc-700 mb-2"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-full-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs uppercase tracking-wider text-zinc-700 mb-2"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={customerEmail}
                        onChange={e => setCustomerEmail(e.target.value)}
                        placeholder="client@example.com"
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-xs uppercase tracking-wider text-zinc-700 mb-2"
                      >
                        Subject *
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        required
                        value={subject}
                        onChange={e => setSubject(e.target.value)}
                        placeholder="Bespoke gifting, sizing, or press inquiry"
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-order-id"
                        className="block text-xs uppercase tracking-wider text-zinc-700 mb-2"
                      >
                        Order ID <span className="text-zinc-400 normal-case">(Optional)</span>
                      </label>
                      <input
                        id="contact-order-id"
                        type="text"
                        value={orderNumber}
                        onChange={e => setOrderNumber(e.target.value)}
                        placeholder="e.g. KC-2026-000189"
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs font-mono uppercase text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        htmlFor="contact-message"
                        className="block text-xs uppercase tracking-wider text-zinc-700"
                      >
                        Your Message *
                      </label>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {message.length}/2000
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      required
                      maxLength={2000}
                      rows={5}
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Share your gifting preferences, sizing specifications, or appointment schedule..."
                      className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors leading-relaxed"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[44px] py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Dispatching...' : 'Send Message to Concierge'}</span>
                  </button>
                </form>
              </div>
            </div>

            {/* RIGHT STICKY SIDEBAR */}
            <aside className="space-y-6 lg:sticky lg:top-24">
              {/* Direct Channels Card */}
              <div className="border border-zinc-950 bg-zinc-950 p-6 sm:p-7 text-white space-y-5">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400 block">
                    Direct Lines
                  </span>
                  <h2 className="mt-2 font-serif text-3xl leading-tight text-white">
                    Private Client Desk.
                  </h2>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-300 font-light">
                    Our Mumbai flagship and international ateliers coordinate inquiries across leather goods, parfumerie, and corporate gifting.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <a
                    href="mailto:concierge@kagzicollection.com"
                    className="group flex items-center justify-between border border-zinc-800 bg-zinc-900/70 px-4 py-3.5 transition-colors hover:border-white"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Mail className="w-4 h-4 shrink-0 text-zinc-300" />
                      <span className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                          Concierge Email
                        </span>
                        <span className="mt-0.5 block break-all text-xs font-medium text-white">
                          concierge@kagzicollection.com
                        </span>
                      </span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-zinc-400 group-hover:text-white transition-colors" />
                  </a>

                  <div className="flex items-start gap-3 border border-zinc-800 px-4 py-3.5 text-xs">
                    <Phone className="w-4 h-4 shrink-0 text-zinc-300 mt-0.5" />
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        India & Global Advisory
                      </span>
                      <span className="block text-white font-medium mt-0.5">+91 22 4890 1400</span>
                      <span className="text-[11px] text-zinc-400 block mt-0.5">
                        Monday – Saturday · 10:00 AM – 7:30 PM IST
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specialist Departments */}
              <div className="border border-zinc-200 bg-white p-6 space-y-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                  Specialized Desks
                </span>
                <div className="divide-y divide-zinc-200 text-xs">
                  <div className="pb-3.5">
                    <span className="font-serif text-base text-zinc-950 block">
                      Bespoke Gifting & Engraving
                    </span>
                    <span className="text-zinc-500 block mt-0.5">
                      Custom blind-debossing and corporate presentation editions.
                    </span>
                  </div>
                  <div className="py-3.5">
                    <span className="font-serif text-base text-zinc-950 block">
                      Editorial & Press Inquiries
                    </span>
                    <span className="text-zinc-500 block mt-0.5">
                      press@kagzicollection.com · Lookbook archive requests.
                    </span>
                  </div>
                  <div className="pt-3.5">
                    <span className="font-serif text-base text-zinc-950 block">
                      Post-Order Resolution
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('customer-care')}
                      className="mt-1 inline-flex items-center gap-1 text-zinc-950 font-medium underline hover:text-zinc-600"
                    >
                      <span>Open Customer Care Portal</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Self-Service Shortcuts */}
              <div className="border border-zinc-200 bg-white p-6 space-y-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                  Instant Self-Service
                </span>
                <div className="flex flex-col gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('track')}
                    className="min-h-[40px] px-4 py-2.5 border border-zinc-200 hover:border-zinc-950 text-left flex items-center justify-between text-zinc-950 transition-colors"
                  >
                    <span className="uppercase tracking-wider font-medium">Track Order by ID</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('faq')}
                    className="min-h-[40px] px-4 py-2.5 border border-zinc-200 hover:border-zinc-950 text-left flex items-center justify-between text-zinc-950 transition-colors"
                  >
                    <span className="uppercase tracking-wider font-medium">Ask an Admin (FAQ)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* ARCHITECTURAL SALONS DIRECTORY */}
          <div id="contact-salons" className="scroll-mt-24 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-zinc-200 gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-[0.26em] text-zinc-500 block mb-1.5 font-medium">
                  Global Presence
                </span>
                <h2 className="font-serif text-3xl text-zinc-950 font-normal">
                  Atelier Salons & Flagships
                </h2>
              </div>
              <span className="text-xs text-zinc-500">
                Private consultations available by appointment
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border border-zinc-200 bg-white divide-y md:divide-y-0 md:divide-x divide-zinc-200">
              {[
                {
                  index: '01',
                  city: 'Mumbai Flagship',
                  district: 'Kala Ghoda · Fort',
                  address: '18 Rope Walk Lane, Kala Ghoda, Fort, Mumbai 400001',
                  hours: 'Mon – Sat · 11:00 AM – 8:00 PM IST',
                  focus: 'Full Leather Archive, Parfumerie & India Client Concierge',
                },
                {
                  index: '02',
                  city: 'Paris Atelier',
                  district: '1er Arrondissement',
                  address: '14 Place Vendôme, 75001 Paris, France',
                  hours: 'Tue – Sat · 10:30 AM – 7:00 PM CET',
                  focus: 'Haute Parfumerie Formulation & Private Design Studio',
                },
                {
                  index: '03',
                  city: 'New York Salon',
                  district: 'Upper East Side',
                  address: '720 Madison Avenue, New York, NY 10065',
                  hours: 'Mon – Sat · 10:00 AM – 6:30 PM EST',
                  focus: 'Private Wardrobe Styling & Bespoke Brass Monogramming',
                },
              ].map(salon => (
                <div key={salon.city} className="p-7 sm:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-zinc-500">
                      <span>{salon.district}</span>
                      <span className="font-mono text-zinc-950 font-semibold">{salon.index}</span>
                    </div>
                    <h3 className="font-serif text-2xl text-zinc-950">{salon.city}</h3>
                    <p className="text-xs text-zinc-700 leading-relaxed">{salon.address}</p>
                  </div>

                  <div className="pt-4 border-t border-zinc-100 space-y-1.5 text-xs">
                    <p className="text-zinc-950 font-medium">{salon.hours}</p>
                    <p className="text-zinc-500 leading-relaxed">{salon.focus}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // PRIVACY POLICY — CLIENT DATA STEWARDSHIP & SECURITY CHARTER
  // =========================================================================
  if (page === 'privacy') {
    const privacySections = [
      {
        id: 'privacy-01',
        num: '01',
        title: 'Client Data Stewardship',
        summary:
          'Kagzi Collection collects strictly the personal details required to authenticate your account, process acquisitions in Indian Rupees (₹), coordinate insured courier delivery, and preserve warranty and concierge records.',
        bullets: [
          'We never sell, rent, or syndicate client profiles, purchase logs, or contact coordinates to external advertisers or data brokers.',
          'Order and correspondence records are maintained solely to guarantee seamless after-sales service and return privileges.',
        ],
      },
      {
        id: 'privacy-02',
        num: '02',
        title: 'Information We Collect',
        summary:
          'Depending on how you engage with our storefront, we record only intentional, transparent inputs provided directly by you.',
        bullets: [
          'Identity & Delivery Coordinates: Full name, email address, contact phone number, and street/PIN shipping addresses.',
          'Acquisition & Care History: Unique KC Order IDs, selected product variants, KC-CARE concierge tickets, and published reviews or FAQ questions.',
        ],
      },
      {
        id: 'privacy-03',
        num: '03',
        title: 'Cryptographic Security & Session Integrity',
        summary:
          'Authentication credentials and session lifecycles follow strict server-side cryptographic standards.',
        bullets: [
          'Passwords are salted per account and hashed with PBKDF2-SHA512 before storage; plaintext passwords are never logged or retained.',
          'Authenticated client and administrator sessions operate over short-lived bearer tokens with role-level access verification on every sensitive endpoint.',
        ],
      },
      {
        id: 'privacy-04',
        num: '04',
        title: 'Fulfillment & INR Payment Confidentiality',
        summary:
          'Logistics partners receive strictly the coordinates required to complete insured white-glove delivery.',
        bullets: [
          'Only recipient name, phone, and dispatch address are shared with certified courier partners for live tracking milestone updates.',
          'Cash on Delivery (COD) and digital transaction confirmations reflect transparent INR totals with no hidden data sharing.',
        ],
      },
      {
        id: 'privacy-05',
        num: '05',
        title: 'Client Rights, Inspection & Erasure',
        summary:
          'You retain sovereign control over your personal information at every stage of your relationship with Kagzi Collection.',
        bullets: [
          'Inspect or update saved delivery addresses and contact numbers anytime inside your Account Portal.',
          'Request export or permanent erasure of personal records and support correspondence via our Privacy Officer.',
        ],
      },
      {
        id: 'privacy-06',
        num: '06',
        title: 'Governance & Concierge Contact',
        summary:
          'Questions regarding privacy practices, document retention, or compliance inquiries are handled directly by our Governance Desk.',
        bullets: [
          'Email: concierge@kagzicollection.com (Subject: Privacy & Data Governance).',
          'Flagship Correspondence: 18 Rope Walk Lane, Kala Ghoda, Fort, Mumbai 400001.',
        ],
      },
    ];

    return (
      <main className="min-h-screen bg-zinc-50 text-zinc-950">
        {/* ARCHITECTURAL HERO */}
        <section className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.75) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl mx-auto text-center">
              <div className="mb-5 inline-flex items-center gap-3">
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-zinc-300">
                  Legal & Governance · 2026 Charter
                </span>
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] text-white text-balance">
                Client privacy, <span className="italic text-zinc-300">uncompromised.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-300 font-light">
                Our commitment to architectural restraint extends to data stewardship—collecting only what serves your acquisition, protected by cryptographic rigor.
              </p>

              <div className="mt-10 pt-8 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-300">
                <span className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-white" />
                  PBKDF2 Cryptographic Hashing
                </span>
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                  Zero Third-Party Data Brokering
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  Full Erasure & Access Rights
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* DOCUMENT BROADSHEET + STICKY INDEX */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
            {/* LEFT STICKY TABLE OF CONTENTS */}
            <aside className="space-y-6 lg:sticky lg:top-24">
              <div className="border border-zinc-200 bg-white p-6 space-y-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                  Charter Index
                </span>
                <nav className="space-y-2.5 text-xs">
                  {privacySections.map(sec => (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      className="flex items-center gap-2.5 py-1 text-zinc-600 hover:text-zinc-950 transition-colors"
                    >
                      <span className="font-mono text-[11px] text-zinc-400">{sec.num}</span>
                      <span className="font-medium">{sec.title}</span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="border border-zinc-950 bg-zinc-950 p-6 text-white space-y-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 block">
                  Data Inquiries
                </span>
                <h3 className="font-serif text-xl text-white">Request Data Access</h3>
                <p className="text-xs text-zinc-300 leading-relaxed font-light">
                  Submit a formal record inspection or erasure request through our studio concierge.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('customer-care')}
                  className="min-h-[40px] w-full bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                >
                  Open Care Portal
                </button>
              </div>
            </aside>

            {/* RIGHT EDITORIAL CHARTER */}
            <div className="space-y-8">
              {/* 3 Principles Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 border border-zinc-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
                {[
                  {
                    label: 'Collection Principle',
                    value: 'Strict Necessity',
                    note: 'Only data essential for fulfillment & care.',
                  },
                  {
                    label: 'Commercial Policy',
                    value: 'Zero Resale',
                    note: 'Client records are never monetized or brokered.',
                  },
                  {
                    label: 'Client Sovereignty',
                    value: 'Full Control',
                    note: 'Inspect, update, or request deletion anytime.',
                  },
                ].map(item => (
                  <div key={item.label} className="p-6 space-y-1.5">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                      {item.label}
                    </span>
                    <p className="font-serif text-2xl text-zinc-950">{item.value}</p>
                    <p className="text-xs text-zinc-500 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>

              {/* Numbered Sections */}
              <div className="border border-zinc-200 bg-white divide-y divide-zinc-200">
                {privacySections.map(sec => (
                  <article key={sec.id} id={sec.id} className="scroll-mt-24 p-6 sm:p-10 space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                        {sec.num}
                      </span>
                      <h2 className="font-serif text-2xl sm:text-3xl text-zinc-950 font-normal">
                        {sec.title}
                      </h2>
                    </div>

                    <p className="text-sm text-zinc-700 leading-relaxed max-w-3xl">
                      {sec.summary}
                    </p>

                    <ul className="space-y-2.5 pt-1 max-w-3xl">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                          <span className="mt-2 h-1 w-1 shrink-0 bg-zinc-950" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // TERMS & CONDITIONS — MAISON CONDITIONS OF ACQUISITION & SERVICE
  // =========================================================================
  if (page === 'terms') {
    const termsSections = [
      {
        id: 'terms-01',
        num: '01',
        title: 'Acquisitions & INR Pricing',
        summary:
          'All products curated on Kagzi Collection are denominated and settled exclusively in Indian Rupees (INR / ₹), inclusive of atelier presentation packaging.',
        bullets: [
          'Displayed prices reflect standard studio editions; active seasonal reductions apply automatically at checkout when an eligible campaign is running.',
          'Orders are accepted subject to studio inventory verification, and Kagzi Collection reserves the right to cancel anomalous or duplicate submissions with full notification.',
        ],
      },
      {
        id: 'terms-02',
        num: '02',
        title: 'Coupons & Privilege Validity',
        summary:
          'Promotional codes and seasonal reductions operate strictly within their published calendar windows and subtotal thresholds.',
        bullets: [
          'For example, the client welcome privilege code WELCOME15 applies a 15% reduction on eligible orders exceeding ₹5,000.',
          'Only one coupon code may be redeemed per order, and expired or out-of-window codes are automatically declined during validation.',
        ],
      },
      {
        id: 'terms-03',
        num: '03',
        title: 'Insured Dispatch & Live Order Tracking',
        summary:
          'Orders exceeding ₹5,000 qualify for complimentary insured white-glove courier dispatch; orders below ₹5,000 carry a flat ₹250 courier fee.',
        bullets: [
          'Upon checkout confirmation, each acquisition receives a unique Order ID (e.g. KC-2026-000189) for real-time tracking from Order Placed through Delivered.',
          'Milestone updates published by Kagzi Collection administrators reflect immediately on the Track Order by ID portal.',
        ],
      },
      {
        id: 'terms-04',
        num: '04',
        title: 'Cancellations Prior to Dispatch',
        summary:
          'Clients may submit an order cancellation request from their Account or Track Order page prior to physical courier handover.',
        bullets: [
          'Once submitted, cancellations enter Pending Review and are verified by our fulfillment administrator against warehouse packing status.',
          'Orders already handed to the courier cannot be cancelled directly and may instead proceed under our 30-day return privilege after delivery.',
        ],
      },
      {
        id: 'terms-05',
        num: '05',
        title: '30-Day Studio Return Privilege',
        summary:
          'Unused, sealed, and unaltered creations in their original presentation box and dustbags qualify for return within 30 calendar days of delivery.',
        bullets: [
          'Tuscan calfskin goods must exhibit zero crease wear or personalization debossing; extraits de parfum and personal care items require intact outer seals.',
          'Return inspections conclude within 3 business days of receipt at our Mumbai or atelier hub.',
        ],
      },
      {
        id: 'terms-06',
        num: '06',
        title: 'Authenticity & Intellectual Property',
        summary:
          'All Kagzi Collection designs, fragrance formulations, photography, wordmarks, and architectural copy remain proprietary to Kagzi Collection.',
        bullets: [
          'Every leather accessory and fragrance flacon ships directly from authorized Kagzi Collection studios with provenance assurance.',
          'Unauthorized commercial reproduction or distribution of studio imagery or product assets is strictly prohibited.',
        ],
      },
    ];

    return (
      <main className="min-h-screen bg-zinc-50 text-zinc-950">
        {/* ARCHITECTURAL HERO */}
        <section className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.75) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl mx-auto text-center">
              <div className="mb-5 inline-flex items-center gap-3">
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-zinc-300">
                  Maison Conditions · Revised 2026
                </span>
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] text-white text-balance">
                Standards of <span className="italic text-zinc-300">acquisition.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-300 font-light">
                Clear commercial terms governing Indian Rupee (₹) pricing, seasonal privilege codes, insured white-glove courier delivery, and studio return guarantees.
              </p>

              <div className="mt-10 pt-8 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-300">
                <span className="flex items-center gap-2">
                  <Scale className="w-3.5 h-3.5 text-white" />
                  Transparent INR Pricing
                </span>
                <span className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-white" />
                  Complimentary Courier Over ₹5,000
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  30-Day Studio Returns
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* COMMERCIAL TERMS STRIP */}
        <section className="border-b border-zinc-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
            {[
              { label: 'Settlement Currency', value: 'INR (₹)' },
              { label: 'Free Insured Courier', value: '₹5,000+' },
              { label: 'Live Milestone Tracking', value: 'KC Order ID' },
              { label: 'Return Privilege', value: '30 Days' },
            ].map(stat => (
              <div key={stat.label} className="py-6 px-4 sm:px-6">
                <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                  {stat.label}
                </span>
                <span className="font-serif text-2xl sm:text-3xl text-zinc-950 mt-1 block tabular-nums">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* DOCUMENT BROADSHEET + STICKY INDEX */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
            {/* LEFT STICKY INDEX */}
            <aside className="space-y-6 lg:sticky lg:top-24">
              <div className="border border-zinc-200 bg-white p-6 space-y-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                  Clause Directory
                </span>
                <nav className="space-y-2.5 text-xs">
                  {termsSections.map(sec => (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      className="flex items-center gap-2.5 py-1 text-zinc-600 hover:text-zinc-950 transition-colors"
                    >
                      <span className="font-mono text-[11px] text-zinc-400">{sec.num}</span>
                      <span className="font-medium">{sec.title}</span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="border border-zinc-950 bg-zinc-950 p-6 text-white space-y-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 block">
                  Order Concierge
                </span>
                <h3 className="font-serif text-xl text-white">Need Order Clarification?</h3>
                <p className="text-xs text-zinc-300 leading-relaxed font-light">
                  Verify shipment status or contact Customer Care regarding an existing acquisition.
                </p>
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('track')}
                    className="min-h-[40px] w-full bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                  >
                    Track Order by ID
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('customer-care')}
                    className="min-h-[40px] w-full border border-white/30 text-white hover:bg-white hover:text-zinc-950 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                  >
                    Customer Care
                  </button>
                </div>
              </div>
            </aside>

            {/* RIGHT CLAUSES */}
            <div className="border border-zinc-200 bg-white divide-y divide-zinc-200">
              {termsSections.map(sec => (
                <article key={sec.id} id={sec.id} className="scroll-mt-24 p-6 sm:p-10 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                      {sec.num}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl text-zinc-950 font-normal">
                      {sec.title}
                    </h2>
                  </div>

                  <p className="text-sm text-zinc-700 leading-relaxed max-w-3xl">
                    {sec.summary}
                  </p>

                  <ul className="space-y-2.5 pt-1 max-w-3xl">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                        <span className="mt-2 h-1 w-1 shrink-0 bg-zinc-950" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // INTERACTIVE FAQ PAGE (READ Q&A + ASK A QUESTION TO ADMINS)
  // =========================================================================
  if (page === 'faq') {
    return (
      <main className="min-h-screen bg-zinc-50 text-zinc-950">
        {/* ARCHITECTURAL HERO WITH EMBEDDED SEARCH */}
        <section className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.75) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl mx-auto text-center">
              <div className="mb-5 inline-flex items-center gap-3">
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-zinc-300">
                  Client Knowledge Index · Live Q&amp;A
                </span>
                <span className="h-px w-8 sm:w-12 bg-zinc-600" />
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] text-white text-balance">
                Clarity on every <span className="italic text-zinc-300">craft &amp; detail.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-300 font-light">
                Read official guidance published by Kagzi Collection administrators—or submit your own question to receive a live studio response.
              </p>

              {/* Embedded Search Input */}
              <div className="mt-8 max-w-xl mx-auto relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={e => setFaqSearch(e.target.value)}
                  placeholder="Search answers (e.g. courier, INR pricing, Tuscan leather, Grasse oud)..."
                  className="w-full pl-11 pr-4 py-3.5 bg-white text-xs sm:text-sm text-zinc-950 placeholder:text-zinc-400 border border-white focus:outline-none"
                />
              </div>

              <div className="mt-8 pt-6 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-300 tabular-nums">
                <span>{answeredFaqs.length} Published Answers</span>
                <span aria-hidden="true">·</span>
                <span>{pendingFaqs.length} Pending Admin Review</span>
                <span aria-hidden="true">·</span>
                <a href="#ask-admin-form" className="text-white underline hover:text-zinc-300">
                  Ask an Admin Directly &darr;
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* MAIN Q&A + STICKY ASK ADMIN FORM */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-10">
            {/* LEFT COLUMN: CATEGORY TABS + ACCORDION + PENDING */}
            <div className="space-y-8">
              {/* Category Filter Tabs */}
              <div className="flex flex-wrap gap-2 pb-4 border-b border-zinc-200">
                {availableFaqCategories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedFaqCategory(cat)}
                    className={`min-h-[38px] px-4 py-2 text-[11px] uppercase tracking-wider border transition-colors ${
                      selectedFaqCategory === cat
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-950'
                    }`}
                  >
                    {cat === 'all' ? 'All Topics' : cat}
                  </button>
                ))}
              </div>

              {/* Answered Q&A List */}
              {isLoadingFaqs ? (
                <div className="p-10 text-center border border-zinc-200 bg-white text-xs text-zinc-500">
                  Loading questions and administrator answers...
                </div>
              ) : answeredFaqs.length === 0 ? (
                <div className="p-10 text-center border border-zinc-200 bg-white space-y-2">
                  <HelpCircle className="w-6 h-6 text-zinc-400 mx-auto" />
                  <p className="font-serif text-xl text-zinc-950">No Matching Answers Found</p>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto">
                    Adjust your search filter or submit a new question using the Ask an Admin panel.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {answeredFaqs.map(item => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <article
                        key={item.id}
                        className={`border transition-colors bg-white ${
                          isOpen ? 'border-zinc-950' : 'border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                          className="w-full flex items-start justify-between text-left gap-4 p-5 sm:p-6"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                              <span className="font-semibold text-zinc-950">{item.category}</span>
                              {item.repliedBy && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Answered by {item.repliedBy}</span>
                                </>
                              )}
                            </div>
                            <span className="font-serif text-xl sm:text-2xl text-zinc-950 block leading-snug">
                              {item.question}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-zinc-500 shrink-0 mt-2 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-zinc-950' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-6 sm:px-6 space-y-3 border-t border-zinc-100 pt-4">
                            <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                              {item.answer}
                            </p>
                            {(item.askedByName || item.repliedAt) && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 pt-1">
                                {item.askedByName && <span>Asked by {item.askedByName}</span>}
                                {item.askedByName && item.repliedAt && <span aria-hidden="true">·</span>}
                                {item.repliedAt && (
                                  <span>Updated {new Date(item.repliedAt).toLocaleDateString('en-IN')}</span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Pending Questions Awaiting Admin Response */}
              {pendingFaqs.length > 0 && (
                <div className="pt-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-600 font-semibold">
                      Submitted Questions · Awaiting Admin Reply
                    </span>
                    <span className="text-xs text-zinc-500 tabular-nums">{pendingFaqs.length}</span>
                  </div>
                  <div className="space-y-3">
                    {pendingFaqs.map(item => (
                      <div
                        key={item.id}
                        className="p-5 border border-zinc-200 bg-white space-y-2"
                      >
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
                          <span className="font-semibold text-zinc-950">{item.category}</span>
                          <span className="inline-flex items-center gap-1.5 text-zinc-600">
                            <Clock className="w-3 h-3" />
                            <span>Pending Admin Reply</span>
                          </span>
                        </div>
                        <p className="font-serif text-lg sm:text-xl text-zinc-950">{item.question}</p>
                        <span className="text-[11px] text-zinc-500 block">
                          Asked by {item.askedByName || 'Storefront Client'} ·{' '}
                          {new Date(item.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT STICKY: ASK A QUESTION TO ADMINS */}
            <aside id="ask-admin-form" className="scroll-mt-24 space-y-6 lg:sticky lg:top-24">
              <div className="border border-zinc-200 bg-white">
                <div className="border-b border-zinc-200 p-6 flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-zinc-950 text-white">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-semibold block">
                      Direct to Administrators
                    </span>
                    <h2 className="font-serif text-2xl text-zinc-950 mt-1">Ask a Question</h2>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      Submit a question for our studio admins. Published replies appear live in the index.
                    </p>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {submittedFaqSuccess && (
                    <div className="p-4 bg-zinc-50 border border-zinc-950 text-xs space-y-1">
                      <div className="flex items-center gap-2 font-semibold text-zinc-950">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Question Queued for Admins</span>
                      </div>
                      <p className="text-zinc-600 leading-relaxed">
                        Your question is listed under Pending Questions and will move to Answered once an administrator responds.
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleFaqSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="faq-topic-select"
                        className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                      >
                        Topic Category *
                      </label>
                      <select
                        id="faq-topic-select"
                        value={faqCategory}
                        onChange={e => setFaqCategory(e.target.value)}
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                      >
                        {FAQ_CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="faq-question-input"
                          className="block text-xs uppercase tracking-wider text-zinc-700"
                        >
                          Your Question *
                        </label>
                        <span className="text-[10px] text-zinc-400 tabular-nums">
                          {faqQuestion.length}/1000
                        </span>
                      </div>
                      <textarea
                        id="faq-question-input"
                        required
                        rows={4}
                        minLength={5}
                        maxLength={1000}
                        value={faqQuestion}
                        onChange={e => setFaqQuestion(e.target.value)}
                        placeholder="Ask about fragrance sillage, Tuscan leather care, INR courier dispatch, or returns..."
                        className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="faq-asker-name"
                          className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                        >
                          Your Name
                        </label>
                        <input
                          id="faq-asker-name"
                          type="text"
                          value={faqAskerName}
                          onChange={e => setFaqAskerName(e.target.value)}
                          placeholder="Rohan Kapoor"
                          className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="faq-asker-email"
                          className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                        >
                          Email (Optional)
                        </label>
                        <input
                          id="faq-asker-email"
                          type="email"
                          value={faqAskerEmail}
                          onChange={e => setFaqAskerEmail(e.target.value)}
                          placeholder="client@example.com"
                          className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingFaq}
                      className="w-full min-h-[44px] py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.18em] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingFaq ? 'Submitting...' : 'Submit Question to Admins'}</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Order-Specific Cross-Link Card */}
              <div className="border border-zinc-950 bg-zinc-950 p-6 text-white space-y-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 block">
                  Order-Specific Assistance
                </span>
                <h3 className="font-serif text-xl text-white">Have an Active Order Issue?</h3>
                <p className="text-xs text-zinc-300 leading-relaxed font-light">
                  For private Order ID complaints, attachments, or refund inquiries, visit Customer Care.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('customer-care')}
                    className="min-h-[40px] w-full bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                  >
                    Open Customer Care
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="min-h-[40px] w-full border border-white/30 text-white hover:bg-white hover:text-zinc-950 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                  >
                    Contact Advisory
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // CUSTOMER CARE & COMPLAINTS PAGE (MODERN NOIR ARCHITECTURAL CONCIERGE)
  // =========================================================================
  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* ARCHITECTURAL HERO SECTION */}
      <section className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.75) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="mb-5 inline-flex items-center gap-3">
              <span className="h-px w-8 sm:w-12 bg-zinc-600" />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-zinc-300">
                Kagzi Collection Care
              </span>
              <span className="h-px w-8 sm:w-12 bg-zinc-600" />
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] text-white text-balance">
              We&apos;re here to <span className="italic text-zinc-300">assist you.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-300 font-light">
              Your experience with Kagzi Collection matters to us. Share any concern regarding your acquisition, craftsmanship, INR billing, or courier dispatch, and our studio concierge will make it right.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <a
                href="#submit-complaint"
                className="min-h-[44px] inline-flex items-center gap-2.5 bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium transition-colors"
              >
                <span>Submit a Complaint</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>

              <a
                href="#care-faq"
                className="min-h-[44px] inline-flex items-center gap-2 border border-white/30 text-white hover:bg-white hover:text-zinc-950 px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Explore Care FAQs</span>
              </a>
            </div>

            <div className="mt-10 pt-8 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                Dedicated Concierge Desk
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
                Encrypted Client Privacy
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-white" />
                Live Admin Ticket Replies
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-10">
          {/* LEFT COLUMN: 4-STEP COMPLAINT SUBMISSION FORM */}
          <section
            id="submit-complaint"
            className="scroll-mt-24 border border-zinc-200 bg-white"
          >
            <div className="border-b border-zinc-200 px-5 py-6 sm:px-8 sm:py-8">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-zinc-950 text-white">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
                    Client Support Portal
                  </span>
                  <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl text-zinc-950">
                    Submit a complaint
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-zinc-500 leading-relaxed">
                    Share the details below so our studio concierge can investigate and respond directly.
                  </p>
                </div>
              </div>
            </div>

            {careSubmittedTicket ? (
              <div className="px-6 py-14 text-center sm:px-10 space-y-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center bg-zinc-950 text-white">
                  <CheckCircle2 className="w-7 h-7" />
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-zinc-500 block mb-2">
                    Ticket Registered · Reference
                  </span>
                  <p className="font-mono text-lg font-bold text-zinc-950">
                    {careSubmittedTicket.ticketNumber}
                  </p>
                </div>

                <h3 className="font-serif text-3xl text-zinc-950">
                  Thank you for reaching out.
                </h3>

                <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-zinc-600">
                  Your complaint has been logged with Kagzi Collection Concierge. Save your reference number to check live administrator replies in the Concierge Ticket Lookup panel.
                </p>

                <button
                  type="button"
                  onClick={resetCareForm}
                  className="min-h-[44px] inline-flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800 text-white px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium transition-colors"
                >
                  <span>Submit Another Complaint</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleCareComplaintSubmit} className="p-5 sm:p-8 space-y-8">
                {/* STEP 01: PERSONAL INFORMATION */}
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                      01
                    </span>
                    <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-950">
                      Your information
                    </h3>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="care-customer-name"
                        className="mb-2 block text-xs uppercase tracking-wider text-zinc-700"
                      >
                        Full name <span className="text-zinc-950">*</span>
                      </label>
                      <input
                        id="care-customer-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={100}
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        placeholder="Eleanor Vance"
                        className="w-full border border-zinc-300 bg-white px-3.5 py-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="care-customer-email"
                        className="mb-2 block text-xs uppercase tracking-wider text-zinc-700"
                      >
                        Email address <span className="text-zinc-950">*</span>
                      </label>
                      <input
                        id="care-customer-email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        value={customerEmail}
                        onChange={e => setCustomerEmail(e.target.value)}
                        placeholder="client@example.com"
                        className="w-full border border-zinc-300 bg-white px-3.5 py-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="care-order-id"
                        className="mb-2 block text-xs uppercase tracking-wider text-zinc-700"
                      >
                        Order ID <span className="text-zinc-400 normal-case">(Optional)</span>
                      </label>
                      <input
                        id="care-order-id"
                        type="text"
                        maxLength={100}
                        value={orderNumber}
                        onChange={e => setOrderNumber(e.target.value)}
                        placeholder="e.g. KC-2026-000189"
                        className="w-full border border-zinc-300 bg-white px-3.5 py-3 text-xs font-mono uppercase text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div className="h-px bg-zinc-200" />

                {/* STEP 02: COMPLAINT CATEGORY */}
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                      02
                    </span>
                    <div>
                      <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-950">
                        What can we help with?
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500">
                        Select the category that best matches your concern.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {CARE_CATEGORIES.map(category => {
                      const Icon = category.icon;
                      const selected = careCategory === category.id;

                      return (
                        <button
                          key={category.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setCareCategory(category.id)}
                          className={`group flex items-start gap-3 border p-4 text-left transition-colors ${
                            selected
                              ? 'border-zinc-950 bg-zinc-950 text-white'
                              : 'border-zinc-200 bg-white hover:border-zinc-950 hover:bg-zinc-50'
                          }`}
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
                              selected
                                ? 'border-zinc-700 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-950 group-hover:bg-zinc-950 group-hover:text-white'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-xs font-semibold uppercase tracking-wider ${
                                selected ? 'text-white' : 'text-zinc-950'
                              }`}
                            >
                              {category.label}
                            </span>
                            <span
                              className={`mt-1 block text-xs leading-relaxed ${
                                selected ? 'text-zinc-300' : 'text-zinc-500'
                              }`}
                            >
                              {category.description}
                            </span>
                          </span>

                          <span
                            className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              selected ? 'border-white bg-white' : 'border-zinc-300'
                            }`}
                          >
                            {selected && <span className="h-1.5 w-1.5 rounded-full bg-zinc-950" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px bg-zinc-200" />

                {/* STEP 03: ISSUE DETAILS */}
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                      03
                    </span>
                    <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-950">
                      Tell us about the issue
                    </h3>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="care-complaint-subject"
                        className="mb-2 block text-xs uppercase tracking-wider text-zinc-700"
                      >
                        Subject <span className="text-zinc-950">*</span>
                      </label>
                      <input
                        id="care-complaint-subject"
                        type="text"
                        required
                        minLength={4}
                        maxLength={150}
                        value={subject}
                        onChange={e => setSubject(e.target.value)}
                        placeholder="Briefly describe your concern"
                        className="w-full border border-zinc-300 bg-white px-3.5 py-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <label
                          htmlFor="care-complaint-message"
                          className="text-xs uppercase tracking-wider text-zinc-700"
                        >
                          Complaint details <span className="text-zinc-950">*</span>
                        </label>
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {message.length}/2000
                        </span>
                      </div>

                      <textarea
                        id="care-complaint-message"
                        required
                        minLength={15}
                        maxLength={2000}
                        rows={5}
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        placeholder="Please explain what happened and how our studio concierge can help..."
                        className="w-full min-h-[140px] border border-zinc-300 bg-white px-3.5 py-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                <div className="h-px bg-zinc-200" />

                {/* STEP 04: SUPPORTING DOCUMENTS */}
                <div>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center bg-zinc-950 text-[10px] font-bold text-white tabular-nums">
                      04
                    </span>
                    <div>
                      <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-950">
                        Supporting documents
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500">
                        Optional · Maximum 5 files · 5 MB per file
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="care-complaint-files"
                    className="group flex cursor-pointer flex-col items-center justify-center border border-dashed border-zinc-300 bg-zinc-50 px-5 py-7 text-center transition-colors hover:border-zinc-950 hover:bg-zinc-100/70"
                  >
                    <span className="flex h-11 w-11 items-center justify-center border border-zinc-200 bg-white text-zinc-950 transition-colors group-hover:bg-zinc-950 group-hover:text-white">
                      <UploadCloud className="w-5 h-5" />
                    </span>
                    <span className="mt-3 text-xs font-semibold uppercase tracking-wider text-zinc-950">
                      Click to upload or choose files
                    </span>
                    <span className="mt-1 text-[11px] text-zinc-500">
                      JPG, PNG, WEBP or PDF
                    </span>
                    <input
                      id="care-complaint-files"
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={handleCareFileChange}
                      className="sr-only"
                    />
                  </label>

                  {careFiles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {careFiles.map((file, index) => (
                        <div
                          key={`${file.name}-${file.lastModified}`}
                          className="flex items-center gap-3 border border-zinc-200 bg-white p-3"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-zinc-100 text-zinc-950">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-zinc-950">
                              {file.name}
                            </p>
                            <p className="text-[10px] text-zinc-500 tabular-nums">
                              {Math.max(1, Math.round(file.size / 1024))} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCareFile(index)}
                            aria-label={`Remove ${file.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ERROR ALERT */}
                {careError && (
                  <div
                    role="alert"
                    className="border border-zinc-950 bg-zinc-100 px-4 py-3 text-xs font-medium text-zinc-950"
                  >
                    {careError}
                  </div>
                )}

                {/* SUBMIT BLOCK */}
                <div className="border border-zinc-200 bg-zinc-50 p-4 sm:p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-zinc-950" />
                    <p className="text-xs leading-relaxed text-zinc-600">
                      Please provide accurate details so our concierge can review your order and reply promptly. Your contact email is used strictly to communicate updates regarding your ticket.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] w-full bg-zinc-950 hover:bg-zinc-800 text-white px-6 py-3.5 text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        <span>Dispatching Complaint...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Complaint</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* RIGHT STICKY SIDEBAR */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            {/* OBSIDIAN CONCIERGE CARD */}
            <div className="border border-zinc-950 bg-zinc-950 p-6 sm:p-7 text-white space-y-5">
              <div className="flex h-11 w-11 items-center justify-center border border-zinc-800 bg-zinc-900 text-white">
                <MessageSquare className="w-5 h-5" />
              </div>

              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400 block">
                  We&apos;re listening
                </span>
                <h2 className="mt-2 font-serif text-3xl leading-tight text-white">
                  Every concern deserves attention.
                </h2>
                <p className="mt-3 text-xs leading-relaxed text-zinc-300 font-light">
                  We are committed to maintaining silent perfection across every acquisition. Share your concern and let our concierge resolve it swiftly.
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <a
                  href="mailto:concierge@kagzicollection.com"
                  className="group flex items-center justify-between border border-zinc-800 bg-zinc-900/70 px-4 py-3.5 transition-colors hover:border-white"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Mail className="w-4 h-4 shrink-0 text-zinc-300" />
                    <span className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        Email Concierge
                      </span>
                      <span className="mt-0.5 block break-all text-xs font-medium text-white">
                        concierge@kagzicollection.com
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-zinc-400 group-hover:text-white transition-colors" />
                </a>

                <div className="flex items-center gap-3 border border-zinc-800/80 px-4 py-3 text-xs text-zinc-300">
                  <Phone className="w-4 h-4 shrink-0 text-zinc-400" />
                  <div>
                    <span className="block text-white font-medium">+91 22 4890 1400</span>
                    <span className="text-[11px] text-zinc-400">Mon – Sat · 10:00 AM – 7:30 PM IST</span>
                  </div>
                </div>
              </div>
            </div>

            {/* WHAT HAPPENS NEXT */}
            <div className="border border-zinc-200 bg-white p-6 sm:p-7 space-y-6">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500 block">
                  What happens next?
                </span>
                <h3 className="mt-2 font-serif text-2xl text-zinc-950">
                  A simple process.
                </h3>
              </div>

              <div className="space-y-5">
                {[
                  {
                    step: '01',
                    title: 'Tell us your concern',
                    desc: 'Complete the 4-step form with your issue, order ID, and supporting files.',
                  },
                  {
                    step: '02',
                    title: 'Our studio reviews it',
                    desc: 'An authorized Kagzi administrator inspects your KC-CARE ticket directly.',
                  },
                  {
                    step: '03',
                    title: 'Receive live concierge reply',
                    desc: 'Check administrator updates and status resolution anytime below.',
                  },
                ].map(item => (
                  <div key={item.step} className="flex gap-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-zinc-950 text-[11px] font-bold text-white tabular-nums">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* LIVE TICKET LOOKUP & ADMIN REPLIES */}
            <div className="border border-zinc-200 bg-white p-6 space-y-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 block mb-1">
                  Live Ticket Tracker
                </span>
                <h3 className="font-serif text-xl text-zinc-950">Check Admin Replies</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Enter Ticket ID (e.g. KC-CARE-1001) or your email address.
                </p>
              </div>

              <form onSubmit={handleTicketLookup} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={e => setLookupQuery(e.target.value)}
                    placeholder="KC-CARE-1001 or Email"
                    className="w-full pl-8 pr-3 py-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoadingTickets}
                  className="px-4 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-wider transition-colors"
                >
                  Check
                </button>
              </form>

              <div className="space-y-3 max-h-[380px] overflow-y-auto">
                {isLoadingTickets ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">Retrieving tickets...</p>
                ) : tickets.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-3 border-t border-zinc-100">
                    Sign in or look up your ticket reference to read live concierge replies.
                  </p>
                ) : (
                  tickets.map(ticket => (
                    <div key={ticket.id} className="border border-zinc-200 bg-zinc-50 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] border-b border-zinc-200 pb-2">
                        <span className="font-mono font-semibold text-zinc-950">
                          {ticket.ticketNumber}
                        </span>
                        <span className="uppercase tracking-wider text-zinc-700 font-medium">
                          {ticket.status}
                        </span>
                      </div>

                      <div>
                        {ticket.category && (
                          <span className="text-[10px] uppercase tracking-widest text-zinc-500 block">
                            {ticket.category}
                          </span>
                        )}
                        <h4 className="font-serif text-base text-zinc-950">{ticket.subject}</h4>
                        {ticket.orderNumber && (
                          <span className="text-[10px] font-mono text-zinc-500 block">
                            Order: {ticket.orderNumber}
                          </span>
                        )}
                        <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                          {ticket.message}
                        </p>
                      </div>

                      {ticket.adminReply ? (
                        <div className="p-3 bg-white border border-zinc-200 space-y-1">
                          <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold block">
                            Reply · {ticket.repliedBy || 'Kagzi Concierge'}
                          </span>
                          <p className="text-xs text-zinc-950 leading-relaxed">
                            {ticket.adminReply}
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                          <Clock className="w-3 h-3" />
                          <span>Awaiting concierge response.</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* QUICK ANSWER NOTE */}
            <div className="flex items-start gap-3.5 border border-zinc-200 bg-white p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-zinc-100 text-zinc-950">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                  Need a quick answer?
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  Check the care FAQs below or ask our studio administrators directly.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium text-zinc-950 hover:underline"
                >
                  <span>Open Interactive FAQ</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* INLINE HELP CENTER FAQ ACCORDION */}
        <section id="care-faq" className="scroll-mt-24 mx-auto mt-16 sm:mt-24 max-w-4xl">
          <div className="mb-10 text-center">
            <div className="mb-3 inline-flex items-center gap-3">
              <span className="h-px w-8 bg-zinc-300" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-zinc-500">
                Help Center
              </span>
              <span className="h-px w-8 bg-zinc-300" />
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950">
              Frequently asked <span className="italic text-zinc-600">questions.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-zinc-500 leading-relaxed">
              Find quick guidance regarding complaint timelines, attachments, and live ticket tracking.
            </p>
          </div>

          <div className="space-y-3">
            {CARE_INLINE_FAQS.map((faq, index) => {
              const isOpen = careFaqOpenIndex === index;
              return (
                <article
                  key={faq.question}
                  className={`border transition-colors bg-white ${
                    isOpen ? 'border-zinc-950' : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setCareFaqOpenIndex(isOpen ? -1 : index)}
                    className="flex w-full items-center gap-4 p-5 text-left sm:p-6"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center transition-colors ${
                        isOpen ? 'bg-zinc-950 text-white' : 'bg-zinc-100 text-zinc-950'
                      }`}
                    >
                      <HelpCircle className="w-4 h-4" />
                    </span>

                    <span className="flex-1 font-serif text-lg sm:text-xl text-zinc-950">
                      {faq.question}
                    </span>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-zinc-950' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 sm:px-6 sm:pl-[76px]">
                      <p className="text-xs sm:text-sm leading-relaxed text-zinc-600 border-t border-zinc-100 pt-3">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* BOTTOM CONCIERGE BANNER */}
        <section className="mt-16 sm:mt-20 border border-zinc-950 bg-zinc-950 p-7 sm:p-10 lg:p-12 text-white">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400 block">
                We&apos;re just a message away
              </span>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-white">
                Still need a hand?
              </h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-zinc-300 font-light">
                If you prefer speaking directly with our boutique advisors or want to track an active shipment by Order ID, use our dedicated channels.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="min-h-[44px] border border-white/30 text-white hover:bg-white hover:text-zinc-950 px-5 py-3 text-xs uppercase tracking-[0.18em] transition-colors"
              >
                Track Order ID
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="min-h-[44px] bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium inline-flex items-center gap-2 transition-colors"
              >
                <span>Contact Advisory</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
};
