import React from 'react';

interface FriendsLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const FriendsLogo: React.FC<FriendsLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showText = true,
  className = '',
}) => {
  const iconDims = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-base leading-4' : size === 'lg' ? 'text-2xl leading-6' : 'text-lg leading-[1.05]';
  const leftColor = variant === 'light' ? '#FFFFFF' : '#0F3124';
  const rightColor = variant === 'light' ? '#9FD184' : '#76A962';
  const textColor = variant === 'light' ? 'text-white' : 'text-[#0F3124]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg viewBox="0 0 64 64" fill="none" className={iconDims} aria-hidden="true">
        {/* Left friend head */}
        <circle cx="20" cy="14" r="7" fill={leftColor} />
        {/* Right friend head */}
        <circle cx="44" cy="14" r="7" fill={rightColor} />
        {/* Left hugging body */}
        <path
          d="M11 33C11 26.5 15.5 23 21 23C25.5 23 28 26.5 31 30.5C27.5 33 25 36 25 40.5C25 45.5 29.5 48.5 34.5 48.5C31.5 52.5 26 54.5 21 53.5C14.5 52 11 45 11 33Z"
          fill={leftColor}
        />
        {/* Right hugging body */}
        <path
          d="M53 33C53 26.5 48.5 23 43 23C38.5 23 36 26.5 33 30.5C36.5 33 39 36 39 40.5C39 45.5 34.5 48.5 29.5 48.5C32.5 52.5 38 54.5 43 53.5C49.5 52 53 45 53 33Z"
          fill={rightColor}
        />
      </svg>
      {showText && (
        <div className={`font-extrabold tracking-tight ${textSize} ${textColor}`}>
          <div>friends</div>
          <div className="-mt-0.5">bank</div>
        </div>
      )}
    </div>
  );
};
