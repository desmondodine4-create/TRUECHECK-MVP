import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, Loader2, Check, AlertCircle } from 'lucide-react';
import { PageTransition, MotionButton, EASE_OUT_EXPO } from '../animations/motion';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authStage, setAuthStage] = useState<'form' | 'loading' | 'success'>('form');
  const [error, setError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setIsSubmitting(true);
    setAuthStage('loading');

    try {
      await login(email.trim(), password);
      setAuthStage('success');
      setTimeout(() => {
        navigate('/dashboard');
      }, 750);
    } catch (err) {
      setAuthStage('form');
      setIsSubmitting(false);
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (resetSubmitting) return;
    setResetSubmitting(true);
    setResetNotice(null);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      setResetNotice(data.message);
    } catch (err) {
      setResetNotice(err instanceof Error ? err.message : 'Unable to process recovery request.');
    } finally {
      setResetSubmitting(false);
    }
  };

  return (
    <PageTransition className="py-12 sm:py-20 bg-[#F8FAF9] min-h-[calc(100vh-140px)] flex items-center">
      <div className="max-w-md w-full mx-auto px-4 sm:px-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs">
          <AnimatePresence mode="wait">
            {authStage !== 'form' ? (
              <motion.div
                key={authStage}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                className="py-12 flex flex-col items-center justify-center text-center"
              >
                {authStage === 'loading' ? (
                  <>
                    <Loader2 className="w-10 h-10 text-[#16A34A] animate-spin mb-4" />
                    <p className="text-base font-semibold text-[#171717]">Signing you in...</p>
                  </>
                ) : (
                  <>
                    <motion.div
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                      className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center mb-4"
                    >
                      <Check className="w-6 h-6" strokeWidth={2.5} />
                    </motion.div>
                    <p className="text-base font-semibold text-[#171717]">Signed in successfully</p>
                    <p className="text-sm text-[#6B7280] mt-1">Entering your dashboard...</p>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-[#171717]">Sign In to TRUECHECK</h1>
                  <p className="text-sm text-[#6B7280] mt-1">
                    Access your saved product verification history and dashboard.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626]"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="login-email" className="block text-sm font-medium text-[#171717] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="login-password" className="block text-sm font-medium text-[#171717]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetOpen((prev) => !prev);
                          setResetEmail(email);
                          setResetNotice(null);
                        }}
                        className="text-xs font-medium text-[#16A34A] hover:text-[#15803D] cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#171717] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <MotionButton
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    Sign In
                  </MotionButton>
                </form>

                <AnimatePresence>
                  {resetOpen && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleForgotPassword}
                      className="mt-5 pt-5 border-t border-[#E5E7EB] space-y-3 overflow-hidden"
                    >
                      <p className="text-xs font-medium text-[#171717]">Password Recovery</p>
                      <input
                        type="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="Enter account email"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                      />
                      <button
                        type="submit"
                        disabled={resetSubmitting}
                        className="px-3.5 py-2 text-xs font-semibold text-[#15803D] bg-[#E8F7ED] hover:bg-[#16A34A]/15 rounded-lg cursor-pointer"
                      >
                        {resetSubmitting ? 'Checking...' : 'Request Password Recovery'}
                      </button>
                      {resetNotice && (
                        <p className="text-xs text-[#6B7280] leading-relaxed">{resetNotice}</p>
                      )}
                    </motion.form>
                  )}
                </AnimatePresence>

                <p className="mt-6 pt-5 border-t border-[#E5E7EB] text-center text-sm text-[#6B7280]">
                  Don&apos;t have an account?{' '}
                  <Link to="/signup" className="font-semibold text-[#16A34A] hover:text-[#15803D]">
                    Create one
                  </Link>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </PageTransition>
  );
}
