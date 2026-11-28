import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, LogOut, LayoutDashboard, Shield } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { EASE_OUT_EXPO } from '../../animations/motion';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 160);
    } else {
      const el = document.getElementById(hash);
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      location.pathname === path
        ? 'text-[#15803D] border-[#16A34A]'
        : 'text-[#6B7280] border-transparent hover:text-[#171717]'
    }`;

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] rounded-lg"
        >
          <BrandLogo />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          <Link to="/" className={navLinkClass('/')}>
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('how-it-works')}
            className="text-sm font-medium text-[#6B7280] hover:text-[#171717] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent cursor-pointer"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('features')}
            className="text-sm font-medium text-[#6B7280] hover:text-[#171717] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('trust')}
            className="text-sm font-medium text-[#6B7280] hover:text-[#171717] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent cursor-pointer"
          >
            About
          </button>
          {isAuthenticated ? (
            <Link to="/dashboard" className={navLinkClass('/dashboard')}>
              Dashboard
            </Link>
          ) : (
            <Link to="/login" className={navLinkClass('/login')}>
              Sign In
            </Link>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated && isAdmin && (
            <Link
              to="/admin"
              className="px-3 py-2 text-sm font-medium text-[#15803D] hover:bg-[#E8F7ED] rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Shield className="w-4 h-4" />
              Admin
            </Link>
          )}
          <Link
            to="/verify"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors shadow-xs whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? 'Verify Product' : 'Get Started'}
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-lg text-[#171717] hover:bg-[#F8FAF9] border border-[#E5E7EB] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Animated mobile navigation menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="md:hidden overflow-hidden border-t border-[#E5E7EB] bg-white"
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#171717] hover:bg-[#F8FAF9]"
              >
                Home
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('how-it-works')}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-left text-[#6B7280] hover:bg-[#F8FAF9]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink('features')}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-left text-[#6B7280] hover:bg-[#F8FAF9]"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink('trust')}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-left text-[#6B7280] hover:bg-[#F8FAF9]"
              >
                About
              </button>
              <Link
                to="/verify"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#171717] hover:bg-[#F8FAF9]"
              >
                Verify a Product
              </Link>
              <Link
                to="/inspect"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#171717] hover:bg-[#F8FAF9]"
              >
                Inspect Product Photo
              </Link>

              <div className="my-2 border-t border-[#E5E7EB]" />

              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#171717] hover:bg-[#F8FAF9] inline-flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#16A34A]" />
                    Dashboard ({user?.fullName})
                  </Link>
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#171717] hover:bg-[#F8FAF9] inline-flex items-center gap-2"
                  >
                    <Shield className="w-4 h-4 text-[#16A34A]" />
                    Admin Portal
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                      navigate('/');
                    }}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-left text-[#DC2626] hover:bg-red-50 inline-flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 text-center text-sm font-medium text-[#171717] border border-[#E5E7EB] rounded-lg hover:bg-[#F8FAF9]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/verify"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 text-center text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D]"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
