import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { EASE_OUT_EXPO } from '../../animations/motion';

type InfoModalType = 'contact' | 'privacy' | 'terms' | null;

export function Footer() {
  const [modal, setModal] = useState<InfoModalType>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const scrollToSection = (id: string) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 150);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <footer className="bg-white border-t border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2 max-w-sm">
              <BrandLogo />
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Product authentication and AI-assisted visual inspection designed to help consumers verify before they trust.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#6B7280]">
              <button
                type="button"
                onClick={() => scrollToSection('trust')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                How It Works
              </button>
              <Link to="/verify" className="hover:text-[#171717] transition-colors">
                Verify Product
              </Link>
              <button
                type="button"
                onClick={() => setModal('contact')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => setModal('privacy')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setModal('terms')}
                className="text-left hover:text-[#171717] transition-colors cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B7280]">
            <p>© {new Date().getFullYear()} TRUECHECK. All rights reserved.</p>
            <p>Verification checks combine registry records with assistive AI packaging inspection.</p>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModal(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full p-6 shadow-xl"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
                <h3 className="text-lg font-semibold text-[#171717]">
                  {modal === 'contact' && 'Contact TRUECHECK'}
                  {modal === 'privacy' && 'Privacy Policy'}
                  {modal === 'terms' && 'Terms of Use'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  aria-label="Close dialog"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F8FAF9] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-4 text-sm text-[#6B7280] space-y-3 leading-relaxed">
                {modal === 'contact' && (
                  <>
                    <p>
                      For product verification inquiries, brand onboarding questions, or counterfeit reporting guidance, reach our verification desk at <span className="font-medium text-[#171717]">support@truecheck.example</span>.
                    </p>
                    <p>
                      If you suspect you received a counterfeit item, preserve the packaging and contact the manufacturer listed on the label immediately.
                    </p>
                  </>
                )}
                {modal === 'privacy' && (
                  <>
                    <p>
                      Public security code verifications can be completed without creating an account. When signed in, TRUECHECK stores your verification records so you can review them in your personal history.
                    </p>
                    <p>
                      Product photos submitted for AI visual inspection are transmitted securely to the inspection service for analysis and are not shared publicly.
                    </p>
                  </>
                )}
                {modal === 'terms' && (
                  <>
                    <p>
                      TRUECHECK provides database-backed security code checks and assistive AI visual packaging inspection. Verification outcomes reflect available trusted records at the time of inspection.
                    </p>
                    <p>
                      AI visual inspection highlights observable packaging cues and limitations; it does not serve as a legal or definitive guarantee of authenticity.
                    </p>
                  </>
                )}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
