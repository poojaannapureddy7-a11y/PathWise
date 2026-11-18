import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Navigation,
  Route,
  ShieldCheck,
  Sliders,
  User as UserIcon,
} from 'lucide-react';
import { PathWiseLogo } from '../landing/PathWiseLogo.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import type { AppRoutePath } from '../../utils/router.ts';

interface AuthShellProps {
  mode: 'login' | 'register';
  onNavigate: (path: AppRoutePath, options?: { replace?: boolean }) => void;
  redirectTo: AppRoutePath;
  notice?: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AuthShell: React.FC<AuthShellProps> = ({
  mode,
  onNavigate,
  redirectTo,
  notice,
}) => {
  const { login, register, requestPasswordReset, confirmPasswordReset } = useAuth();

  // Shared / Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Feedback & loading
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Forgot Password flow
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetCode, setResetCode] = useState('');
  const [previewVerificationCode, setPreviewVerificationCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  useEffect(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setForgotOpen(false);
  }, [mode]);

  const passwordHasMinLen = password.length >= 8;
  const passwordHasLetter = /[A-Za-z]/.test(password);
  const passwordHasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const result = await login({ email: normalizedEmail, password, rememberMe });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setSuccessMessage(`Welcome back, ${result.user.fullName}. Opening workspace...`);
    onNavigate(redirectTo, { replace: true });
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!passwordHasMinLen || !passwordHasLetter || !passwordHasNumber) {
      setErrorMessage('Password must be at least 8 characters and include both a letter and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await register({
      fullName: trimmedName,
      email: normalizedEmail,
      password,
      confirmPassword,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setSuccessMessage(`Account created for ${result.user.fullName}. Launching PathWise...`);
    onNavigate(redirectTo, { replace: true });
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    const targetEmail = (resetEmail || email).trim().toLowerCase();
    if (!EMAIL_PATTERN.test(targetEmail)) {
      setResetError('Enter a valid email address to generate a reset code.');
      return;
    }

    setResetSubmitting(true);
    const result = await requestPasswordReset(targetEmail);
    setResetSubmitting(false);

    if (!result.ok) {
      setResetError(result.error);
      return;
    }

    setResetEmail(targetEmail);
    setPreviewVerificationCode(result.verificationCode || null);
    setResetSuccess(result.message);
    setResetStep('confirm');
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    if (resetCode.trim().length !== 6) {
      setResetError('Enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setResetError('New password must be at least 8 characters with at least one letter and one number.');
      return;
    }

    setResetSubmitting(true);
    const result = await confirmPasswordReset({
      email: resetEmail.trim().toLowerCase(),
      code: resetCode.trim(),
      newPassword,
    });
    setResetSubmitting(false);

    if (!result.ok) {
      setResetError(result.error);
      return;
    }

    setEmail(resetEmail.trim().toLowerCase());
    setPassword('');
    setForgotOpen(false);
    setResetStep('request');
    setResetCode('');
    setNewPassword('');
    setPreviewVerificationCode(null);
    setSuccessMessage(result.message);
  };

  return (
    <div className="min-h-screen w-full bg-[#07111F] text-[#F8FAFC] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#07111F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <PathWiseLogo onClick={() => onNavigate('/')} />
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10 lg:py-16 relative overflow-hidden">
        {/* Subtle atmospheric grid & glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(37,99,235,0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.14), transparent 40%)',
          }}
        />

        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Context Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
                PathWise Account Access
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Your Journey.
                <br />
                Your Preferences.
                <br />
                <span className="text-blue-400">Your Path.</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
                Sign in or create your PathWise account to plan multi-criteria routes across
                Bengaluru, save favorite corridors, and explore live graph pathfinding.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Preference-Weighted Routing</h2>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Prioritize speed, shortest distance, calmer streets, safety, or walking comfort.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Route className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Alternative Route Comparison</h2>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Inspect Dijkstra, Bellman-Ford, and Greedy BFS paths side by side on the 3D map.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Saved Places & Corridors</h2>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Your bookmarked Bengaluru hubs and routes sync directly with your account.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-[#0B172A]/95 border border-white/15 shadow-2xl p-6 sm:p-8">
              {notice && (
                <div
                  role="status"
                  className="mb-5 px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-400/30 text-xs sm:text-sm text-blue-200 flex items-center gap-2.5"
                >
                  <Navigation className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Mode Tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#07111F] border border-white/10 mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => onNavigate('/login')}
                  className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[#2563EB] text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => onNavigate('/register')}
                  className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-[#2563EB] text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/35 text-sm text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mb-5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-sm text-emerald-200 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {forgotOpen && mode === 'login' ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-blue-400" />
                        <span>Reset Your Password</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {resetStep === 'request'
                          ? 'Enter your registered email address to generate a 6-digit reset code.'
                          : 'Enter the 6-digit verification code and choose a new password.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotOpen(false);
                        setResetError(null);
                        setResetSuccess(null);
                      }}
                      className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                    >
                      Back to Login
                    </button>
                  </div>

                  {resetError && (
                    <div
                      role="alert"
                      className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/35 text-sm text-red-200"
                    >
                      {resetError}
                    </div>
                  )}

                  {resetSuccess && (
                    <div
                      role="status"
                      className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-sm text-emerald-200"
                    >
                      {resetSuccess}
                    </div>
                  )}

                  {previewVerificationCode && resetStep === 'confirm' && (
                    <div className="px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-400/30 text-xs text-blue-200">
                      <div className="font-semibold text-white">Local Verification Code</div>
                      <p className="mt-1 text-slate-300">
                        Use this 6-digit code within 10 minutes:{' '}
                        <span className="font-mono font-bold text-sm text-blue-300 tabular-nums tracking-widest">
                          {previewVerificationCode}
                        </span>
                      </p>
                    </div>
                  )}

                  {resetStep === 'request' ? (
                    <form onSubmit={handleRequestReset} className="space-y-4">
                      <div>
                        <label
                          htmlFor="reset-email"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="reset-email"
                            type="email"
                            value={resetEmail || email}
                            onChange={e => setResetEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            required
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={resetSubmitting}
                        className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        {resetSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Send Reset Code</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleConfirmReset} className="space-y-4">
                      <div>
                        <label
                          htmlFor="reset-code"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          6-Digit Verification Code
                        </label>
                        <input
                          id="reset-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={resetCode}
                          onChange={e => setResetCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="123456"
                          className="w-full px-4 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 tabular-nums"
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reset-new-password"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          New Password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="reset-new-password"
                            type={showNewPassword ? 'text' : 'password'}
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder="Minimum 8 chars, letters & numbers"
                            autoComplete="new-password"
                            className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword(v => !v)}
                            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                          >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setResetStep('request');
                            setResetError(null);
                          }}
                          className="py-3 px-4 rounded-xl border border-white/15 text-slate-300 hover:text-white text-sm font-semibold cursor-pointer"
                        >
                          Request Again
                        </button>
                        <button
                          type="submit"
                          disabled={resetSubmitting}
                          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          {resetSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>Update Password</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-5" noValidate>
                  <div>
                    <h2 className="text-xl font-bold text-white">Welcome back to PathWise</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Sign in with your account credentials to continue navigating Bengaluru.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-300"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(email);
                          setForgotOpen(true);
                          setResetStep('request');
                          setResetError(null);
                          setResetSuccess(null);
                        }}
                        className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-white/20 bg-[#07111F] text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span>Remember me on this device</span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{submitting ? 'Signing in...' : 'Login to PathWise'}</span>
                  </button>

                  <p className="text-center text-xs text-slate-400 pt-1">
                    New to PathWise?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/register')}
                      className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                    >
                      Create an account
                    </button>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
                  <div>
                    <h2 className="text-xl font-bold text-white">Create your PathWise account</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Set up your profile to access personalized Bengaluru routing and saved hubs.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="register-name"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-name"
                        type="text"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                        autoComplete="name"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-email"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-password"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        autoComplete="new-password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                      <div
                        className={`flex items-center gap-1 ${
                          passwordHasMinLen ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <Check className="w-3 h-3 shrink-0" />
                        <span>8+ characters</span>
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          passwordHasLetter ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <Check className="w-3 h-3 shrink-0" />
                        <span>Has a letter</span>
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          passwordHasNumber ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <Check className="w-3 h-3 shrink-0" />
                        <span>Has a number</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-confirm-password"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#07111F] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(v => !v)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && !passwordsMatch && (
                      <p className="mt-1 text-xs text-red-400">Passwords do not match yet.</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{submitting ? 'Creating account...' : 'Create PathWise Account'}</span>
                  </button>

                  <p className="text-center text-xs text-slate-400 pt-1">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/login')}
                      className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                    >
                      Login here
                    </button>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
