import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Loader2 } from 'lucide-react';
import { EASE_OUT_EXPO } from '../../animations/motion';

const STAGES = [
  'Checking product information',
  'Validating security code',
  'Checking manufacturer records',
  'Checking verification history',
  'Preparing verification result',
];

export function VerificationStagesLoader() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 240);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
      className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 max-w-xl mx-auto"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center shrink-0">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-[#171717]">Running Verification Checks</h3>
          <p className="text-sm text-[#6B7280]">Querying trusted product and security code records</p>
        </div>
      </div>

      <div className="space-y-3">
        {STAGES.map((stage, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={stage}
              className={`flex items-center gap-3 text-sm transition-colors duration-200 ${
                isDone
                  ? 'text-[#15803D]'
                  : isCurrent
                    ? 'text-[#171717] font-medium'
                    : 'text-[#6B7280]/60'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                  isDone
                    ? 'bg-[#16A34A] border-[#16A34A] text-white'
                    : isCurrent
                      ? 'border-[#16A34A] bg-[#E8F7ED] text-[#16A34A]'
                      : 'border-[#E5E7EB] bg-white'
                }`}
              >
                {isDone ? (
                  <Check className="w-3 h-3" strokeWidth={2.5} />
                ) : isCurrent ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                ) : null}
              </div>
              <span>{stage}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
