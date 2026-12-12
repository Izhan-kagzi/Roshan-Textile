import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Package,
  Lock,
  ChevronRight,
  Headphones
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { apiRequest } from '../lib/api.js';
import { Order } from '../types.js';
import { resolveMediaUrl } from '../lib/media.js';
import { formatINR } from '../lib/currency.js';

interface AccountViewProps {
  onNavigate: (view: string, param?: string) => void;
  onOpenAuth: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({ onNavigate, onOpenAuth }) => {
  const { user, logout, updateProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'security'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      loadUserOrders();
    }
  }, [user]);

  const loadUserOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const data = await apiRequest<{ orders: Order[] }>('/orders');
      setOrders(data.orders || []);
    } catch (err) {
      console.error('Failed to load user orders:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-5">
        <UserIcon className="w-12 h-12 text-zinc-400 stroke-1 mx-auto" />
        <h2 className="font-serif text-3xl text-zinc-950 font-normal">Client Identification</h2>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Sign in or create an account to inspect your order ledger, unique Order IDs, and personal concierge records.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={() => onNavigate('login')}
            className="min-h-[44px] px-7 py-3 bg-zinc-950 text-white text-xs uppercase tracking-widest hover:bg-zinc-800 transition-colors"
          >
            Sign In
          </button>
          <button
            onClick={() => onNavigate('register')}
            className="min-h-[44px] px-7 py-3 bg-white border border-zinc-950 text-zinc-950 text-xs uppercase tracking-widest hover:bg-zinc-50 transition-colors"
          >
            Create Account
          </button>
        </div>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      await updateProfile({ name, phone });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPass(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      toastError(err.message || 'Failed to change password.');
    } finally {
      setIsChangingPass(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-zinc-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-semibold block">
            Client Profile
          </span>
          <h1 className="font-serif text-3xl text-zinc-950 font-normal">Welcome, {user.name}</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Member since{' '}
            {new Date(user.createdAt || Date.now()).toLocaleDateString(undefined, {
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <button
          onClick={logout}
          className="text-xs uppercase tracking-wider text-red-600 hover:underline self-start sm:self-auto"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-3 space-y-1 bg-white border border-zinc-200 p-2 text-xs uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full text-left p-3 flex items-center justify-between transition-colors ${
              activeTab === 'orders' ? 'bg-zinc-950 text-white' : 'text-zinc-950 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4" />
              <span>Orders ({orders.length})</span>
            </div>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full text-left p-3 flex items-center justify-between transition-colors ${
              activeTab === 'profile' ? 'bg-zinc-950 text-white' : 'text-zinc-950 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4" />
              <span>Personal Details</span>
            </div>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`w-full text-left p-3 flex items-center justify-between transition-colors ${
              activeTab === 'security' ? 'bg-zinc-950 text-white' : 'text-zinc-950 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span>Security</span>
            </div>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            onClick={() => onNavigate('customer-care')}
            className="w-full text-left p-3 flex items-center justify-between text-zinc-950 hover:bg-zinc-50 transition-colors border-t border-zinc-100 mt-1 pt-3"
          >
            <div className="flex items-center gap-2">
              <Headphones className="w-4 h-4" />
              <span>Customer Care</span>
            </div>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-serif text-xl text-zinc-950">Order History</h3>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {orders.length} total orders
                </span>
              </div>

              {isLoadingOrders ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  Retrieving order history...
                </div>
              ) : orders.length === 0 ? (
                <div className="p-12 text-center bg-zinc-50 border border-zinc-200">
                  <p className="font-serif text-lg text-zinc-950 mb-1">No Orders Recorded</p>
                  <p className="text-xs text-zinc-500 mb-4">
                    Explore fine leather goods, fragrances, and personal care.
                  </p>
                  <button
                    onClick={() => onNavigate('shop')}
                    className="px-6 py-2.5 bg-zinc-950 text-white text-xs uppercase tracking-widest"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                orders.map(o => (
                  <div
                    key={o.id}
                    className="p-5 bg-white border border-zinc-200 hover:border-zinc-950 transition-colors space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-100 gap-2">
                      <div>
                        <span className="font-mono text-sm font-bold text-zinc-950">
                          {o.orderNumber}
                        </span>
                        <span className="text-xs text-zinc-500 ml-3">
                          {new Date(o.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] uppercase tracking-widest px-2.5 py-0.5 font-semibold ${
                            o.orderStatus === 'Delivered'
                              ? 'bg-zinc-950 text-white'
                              : o.orderStatus === 'Cancelled'
                              ? 'bg-red-700 text-white'
                              : 'bg-zinc-100 text-zinc-950 border border-zinc-200'
                          }`}
                        >
                          {o.orderStatus}
                        </span>

                        <button
                          onClick={() => onNavigate('track', o.orderNumber)}
                          className="px-3 py-1 bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] uppercase tracking-wider transition-colors"
                        >
                          Track Live &rarr;
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {o.items.map((it, idx) => (
                        <div
                          key={it.id || idx}
                          className="flex items-center gap-2 bg-zinc-50 p-2 border border-zinc-200"
                        >
                          <img
                            src={resolveMediaUrl(it.productImage)}
                            alt={it.productName}
                            className="w-10 h-12 object-cover border border-zinc-200"
                            referrerPolicy="no-referrer"
                          />
                          <div className="text-xs">
                            <span className="font-serif text-xs font-medium text-zinc-950 block line-clamp-1 max-w-[150px]">
                              {it.productName}
                            </span>
                            <span className="text-[10px] text-zinc-500 tabular-nums">
                              Qty {it.quantity} · {formatINR(it.price)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-100 tabular-nums">
                      <span className="text-zinc-600">
                        Courier: <strong>{o.carrier || 'Kagzi White-Glove Courier'}</strong>
                      </span>
                      <span className="font-serif text-sm font-medium text-zinc-950">
                        Total: {formatINR(o.total)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-4">
              <h3 className="font-serif text-xl text-zinc-950">Personal Details</h3>
              <form onSubmit={handleProfileSave} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Email Address (Registered)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full p-2.5 bg-zinc-100 border border-zinc-200 text-xs text-zinc-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Contact Telephone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-6 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  {isUpdatingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="p-6 bg-white border border-zinc-200 space-y-4">
              <h3 className="font-serif text-xl text-zinc-950">Security & Credentials</h3>
              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-zinc-700 mb-1">
                    New Password (Min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full p-2.5 bg-white border border-zinc-300 text-xs text-zinc-950"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isChangingPass}
                  className="px-6 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  {isChangingPass ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
