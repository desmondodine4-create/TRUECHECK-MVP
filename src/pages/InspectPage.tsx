import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { PageTransition } from '../animations/motion';
import { PhotoInspectionPanel } from '../components/verification/PhotoInspectionPanel';

export function InspectPage() {
  return (
    <PageTransition className="py-10 sm:py-14 bg-[#F8FAF9] min-h-[calc(100vh-140px)]">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/verify"
              className="text-xs font-medium text-[#6B7280] hover:text-[#15803D] inline-flex items-center gap-1 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Verification Methods
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
              AI Product Photo Inspection
            </h1>
            <p className="text-sm sm:text-base text-[#6B7280] mt-1">
              Upload or capture a photograph to examine label typography, packaging details, and potential visual anomalies.
            </p>
          </div>
        </div>

        <div className="bg-[#E8F7ED]/60 border border-[#16A34A]/20 rounded-xl p-4 flex items-start gap-3 text-sm text-[#171717]">
          <Info className="w-4 h-4 text-[#15803D] mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            AI visual inspection assists with spotting visible packaging irregularities, spelling mistakes, or missing label elements. It cannot verify internal contents or prove authenticity on its own — always pair visual checks with security code verification when available.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8">
          <PhotoInspectionPanel />
        </div>
      </div>
    </PageTransition>
  );
}
