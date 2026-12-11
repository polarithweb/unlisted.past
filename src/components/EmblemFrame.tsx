import { useState } from 'react';

interface EmblemFrameProps {
  size?: 'nav' | 'hero' | 'card';
  className?: string;
}

const LOGO_SRC = './assets/aistudio/IMG_20261211_224455_c1f3e7d6.jpg';

export function EmblemFrame({ size = 'nav', className = '' }: EmblemFrameProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'nav'
      ? 'w-9 h-9 rounded-md'
      : size === 'hero'
        ? 'w-20 h-20 sm:w-24 sm:h-24 rounded-lg'
        : 'w-14 h-14 rounded-md';

  if (failed) {
    return (
      <div
        className={`${dims} bg-[#F5F2EB] border border-[#E6E2D8] flex items-center justify-center text-center shrink-0 ${className}`}
      >
        <span className="font-display text-xs font-semibold text-[#121212] leading-none">
          U.P
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#F5F2EB] border border-[#E6E2D8] shrink-0 ${dims} ${className}`}
    >
      <img
        src={LOGO_SRC}
        alt="Unlisted.Past logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}
