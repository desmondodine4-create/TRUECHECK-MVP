import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  QrCode,
  KeyRound,
  Camera,
  History,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import {
  EASE_OUT_EXPO,
  MotionCard,
  PageTransition,
  ScrollReveal,
  fadeUpItem,
  staggerContainer,
} from '../animations/motion';
import { ProductImage } from '../components/common/ProductImage';

const STEPS = [
  {
    number: '01',
    title: 'Scan or Enter',
    description: 'Scan a product QR code or enter its security code.',
  },
  {
    number: '02',
    title: 'Check',
    description: 'TRUECHECK checks available product records and verification information.',
  },
  {
    number: '03',
    title: 'Get Your Result',
    description:
      'Understand whether the product is verified, suspicious, counterfeit, or unverified.',
  },
];

const FEATURES = [
  {
    title: 'QR Code Verification',
    description:
      'Scan a product QR code to retrieve its verification identifier and check available trusted records.',
    icon: QrCode,
    to: '/verify?tab=qr',
    action: 'Scan QR code',
  },
  {
    title: 'Security Code Verification',
    description:
      'Enter a unique product security code for verification against active manufacturer records.',
    icon: KeyRound,
    to: '/verify?tab=manual',
    action: 'Enter code',
  },
  {
    title: 'AI Product Inspection',
    description:
      'Upload product photographs for AI-assisted visual inspection of packaging, text, and seals.',
    icon: Camera,
    to: '/inspect',
    action: 'Inspect photo',
  },
  {
    title: 'Verification History',
    description:
      'Access previous verification attempts and saved inspection outcomes when logged into your account.',
    icon: History,
    to: '/dashboard/history',
    action: 'View history',
  },
];

const OUTCOME_PREVIEWS = [
  {
    status: 'REAL',
    title: 'Product Verified',
    description: 'Trusted verification records support the authenticity of this product.',
    icon: ShieldCheck,
    color: 'text-[#15803D] bg-[#E8F7ED]',
  },
  {
    status: 'SUSPICIOUS',
    title: 'Further Verification Recommended',
    description: 'Triggered by repeated code checks, revoked seals, or record inconsistencies.',
    icon: AlertTriangle,
    color: 'text-amber-700 bg-amber-50',
  },
  {
    status: 'FAKE',
    title: 'Confirmed Counterfeit',
    description: 'Returned only when authorized records or evidence confirm counterfeit status.',
    icon: ShieldAlert,
    color: 'text-[#DC2626] bg-red-50',
  },
  {
    status: 'UNVERIFIED',
    title: 'Unable to Verify',
    description: 'Code not registered or records unavailable — does not automatically mean counterfeit.',
    icon: HelpCircle,
    color: 'text-[#64748B] bg-slate-100',
  },
];

export function LandingPage() {
  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <PageTransition>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="lg:col-span-6 space-y-6"
            >
              <motion.p
                variants={fadeUpItem}
                className="text-sm font-medium text-[#15803D]"
              >
                Product Authentication &amp; AI-Assisted Inspection
              </motion.p>

              <motion.h1
                variants={fadeUpItem}
                className="text-[clamp(2.25rem,4.2vw,3.6rem)] font-bold tracking-tight text-[#171717] leading-[1.08] [text-wrap:balance]"
              >
                Know What&apos;s Real. Verify Before You Trust.
              </motion.h1>

              <motion.p
                variants={fadeUpItem}
                className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-xl"
              >
                TRUECHECK helps you check product authenticity through QR scanning, security codes, and AI-assisted product inspection.
              </motion.p>

              <motion.div
                variants={fadeUpItem}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <Link
                  to="/verify"
                  className="px-6 py-3.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl transition-colors shadow-xs inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  Verify a Product
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="px-6 py-3.5 text-sm font-semibold text-[#171717] bg-white hover:bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  How It Works
                </button>
              </motion.div>

              <motion.div
                variants={fadeUpItem}
                className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B7280]"
              >
                <span>No account required to verify</span>
                <span aria-hidden="true">·</span>
                <span>Live QR camera scan</span>
                <span aria-hidden="true">·</span>
                <span>Assistive photo inspection</span>
              </motion.div>
            </motion.div>

            {/* Hero Verification Visual */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6"
            >
              <div className="bg-[#F8FAF9] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 shadow-[0_20px_50px_-24px_rgba(23,23,23,0.12)]">
                <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8FAF9]">
                    <ProductImage
                      src="/src/assets/images/hero_inspection_showcase_1795861611258.jpg"
                      alt="VeriCore Secure Link 01 with QR verification label"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#6B7280]">
                          VeriCore · Security Hardware · Batch VC-01-4402
                        </p>
                        <h2 className="text-base font-semibold text-[#171717] mt-0.5">
                          VeriCore Secure Link 01
                        </h2>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-[#E8F7ED] px-2.5 py-1 rounded-md shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        REAL — Verified
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-4 text-xs">
                      <span className="font-mono text-[#6B7280] tabular-nums">
                        Code: TC-VC01-••••-REAL
                      </span>
                      <Link
                        to="/verify?tab=manual"
                        className="font-semibold text-[#16A34A] hover:text-[#15803D] inline-flex items-center gap-1"
                      >
                        Try live check
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="bg-[#F8FAF9] border-b border-[#E5E7EB] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#15803D]">How It Works</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717] mt-2">
              Three steps to check a product before you trust it
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step, idx) => (
              <ScrollReveal key={step.number} delay={idx * 0.08}>
                <MotionCard className="p-6 sm:p-7 h-full flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-sm font-semibold text-[#16A34A] tabular-nums">
                      {step.number}
                    </span>
                    <h3 className="text-lg font-semibold text-[#171717] mt-3">{step.title}</h3>
                    <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </MotionCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white border-b border-[#E5E7EB] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#15803D]">Core Capabilities</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717] mt-2">
              Database verification paired with visual packaging inspection
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <ScrollReveal key={feature.title} delay={idx * 0.06}>
                  <MotionCard className="p-6 sm:p-7 h-full flex flex-col justify-between">
                    <div>
                      <div className="w-11 h-11 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center mb-5">
                        <Icon className="w-5 h-5" strokeWidth={1.9} />
                      </div>
                      <h3 className="text-lg font-semibold text-[#171717]">{feature.title}</h3>
                      <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                    <div className="pt-5 mt-5 border-t border-[#E5E7EB]">
                      <Link
                        to={feature.to}
                        className="text-sm font-semibold text-[#16A34A] hover:text-[#15803D] inline-flex items-center gap-1.5"
                      >
                        {feature.action}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </MotionCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust & Transparency Section */}
      <section id="trust" className="bg-[#F8FAF9] border-b border-[#E5E7EB] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <ScrollReveal className="lg:col-span-5 space-y-4">
              <p className="text-sm font-medium text-[#15803D]">Transparent Verification</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
                Honest results grounded in real records
              </h2>
              <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
                TRUECHECK combines registered product records, hashed security codes, and AI-assisted visual packaging inspection to help you evaluate items before you use them.
              </p>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                No automated platform can detect every counterfeit product or guarantee 100% accuracy. When records are unavailable or visual evidence is inconclusive, TRUECHECK explains why and recommends clear next steps.
              </p>
            </ScrollReveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {OUTCOME_PREVIEWS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal key={item.status} delay={idx * 0.06}>
                    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 h-full">
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-mono font-semibold text-[#6B7280]">
                            {item.status}
                          </div>
                          <h3 className="text-sm font-semibold text-[#171717]">{item.title}</h3>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final Call To Action */}
      <section className="bg-white py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <ScrollReveal className="bg-[#F8FAF9] border border-[#E5E7EB] rounded-2xl px-6 py-12 sm:px-12 sm:py-16 text-center max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#171717]">
              Don&apos;t Guess. Verify.
            </h2>
            <p className="text-base text-[#6B7280] mt-3 max-w-lg mx-auto">
              Make product verification part of your next purchase.
            </p>
            <div className="mt-7 flex justify-center">
              <Link
                to="/verify"
                className="px-6 py-3.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl transition-colors shadow-xs inline-flex items-center gap-2"
              >
                Verify a Product
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </PageTransition>
  );
}
