import { useState } from 'react';
import { PackageCheck } from 'lucide-react';

export function ProductImage({
  src,
  alt,
  className = '',
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F8FAF9] border border-[#E5E7EB] text-[#6B7280] ${className}`}
        role="img"
        aria-label={alt}
      >
        <PackageCheck className="w-7 h-7 text-[#16A34A] mb-1.5" strokeWidth={1.6} />
        <span className="text-xs font-medium text-center px-3 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
