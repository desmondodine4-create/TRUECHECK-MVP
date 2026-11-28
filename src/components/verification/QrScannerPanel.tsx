import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { motion } from 'motion/react';
import { Camera, Upload, Keyboard, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { EASE_OUT_EXPO, MotionButton } from '../../animations/motion';

export function QrScannerPanel({
  onDetected,
  onSwitchToManual,
  disabled = false,
}: {
  onDetected: (rawCode: string) => void;
  onSwitchToManual: () => void;
  disabled?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleDetectedValue = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim();
      if (!cleaned) return;
      stopCamera();
      setScanSuccess(cleaned);
      setTimeout(() => {
        onDetected(cleaned);
      }, 360);
    },
    [onDetected, stopCamera],
  );

  const startScanningLoop = useCallback(() => {
    const scanFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
        rafRef.current = requestAnimationFrame(scanFrame);
        return;
      }

      const width = video.videoWidth;
      const height = video.videoHeight;
      if (width > 0 && height > 0) {
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (code && code.data) {
            handleDetectedValue(code.data);
            return;
          }
        }
      }
      rafRef.current = requestAnimationFrame(scanFrame);
    };
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [handleDetectedValue]);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      setError(null);
      setScanSuccess(null);
      stopCamera();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Camera access is not supported in this browser. Upload a QR image or enter the code manually.');
        return;
      }

      try {
        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: { ideal: 'environment' } },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraActive(true);

        if (navigator.mediaDevices.enumerateDevices) {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = allDevices.filter((d) => d.kind === 'videoinput');
          setDevices(videoDevices);
          if (!deviceId && videoDevices.length > 0) {
            const activeTrack = stream.getVideoTracks()[0];
            const settings = activeTrack?.getSettings();
            if (settings?.deviceId) {
              setSelectedDeviceId(settings.deviceId);
            }
          }
        }

        startScanningLoop();
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access or enter the product security code manually.'
            : 'Unable to access camera. You can upload a QR image or enter the security code manually.';
        setError(msg);
        stopCamera();
      }
    },
    [startScanningLoop, stopCamera],
  );

  const handleQrImageUpload = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setScanSuccess(null);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setError('Unable to decode QR image.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded && decoded.data) {
          handleDetectedValue(decoded.data);
        } else {
          setError('No QR code was detected in that image. Try a clearer photo or enter the security code manually.');
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError('Unable to read the selected image file.');
    };
    img.src = objectUrl;
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F8FAF9] aspect-[4/3] max-h-[380px] w-full flex items-center justify-center">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Scanner overlay */}
        {cameraActive && !scanSuccess && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="relative w-52 h-52 sm:w-60 sm:h-60">
              {/* Pulsing corner brackets */}
              <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#16A34A] rounded-tl-lg" />
              <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#16A34A] rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#16A34A] rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#16A34A] rounded-br-lg" />
              {/* Animated scan line */}
              <div className="absolute inset-x-2 top-0 bottom-0 overflow-hidden">
                <div className="w-full h-0.5 bg-[#16A34A] shadow-[0_0_8px_rgba(22,163,74,0.85)] animate-scan-line" />
              </div>
            </div>
            <div className="absolute bottom-3 px-3 py-1.5 rounded-lg bg-black/65 text-white text-xs font-medium">
              Align QR code inside the frame
            </div>
          </div>
        )}

        {/* Scan Success Feedback */}
        {scanSuccess && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="flex flex-col items-center justify-center text-center p-6"
          >
            <div className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#171717]">QR Code Captured</p>
            <p className="text-xs font-mono text-[#6B7280] mt-1 max-w-xs truncate">
              {scanSuccess}
            </p>
          </motion.div>
        )}

        {/* Inactive Idle State */}
        {!cameraActive && !scanSuccess && (
          <div className="flex flex-col items-center justify-center text-center p-6 max-w-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center mb-4">
              <Camera className="w-7 h-7" strokeWidth={1.7} />
            </div>
            <h3 className="text-base font-semibold text-[#171717]">Camera QR Scanner</h3>
            <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
              Enable your camera to scan a product QR seal live, or upload an image containing a QR code.
            </p>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900"
        >
          <AlertCircle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {!cameraActive ? (
            <MotionButton
              type="button"
              disabled={disabled}
              onClick={() => startCamera(selectedDeviceId || undefined)}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-4 h-4" />
              Start Camera Scan
            </MotionButton>
          ) : (
            <MotionButton
              type="button"
              onClick={stopCamera}
              className="px-4 py-2.5 text-sm font-semibold text-[#171717] bg-white hover:bg-[#F8FAF9] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Stop Camera
            </MotionButton>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleQrImageUpload(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 text-sm font-medium text-[#171717] bg-white hover:bg-[#F8FAF9] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4 text-[#16A34A]" />
            Scan QR from Image
          </button>

          {devices.length > 1 && cameraActive && (
            <select
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                startCamera(e.target.value);
              }}
              aria-label="Select camera"
              className="px-3 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#171717]"
            >
              {devices.map((device, index) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${index + 1}`}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={onSwitchToManual}
          className="text-sm font-medium text-[#6B7280] hover:text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Keyboard className="w-4 h-4" />
          Enter code manually
        </button>
      </div>
    </div>
  );
}
