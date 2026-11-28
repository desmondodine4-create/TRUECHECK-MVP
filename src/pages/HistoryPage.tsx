import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  X,
} from 'lucide-react';
import { PageTransition, EASE_OUT_EXPO } from '../animations/motion';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { ProductImage } from '../components/common/ProductImage';
import type { VerificationHistoryItem, VerificationStatus } from '../types/truecheck';

const FILTERS: Array<{ id: 'ALL' | VerificationStatus; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'REAL', label: 'REAL' },
  { id: 'SUSPICIOUS', label: 'SUSPICIOUS' },
  { id: 'FAKE', label: 'FAKE' },
  { id: 'UNVERIFIED', label: 'UNVERIFIED' },
];

const STATUS_DISPLAY: Record<
  VerificationStatus,
  { colorClass: string; Icon: typeof ShieldCheck }
> = {
  REAL: { colorClass: 'text-[#15803D] bg-[#E8F7ED]', Icon: ShieldCheck },
  SUSPICIOUS: { colorClass: 'text-amber-800 bg-amber-50', Icon: AlertTriangle },
  FAKE: { colorClass: 'text-[#DC2626] bg-red-50', Icon: ShieldAlert },
  UNVERIFIED: { colorClass: 'text-[#64748B] bg-slate-100', Icon: HelpCircle },
};

export function HistoryPage() {
  const { token } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [items, setItems] = useState<VerificationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<VerificationHistoryItem | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (statusFilter !== 'ALL') params.set('status', statusFilter);

        const data = await apiRequest<{ verifications: VerificationHistoryItem[] }>(
          `/api/history?${params.toString()}`,
          {},
          token,
        );
        if (!active) return;
        setItems(data.verifications);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load verification history.');
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(loadHistory, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, statusFilter, token]);

  return (
    <PageTransition className="py-10 sm:py-12 bg-[#F8FAF9] min-h-[calc(100vh-140px)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <Link
            to="/dashboard"
            className="text-xs font-medium text-[#6B7280] hover:text-[#15803D] inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
            Verification History
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Search and filter your personal product verification attempts.
          </p>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, brand, or code..."
              aria-label="Search verification history"
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl text-[#171717] focus:outline-none focus:border-[#16A34A] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === f.id
                    ? 'bg-white text-[#15803D] shadow-xs border border-[#E5E7EB]'
                    : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Table / List */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          {error ? (
            <div className="p-6 text-sm text-[#DC2626]">{error}</div>
          ) : loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 bg-[#F8FAF9] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-semibold text-[#171717]">No matching verifications found</p>
              <p className="text-sm text-[#6B7280]">
                {search || statusFilter !== 'ALL'
                  ? 'Try clearing your search or status filter.'
                  : 'Run a product verification while signed in to build your history.'}
              </p>
              <div className="pt-2">
                <Link
                  to="/verify"
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                >
                  Verify a Product
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {items.map((item) => {
                const statusInfo = STATUS_DISPLAY[item.status] ?? STATUS_DISPLAY.UNVERIFIED;
                const StatusIcon = statusInfo.Icon;
                return (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAF9] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#F8FAF9]">
                        <ProductImage
                          src={item.productImage}
                          alt={item.productName || 'Unregistered Identifier'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#171717] truncate">
                          {item.productName || 'Unregistered Identifier'}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          {item.productBrand ? `${item.productBrand} · ` : ''}
                          {item.method === 'qr' ? 'QR Scan' : 'Security Code'} ·{' '}
                          {item.codeReference || 'N/A'} ·{' '}
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${statusInfo.colorClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {item.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="text-xs font-semibold text-[#16A34A] hover:text-[#15803D] cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="text-xs font-mono text-[#6B7280]">{selected.status}</p>
                  <h3 className="text-lg font-bold text-[#171717] mt-0.5">
                    {selected.productName || 'Unregistered Identifier'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close details"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3 text-sm">
                <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                  {selected.codeReference} · {new Date(selected.createdAt).toLocaleString()}
                </div>
                <p className="font-medium text-[#171717]">{selected.title}</p>
                <p className="text-[#6B7280] leading-relaxed">{selected.reason}</p>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
