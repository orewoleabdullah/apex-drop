import React from 'react';

interface CoinIconProps {
  size?: number;
  className?: string;
}

/**
 * Embossed inline SVG medallion matching the 3D "Die-Cast Studio Grand Prix" coin.
 * Zero external assets; sharp at any DPI.
 */
export const CoinIcon: React.FC<CoinIconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="15" fill="#9E7300" />
    <circle cx="16" cy="16" r="13.5" fill="#E0A300" />
    <circle cx="16" cy="16" r="11" fill="#F2B705" />
    <circle cx="16" cy="16" r="9.4" stroke="#FFE97D" strokeWidth="1.2" strokeOpacity="0.85" />
    {/* Subtle diagonal enamel sheen */}
    <path
      d="M8.5 11.5C10.2 8.2 13 6.5 16.5 6.5C17.8 6.5 19.1 6.8 20.2 7.3L9.8 20.2C8.4 18.8 7.5 16.7 7.5 14.5C7.5 13.4 7.8 12.4 8.5 11.5Z"
      fill="#FFF5BD"
      fillOpacity="0.45"
    />
    {/* Stamped A-apex chevron emblem */}
    <path
      d="M16 9.5L21.5 21.5H18.5L16 15.6L13.5 21.5H10.5L16 9.5Z"
      fill="#7A5400"
    />
    <path d="M13.8 18.2H18.2L18.9 19.8H13.1L13.8 18.2Z" fill="#7A5400" />
  </svg>
);
