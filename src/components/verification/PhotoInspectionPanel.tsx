import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload,
  Camera,
  X,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { AiInspectionResult } from '../../types/truecheck';
import { EASE_OUT_EXPO, MotionButton } from '../../animations/motion';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function PhotoInspectionPanel() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [productHint, setProductHint] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiInspectionResult | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setImageBase64(null);
    setResult(null);
    setError(null);
  };

  const processFile = (file: File) => {
    setError(null);
    setResult(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP product photograph.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Image size exceeds the 5 MB limit. Please choose a smaller photograph.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64Part = dataUrl.split(',')[1] || '';
      setPreviewUrl(URL.createObjectURL(file));
      setImageBase64(base64Part);
      setMimeType(file.type);
    };
    reader.onerror = () => setError('Unable to read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const openCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera capture is unavailable in this browser. Please upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      }, 50);
    } catch {
      setError('Unable to access camera. Check permissions or upload a photo file.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64Part = dataUrl.split(',')[1] || '';
    stopCamera();
    setPreviewUrl(dataUrl);
    setImageBase64(base64Part);
    setMimeType('image/jpeg');
    setResult(null);
    setError(null);
  };

  const runInspection = async () => {
    if (!imageBase64 || isAnalyzing) return;
    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const data = await apiRequest<AiInspectionResult>(
        '/api/inspect',
        {
          method: 'POST',
          body: JSON.stringify({
            imageBase64,
            mimeType,
            productHint: productHint.trim(),
          }),
        },
        token,
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI visual inspection.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Live Camera Capture View */}
      {cameraOpen && (
        <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] bg-black aspect-[4/3] max-h-[380px]">
          <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
          <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-3">
            <MotionButton
              type="button"
              onClick={capturePhoto}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2"
            >
              <Camera className="w-4 h-4" />
              Capture Photo
            </MotionButton>
            <button
              type="button"
              onClick={stopCamera}
              className="px-4 py-2.5 text-sm font-medium text-white bg-black/70 hover:bg-black/85 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Upload Dropzone / Preview */}
      {!cameraOpen && !previewUrl && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
          }}
          className="border-2 border-dashed border-[#E5E7EB] hover:border-[#16A34A]/60 bg-[#F8FAF9] rounded-2xl p-8 text-center transition-colors"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center mx-auto mb-4">
            <Upload className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <h3 className="text-base font-semibold text-[#171717]">
            Upload or Capture a Product Photograph
          </h3>
          <p className="text-sm text-[#6B7280] mt-1 max-w-md mx-auto leading-relaxed">
            Take a clear photo of the packaging, label text, logo, or security seal (JPEG, PNG, or WebP up to 5 MB).
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <MotionButton
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Upload Image
            </MotionButton>
            <button
              type="button"
              onClick={openCamera}
              className="px-4 py-2.5 text-sm font-medium text-[#171717] bg-white hover:bg-[#F8FAF9] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4 text-[#16A34A]" />
              Use Camera
            </button>
          </div>
        </div>
      )}

      {/* Image Preview + Scanning Overlay */}
      {previewUrl && !cameraOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className="space-y-4"
        >
          <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F8FAF9] max-h-[380px] flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Uploaded product for visual inspection"
              className="max-h-[380px] w-auto object-contain"
            />

            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex flex-col items-center justify-center text-white p-6">
                <div className="absolute inset-x-8 top-0 bottom-0 overflow-hidden pointer-events-none">
                  <div className="w-full h-0.5 bg-[#16A34A] shadow-[0_0_12px_rgba(22,163,74,0.95)] animate-scan-line" />
                </div>
                <div className="bg-white text-[#171717] px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-[#16A34A] animate-spin" />
                  <span className="text-sm font-semibold">
                    Inspecting packaging & label details...
                  </span>
                </div>
              </div>
            )}

            {!isAnalyzing && (
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium bg-white/95 hover:bg-white text-[#171717] border border-[#E5E7EB] rounded-lg shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="Remove image"
                  className="p-1.5 bg-white/95 hover:bg-white text-[#DC2626] border border-[#E5E7EB] rounded-lg shadow-xs cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
            <div>
              <label
                htmlFor="product-hint"
                className="block text-xs font-medium text-[#6B7280] mb-1.5"
              >
                Optional product name or brand context
              </label>
              <input
                id="product-hint"
                type="text"
                value={productHint}
                onChange={(e) => setProductHint(e.target.value)}
                placeholder="e.g., Aura Botanical Serum 30ml"
                disabled={isAnalyzing}
                maxLength={150}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#171717] placeholder:text-[#6B7280]/70 focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <MotionButton
              type="button"
              onClick={runInspection}
              disabled={isAnalyzing}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Run AI Visual Inspection
                </>
              )}
            </MotionButton>
          </div>
        </motion.div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626]"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Structured AI Inspection Findings */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden"
          >
            <div
              className={`px-6 py-5 border-b ${
                result.assessment === 'NO_OBVIOUS_ISSUES'
                  ? 'bg-[#E8F7ED] border-[#16A34A]/25'
                  : result.assessment === 'POTENTIAL_INCONSISTENCIES'
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-slate-100 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    result.assessment === 'NO_OBVIOUS_ISSUES'
                      ? 'bg-[#16A34A] text-white'
                      : result.assessment === 'POTENTIAL_INCONSISTENCIES'
                        ? 'bg-[#F97316] text-white'
                        : 'bg-[#64748B] text-white'
                  }`}
                >
                  {result.assessment === 'NO_OBVIOUS_ISSUES' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : result.assessment === 'POTENTIAL_INCONSISTENCIES' ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <Info className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">
                    AI Visual Inspection Assessment (Not Proof of Authenticity)
                  </p>
                  <h3 className="text-lg font-bold text-[#171717] mt-0.5">
                    {result.assessmentLabel}
                  </h3>
                  <p className="text-sm text-[#171717]/85 mt-2 leading-relaxed">{result.summary}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-sm font-semibold text-[#171717] mb-2.5">
                    Visual Observations
                  </h4>
                  <ul className="space-y-2 text-sm text-[#6B7280]">
                    {result.observations.map((obs, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#171717] mb-2.5">
                    Potential Warning Signs
                  </h4>
                  {result.warningSignals.length > 0 ? (
                    <ul className="space-y-2 text-sm text-amber-900">
                      {result.warningSignals.map((warn, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#F97316] mt-0.5 shrink-0" />
                          <span>{warn}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[#6B7280]">
                      No obvious visual anomalies were spotted in the submitted angle.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E5E7EB]">
                <div>
                  <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
                    Confidence & Uncertainty
                  </h4>
                  <p className="text-sm text-[#6B7280] leading-relaxed">{result.uncertainty}</p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
                    Inspection Limitations
                  </h4>
                  <p className="text-sm text-[#6B7280] leading-relaxed">{result.limitations}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB]">
                <h4 className="text-sm font-semibold text-[#171717] mb-2.5">
                  Recommended Next Steps
                </h4>
                <ul className="space-y-1.5 text-sm text-[#6B7280]">
                  {result.recommendedActions.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#171717]/40 shrink-0" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
