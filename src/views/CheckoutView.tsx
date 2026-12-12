import React, { useState } from 'react';
import {
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  Lock,
  ArrowRight,
  ChevronLeft,
  Package,
  Printer,
  Tag,
  Smartphone
} from 'lucide-react';
import { useCart } from '../context/CartContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { apiRequest } from '../lib/api.js';
import { Address, Order } from '../types.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface CheckoutViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onNavigate }) => {
  const {
    cart,
    subtotal,
    discount,
    couponCode,
    applyCoupon,
    removeCoupon,
    shippingCost,
    total,
    clearCart,
  } = useCart();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [couponInput, setCouponInput] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const [address, setAddress] = useState<Address>({
    fullName: user?.name || 'Eleanor Vance',
    addressLine1: '742 Evergreen Terrace',
    addressLine2: 'Suite 4B',
    city: 'Beverly Hills',
    state: 'CA',
    postalCode: '90210',
    country: 'United States',
    phone: user?.phone || '+1 (555) 321-9876',
    isDefault: true,
  });

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple_pay' | 'wire'>('card');
  const [cardHolder, setCardHolder] = useState(user?.name || 'Eleanor Vance');
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');

  if (cart.length === 0 && !completedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="font-serif text-3xl text-zinc-950">Your Bag is Empty</h2>
        <p className="text-xs text-zinc-500">
          Select pieces from our catalog before proceeding to checkout.
        </p>
        <button
          onClick={() => onNavigate('shop')}
          className="px-8 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setIsApplyingCoupon(true);
    await applyCoupon(couponInput);
    setIsApplyingCoupon(false);
  };

  const handleContinueToPayment = () => {
    if (
      !address.fullName.trim() ||
      !customerEmail.trim() ||
      !(address.addressLine1 || '').trim() ||
      !address.city.trim() ||
      !address.state.trim() ||
      !address.postalCode.trim() ||
      !address.phone.trim()
    ) {
      toastError('Please complete all required delivery and confirmation fields.');
      return;
    }
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    setIsSubmitting(true);
    try {
      const itemsPayload = cart.map(it => ({
        productId: it.productId,
        quantity: it.quantity,
        selectedVariant: it.selectedVariant,
      }));

      const res = await apiRequest<{ order: Order; message: string }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: itemsPayload,
          shippingAddress: address,
          customerEmail: customerEmail.trim() || user?.email || undefined,
          paymentMethod:
            paymentMethod === 'card'
              ? 'Credit Card'
              : paymentMethod === 'apple_pay'
              ? 'Apple Pay'
              : 'Private Luxury Wire',
          couponCode: couponCode || undefined,
        }),
      });

      setCompletedOrder(res.order);
      clearCart();
      setStep(3);
      success(res.message || 'Order confirmed.');
    } catch (err: any) {
      toastError(err.message || 'Failed to place order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 3 && completedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="p-8 bg-white border border-zinc-200 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 bg-zinc-950 flex items-center justify-center mx-auto text-white">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.25em] text-zinc-500 font-semibold block">
              Acquisition Confirmed
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
              Thank You for Your Patronage
            </h1>
            <p className="text-xs text-zinc-600 max-w-md mx-auto">
              Your unique Kagzi Collection Order ID has been issued and is now trackable live.
            </p>
          </div>

          <div className="p-5 bg-zinc-50 border border-zinc-950 max-w-sm mx-auto">
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 block">
              Unique Order ID
            </span>
            <span className="font-mono text-2xl font-bold text-zinc-950 tracking-wider block mt-1">
              {completedOrder.orderNumber}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-left p-4 bg-zinc-50 border border-zinc-200">
            <div>
              <span className="text-zinc-500 block uppercase tracking-wider text-[10px]">
                Client
              </span>
              <span className="font-medium text-zinc-950 mt-0.5 block">
                {completedOrder.customerName}
              </span>
              <span className="text-zinc-500 text-[10px]">{completedOrder.customerEmail}</span>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase tracking-wider text-[10px]">
                Destination
              </span>
              <span className="font-medium text-zinc-950 mt-0.5 block">
                {completedOrder.shippingAddress.city}, {completedOrder.shippingAddress.state}
              </span>
              <span className="text-zinc-500 text-[10px]">
                {completedOrder.shippingAddress.country}
              </span>
            </div>
            <div className="tabular-nums">
              <span className="text-zinc-500 block uppercase tracking-wider text-[10px]">
                Total Settled
              </span>
              <span className="font-serif text-base font-medium text-zinc-950 mt-0.5 block">
                {formatINR(completedOrder.total)}
              </span>
              <span className="text-zinc-500 text-[10px] uppercase">
                {completedOrder.paymentStatus}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t border-zinc-200">
            <button
              onClick={() => onNavigate('track', completedOrder.orderNumber)}
              className="px-6 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Track Live Order</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-6 py-3 bg-white hover:bg-zinc-50 text-zinc-950 text-xs uppercase tracking-widest border border-zinc-300 transition-colors flex items-center justify-center gap-2"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>

            <button
              onClick={() => onNavigate('shop')}
              className="px-6 py-3 bg-transparent text-zinc-600 hover:text-zinc-950 text-xs uppercase tracking-widest transition-colors"
            >
              Continue Shopping &rarr;
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-zinc-200 pb-6 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-semibold block">
            Kagzi Collection Concierge
          </span>
          <h1 className="font-serif text-3xl text-zinc-950 font-normal">White-Glove Checkout</h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-700">
          <Lock className="w-3.5 h-3.5" />
          <span>Encrypted Checkout</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          <div className="flex items-center gap-4 text-xs uppercase tracking-wider">
            <button
              onClick={() => setStep(1)}
              className={`flex items-center gap-2 pb-2 border-b-2 transition-colors ${
                step === 1
                  ? 'border-zinc-950 text-zinc-950 font-semibold'
                  : 'border-transparent text-zinc-500'
              }`}
            >
              <span className="w-5 h-5 border border-zinc-300 flex items-center justify-center text-[10px]">
                1
              </span>
              <span>Delivery Address</span>
            </button>

            <span className="text-zinc-400">&rarr;</span>

            <button
              onClick={handleContinueToPayment}
              className={`flex items-center gap-2 pb-2 border-b-2 transition-colors ${
                step === 2
                  ? 'border-zinc-950 text-zinc-950 font-semibold'
                  : 'border-transparent text-zinc-500'
              }`}
            >
              <span className="w-5 h-5 border border-zinc-300 flex items-center justify-center text-[10px]">
                2
              </span>
              <span>Payment & Confirm</span>
            </button>
          </div>

          {step === 1 && (
            <div className="p-6 bg-white border border-zinc-200 space-y-4">
              <h3 className="font-serif text-xl text-zinc-950">Destination Residence</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.fullName}
                    onChange={e => setAddress({ ...address, fullName: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Confirmation Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.addressLine1 || ''}
                    onChange={e => setAddress({ ...address, addressLine1: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Apartment / Suite
                  </label>
                  <input
                    type="text"
                    value={address.addressLine2 || ''}
                    onChange={e => setAddress({ ...address, addressLine2: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={e => setAddress({ ...address, city: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    State / Province *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.state}
                    onChange={e => setAddress({ ...address, state: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.postalCode}
                    onChange={e => setAddress({ ...address, postalCode: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Contact Telephone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={address.phone}
                    onChange={e => setAddress({ ...address, phone: e.target.value })}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 flex justify-end">
                <button
                  type="button"
                  onClick={handleContinueToPayment}
                  className="w-full sm:w-auto min-h-[44px] px-8 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="p-6 bg-white border border-zinc-200 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-serif text-xl text-zinc-950">Payment Method</h3>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs text-zinc-600 hover:text-zinc-950 flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Edit Address</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`min-h-[48px] p-3 border text-xs text-center space-y-1 transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-zinc-950 bg-zinc-50'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mx-auto text-zinc-950" />
                  <span className="block font-medium text-zinc-950">Credit Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('apple_pay')}
                  className={`min-h-[48px] p-3 border text-xs text-center space-y-1 transition-colors ${
                    paymentMethod === 'apple_pay'
                      ? 'border-zinc-950 bg-zinc-50'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4 mx-auto text-zinc-950" />
                  <span className="block font-medium text-zinc-950">Express Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('wire')}
                  className={`min-h-[48px] p-3 border text-xs text-center space-y-1 transition-colors ${
                    paymentMethod === 'wire'
                      ? 'border-zinc-950 bg-zinc-50'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 mx-auto text-zinc-950" />
                  <span className="block font-medium text-zinc-950">Bank Wire</span>
                </button>
              </div>

              {paymentMethod === 'card' && (
                <div className="space-y-4 p-4 bg-zinc-50 border border-zinc-200">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={e => setCardHolder(e.target.value)}
                      className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value)}
                      className="w-full p-2.5 bg-white border border-zinc-300 text-xs font-mono text-zinc-950"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={e => setCardExpiry(e.target.value)}
                        className="w-full p-2.5 bg-white border border-zinc-300 text-xs font-mono text-zinc-950"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                        Security Code (CVC)
                      </label>
                      <input
                        type="password"
                        value={cardCvc}
                        onChange={e => setCardCvc(e.target.value)}
                        className="w-full p-2.5 bg-white border border-zinc-300 text-xs font-mono text-zinc-950"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'apple_pay' && (
                <div className="p-4 bg-zinc-50 border border-zinc-200 text-xs text-center text-zinc-700">
                  Biometric verification prompts immediately upon order placement.
                </div>
              )}

              {paymentMethod === 'wire' && (
                <div className="p-4 bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 space-y-1">
                  <p className="font-semibold text-zinc-950">Kagzi Collection Private Wire</p>
                  <p>Bank: BNP Paribas Paris / Private Client</p>
                  <p className="font-mono">IBAN: FR76 3000 4000 0100 2458 9012 345</p>
                </div>
              )}

              <div className="pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  id="place-order-button"
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="w-full py-4 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 tabular-nums"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting ? 'Confirming Order...' : `Authorize & Place Order · ${formatINR(total)}`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 bg-white border border-zinc-200 space-y-4">
            <h3 className="font-serif text-xl text-zinc-950 pb-3 border-b border-zinc-200">
              Order Summary ({cart.length})
            </h3>

            <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto pr-1">
              {cart.map(item => {
                const price = item.product.discountPrice ?? item.product.price;
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveMediaUrl(item.product.images[0])}
                        alt={item.product.name}
                        className="w-12 h-14 object-cover border border-zinc-200"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <span className="font-serif text-sm text-zinc-950 block line-clamp-1">
                          {item.product.name}
                        </span>
                        {item.selectedVariant && (
                          <span className="text-[11px] text-zinc-500 block">
                            {item.selectedVariant}
                          </span>
                        )}
                        <span className="text-zinc-500 tabular-nums">Qty: {item.quantity}</span>
                      </div>
                    </div>
                    <span className="font-medium text-zinc-950 tabular-nums">
                      {formatINR(price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Coupon Code */}
            <div className="pt-3 border-t border-zinc-200 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                    placeholder="Coupon Code (e.g. KAGZILUXE)"
                    className="w-full pl-8 pr-3 py-2 bg-white border border-zinc-300 text-xs uppercase text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={isApplyingCoupon}
                  className="px-4 py-2 bg-zinc-950 text-white text-xs uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
              {couponCode && (
                <div className="flex items-center justify-between text-xs bg-zinc-50 border border-zinc-200 px-3 py-1.5">
                  <span>
                    Active Code: <strong>{couponCode}</strong>
                  </span>
                  <button onClick={removeCoupon} className="text-red-600 hover:underline text-[11px]">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-200 space-y-2 text-xs text-zinc-600 tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-zinc-950 font-medium">
                  <span>Privilege Discount ({couponCode})</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>White-Glove Courier</span>
                <span>{shippingCost === 0 ? 'Complimentary' : formatINR(shippingCost)}</span>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex justify-between font-serif text-xl text-zinc-950 font-medium">
                <span>Grand Total</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-zinc-50 border border-zinc-200 space-y-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2 text-zinc-950 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Live Order ID Guaranteed</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Every order issues a unique KC tracking number updated live from fulfillment through delivery.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
