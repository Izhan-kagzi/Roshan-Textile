import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Package,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  MapPin
} from 'lucide-react';
import { Order, OrderStatus } from '../types.js';
import { apiRequest } from '../lib/api.js';
import { useToast } from '../context/ToastContext.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface OrderTrackingViewProps {
  initialOrderNumber?: string;
  onNavigate?: (view: string, param?: string) => void;
}

const ORDER_STEPS: OrderStatus[] = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrderNumber = '',
}) => {
  const [orderNumberInput, setOrderNumberInput] = useState(initialOrderNumber);
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  // Cancellation modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');
  const [cancelRemarks, setCancelRemarks] = useState('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  const { success, error: toastError } = useToast();

  const fetchOrder = useCallback(async (targetOrderNumber: string, silent = false) => {
    const numToSearch = targetOrderNumber.trim();
    if (!numToSearch) {
      if (!silent) setErrorMessage('Please enter an order ID.');
      return;
    }

    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
      setErrorMessage('');
    }

    try {
      const data = await apiRequest<{ order: Order }>(
        `/orders/track/${encodeURIComponent(numToSearch)}`
      );
      setOrder(data.order);
      setLastSyncedAt(new Date().toLocaleTimeString());
      setErrorMessage('');
    } catch (err: any) {
      if (!silent) {
        setOrder(null);
        setErrorMessage(err.message || 'No order found with the provided Order ID.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNumber) {
      setOrderNumberInput(initialOrderNumber);
      fetchOrder(initialOrderNumber);
    }
  }, [initialOrderNumber, fetchOrder]);

  // Live 5-second auto-refresh while viewing an active order so admin updates reflect live
  useEffect(() => {
    if (!order || order.orderStatus === 'Delivered' || order.orderStatus === 'Cancelled') {
      return;
    }
    const interval = setInterval(() => {
      fetchOrder(order.orderNumber, true);
    }, 5000);
    return () => clearInterval(interval);
  }, [order, fetchOrder]);

  const handleCancelRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    setIsSubmittingCancel(true);
    try {
      const res = await apiRequest<{ order: Order; message: string }>(
        `/orders/${order.id}/cancellation`,
        {
          method: 'POST',
          body: JSON.stringify({
            reason: cancelReason,
            remarks: cancelRemarks.trim() || undefined,
          }),
        }
      );

      setOrder(res.order);
      setIsCancelModalOpen(false);
      success(res.message || 'Cancellation request submitted.');
    } catch (err: any) {
      toastError(err.message || 'Unable to submit cancellation request.');
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  const currentStepIndex = order ? ORDER_STEPS.indexOf(order.orderStatus) : -1;
  const isCancelled = order?.orderStatus === 'Cancelled';
  const cancelStatus = order?.cancellationRequest?.status;
  const hasPendingCancel = cancelStatus === 'Pending';

  const canCancel =
    order &&
    !isCancelled &&
    !hasPendingCancel &&
    ['Order Placed', 'Confirmed', 'Processing', 'Packed'].includes(order.orderStatus);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="text-[11px] uppercase tracking-[0.25em] text-zinc-500 font-medium block">
          Live Order Telemetry
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
          Track Your Kagzi Collection Order
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-md mx-auto">
          Enter your unique Order ID (KC-2026-xxxxxx) to inspect real-time fulfillment progress updated live by our studio.
        </p>
      </div>

      {/* Lookup Form */}
      <div className="p-6 bg-white border border-zinc-200 space-y-4">
        <form
          onSubmit={e => {
            e.preventDefault();
            fetchOrder(orderNumberInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Package className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={orderNumberInput}
              onChange={e => setOrderNumberInput(e.target.value)}
              placeholder="Enter Order ID (e.g. KC-2026-000189)"
              className="w-full pl-9 pr-3 py-3 min-h-[44px] bg-white border border-zinc-300 text-xs font-mono uppercase text-zinc-950 focus:outline-none focus:border-zinc-950"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="px-8 py-3 min-h-[44px] bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{isLoading ? 'Locating...' : 'Track Order'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 pt-1">
          <div className="flex items-center gap-2">
            <span>Sample Order IDs:</span>
            <button
              type="button"
              onClick={() => {
                setOrderNumberInput('KC-2026-000189');
                fetchOrder('KC-2026-000189');
              }}
              className="text-zinc-950 underline font-mono"
            >
              KC-2026-000189
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setOrderNumberInput('KC-2026-000124');
                fetchOrder('KC-2026-000124');
              }}
              className="text-zinc-950 underline font-mono"
            >
              KC-2026-000124
            </button>
          </div>
          {order && lastSyncedAt && (
            <button
              type="button"
              onClick={() => fetchOrder(order.orderNumber, true)}
              className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-zinc-950"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Live Synced · {lastSyncedAt}</span>
            </button>
          )}
        </div>

        {errorMessage && (
          <div className="p-3 bg-zinc-50 text-red-700 border border-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Tracking Result Card */}
      {order && (
        <div className="p-6 sm:p-8 bg-white border border-zinc-200 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-zinc-200 gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg font-bold text-zinc-950">
                  {order.orderNumber}
                </span>
                <span
                  className={`text-[10px] uppercase tracking-widest px-2.5 py-1 font-semibold ${
                    order.orderStatus === 'Delivered'
                      ? 'bg-zinc-950 text-white'
                      : order.orderStatus === 'Cancelled'
                      ? 'bg-red-700 text-white'
                      : 'bg-zinc-100 text-zinc-950 border border-zinc-300'
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Placed on{' '}
                {new Date(order.createdAt).toLocaleDateString(undefined, {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>

            {canCancel && (
              <button
                onClick={() => setIsCancelModalOpen(true)}
                className="px-4 py-2 min-h-[44px] bg-white hover:bg-zinc-50 text-red-700 border border-red-300 text-xs uppercase tracking-wider transition-colors"
              >
                Request Cancellation
              </button>
            )}

            {hasPendingCancel && !isCancelled && (
              <div className="px-3 py-2 bg-zinc-50 border border-zinc-300 text-xs text-zinc-800">
                Cancellation petition pending concierge review.
              </div>
            )}
          </div>

          {isCancelled && (
            <div className="p-4 bg-zinc-950 text-white border border-zinc-800 text-xs space-y-1">
              <strong className="block uppercase tracking-wider text-red-400">
                Order Cancelled & Refunded
              </strong>
              <p className="text-zinc-300">
                Reason: {order.cancellationRequest?.reason || 'Cancelled by administration'}
              </p>
            </div>
          )}

          {!isCancelled && (
            <div className="space-y-4 py-2">
              <span className="text-xs uppercase tracking-widest text-zinc-500 font-semibold block">
                Live Dispatch Progress
              </span>

              <div className="relative flex items-center justify-between">
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-200 z-0" />
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-950 transition-all duration-500 z-0"
                  style={{
                    width: `${Math.max(
                      0,
                      (Math.max(0, currentStepIndex) / (ORDER_STEPS.length - 1)) * 100
                    )}%`,
                  }}
                />

                {ORDER_STEPS.map((step, idx) => {
                  const isDone = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div key={step} className="flex flex-col items-center relative z-10">
                      <div
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-medium border transition-colors ${
                          isDone
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-400 border-zinc-300'
                        } ${isCurrent ? 'ring-2 ring-zinc-950 ring-offset-2' : ''}`}
                      >
                        {isDone ? <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[9px] uppercase tracking-wider mt-2 hidden sm:block text-center max-w-[74px] ${
                          isDone ? 'font-semibold text-zinc-950' : 'text-zinc-400'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="sm:hidden flex items-center justify-between pt-2 text-[11px] text-zinc-600">
                <span className="uppercase tracking-wider font-semibold text-zinc-950">
                  Stage {Math.max(1, currentStepIndex + 1)} of {ORDER_STEPS.length}: {order.orderStatus}
                </span>
              </div>
            </div>
          )}

          {/* Courier & Tracking Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-zinc-50 border border-zinc-200 text-xs">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Courier Service
              </span>
              <span className="font-serif text-base text-zinc-950 font-medium mt-0.5 block">
                {order.carrier || 'Kagzi White-Glove Courier'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Tracking Number
              </span>
              <span className="font-mono text-xs text-zinc-950 mt-1 block">
                {order.trackingNumber || 'Assigned upon packing'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Estimated Arrival
              </span>
              <span className="font-serif text-base text-zinc-950 font-medium mt-0.5 block">
                {order.estimatedDelivery
                  ? new Date(order.estimatedDelivery).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '3–5 business days'}
              </span>
            </div>
          </div>

          {/* Live Milestone Log */}
          {order.timeline && order.timeline.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
                Fulfillment Log
              </h4>
              <div className="border border-zinc-200 divide-y divide-zinc-200 bg-zinc-50">
                {[...order.timeline].reverse().map((ev, i) => (
                  <div key={i} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-zinc-950 uppercase tracking-wider text-[11px] mr-2">
                        {ev.status}
                      </span>
                      <span className="text-zinc-600">{ev.description}</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 font-mono shrink-0">
                      {new Date(ev.date).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
              Acquisitions ({order.items.length})
            </h4>
            <div className="divide-y divide-zinc-200 border border-zinc-200">
              {order.items.map((item, idx) => (
                <div key={item.id || idx} className="p-3.5 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.productImage)}
                      alt={item.productName}
                      className="w-12 h-14 object-cover border border-zinc-200"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <span className="font-serif text-base text-zinc-950 block font-medium">
                        {item.productName}
                      </span>
                      {item.selectedVariant && (
                        <span className="text-[11px] text-zinc-500 block">
                          Variant: {item.selectedVariant}
                        </span>
                      )}
                      <span className="text-xs text-zinc-600 tabular-nums">
                        Qty: {item.quantity} · {formatINR(item.price)} each
                      </span>
                    </div>
                  </div>
                  <span className="font-medium text-sm text-zinc-950 tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address & Totals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-200">
            <div className="space-y-1.5 text-xs text-zinc-600">
              <div className="flex items-center gap-1.5 text-zinc-950 font-semibold uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                <span>Destination Address</span>
              </div>
              <p className="text-sm font-serif text-zinc-950">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.addressLine1 || order.shippingAddress.street}</p>
              {(order.shippingAddress.addressLine2 || order.shippingAddress.apartment) && (
                <p>{order.shippingAddress.addressLine2 || order.shippingAddress.apartment}</p>
              )}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              {order.shippingAddress.phone && (
                <p className="text-zinc-500">Phone: {order.shippingAddress.phone}</p>
              )}
            </div>

            <div className="p-4 bg-zinc-50 border border-zinc-200 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-zinc-950 font-medium">
                  <span>Privilege Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Courier Service</span>
                <span>{order.shippingCost === 0 ? 'Complimentary' : formatINR(order.shippingCost)}</span>
              </div>
              <div className="pt-2 border-t border-zinc-200 flex justify-between font-serif text-base text-zinc-950 font-medium">
                <span>Total Settled</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {isCancelModalOpen && order && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsCancelModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 shadow-2xl p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-serif text-xl text-zinc-950">Request Order Cancellation</h3>
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed">
              Orders may be requested for cancellation prior to courier dispatch. Once approved by our concierge team, payment is refunded.
            </p>

            <form onSubmit={handleCancelRequest} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                  Reason for Cancellation
                </label>
                <select
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none"
                >
                  <option value="Ordered by mistake">Ordered by mistake</option>
                  <option value="Changed delivery destination">Changed delivery destination</option>
                  <option value="Desired different variant or scent">Desired different variant or scent</option>
                  <option value="Shipping timeframe too long">Shipping timeframe too long</option>
                  <option value="Other client consideration">Other client consideration</option>
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                  Additional Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={cancelRemarks}
                  onChange={e => setCancelRemarks(e.target.value)}
                  placeholder="Notes for our concierge team..."
                  className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950 focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="flex-1 py-2.5 bg-white border border-zinc-300 text-xs uppercase text-zinc-950"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCancel}
                  className="flex-1 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
                >
                  {isSubmittingCancel ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
