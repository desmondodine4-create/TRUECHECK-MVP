import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, Loader2, Check, AlertCircle } from 'lucide-react';
import { PageTransition, MotionButton, EASE_OUT_EXPO } from '../animations/motion';
import { useAuth } from '../context/AuthContext';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authStage, setAuthStage] = useState<'form' | 'loading' | 'success'>('form');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setAuthStage('loading');

    try {
      await signup(fullName.trim(), email.trim(), password);
      setAuthStage('success');
      setTimeout(() => {
        navigate('/dashboard');
      }, 750);
    } catch (err) {
      setAuthStage('form');
      setIsSubmitting(false);
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <PageTransition className="py-12 sm:py-16 bg-[#F8FAF9] min-h-[calc(100vh-140px)] flex items-center">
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
                    <p className="text-base font-semibold text-[#171717]">Creating your account...</p>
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
                    <p className="text-base font-semibold text-[#171717]">Account Created</p>
                    <p className="text-sm text-[#6B7280] mt-1">Entering your dashboard...</p>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-[#171717]">Create Your Account</h1>
                  <p className="text-sm text-[#6B7280] mt-1">
                    Save and review your product verification history across sessions.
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
                    <label htmlFor="signup-name" className="block text-sm font-medium text-[#171717] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      autoComplete="name"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-email" className="block text-sm font-medium text-[#171717] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-password" className="block text-sm font-medium text-[#171717] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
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

                  <div>
                    <label htmlFor="signup-confirm" className="block text-sm font-medium text-[#171717] mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-confirm"
                        type={showConfirm ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={showConfirm ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#171717] cursor-pointer"
                      >
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <MotionButton
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    Create Account
                  </MotionButton>
                </form>

                <p className="mt-6 pt-5 border-t border-[#E5E7EB] text-center text-sm text-[#6B7280]">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-[#16A34A] hover:text-[#15803D]">
                    Sign in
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
