import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { QrCode, KeyRound, Camera, AlertCircle } from 'lucide-react';
import { EASE_OUT_EXPO, PageTransition } from '../animations/motion';
import { QrScannerPanel } from '../components/verification/QrScannerPanel';
import { ManualCodeForm } from '../components/verification/ManualCodeForm';
import { PhotoInspectionPanel } from '../components/verification/PhotoInspectionPanel';
import { VerificationStagesLoader } from '../components/verification/VerificationStagesLoader';
import { VerificationResultView } from '../components/verification/VerificationResultView';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { VerificationMethod, VerificationResult } from '../types/truecheck';

type VerifyTab = 'qr' | 'manual' | 'photo';

export function VerifyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, isAuthenticated } = useAuth();

  const initialTabParam = searchParams.get('tab');
  const initialTab: VerifyTab =
    initialTabParam === 'qr' || initialTabParam === 'photo' ? initialTabParam : 'manual';

  const [activeTab, setActiveTab] = useState<VerifyTab>(initialTab);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'qr' || t === 'manual' || t === 'photo') {
      setActiveTab(t);
    }
  }, [searchParams]);

  const selectTab = (tab: VerifyTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setError(null);
    if (tab === 'photo') {
      setResult(null);
    }
  };

  const runVerification = async (rawCode: string, method: VerificationMethod) => {
    if (isVerifying) return;
    setIsVerifying(true);
    setError(null);
    setResult(null);

    try {
      const [data] = await Promise.all([
        apiRequest<VerificationResult>(
          '/api/verify',
          {
            method: 'POST',
            body: JSON.stringify({ code: rawCode, method }),
          },
          token,
        ),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification request failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const tabs: { id: VerifyTab; label: string; icon: typeof QrCode }[] = [
    { id: 'qr', label: 'Scan QR Code', icon: QrCode },
    { id: 'manual', label: 'Enter Security Code', icon: KeyRound },
    { id: 'photo', label: 'Inspect Product Photo', icon: Camera },
  ];

  return (
    <PageTransition className="py-10 sm:py-14 bg-[#F8FAF9] min-h-[calc(100vh-140px)]">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
            Verify a Product
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280]">
            Choose a verification method below.{' '}
            {isAuthenticated
              ? 'Your verification results are automatically saved to your history.'
              : 'No account is required for public product verification.'}
          </p>
        </div>

        {/* Method Selector Tabs */}
        <div
          role="tablist"
          aria-label="Verification methods"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-white border border-[#E5E7EB] rounded-2xl"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => selectTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-[#16A34A] text-white shadow-xs'
                    : 'text-[#6B7280] hover:text-[#171717] hover:bg-[#F8FAF9]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Verification Workspace */}
        <AnimatePresence mode="wait">
          {isVerifying ? (
            <VerificationStagesLoader key="loader" />
          ) : result && activeTab !== 'photo' ? (
            <VerificationResultView
              key={result.verificationId}
              result={result}
              onReset={() => {
                setResult(null);
                setError(null);
              }}
            />
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8"
            >
              {error && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626]"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {activeTab === 'qr' && (
                <QrScannerPanel
                  disabled={isVerifying}
                  onDetected={(code) => runVerification(code, 'qr')}
                  onSwitchToManual={() => selectTab('manual')}
                />
              )}

              {activeTab === 'manual' && (
                <ManualCodeForm
                  isSubmitting={isVerifying}
                  onSubmit={(code) => runVerification(code, 'manual')}
                />
              )}

              {activeTab === 'photo' && <PhotoInspectionPanel />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
