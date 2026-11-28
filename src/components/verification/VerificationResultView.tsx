import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  Check,
  X,
  RotateCcw,
  Camera,
} from 'lucide-react';
import type { VerificationResult, VerificationStatus } from '../../types/truecheck';
import { ProductImage } from '../common/ProductImage';
import { EASE_OUT_EXPO, MotionButton } from '../../animations/motion';

const STATUS_THEMES: Record<
  VerificationStatus,
  {
    badgeLabel: string;
    bgSoft: string;
    border: string;
    textAccent: string;
    iconBg: string;
    Icon: typeof ShieldCheck;
  }
> = {
  REAL: {
    badgeLabel: 'REAL — VERIFIED',
    bgSoft: 'bg-[#E8F7ED]',
    border: 'border-[#16A34A]/30',
    textAccent: 'text-[#15803D]',
    iconBg: 'bg-[#16A34A] text-white',
    Icon: ShieldCheck,
  },
  SUSPICIOUS: {
    badgeLabel: 'SUSPICIOUS — CAUTION',
    bgSoft: 'bg-amber-50',
    border: 'border-amber-300',
    textAccent: 'text-amber-800',
    iconBg: 'bg-[#F97316] text-white',
    Icon: AlertTriangle,
  },
  FAKE: {
    badgeLabel: 'FAKE — COUNTERFEIT',
    bgSoft: 'bg-red-50',
    border: 'border-red-300',
    textAccent: 'text-[#DC2626]',
    iconBg: 'bg-[#DC2626] text-white',
    Icon: ShieldAlert,
  },
  UNVERIFIED: {
    badgeLabel: 'UNVERIFIED — NO RECORD',
    bgSoft: 'bg-slate-100',
    border: 'border-slate-300',
    textAccent: 'text-[#64748B]',
    iconBg: 'bg-[#64748B] text-white',
    Icon: HelpCircle,
  },
};

export function VerificationResultView({
  result,
  onReset,
}: {
  result: VerificationResult;
  onReset: () => void;
}) {
  const theme = STATUS_THEMES[result.status];
  const StatusIcon = theme.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
      className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Status Banner */}
      <div className={`px-6 py-6 sm:px-8 border-b ${theme.bgSoft} ${theme.border}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.32, delay: 0.06, ease: EASE_OUT_EXPO }}
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg}`}
            >
              <StatusIcon className="w-6 h-6" strokeWidth={2} />
            </motion.div>
            <div>
              <p className={`text-xs font-semibold tracking-wide ${theme.textAccent}`}>
                {theme.badgeLabel}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#171717] mt-0.5">
                {result.title}
              </h2>
            </div>
          </div>

          <div className="text-xs text-[#6B7280] font-mono tabular-nums space-y-0.5 sm:text-right">
            <div>Code: {result.codeReference}</div>
            <div>
              {new Date(result.verifiedAt).toLocaleString()} ·{' '}
              {result.method === 'qr' ? 'QR Scan' : 'Security Code'}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm sm:text-base text-[#171717]/85 leading-relaxed">
          {result.explanation}
        </p>
      </div>

      <div className="p-6 sm:p-8 space-y-8">
        {/* Product Record Details (if matched) */}
        {result.product && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.12, ease: EASE_OUT_EXPO }}
            className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-6 pb-8 border-b border-[#E5E7EB]"
          >
            <div className="aspect-square w-full max-w-[160px] rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F8FAF9]">
              <ProductImage
                src={result.product.imageUrl}
                alt={result.product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                  <span>{result.product.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.product.category}</span>
                  {result.product.batchNumber && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Batch {result.product.batchNumber}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-[#171717] mt-1">
                  {result.product.name}
                </h3>
                <p className="text-sm text-[#6B7280] mt-1 leading-relaxed">
                  {result.product.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs">
                <div>
                  <div className="text-[#6B7280]">Manufacturer</div>
                  <div className="font-medium text-[#171717] mt-0.5">
                    {result.product.manufacturer}
                  </div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Record Status</div>
                  <div className="font-medium text-[#171717] mt-0.5 capitalize">
                    {result.product.registrationStatus.replace('_', ' ')}
                  </div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Code Validation</div>
                  <div className="font-medium text-[#171717] mt-0.5">
                    {result.checks.codeActive ? 'Active & Matched' : 'Flagged / Inactive'}
                  </div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Total Checks</div>
                  <div className="font-medium text-[#171717] mt-0.5 tabular-nums">
                    {result.scanCount}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Verification Reasons & Checks */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.18, ease: EASE_OUT_EXPO }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          <div>
            <h4 className="text-sm font-semibold text-[#171717] mb-3">
              Why this result was returned
            </h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              {result.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#171717]/40 shrink-0" />
                  <span className="leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 pt-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-[#171717]">
                {result.checks.productFound ? (
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                ) : (
                  <X className="w-4 h-4 text-[#64748B] shrink-0" />
                )}
                <span>Product registered</span>
              </div>
              <div className="flex items-center gap-2 text-[#171717]">
                {result.checks.codeFound ? (
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                ) : (
                  <X className="w-4 h-4 text-[#64748B] shrink-0" />
                )}
                <span>Security code matched</span>
              </div>
              <div className="flex items-center gap-2 text-[#171717]">
                {result.checks.codeActive ? (
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                ) : (
                  <X className="w-4 h-4 text-[#64748B] shrink-0" />
                )}
                <span>Active & unrevoked</span>
              </div>
              <div className="flex items-center gap-2 text-[#171717]">
                {!result.checks.duplicateAlert ? (
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#F97316] shrink-0" />
                )}
                <span>Normal scan frequency</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#171717] mb-3">Recommended Next Steps</h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              {result.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Actions */}
        <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
          <MotionButton
            type="button"
            onClick={onReset}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Verify Another Product
          </MotionButton>

          <Link
            to="/inspect"
            className="px-4 py-2.5 text-sm font-medium text-[#171717] bg-[#F8FAF9] hover:bg-[#E8F7ED] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <Camera className="w-4 h-4 text-[#16A34A]" />
            Inspect Product Photo with AI
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
