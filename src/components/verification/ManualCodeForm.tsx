import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { MotionButton } from '../../animations/motion';

const SAMPLE_CODES = [
  { code: 'TC-AURA-8492-REAL', label: 'Verified Serum', tone: 'text-[#15803D]' },
  { code: 'TC-SUND-3104-FLAG', label: 'Revoked / Suspicious', tone: 'text-amber-700' },
  { code: 'TC-VITA-9021-FAKE', label: 'Confirmed Counterfeit', tone: 'text-[#DC2626]' },
  { code: 'TC-UNKN-0000-NONE', label: 'Unregistered Code', tone: 'text-[#64748B]' },
];

export function ManualCodeForm({
  onSubmit,
  isSubmitting,
  initialCode = '',
}: {
  onSubmit: (code: string) => void;
  isSubmitting: boolean;
  initialCode?: string;
}) {
  const [code, setCode] = useState(initialCode);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = code.trim();
    if (!trimmed) {
      setValidationError('Please enter a product security code before verifying.');
      return;
    }
    if (trimmed.length < 4 || trimmed.length > 128) {
      setValidationError('Security code must be between 4 and 128 characters.');
      return;
    }

    setValidationError(null);
    onSubmit(trimmed);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="product-security-code"
            className="block text-sm font-medium text-[#171717] mb-2"
          >
            Product Security Code
          </label>
          <input
            id="product-security-code"
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Enter your product security code"
            autoComplete="off"
            spellCheck={false}
            disabled={isSubmitting}
            className="w-full px-4 py-3 text-base font-mono bg-white border border-[#E5E7EB] rounded-xl text-[#171717] placeholder:text-[#6B7280]/70 placeholder:font-sans focus:outline-none focus:border-[#16A34A] focus:ring-3 focus:ring-[#16A34A]/15 transition-all"
          />

          <AnimatePresence>
            {validationError && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-2 text-sm text-[#DC2626] flex items-center gap-1.5"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                {validationError}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <MotionButton
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Verifying Product...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              Verify Product
            </>
          )}
        </MotionButton>
      </form>

      <div className="pt-5 border-t border-[#E5E7EB]">
        <p className="text-xs font-medium text-[#6B7280] mb-2.5">
          Test codes in the TRUECHECK registry (runs full backend verification):
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SAMPLE_CODES.map((sample) => (
            <button
              key={sample.code}
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setCode(sample.code);
                setValidationError(null);
                onSubmit(sample.code);
              }}
              className="flex items-center justify-between px-3 py-2 text-left rounded-lg border border-[#E5E7EB] bg-[#F8FAF9] hover:border-[#16A34A]/50 hover:bg-[#E8F7ED]/40 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span className="font-mono text-xs text-[#171717]">{sample.code}</span>
              <span className={`text-xs font-medium ${sample.tone}`}>{sample.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
