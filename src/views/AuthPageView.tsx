import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { apiRequest } from '../lib/api.js';
import { UserRole } from '../types.js';
import { MEDIA_ASSETS } from '../lib/media.js';

interface AuthPageViewProps {
  initialMode?: 'login' | 'register';
  onBackToStore: () => void;
  onAuthSuccess: (role: UserRole) => void;
}

export const AuthPageView: React.FC<AuthPageViewProps> = ({
  initialMode = 'login',
  onBackToStore,
  onAuthSuccess,
}) => {
  const { login, register } = useAuth();
  const { success } = useToast();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [recoveryNotice, setRecoveryNotice] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setFormError('');
    setRecoveryNotice('');
  }, [initialMode]);

  const switchMode = (nextMode: 'login' | 'register' | 'forgot') => {
    setMode(nextMode);
    setFormError('');
    setRecoveryNotice('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !password) {
      setFormError('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const signedInRole = await login(email.trim(), password);
      onAuthSuccess(signedInRole);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must contain at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password, phone.trim() || undefined);
      onAuthSuccess('customer');
    } catch (err: any) {
      setFormError(err?.message || 'Unable to create your account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setRecoveryNotice('');

    if (!email.trim()) {
      setFormError('Please enter the email address associated with your account.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setRecoveryNotice(res.message || 'Recovery instructions have been prepared.');
      success('Recovery instructions prepared.');
    } catch (err: any) {
      setFormError(err?.message || 'Unable to process recovery request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Editorial Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative bg-zinc-950 text-white flex-col justify-between p-12 overflow-hidden">
        <img
          src={MEDIA_ASSETS.heroLeatherEditorial}
          alt="Kagzi Collection Editorial"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/50 to-zinc-950/60" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-zinc-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Boutique</span>
          </button>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <span className="text-[11px] uppercase tracking-[0.28em] text-zinc-300 block">
            Kagzi Collection · Paris
          </span>
          <h2 className="font-serif text-4xl xl:text-5xl font-normal leading-[1.08] text-balance">
            Minimalist Architectural Luxury.
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed font-light">
            Access your private client ledger, follow live courier tracking by Order ID, manage saved pieces, and connect directly with our Customer Care concierge.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-zinc-400">
          <span>Leather Goods</span>
          <span aria-hidden="true">·</span>
          <span>Haute Fragrance</span>
          <span aria-hidden="true">·</span>
          <span>Pure Care</span>
        </div>
      </div>

      {/* Right Standalone Authentication Workspace */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between min-h-screen px-5 py-6 sm:px-10 sm:py-10">
        {/* Top Minimal Strip (No Navbar) */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 min-h-[44px] px-2 -ml-2 text-xs uppercase tracking-[0.16em] text-zinc-700 hover:text-zinc-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Store</span>
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="font-serif text-base sm:text-xl font-semibold tracking-[0.14em] uppercase text-zinc-950 whitespace-nowrap"
          >
            Kagzi Collection
          </button>
        </div>

        {/* Centered Form Card */}
        <div className="w-full max-w-md mx-auto py-8 sm:py-12 space-y-7">
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-[0.26em] text-zinc-500 font-medium block">
              {mode === 'login'
                ? 'Client Access'
                : mode === 'register'
                ? 'Private Registration'
                : 'Credential Assistance'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-zinc-950 font-normal">
              {mode === 'login' && 'Sign In'}
              {mode === 'register' && 'Create an Account'}
              {mode === 'forgot' && 'Reset Password'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">
              {mode === 'login' &&
                'Enter your email and password to inspect orders, saved items, and concierge replies.'}
              {mode === 'register' &&
                'Establish your Kagzi Collection profile for seamless checkout, live order tracking, and reviews.'}
              {mode === 'forgot' &&
                'Enter your registered email address to receive account recovery instructions.'}
            </p>
          </div>

          {/* Mode Segmented Switch */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 border border-zinc-200 bg-zinc-50 p-1">
              <button
                type="button"
                id="auth-tab-login"
                onClick={() => switchMode('login')}
                className={`min-h-[44px] text-xs uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                id="auth-tab-register"
                onClick={() => switchMode('register')}
                className={`min-h-[44px] text-xs uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="p-3.5 bg-zinc-50 border border-red-300 text-xs text-red-700 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {recoveryNotice && (
            <div className="p-3.5 bg-zinc-50 border border-zinc-950 text-xs text-zinc-950 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{recoveryNotice}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs uppercase tracking-wider text-zinc-700"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-zinc-500 hover:text-zinc-950 hover:underline py-1"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-11 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-400 hover:text-zinc-950"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>

              <p className="text-center text-xs text-zinc-500 pt-2">
                New to Kagzi Collection?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-zinc-950 font-medium underline hover:text-zinc-700"
                >
                  Create an account
                </button>
              </p>
            </form>
          )}

          {/* CREATE AN ACCOUNT FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="register-name"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Full Name *
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Eleanor Vance"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-phone"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="register-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Password (Min 6 characters) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-11 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-400 hover:text-zinc-950"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-confirm-password"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="register-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
              </button>

              <p className="text-center text-xs text-zinc-500 pt-2">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-zinc-950 font-medium underline hover:text-zinc-700"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          {/* PASSWORD RECOVERY FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs uppercase tracking-wider text-zinc-700 mb-1.5"
                >
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-zinc-300 text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Sending...' : 'Send Recovery Instructions'}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs uppercase tracking-wider text-zinc-600 hover:text-zinc-950 underline min-h-[40px] px-3"
                >
                  &larr; Return to Sign In
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Minimal Legal Line (Not the storefront Footer) */}
        <div className="border-t border-zinc-200 pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-500 gap-2">
          <span>&copy; {new Date().getFullYear()} Kagzi Collection</span>
          <span>Encrypted Client Authentication</span>
        </div>
      </div>
    </div>
  );
};
