import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  QrCode,
  KeyRound,
  Camera,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  LogOut,
  X,
  Shield,
} from 'lucide-react';
import { PageTransition, MotionCard, EASE_OUT_EXPO } from '../animations/motion';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { ProductImage } from '../components/common/ProductImage';
import type { UserStats, VerificationHistoryItem, VerificationStatus } from '../types/truecheck';

const STATUS_DISPLAY: Record<
  VerificationStatus,
  { label: string; colorClass: string; Icon: typeof ShieldCheck }
> = {
  REAL: { label: 'REAL', colorClass: 'text-[#15803D] bg-[#E8F7ED]', Icon: ShieldCheck },
  SUSPICIOUS: { label: 'SUSPICIOUS', colorClass: 'text-amber-800 bg-amber-50', Icon: AlertTriangle },
  FAKE: { label: 'FAKE', colorClass: 'text-[#DC2626] bg-red-50', Icon: ShieldAlert },
  UNVERIFIED: { label: 'UNVERIFIED', colorClass: 'text-[#64748B] bg-slate-100', Icon: HelpCircle },
};

export function DashboardPage() {
  const { user, token, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<UserStats | null>(null);
  const [recent, setRecent] = useState<VerificationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<VerificationHistoryItem | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const [statsRes, historyRes] = await Promise.all([
          apiRequest<{ stats: UserStats }>('/api/history/stats', {}, token),
          apiRequest<{ verifications: VerificationHistoryItem[] }>('/api/history', {}, token),
        ]);
        if (!active) return;
        setStats(statsRes.stats);
        setRecent(historyRes.verifications.slice(0, 6));
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard activity.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <PageTransition className="py-10 sm:py-12 bg-[#F8FAF9] min-h-[calc(100vh-140px)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Welcome Header */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#15803D]">
              Signed in as {user?.fullName} · {user?.email}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717] mt-1">
              Welcome to TRUECHECK
            </h1>
            <p className="text-sm sm:text-base text-[#6B7280] mt-1">
              Verify products and keep track of your recent verification activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/admin"
              className="px-3.5 py-2 text-xs font-semibold text-[#171717] bg-[#F8FAF9] hover:bg-[#E8F7ED] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#16A34A]" />
              {isAdmin ? 'Admin Console' : 'Admin Access'}
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-3.5 py-2 text-xs font-medium text-[#6B7280] hover:text-[#DC2626] bg-white border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/verify?tab=manual">
            <MotionCard className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#171717]">Verify Product</h2>
                  <p className="text-xs text-[#6B7280]">Enter security code</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#6B7280]" />
            </MotionCard>
          </Link>

          <Link to="/verify?tab=qr">
            <MotionCard className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#171717]">Scan QR Code</h2>
                  <p className="text-xs text-[#6B7280]">Use device camera</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#6B7280]" />
            </MotionCard>
          </Link>

          <Link to="/inspect">
            <MotionCard className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#171717]">Inspect Product Photo</h2>
                  <p className="text-xs text-[#6B7280]">AI visual inspection</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#6B7280]" />
            </MotionCard>
          </Link>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Verifications', value: stats?.total ?? 0, accent: 'text-[#171717]' },
            { label: 'REAL Results', value: stats?.real ?? 0, accent: 'text-[#16A34A]' },
            { label: 'SUSPICIOUS Results', value: stats?.suspicious ?? 0, accent: 'text-[#F97316]' },
            { label: 'UNVERIFIED Results', value: stats?.unverified ?? 0, accent: 'text-[#64748B]' },
          ].map((metric) => (
            <div
              key={metric.label}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-5"
            >
              <p className="text-xs font-medium text-[#6B7280]">{metric.label}</p>
              {loading ? (
                <div className="h-8 w-14 bg-slate-100 rounded-md mt-2 animate-pulse" />
              ) : (
                <p className={`text-3xl font-bold mt-2 tabular-nums ${metric.accent}`}>
                  {metric.value}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#171717]">Recent Activity</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Your latest saved verification checks
              </p>
            </div>
            <Link
              to="/dashboard/history"
              className="text-sm font-semibold text-[#16A34A] hover:text-[#15803D] inline-flex items-center gap-1 whitespace-nowrap"
            >
              Full History
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {error ? (
            <div className="p-6 text-sm text-[#DC2626]">{error}</div>
          ) : loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-[#F8FAF9] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#171717]">No verifications recorded yet</p>
              <p className="text-sm text-[#6B7280] max-w-md mx-auto">
                Verify a product security code or scan a QR seal while signed in to save results to your dashboard.
              </p>
              <div className="pt-2">
                <Link
                  to="/verify"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  Verify Your First Product
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {recent.map((item) => {
                const statusInfo = STATUS_DISPLAY[item.status] ?? STATUS_DISPLAY.UNVERIFIED;
                const StatusIcon = statusInfo.Icon;
                return (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAF9] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#F8FAF9]">
                        <ProductImage
                          src={item.productImage}
                          alt={item.productName || 'Unregistered Product'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#171717] truncate">
                          {item.productName || 'Unregistered Identifier'}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          {item.method === 'qr' ? 'QR Scan' : 'Security Code'} ·{' '}
                          {item.codeReference || 'N/A'} ·{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${statusInfo.colorClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {statusInfo.label}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs font-semibold text-[#16A34A] hover:text-[#15803D] cursor-pointer"
                      >
                        View details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Details Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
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
                  <p className="text-xs font-mono text-[#6B7280]">{selectedItem.status}</p>
                  <h3 className="text-lg font-bold text-[#171717] mt-0.5">
                    {selectedItem.productName || 'Unregistered Identifier'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close details"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                  {selectedItem.codeReference} ·{' '}
                  {new Date(selectedItem.createdAt).toLocaleString()}
                </div>
                <p className="font-medium text-[#171717]">{selectedItem.title}</p>
                <p className="text-[#6B7280] leading-relaxed">{selectedItem.reason}</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
